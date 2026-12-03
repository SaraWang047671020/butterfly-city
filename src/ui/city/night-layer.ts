// The night of the City_View (night-ghosts Requirements 2, 5 to 9; approved Design_Proposal 2026-11-30): the places of
// the Scene_Database as drawn figures and markers, the Mission_Ghosts (lantern-headed, a game element), and the local
// darkening and fog of a district the night swallows. Figures are camera-facing sprites drawn from src/ui/city/ghost-art.ts.
// Nothing here is part of the simulation; the layer only shows what the NightController says.
import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { figureSvg, FIGURE_SIZE, type FigureId } from './ghost-art.ts';
import { GROUND_DEPTH } from './districts.ts';
import type { Rand } from './random.ts';
import type { CityTokens } from './tokens.ts';

export type NightPlaceKind = 'A' | 'B' | 'C' | 'memorial';

/** A place of the Scene_Database as the City_View shows it. */
export interface NightPlace {
  readonly id: string;
  readonly kind: NightPlaceKind;
  readonly name: string;
  /** Scene coordinates (projected). */
  readonly x: number;
  readonly z: number;
  /** The drawn ghost of a Kind A or B place; the fading figure of a Kind C place when approved; null otherwise. */
  readonly figure: FigureId | null;
  /** The Walk_Mode prompt button of this place, when not the one of its kind (city-memory marker). */
  readonly button?: string;
}

export const NEAR_DISTANCE = 5;
const LABEL_DISTANCE = 60;
const MAX_MISSION_GHOSTS = 9;

