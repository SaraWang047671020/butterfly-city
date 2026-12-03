// Wiring of city-memory (task 7): loads city-memory.json, creates the MemoryController with its record in the browser,
// and connects the screens to the App, the night (City_Archive tab, District_Card, night marker) and the Ending.
// Called by main.ts after the night; an error in the file leaves the game running without the city memory.
import type { LoadedData } from './data/convert.ts';
import { loadMemoryConfig, type MemoryTexts } from './data/memory-loader.ts';
import type { Lang } from './data/story-loader.ts';
import type { GameController } from './game/controller.ts';
import { realRunStates } from './game/core/views.ts';
import { MemoryController, type MemoryView } from './game/memory/controller.ts';
import type { ExtraPlace, NightMount } from './night-main.ts';
import { readMemory, writeMemory } from './save/memory-store.ts';
import type { StoragePort } from './save/store.ts';
import type { App } from './ui/app.ts';
import { createMemoryUi } from './ui/memory/memory-ui.ts';
import { mainFocusTarget } from './ui/menu/menu.ts';
import { toolName } from './ui/panels/policy-text.ts';
import { unitLabel } from './ui/strings.ts';
import type { GameView } from './types/view.ts';

type Local = { readonly en: string; readonly 'zh-Hant': string };

export interface MemoryMount {
  /** A new game forgets what the player did in the city memory. */
  reset(): void;
  /** The Ending sentence. */
  endingLine(): string;
}

/** The CITY CORE tab of the City report (a tab id, not a shown text). */
const CORE_TAB = 'cityCore';

export async function mountMemory(o: {
  readonly doc: Document;
  readonly host: HTMLElement;
  readonly base: string;
  readonly fetchText: (url: string) => Promise<string>;
  readonly lang: Lang;
  readonly data: LoadedData;
  readonly ctl: GameController;
  readonly app: App;
  readonly night: NightMount | null;
  readonly port: StoragePort | null;
  readonly districtName: (code: string) => string;
}): Promise<MemoryMount | null> {
  const loaded = await loadMemoryConfig(o.fetchText, o.base);
  if (!loaded.ok) {
    console.warn(`city memory: ${loaded.error}`);
    return null;
  }
  const config = loaded.value;
  const texts = config.texts;
  if (texts === null) return null;
  const ctl = o.ctl;
  const size = ctl.storySession()?.params['ghost.size'];
  const ghostSize = size !== undefined && size.kind === 'scalar' ? size.value : 1000;
  const districts = o.data.districts.map((d) => ({ code: d.code, city: d.city as string }));
  const cityOf = new Map(districts.map((d) => [d.code, d.city]));
  const centroid = new Map(o.data.districts.map((d) => [d.code, d.centroid]));

  const memory = new MemoryController({
    config,
    districts,
    session: () => ctl.storySession(),
    realStates: () => {
      const s = ctl.storySession();
      return s === null ? null : realRunStates(s as never);
    },
    ghostSize,
    store: { read: () => readMemory(o.port), write: (r) => writeMemory(o.port, r) },
    subscribeGame: (fn) => ctl.subscribe(fn),
  });

  // The game view and the memory view are rebuilt on every view() call, so both keep the one each publish hands over.
  let gameView: GameView = ctl.view();
  ctl.subscribe((v) => {
    gameView = v;
  });
  let view: MemoryView = memory.view();

  const at = (key: string): unknown => key.split('.').reduce<unknown>((n, k) => (n !== null && typeof n === 'object' ? (n as Record<string, unknown>)[k] : undefined), texts as MemoryTexts);
  const pick = (x: unknown): string => (x !== null && typeof x === 'object' && 'en' in x ? (x as Local)[o.lang] : '');
  const fieldUnit = (tool: string, field: string): string => {
    for (const dm of gameView.policyPanel.domains) {
      for (const t of dm.tools) {
        if (t.kind !== 'active' || t.id !== tool) continue;
        const f = t.fields.find((x) => x.field === field);
        if (f !== undefined) return unitLabel(f.unit);
      }
    }
    return '';
  };

  const ui = createMemoryUi(o.doc, {
    view: () => view,
    text: (key) => pick(at(key)),
    list: (key) => {
      const x = at(key);
      return Array.isArray(x) ? x.map(pick) : [];
    },
    names: config.names.approved ? config.names.list.map((n) => n[o.lang]) : [],
    seed: () => memory.seed,
    districtName: o.districtName,
    cityOf: (code) => cityOf.get(code) ?? '',
    toolName,
    fieldUnit,
    openAnomaly: (d) => memory.openAnomaly(d),
    findStep: (n) => memory.findStep(n),
    choose: (opt) => memory.choose(opt),
    openPolicy: (tool, opener) => o.app.openPolicy(tool, opener),
    openReport: (opener) => o.app.openReport(CORE_TAB, opener),
    fallbackFocus: () => mainFocusTarget(o.doc),
  });
  for (const r of ui.roots) o.host.appendChild(r);

  o.app.setBriefLead((q) => ui.briefLead(q));
  o.app.addReportTab(CORE_TAB, pick(at('core.tabTitle')), (host) => ui.renderCoreTab(host));

  // The night: the City memory tab of the City_Archive, and the night marker (District_Card and the city).
  const markerName = pick(at('marker.name'));
  let markers = '';
  const extraPlaces = (): ExtraPlace[] =>
    ui.markerDistricts().flatMap((code) => {
      const c = centroid.get(code);
      if (c === undefined) return [];
      return [{ id: `memory-${code}`, district: code, name: markerName, lat: c[1], lon: c[0], button: pick(at('ui.openRecord')), open: (opener: HTMLElement | null) => ui.openMarker(code, opener) }];
    });
  if (o.night !== null) {
    const night = o.night;
    night.ui.addArchiveTab(pick(at('records.tabTitle')), () => ui.archivePanel());
    night.ui.setExtraPlaces((code) =>
      ui.markerDistricts().includes(code) ? [{ label: pick(at('marker.cardEntry')).replace('{district}', o.districtName(code)), open: (b: HTMLElement) => ui.openMarker(code, b) }] : [],
    );
    night.setExtraPlaces(extraPlaces);
    markers = ui.markerDistricts().join();
  }
  memory.subscribe((v) => {
    view = v;
    const now = ui.markerDistricts().join();
    if (o.night !== null && now !== markers) {
      markers = now;
      o.night.refreshPlaces();
    }
  });

  return {
    reset: () => memory.reset(),
    endingLine: () => ui.endingLine(),
  };
}
