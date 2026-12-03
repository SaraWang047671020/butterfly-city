// Wiring of night-ghosts (task 9): loads the night Data_Files, creates the NightController with its record in the
// browser, and connects it to the App, the City_View and the citizens. Called by main.ts after the game is ready.
// An error in the night files leaves the game running as before (no day and night), like the other story files.
import { loadNightFiles, type Citation, type SceneFile, type SceneSource } from './data/night-loader.ts';
import type { CitizenFile, Lang } from './data/story-loader.ts';
import type { LoadedData } from './data/convert.ts';
import type { GameController } from './game/controller.ts';
import { realRunStates } from './game/core/views.ts';
import { NightController } from './game/night/controller.ts';
import { CONCERN_TYPE, concernState, pickCitizenLine, type CitizenRef } from './game/night/citizens.ts';
import type { MissionTypeId } from './game/night/missions.ts';
import { readNight, writeNight } from './save/night-store.ts';
import type { StoragePort } from './save/store.ts';
import type { App } from './ui/app.ts';
import { mainFocusTarget } from './ui/menu/menu.ts';
import type { CityNightPlace, CityView } from './ui/city/index.ts';
import { figuresOf } from './ui/city/ghosts.ts';
import { formatNumber } from './ui/format/number.ts';
import { SCENE_FIGURE } from './ui/city/ghost-art.ts';
import { createNightUi, type UiLines, type UiScene, type UiSource } from './ui/night/night-ui.ts';
import { cityLabel, fillTemplate, quarterLabel, UI_STRINGS } from './ui/strings.ts';
import type { QuarterKey } from './types/data-files.ts';

type Local = { readonly en: string; readonly 'zh-Hant': string };

export interface NightMount {
  /** The Walk_Mode prompt of a place calls this. */
  openPlace(id: string): void;
  /** Labels of the Walk_Mode prompt (scenes.json): investigate, memorial point. */
  readonly promptLabels: { readonly investigate: string; readonly memorial: string };
  /** A new game forgets the Missions, Investigations and Heritage_Plan. */
  reset(): void;
  isNight(): boolean;
  /** The citizen talk additions (Concern line and request) for a Persona. */
  talk(personaId: string): ReturnType<NonNullable<import('./ui/city/citizens.ts').CityCitizen['talk']>> | undefined;
  /** city-memory: extra night places (the night marker); kept out of the night pressure and the Missions. */
  setExtraPlaces(provider: (() => readonly ExtraPlace[]) | null): void;
  /** Rebuilds the night places (the city memory changed). */
  refreshPlaces(): void;
  /** The NightUi hooks the city memory adds to (City_Archive tab, District_Card entries). */
  readonly ui: Pick<import('./ui/night/night-ui.ts').NightUi, 'addArchiveTab' | 'setExtraPlaces' | 'openArchive'>;
}

/** A night place outside the Scene_Database (city-memory). */
export interface ExtraPlace {
  readonly id: string;
  readonly district: string;
  readonly name: string;
  readonly lat: number;
  readonly lon: number;
  /** The Walk_Mode prompt button. */
  readonly button: string;
  readonly open: (opener: HTMLElement | null) => void;
}

const DECIMALS: Readonly<Record<MissionTypeId, number>> = { fewerAbove: 0, rentBurden: 2, livingCost: 2, metroRiders: 1 };

