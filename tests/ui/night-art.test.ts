// night-ghosts task 9: the drawn ghosts (approved Design_Proposal section 5). Every Kind A and B place of the
// Scene_Database has a drawing; every drawing is a well-formed SVG whose ids carry the given prefix.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FIGURE_SIZE, figureSvg, SCENE_FIGURE, type FigureId } from '../../src/ui/city/ghost-art.ts';

const ROOT = resolve(import.meta.dirname, '..', '..');
const scenes = (JSON.parse(readFileSync(resolve(ROOT, 'data/config/scenes.json'), 'utf8')) as { scenes: { id: string; kind: string }[] }).scenes;

describe('night figures (task 9.1)', () => {
  it('every Kind A and B place has its own drawing; Kind C and memorials have none of their own', () => {
    const ab = scenes.filter((s) => s.kind === 'A' || s.kind === 'B').map((s) => s.id).sort();
    expect(Object.keys(SCENE_FIGURE).sort()).toEqual(ab);
    expect(new Set(Object.values(SCENE_FIGURE)).size).toBe(ab.length);
  });

  it('each drawing is a balanced SVG with its viewBox size and prefixed ids only', () => {
    for (const id of Object.keys(FIGURE_SIZE) as FigureId[]) {
      const svg = figureSvg(id, 'p1-');
      const [w, h] = FIGURE_SIZE[id];
      expect(svg.startsWith(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"`)).toBe(true);
      expect(svg.endsWith('</svg>')).toBe(true);
      for (const m of svg.matchAll(/ id="([^"]+)"/g)) expect(m[1]!.startsWith('p1-')).toBe(true);
      for (const m of svg.matchAll(/url\(#([^)]+)\)/g)) expect(svg).toContain(` id="${m[1]}"`);
      const opens = (svg.match(/<(g|defs|filter|radialGradient|linearGradient|svg)[\s>]/g) ?? []).length;
      const closes = (svg.match(/<\/(g|defs|filter|radialGradient|linearGradient|svg)>/g) ?? []).length;
      expect([id, opens]).toEqual([id, closes]);
    }
  });
});