const textureCache = new Map<FigureId, THREE.Texture>();
/** A sprite texture of a drawn figure (loaded once; the image arrives asynchronously). */
function figureTexture(id: FigureId): THREE.Texture {
  const hit = textureCache.get(id);
  if (hit !== undefined) return hit;
  const [w, h] = FIGURE_SIZE[id];
  const scale = 256 / Math.max(w, h);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const img = new Image();
  img.onload = () => {
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
    texture.needsUpdate = true;
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(figureSvg(id))}`;
  textureCache.set(id, texture);
  return texture;
}

function figureSprite(id: FigureId, height: number, opacity = 1): THREE.Sprite {
  const [w, h] = FIGURE_SIZE[id];
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: figureTexture(id), transparent: true, depthWrite: false, opacity }));
  sprite.scale.set((w / h) * height, height, 1);
  sprite.center.set(0.5, 0);
  sprite.raycast = () => {};
  return sprite;
}

export interface NightLayer {
  /** Shows the places whose ids are given (Memorial_Points of a later quarter are left out by the caller). */
  setPlaces(places: readonly NightPlace[]): void;
  /** Day: only the Memorial_Points and the Heritage_Plan lights; night: every place, figures and signs. */
  setNight(night: boolean): void;
  /** Places in the Heritage_Plan: a soft light and a plaque (Requirement 9.3). */
  setHeritage(ids: readonly string[]): void;
  /** Mission_Ghosts per district at night (Requirement 5.2). */
  setMissionGhosts(groups: readonly { readonly district: string; readonly count: number }[]): void;
  /** Districts the night swallows: darker ground and fog, locally (Requirement 5.3). */
  setSwallowed(codes: readonly string[]): void;
  /** The place within NEAR_DISTANCE of (x, z), nearest first (Walk_Mode). */
  near(x: number, z: number): NightPlace | null;
  /** Kind C figures fade as the Avatar comes near (Requirement 9.1). */
  step(time: number, moving: boolean, camera: THREE.Camera, avatar: THREE.Vector3 | null): void;
}

export function createNightLayer(
  scene: THREE.Scene,
  centerOf: (code: string) => THREE.Vector3 | null,
  /** A Kind A place within 3 km of a district centre, where its Mission_Ghosts gather (design "Night"). */
  gatherAt: (code: string) => THREE.Vector3 | null,
  tokens: CityTokens,
  rand: Rand,
): NightLayer {
  const group = new THREE.Group();
  scene.add(group);
  let night = false;
  let places: { readonly p: NightPlace; readonly obj: THREE.Object3D; readonly figure: THREE.Sprite | null; readonly label: CSS2DObject; readonly base: number; readonly phase: number }[] = [];
  const heritage = new Map<string, THREE.Object3D>();
  const plaqueMat = new THREE.MeshStandardMaterial({ color: tokens.color('--city-moon'), emissive: tokens.color('--city-moon'), emissiveIntensity: 0.25 });
  const ringMat = new THREE.MeshBasicMaterial({ color: tokens.color('--city-moon'), transparent: true, opacity: 0.75 });

  const markerOf = (p: NightPlace): THREE.Object3D => {
    const o = new THREE.Group();
    if (p.kind === 'memorial') {
      // A small square plaque on a post (shape, not colour alone).
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.4, 0.2), plaqueMat);
      post.position.y = 0.7;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.15), plaqueMat);
      plate.position.y = 1.9;
      o.add(post, plate);
    } else {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 28).rotateX(-Math.PI / 2), ringMat);
      ring.position.y = 0.08;
      o.add(ring);
    }
    o.position.set(p.x, GROUND_DEPTH, p.z);
    return o;
  };

  const apply = (): void => {
    for (const it of places) {
      const show = night || it.p.kind === 'memorial';
      it.obj.visible = show;
      it.label.visible = false;
      if (it.figure !== null) it.figure.visible = night;
    }
    for (const [id, o] of heritage) o.visible = places.some((it) => it.p.id === id);
    missionGroup.visible = night;
    swallowGroup.visible = night;
  };

  // Mission_Ghosts: lantern-headed sprites, gathered by district.
  const missionGroup = new THREE.Group();
  group.add(missionGroup);
  const missionSprites: { readonly sprite: THREE.Sprite; base: THREE.Vector3; readonly phase: number }[] = [];
  // Swallowed districts: a dark disc on the ground and a fog sprite, both local.
  const swallowGroup = new THREE.Group();
  group.add(swallowGroup);
  const fogTexture = (() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    if (g !== null) {
      const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      grad.addColorStop(0, 'rgba(150,160,210,0.55)');
      grad.addColorStop(1, 'rgba(150,160,210,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
    }
    return new THREE.CanvasTexture(c);
  })();
  const darkMat = new THREE.MeshBasicMaterial({ color: tokens.color('--city-swallow'), transparent: true, opacity: 0.45, depthWrite: false });

  return {
    setPlaces(list) {
      for (const it of places) {
        group.remove(it.obj, it.label);
        if (it.figure !== null) group.remove(it.figure);
      }
      places = list.map((p) => {
        const obj = markerOf(p);
        group.add(obj);
        let figure: THREE.Sprite | null = null;
        if (p.figure !== null) {
          const height = p.kind === 'C' ? 3.2 : p.figure === 'fog' || p.figure === 'saucer' || p.figure === 'wind' ? 4 : 4.2;
          figure = figureSprite(p.figure, height, p.kind === 'C' ? 0.85 : 1);
          figure.position.set(p.x, GROUND_DEPTH + (p.kind === 'C' ? 0 : 0.6), p.z);
          group.add(figure);
        }
        const el = document.createElement('div');
        el.className = `city-night-label city-night-label--${p.kind}`;
        el.textContent = p.name;
        const label = new CSS2DObject(el);
        label.position.set(p.x, GROUND_DEPTH + 6, p.z);
        group.add(label);
        return { p, obj, figure, label, base: figure?.position.y ?? 0, phase: rand() * Math.PI * 2 };
      });
      apply();
    },
    setNight(on) {
      night = on;
      apply();
    },
    setHeritage(ids) {
      for (const [id, o] of heritage) {
        if (!ids.includes(id)) {
          group.remove(o);
          heritage.delete(id);
        }
      }
      for (const id of ids) {
        if (heritage.has(id)) continue;
        const it = places.find((x) => x.p.id === id);
        if (it === undefined) continue;
        const light = new THREE.PointLight(tokens.color('--city-window-warm'), 6, 18);
        light.position.set(it.p.x, GROUND_DEPTH + 3, it.p.z);
        const plate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1, 0.12), plaqueMat);
        plate.position.set(it.p.x + 1.6, GROUND_DEPTH + 1.2, it.p.z);
        const o = new THREE.Group();
        o.add(light, plate);
        group.add(o);
        heritage.set(id, o);
      }
      apply();
    },
    setMissionGhosts(groups) {
      for (const m of missionSprites) missionGroup.remove(m.sprite);
      missionSprites.length = 0;
      for (const g of groups) {
        const at = gatherAt(g.district) ?? centerOf(g.district);
        if (at === null) continue;
        for (let i = 0; i < Math.min(MAX_MISSION_GHOSTS, g.count); i++) {
          const sprite = figureSprite('mission', 5);
          const a = (i / Math.max(1, g.count)) * Math.PI * 2 + rand() * 0.4;
          const base = at.clone().add(new THREE.Vector3(Math.cos(a) * 3.5, 0.4, Math.sin(a) * 3.5));
          sprite.position.copy(base);
          missionGroup.add(sprite);
          missionSprites.push({ sprite, base, phase: rand() * Math.PI * 2 });
        }
      }
      apply();
    },
    setSwallowed(codes) {
      swallowGroup.clear();
      for (const code of codes) {
        const c = centerOf(code);
        if (c === null) continue;
        const disc = new THREE.Mesh(new THREE.CircleGeometry(38, 40).rotateX(-Math.PI / 2), darkMat);
        disc.position.set(c.x, GROUND_DEPTH + 0.15, c.z);
        disc.renderOrder = 1;
        const fog = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTexture, transparent: true, depthWrite: false }));
        fog.scale.set(90, 40, 1);
        fog.position.set(c.x, GROUND_DEPTH + 12, c.z);
        fog.raycast = () => {};
        swallowGroup.add(disc, fog);
      }
      apply();
    },
    near(x, z) {
      if (!night) {
        // By day only the Memorial_Points can be read.
        let best: NightPlace | null = null;
        let bestD = NEAR_DISTANCE;
        for (const it of places) {
          if (it.p.kind !== 'memorial') continue;
          const d = Math.hypot(it.p.x - x, it.p.z - z);
          if (d <= bestD) {
            best = it.p;
            bestD = d;
          }
        }
        return best;
      }
      let best: NightPlace | null = null;
      let bestD = NEAR_DISTANCE;
      for (const it of places) {
        const d = Math.hypot(it.p.x - x, it.p.z - z);
        if (d <= bestD) {
          best = it.p;
          bestD = d;
        }
      }
      return best;
    },
    step(time, moving, camera, avatar) {
      for (const it of places) {
        const show = night || it.p.kind === 'memorial';
        it.label.visible = show && camera.position.distanceTo(it.obj.position) < LABEL_DISTANCE;
        if (it.figure === null || !night) continue;
        if (it.p.kind === 'C') {
          // The figure fades as the Avatar comes near and is gone within 4 units; it never moves.
          const d = avatar === null ? Infinity : Math.hypot(avatar.x - it.p.x, avatar.z - it.p.z);
          (it.figure.material as THREE.SpriteMaterial).opacity = Math.max(0, Math.min(0.85, (d - 4) / 10));
        } else if (moving && it.p.figure !== 'record') {
          // The city-memory marker never moves.
          it.figure.position.y = it.base + Math.sin(time * 1.6 + it.phase) * 0.25;
        }
      }
      if (moving) for (const m of missionSprites) m.sprite.position.y = m.base.y + Math.sin(time * 1.4 + m.phase) * 0.3;
    },
  };
}