export async function mountNight(o: {
  readonly doc: Document;
  readonly host: HTMLElement;
  readonly base: string;
  /** Fetches a text file (main.ts passes the browser fetch). */
  readonly fetchText: (url: string) => Promise<string>;
  readonly lang: Lang;
  readonly data: LoadedData;
  readonly ctl: GameController;
  readonly app: App;
  readonly city: CityView;
  readonly citizens: CitizenFile | null;
  readonly port: StoragePort | null;
  readonly districtName: (code: string) => string;
  /** Called when the phase changes (the life story waits for the day). */
  readonly onPhase?: () => void;
}): Promise<NightMount | null> {
  const loaded = await loadNightFiles(o.fetchText, o.base, new Set(o.data.districts.map((d) => d.code)));
  if (!loaded.ok) {
    console.warn(`night: ${loaded.error}`);
    return null;
  }
  const { config, texts, table, scenes, lines } = loaded.value;
  const pick = (t: Local | undefined): string => (t === undefined ? '' : t[o.lang]);
  const ctl = o.ctl;
  const params = ctl.storySession()?.params;
  const size = params?.['ghost.size'];
  const ghostSize = size !== undefined && size.kind === 'scalar' ? size.value : 1000;
  const districts = o.data.districts.map((d) => ({ code: d.code, city: d.city as string }));
  // The game view is rebuilt on every ctl.view() call, so the night keeps the one each publish hands over.
  let gameView = ctl.view();
  let figures = new Map<string, number>();
  const readFigures = () => {
    figures = new Map(gameView.map.districts.map((d) => [d.code, figuresOf(d.ghostDiffPersons).ghosts]));
  };
  readFigures();
  ctl.subscribe((v) => {
    gameView = v;
    readFigures();
  });
  const modelOf = (code: string): number => figures.get(code) ?? 0;
  const night = new NightController({
    config: config,
    table: table,
    scenes: scenes,
    districts,
    session: () => ctl.storySession(),
    realStates: () => {
      const s = ctl.storySession();
      return s === null ? null : realRunStates(s as never);
    },
    ghostSize,
    store: { read: () => readNight(o.port), write: (r) => writeNight(o.port, r) },
    subscribeGame: (fn) => ctl.subscribe(fn),
    modelGhosts: modelOf,
  });

  // ---- texts, localised ---------------------------------------------------------------------------------------
  const sceneFile: SceneFile = scenes;
  const hidden = sceneFile.labels['hiddenTitle'] as Record<string, Local>;
  const sourceText = (src: SceneSource, c: Citation): UiSource => ({
    text: `${src.hideTitle === undefined ? src.title : `${src.publisher}，${pick(hidden[src.hideTitle])}`}${src.hideTitle === undefined ? `（${src.publisher}）` : ''}${c.page === undefined ? '' : ` ${c.page}`}`,
    url: src.url,
  });
  const cite = (cs: readonly Citation[]): UiSource[] => cs.flatMap((c) => (sceneFile.sources[c.source] === undefined ? [] : [sourceText(sceneFile.sources[c.source]!, c)]));
  const sceneLabels: Record<string, string> = {};
  for (const [k, v] of Object.entries(sceneFile.labels)) if (typeof v === 'object' && v !== null && 'en' in v) sceneLabels[k] = pick(v as Local);
  const uiScenes: UiScene[] = sceneFile.scenes.map((s) => {
    const steps = 'steps' in s ? s.steps : [];
    return {
      id: s.id,
      kind: s.kind,
      name: pick(s.name),
      district: s.district,
      city: s.city,
      figure: s.kind === 'C' ? (s.figure ? 'memory' : null) : s.kind === 'memorial' ? null : (SCENE_FIGURE[s.id] ?? 'model'),
      from: s.kind === 'memorial' && s.from !== undefined ? (s.from as QuarterKey) : null,
      approximate: s.kind === 'memorial' && s.approximateRef !== undefined ? pick(s.approximateRef) : null,
      legend: s.kind === 'A' ? pick(s.legend) : null,
      today: s.kind === 'A' ? pick(s.today) : null,
      flag: s.kind === 'A' && s.flag,
      question: s.kind === 'B' ? pick(s.question) : null,
      endings: s.kind === 'B' ? { inPlan: pick(s.endings.inPlan), notInPlan: pick(s.endings.notInPlan) } : null,
      heritage: s.kind === 'B' || s.kind === 'C' ? pick(s.heritage) : null,
      nightSign: s.kind === 'C' ? pick(s.nightSign) : null,
      sentence: s.kind === 'memorial' ? pick(s.sentence) : null,
      sources: 'sources' in s ? cite(s.sources) : [],
      steps: steps.map((st) => {
        const holder = sceneFile.sources[st.sources[0]?.source ?? '']?.publisher ?? '';
        return {
          place: st.place,
          fact: pick(st.fact),
          items: (st.items ?? []).map((it) => ({ title: pick(it.title), image: it.show === 'image', note: it.note, holder })),
          sources: cite(st.sources),
        };
      }),
      ghostName: s.kind === 'B' ? pick(s.ghost.name) : s.kind === 'A' && s.ghost.name !== undefined ? pick(s.ghost.name) : null,
    };
  });
  const lineSets: Record<string, UiLines> = {};
  for (const [id, set] of Object.entries(lines.sets)) {
    lineSets[id] = Object.fromEntries(Object.entries(set).map(([m, ls]) => [m, (ls ?? []).map((l) => pick(l))]));
  }
  const T = texts;
  const C = o.citizens;
  const citizenInfo = Object.fromEntries(
    (C?.personas ?? []).map((p) => [p.id, { name: p.name, concern: p.concern, district: p.homeCode, city: districts.find((d) => d.code === p.homeCode)?.city ?? '' }]),
  );
  const toolNames = UI_STRINGS.policy.tools as Readonly<Record<string, string>>;

  const ui = createNightUi(o.doc, {
    night,
    scenes: uiScenes,
    texts: {
      scene: sceneLabels,
      missions: {
        titles: Object.fromEntries(Object.entries(T.titles).map(([k, v]) => [k, pick(v)])),
        values: Object.fromEntries(Object.entries(T.values).map(([k, v]) => [k, { better: pick(v.better), worse: pick(v.worse) }])),
        same: pick(T.same),
        labels: Object.fromEntries(Object.entries(T.labels).map(([k, v]) => [k, pick(v as Local)])),
      },
      lines: lineSets,
      requests: C === null ? {} : (C.requests as Record<string, { ask: string; met: string; notMet: string }>),
      citizens: citizenInfo,
      toolName: (id) => toolNames[id] ?? id,
    },
    districtName: o.districtName,
    game: {
      busy: () => gameView.turnBar.busy,
      blocked: () => ctl.storySession() === null || gameView.dialog !== null || gameView.brief !== null,
      nextQuarter: () => ctl.actions.nextQuarter(),
    },
    walkToPlace: (id) => o.city.walkToPlace(id),
    announce: (text) => {
      const live = o.doc.getElementById('city-live');
      if (live !== null) live.textContent = text;
    },
    fallbackFocus: () => mainFocusTarget(o.doc),
    reducedMotion: () => o.doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false,
  });
  o.app.addTurnBlock(ui.turnBlock);
  o.doc.querySelector('.ui-game')?.appendChild(ui.narrowBlock);
  o.app.menuSection('settings').append(ui.settings);
  for (const r of ui.roots) o.host.appendChild(r);
  o.app.setBriefNight({ build: (q) => ui.briefResults(q), title: (q) => ui.briefTitle(q) });
  const refreshCard = o.app.setDistrictCardSection((code, host) => ui.renderCard(code, host));
  o.app.addHeaderButton(UI_STRINGS.night.archiveTitle, (b) => ui.openArchive(b));

  // ---- the City_View and the phase ------------------------------------------------------------------------------
  const reduced = () => o.doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false;
  let placesFor: string | null = null;
  let extraPlaces: (() => readonly ExtraPlace[]) | null = null;
  const placesOf = (q: QuarterKey | null): CityNightPlace[] => [
    ...ui.visibleScenes(q).map((s) => {
      const r = sceneFile.scenes.find((x) => x.id === s.id)!;
      return { id: s.id, kind: s.kind, name: s.name, lat: r.lat, lon: r.lon, figure: s.figure };
    }),
    ...(extraPlaces?.() ?? []).map((x) => ({ id: x.id, kind: 'B' as const, name: x.name, lat: x.lat, lon: x.lon, figure: 'record' as const, button: x.button })),
  ];
  let phase: 'day' | 'night' | null = null;
  const sync = (): void => {
    const v = night.view();
    const q = v.quarter;
    const key = q ?? '';
    if (key !== placesFor) {
      placesFor = key;
      o.city.setNightPlaces(placesOf(q));
    }
    if (v.phase !== phase) {
      o.city.setPhase(v.phase, phase === null || reduced());
      phase = v.phase;
      o.onPhase?.();
    }
    o.app.setNight(v.phase === 'night');
    o.city.setNightState({ missionGhosts: v.missionGhosts, swallowed: v.districts.filter((d) => d.swallowed).map((d) => d.district), heritage: v.heritage });
    refreshCard();
  };
  // A newly computed quarter starts its night (Requirement 2.3): the Quarter_Brief of a computation opens it. Loading a
  // stored game or starting a new one shows no brief, so it never starts a night by itself.
  let briefFor: string | null = gameView.brief?.quarter ?? null;
  ctl.subscribe(() => {
    const b = gameView.brief;
    if (b !== null && b.quarter !== briefFor) night.startNight(b.quarter);
    briefFor = b?.quarter ?? briefFor;
    ui.update();
    sync();
  });
  night.subscribe(() => sync());
  sync();

  // ---- citizens ------------------------------------------------------------------------------------------------
  const refOf = (id: string): CitizenRef | null => {
    const p = C?.personas.find((x) => x.id === id);
    if (p === undefined) return null;
    return { id: p.id, concern: p.concern, homeCode: p.homeCode, city: districts.find((d) => d.code === p.homeCode)?.city ?? '' };
  };
  const L = Object.fromEntries(Object.entries(T.labels).map(([k, v]) => [k, pick(v as Local)]));
  const talk: NightMount['talk'] = (personaId) => {
    const ref = refOf(personaId);
    if (ref === null || C === null) return undefined;
    const name = citizenInfo[personaId]?.name ?? '';
    const w = night.world();
    const q = w.computed[w.computed.length - 1] ?? null;
    const type = CONCERN_TYPE[ref.concern];
    const values = { district: o.districtName(ref.homeCode), city: cityLabel(ref.city) };
    let line: string | null = null;
    if (q !== null) {
      const st = concernState(ref, w, q, C.concernBands);
      if (st !== null) {
        const t = pickCitizenLine(C.talk[ref.concern][st.state], night.seed, ref.id, 'talk', q);
        line = t === null ? null : fillTemplate(t, { ...values, value: formatNumber(Math.abs(st.value), DECIMALS[type]) });
      }
    }
    const m = night.citizenMission(ref);
    const request =
      m === null
        ? null
        : {
            text: fillTemplate(C.requests[ref.concern].ask, { ...values, target: formatNumber(m.target, DECIMALS[m.type]), deadline: quarterLabel(m.deadline) }),
            meta: `${fillTemplate(L['deadline'] ?? '', { deadline: quarterLabel(m.deadline), n: String(quarterIndexOf(m.deadline) - quarterIndexOf(m.accepted) + 1) })} · ${L[m.difficulty] ?? ''}`,
            accept: L['accept'] ?? '',
            decline: L['decline'] ?? '',
            onAccept: () => void night.acceptCitizen(ref),
          };
    return { title: fillTemplate(UI_STRINGS.night.talkTitle, { name }), kicker: UI_STRINGS.night.talkInvented, line, request };
  };
  return {
    openPlace: (id) => {
      const x = extraPlaces?.().find((p) => p.id === id);
      if (x !== undefined) x.open(null);
      else ui.openPlace(id, null);
    },
    setExtraPlaces(provider) {
      extraPlaces = provider;
      placesFor = null;
      sync();
    },
    refreshPlaces() {
      placesFor = null;
      sync();
    },
    ui,
    promptLabels: { investigate: sceneLabels['investigate'] ?? '', memorial: sceneLabels['memorial.kind'] ?? '' },
    reset: () => night.reset(),
    isNight: () => night.view().phase === 'night',
    talk,
  };
}

const quarterIndexOf = (q: string): number => (Number(q.slice(0, 4)) - 2015) * 4 + Number(q.slice(5)) - 1;
