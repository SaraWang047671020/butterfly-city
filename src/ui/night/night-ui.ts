// The day and the night on screen (night-ghosts task 9, approved Design_Proposal 2026-11-30): the Day_Timer and the
// open Missions in the Turn_Bar block, Start the day, Today's requests, the Mission results of the Quarter_Brief, the
// night places of the District_Card, the place dialogs (Kind A encounter, Kind B and C Investigations, Memorial_Point),
// the City_Archive and the Day_Timer settings. It reads the NightController and never changes the game: Next quarter
// is the only game action, called when the timer runs out (Requirement 3.1).
// Texts: the approved interface texts (UI_STRINGS.night) and the approved data texts, given localised by the caller.
import type { Mission, MissionStatus, MissionTypeId } from '../../game/night/missions.ts';
import type { NightView } from '../../game/night/controller.ts';
import { announceAt, clock, extend, LENGTHS, newDay, pause, resume, tick, type DayTimer } from '../../game/night/timer.ts';
import { PENALTY_PER_GROUP } from '../../game/night/timer.ts';
import { pickCitizenLine } from '../../game/night/citizens.ts';
import type { QuarterKey } from '../../types/data-files.ts';
import { createDialogManager } from '../a11y/dialog.ts';
import { formatNumber } from '../format/number.ts';
import { cityLabel, fillTemplate, LOCALE, quarterLabel, UI_STRINGS } from '../strings.ts';
import { figureElement, type FigureId } from '../city/ghost-art.ts';
import '../../styles/night.css';

const N = UI_STRINGS.night;
const ZH = LOCALE === 'zh-Hant';
/** A spoken line in the quotation marks of the language. */
const quote = (t: string): string => (ZH ? `「${t}」` : `“${t}”`);
const LIST_SEP = ZH ? '、' : ', ';
const WHO_SEP = ZH ? '：' : ': ';

/** A source as shown: its title (or the note of a hidden headline) and publisher, with its link. */
export interface UiSource {
  readonly text: string;
  readonly url: string;
}
export interface UiStep {
  readonly place: string;
  readonly fact: string;
  readonly items: readonly { readonly title: string; readonly image: boolean; readonly note: string; readonly holder: string }[];
  readonly sources: readonly UiSource[];
}
/** A place of the Scene_Database in the language of the App. */
export interface UiScene {
  readonly id: string;
  readonly kind: 'A' | 'B' | 'C' | 'memorial';
  readonly name: string;
  readonly district: string;
  readonly city: string;
  readonly figure: FigureId | null;
  /** First quarter shown (Memorial_Points of the game period); null: from the start. */
  readonly from: QuarterKey | null;
  readonly approximate: string | null;
  readonly legend: string | null;
  readonly today: string | null;
  readonly flag: boolean;
  readonly question: string | null;
  readonly endings: { readonly inPlan: string; readonly notInPlan: string } | null;
  readonly heritage: string | null;
  readonly nightSign: string | null;
  readonly sentence: string | null;
  readonly sources: readonly UiSource[];
  readonly steps: readonly UiStep[];
  readonly ghostName: string | null;
}
export type UiLines = Readonly<Partial<Record<'meet' | 'idle' | 'ask' | 'met' | 'notMet', readonly string[]>>>;

/** Approved texts of the data files, localised. */
export interface UiNightTexts {
  readonly scene: Readonly<Record<string, string>>;
  readonly missions: {
    readonly titles: Readonly<Record<string, string>>;
    readonly values: Readonly<Record<string, { readonly better: string; readonly worse: string }>>;
    readonly same: string;
    readonly labels: Readonly<Record<string, string>>;
  };
  /** Ghost_Lines by set id (`model` and the Kind A and B places). */
  readonly lines: Readonly<Record<string, UiLines>>;
  /** Citizen requests by Concern. */
  readonly requests: Readonly<Record<string, { readonly ask: string; readonly met: string; readonly notMet: string }>>;
  /** Citizen names and Concerns. */
  readonly citizens: Readonly<Record<string, { readonly name: string; readonly concern: string; readonly district: string; readonly city: string }>>;
  /** Tool names for "Policies that move this result here". */
  readonly toolName: (id: string) => string;
}

/** What the screens need from the NightController (src/game/night/controller.ts). */
export interface NightPort {
  view(): NightView;
  accept(id: string): { readonly ok: boolean };
  decline(): { readonly ok: boolean };
  startDay(): DayTimer;
  findStep(scene: string, step: number): { readonly ok: boolean };
  addToHeritage(scene: string): { readonly ok: boolean };
  markSeen(scene: string): void;
  setTimer(t: { readonly length: number; readonly off: boolean }): { readonly ok: boolean };
  subscribe(listener: (view: NightView) => void): () => void;
  /** All accepted Missions with their status (open and closed). */
  readonly seed: number;
}

export interface NightUiDeps {
  readonly night: NightPort;
  readonly scenes: readonly UiScene[];
  readonly texts: UiNightTexts;
  readonly districtName: (code: string) => string;
  /** The game: the Planning_Quarter, whether a computation or a dialog is running, and Next quarter. */
  readonly game: {
    readonly busy: () => boolean;
    readonly blocked: () => boolean;
    readonly nextQuarter: () => void;
  };
  readonly walkToPlace: (id: string) => void;
  readonly announce: (text: string) => void;
  readonly fallbackFocus: () => HTMLElement | null;
  /** Reduced motion: no animation of the timer bar (Requirement 3.3). */
  readonly reducedMotion: () => boolean;
}

export interface NightUi {
  /** The block inside the Turn_Bar: phase, Day_Timer, open Missions, Start the day. */
  readonly turnBlock: HTMLElement;
  /** The narrow-screen block (phase, time left, pause, Start the day): on a phone the Turn_Bar is in the menu. */
  readonly narrowBlock: HTMLElement;
  /** The Day_Timer settings (menu, Save and settings). */
  readonly settings: HTMLElement;
  /** Dialogs to mount in the document. */
  readonly roots: readonly HTMLElement[];
  /** The Mission results part of the brief, and its title. */
  briefResults(quarter: QuarterKey): HTMLElement | null;
  briefTitle(quarter: QuarterKey): string | null;
  /** The night places section of the District_Card. */
  renderCard(code: string, host: HTMLElement): void;
  openPlace(id: string, opener: HTMLElement | null): void;
  openArchive(opener: HTMLElement | null): void;
  /** city-memory: an extra tab of the City_Archive, built when shown. */
  addArchiveTab(name: string, render: () => readonly HTMLElement[]): void;
  /** city-memory: extra night places of a district (the night marker), listed in the District_Card. */
  setExtraPlaces(provider: ((code: string) => readonly { readonly label: string; readonly open: (opener: HTMLElement) => void }[]) | null): void;
  /** The day after a night (Start the day). */
  startDay(): void;
  /** Called after every game or night publish. */
  update(): void;
  /** The places shown now (Memorial_Points of a later quarter are not). */
  visibleScenes(quarter: QuarterKey | null): readonly UiScene[];
  dispose(): void;
}

const el = <K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] => {
  const e = doc.createElement(tag);
  if (cls !== '') e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
const button = (doc: Document, cls: string, text: string, on: (b: HTMLButtonElement) => void): HTMLButtonElement => {
  const b = el(doc, 'button', cls, text);
  b.type = 'button';
  b.addEventListener('click', () => on(b));
  return b;
};
const qi = (q: string): number => (Number(q.slice(0, 4)) - 2015) * 4 + Number(q.slice(5)) - 1;
const DECIMALS: Readonly<Record<MissionTypeId, number>> = { fewerAbove: 0, rentBurden: 2, livingCost: 2, metroRiders: 1 };

export function createNightUi(doc: Document, d: NightUiDeps): NightUi {
  const T = d.texts;
  const M = T.missions;
  const L = M.labels;
  const S = T.scene;
  const sceneById = new Map(d.scenes.map((s) => [s.id, s]));

  // ---- Mission words ----------------------------------------------------------------------------------------
  const areaName = (area: string) => (area === 'Taipei' || area === 'New Taipei' ? cityLabel(area) : d.districtName(area));
  const num = (type: MissionTypeId, v: number) => formatNumber(v, DECIMALS[type]);
  const title = (m: Mission) => fillTemplate(M.titles[m.type] ?? m.type, { area: areaName(m.area), target: num(m.type, m.target) });
  const valueText = (type: MissionTypeId, v: number | null): string => {
    if (v === null) return M.same;
    const shown = Number(num(type, Math.abs(v)).replace(/,/g, ''));
    if (shown === 0) return M.same;
    const forms = M.values[type];
    return fillTemplate(v > 0 ? (forms?.better ?? '') : (forms?.worse ?? ''), { value: num(type, Math.abs(v)) });
  };
  const deadlineText = (m: Mission) => fillTemplate(L['deadline'] ?? '', { deadline: quarterLabel(m.deadline), n: String(qi(m.deadline) - qi(m.accepted) + 1) });
  const statusText = (m: Mission, s: MissionStatus): string => {
    if (s.state === 'open') return fillTemplate(L['open'] ?? '', { now: valueText(m.type, s.value), n: String(s.quartersLeft) });
    if (s.state === 'met') return fillTemplate(L['met'] ?? '', { quarter: quarterLabel(s.quarter), now: valueText(m.type, s.value) });
    return fillTemplate(L['notMet'] ?? '', { deadline: quarterLabel(m.deadline), now: valueText(m.type, s.value), target: num(m.type, m.target) });
  };
  const giverText = (m: Mission): string => {
    const g = m.giver;
    if (g.kind === 'model') return fillTemplate(N.giverModel, { district: d.districtName(g.district) });
    if (g.kind === 'citizen') return T.citizens[g.persona]?.name ?? '';
    const sc = sceneById.get(g.scene);
    return sc === undefined ? '' : sc.ghostName === null ? sc.name : fillTemplate(N.giverScene, { place: sc.name, ghost: sc.ghostName });
  };
  const giverFigure = (m: Mission): FigureId | null =>
    m.giver.kind === 'model' ? 'model' : m.giver.kind === 'citizen' ? null : (sceneById.get(m.giver.scene)?.figure ?? null);
  /** A line of the giver for a moment, seeded (the same game repeats it), with the game-state values filled. */
  const giverLine = (m: Mission, moment: 'ask' | 'met' | 'notMet', values: Record<string, string>): string | null => {
    const g = m.giver;
    const fill = { mission: title(m), deadline: quarterLabel(m.deadline), district: areaName(m.area), city: areaName(m.area), target: num(m.type, m.target), ...values };
    if (g.kind === 'citizen') {
      const c = T.citizens[g.persona];
      const r = c === undefined ? undefined : T.requests[c.concern];
      return r === undefined ? null : fillTemplate(r[moment], { ...fill, district: c === undefined ? '' : d.districtName(c.district), city: c === undefined ? '' : cityLabel(c.city) });
    }
    const set = g.kind === 'model' ? T.lines['model'] : T.lines[g.scene];
    const line = pickCitizenLine(set?.[moment] ?? [], d.night.seed, g.kind === 'model' ? `model:${g.district}` : g.scene, moment, m.accepted);
    return line === null ? null : fillTemplate(line, fill);
  };
  const invented = () => el(doc, 'span', 'night-pill night-pill--invented', S['invented'] ?? '');
  const say = (text: string, who: string | null): HTMLElement => {
    const p = el(doc, 'p', 'night-say');
    p.append(invented(), doc.createTextNode(who === null ? text : `${who}${WHO_SEP}${text}`));
    return p;
  };

  // ---- Day_Timer ----------------------------------------------------------------------------------------------
  let view = d.night.view();
  let timer: DayTimer = newDay(view.timer.length, 0, view.timer.off);
  let shorter = 0;
  const turnBlock = el(doc, 'div', 'night-turn');
  const phase = el(doc, 'span', 'night-phase');
  const timerRow = el(doc, 'div', 'night-timer');
  timerRow.setAttribute('role', 'timer');
  timerRow.setAttribute('aria-label', N.timerLabel);
  const timerText = el(doc, 'span', 'night-timer__text');
  const bar = el(doc, 'span', 'night-timer__bar');
  const fill = el(doc, 'span', 'night-timer__fill');
  bar.append(fill);
  bar.setAttribute('aria-hidden', 'true');
  const pauseButton = button(doc, 'dialog__button night-timer__pause', N.timerPause, () => {
    timer = timer.running ? pause(timer) : resume(timer);
    renderTimer();
  });
  const moreButton = button(doc, 'dialog__button night-timer__more', N.timerMore, () => {
    timer = extend(timer);
    renderTimer();
  });
  timerRow.append(timerText, bar, pauseButton, moreButton);
  const noTimer = el(doc, 'span', 'night-timer__none', N.noTimer);
  const startDayButton = button(doc, 'turn-bar__button night-start-day', N.startDay, () => startDay());
  const openList = el(doc, 'div', 'night-open');
  const head = el(doc, 'div', 'night-turn__head');
  head.append(phase, noTimer, startDayButton);
  turnBlock.append(head, timerRow, openList);

  // Narrow screens (approved 360 px frame): phase, time left, pause, open Missions count and Start the day.
  const narrowBlock = el(doc, 'div', 'night-narrow');
  const nPhase = el(doc, 'span', 'night-phase');
  const nTime = el(doc, 'span', 'night-timer__text');
  nTime.setAttribute('role', 'timer');
  nTime.setAttribute('aria-label', N.timerLabel);
  const nPause = button(doc, 'dialog__button night-narrow__pause', '⏸', () => pauseButton.click());
  nPause.setAttribute('aria-label', N.timerPause);
  const nOpen = el(doc, 'span', 'night-narrow__open');
  const nStart = button(doc, 'dialog__button dialog__button--primary', N.startDay, () => startDay());
  narrowBlock.append(nPhase, nTime, nPause, nOpen, nStart);
  const renderTimer = (): void => {
    const day = view.phase === 'day';
    timerRow.hidden = !day || timer.off;
    setTextIf(timerText, fillTemplate(N.timerLeft, { time: clock(timer.left) }));
    fill.style.width = `${timer.length > 0 ? Math.round((timer.left / timer.length) * 100) : 0}%`;
    fill.classList.toggle('is-still', d.reducedMotion());
    pauseButton.textContent = timer.running ? N.timerPause : N.timerResume;
    pauseButton.setAttribute('aria-pressed', String(!timer.running));
    nPhase.textContent = day ? N.phaseDay : N.phaseNight;
    nPhase.className = `night-phase ${day ? 'is-day' : 'is-night'}`;
    nTime.hidden = !day || timer.off;
    nPause.hidden = !day || timer.off;
    setTextIf(nTime, timerText.textContent ?? '');
    nPause.textContent = timer.running ? '⏸' : '▶';
    nPause.setAttribute('aria-label', timer.running ? N.timerPause : N.timerResume);
    nStart.hidden = day;
    nOpen.textContent = view.open.length > 0 ? `${L['openTitle'] ?? ''}${WHO_SEP}${view.open.length}` : '';
  };
  const setTextIf = (e: HTMLElement, t: string) => {
    if (e.textContent !== t) e.textContent = t;
  };
  let lastTick = Date.now();
  const interval = (doc.defaultView ?? window).setInterval(() => {
    const now = Date.now();
    const seconds = (now - lastTick) / 1000;
    lastTick = now;
    if (view.phase !== 'day' || timer.off || doc.hidden || d.game.busy() || d.game.blocked() || anyDialogOpen()) return;
    const before = timer.left;
    const r = tick(timer, seconds);
    timer = r.timer;
    const at = announceAt(before, timer.left);
    if (at === 60) d.announce(N.timerAnnounce60);
    if (at === 30) d.announce(N.timerAnnounce30);
    renderTimer();
    if (r.expired) {
      d.announce(N.timerEnd);
      d.game.nextQuarter();
    }
  }, 1000);
  const anyDialogOpen = (): boolean => Array.from(doc.querySelectorAll('dialog')).some((x) => x.open);

  const renderOpen = (): void => {
    const items: HTMLElement[] = [];
    if (view.open.length > 0) items.push(el(doc, 'p', 'night-open__head', L['openTitle'] ?? ''));
    for (const { mission: m, status } of view.open) {
      const row = el(doc, 'p', 'night-open__row');
      row.append(
        el(doc, 'span', `night-pill night-pill--${m.difficulty}`, L[m.difficulty] ?? m.difficulty),
        el(doc, 'b', 'night-open__title', title(m)),
        el(doc, 'span', 'night-open__now', statusText(m, status)),
      );
      items.push(row);
    }
    openList.replaceChildren(...items);
    openList.hidden = items.length === 0;
  };

  const startDay = (): void => {
    // Set before the NightController publishes: the new day's offer opens during that publish.
    shorter = view.timer.off ? 0 : view.failed.length;
    offeredFor = null;
    timer = d.night.startDay();
    renderAll();
  };

  // ---- Today's requests -----------------------------------------------------------------------------------------
  const offerDialog = createDialogManager(doc, d.fallbackFocus, UI_STRINGS.dialogs.close);
  offerDialog.root.classList.add('night-dialog');
  let offeredFor: string | null = null;
  const openOffer = (): void => {
    const offer = view.offer;
    if (offer.length === 0) return;
    const body = el(doc, 'div', 'night-offer');
    if (shorter > 0) body.append(el(doc, 'p', 'night-note night-note--warn', fillTemplate(N.timerShorter, { n: String(shorter), s: String(shorter * PENALTY_PER_GROUP) })));
    const list = el(doc, 'fieldset', 'night-offer__list');
    const legend = el(doc, 'legend', 'ui-visually-hidden', L['offerTitle'] ?? '');
    list.append(legend);
    let chosen = offer[0]!.id;
    offer.forEach((m, i) => {
      const label = el(doc, 'label', 'night-offer__card');
      const radio = el(doc, 'input', 'night-offer__radio');
      radio.type = 'radio';
      radio.name = 'night-offer';
      radio.value = m.id;
      radio.checked = i === 0;
      radio.addEventListener('change', () => {
        chosen = m.id;
      });
      const fig = giverFigure(m);
      const face = el(doc, 'span', 'night-offer__face');
      if (fig !== null) face.append(figureElement(doc, fig, 46));
      const words = el(doc, 'span', 'night-offer__words');
      const who = el(doc, 'span', 'night-offer__who', giverText(m));
      who.append(invented());
      const line = giverLine(m, 'ask', {});
      words.append(who);
      if (line !== null) words.append(el(doc, 'span', 'night-offer__line', quote(line)));
      words.append(
        el(doc, 'span', 'night-offer__title', title(m)),
        el(doc, 'span', 'night-offer__meta', `${deadlineText(m)} · ${fillTemplate(L['tools'] ?? '', { tools: m.tools.map((t) => T.toolName(t)).join(LIST_SEP) })}`),
      );
      label.append(radio, face, words, el(doc, 'span', `night-pill night-pill--${m.difficulty}`, L[m.difficulty] ?? ''));
      list.append(label);
    });
    body.append(
      list,
      el(doc, 'p', 'night-note', N.offerBudget),
      el(doc, 'p', 'night-small', L['targetNote'] ?? ''),
      el(doc, 'p', 'night-small', fillTemplate(L['ghostsNote'] ?? '', { n: '3' })),
    );
    const decline = button(doc, 'dialog__button', L['decline'] ?? '', () => {
      offerDialog.close();
      d.night.decline();
    });
    const accept = button(doc, 'dialog__button dialog__button--primary', L['accept'] ?? '', () => {
      offerDialog.close();
      d.night.accept(chosen);
    });
    offerDialog.open({
      kicker: `${quarterLabel(offer[0]!.accepted)} · ${N.phaseDay}`,
      title: L['offerTitle'] ?? '',
      body,
      actions: [decline, accept],
      opener: null,
      onCancel: () => offerDialog.close(),
      size: 'lg',
    });
  };

  // ---- Brief: Mission results ---------------------------------------------------------------------------------
  const briefResults = (q: QuarterKey): HTMLElement | null => {
    const v = d.night.view();
    const all = [...v.open, ...v.closed];
    const met = all.filter((x) => x.status.state === 'met' && x.status.quarter === q);
    const failed = all.filter((x) => x.status.state === 'notMet' && x.status.quarter === q);
    if (met.length === 0 && failed.length === 0) return null;
    const box = el(doc, 'section', 'night-results');
    box.append(el(doc, 'h3', 'night-results__title', N.results));
    for (const x of [...met, ...failed]) {
      const s = x.status;
      box.append(el(doc, 'p', `night-results__line night-results__line--${s.state}`, statusText(x.mission, s)));
      const now = s.state === 'open' ? '' : valueText(x.mission.type, s.value);
      const line = giverLine(x.mission, s.state === 'met' ? 'met' : 'notMet', { quarter: quarterLabel(q), now, value: now });
      if (line !== null) box.append(say(line, giverText(x.mission)));
    }
    for (const x of failed) {
      const m = x.mission;
      box.append(el(doc, 'p', 'night-small', fillTemplate(N.ghostsTonight, { area: areaName(m.area), n: '3', s: String(PENALTY_PER_GROUP) })));
    }
    return box;
  };
  const briefTitle = (q: QuarterKey): string | null => fillTemplate(N.nightTitle, { quarter: quarterLabel(q) });

  // ---- Places ---------------------------------------------------------------------------------------------------
  const nowQuarter = (): QuarterKey | null => view.quarter;
  const visibleScenes = (q: QuarterKey | null): UiScene[] => d.scenes.filter((s) => s.from === null || (q !== null && qi(s.from) <= qi(q)));
  const kindName = (k: UiScene['kind']) => (k === 'A' ? N.kindA : k === 'B' ? N.kindB : k === 'C' ? N.kindC : (S['memorial.kind'] ?? ''));

  const extraTabs: { readonly name: string; readonly render: () => readonly HTMLElement[] }[] = [];
  let extraPlaces: ((code: string) => readonly { readonly label: string; readonly open: (opener: HTMLElement) => void }[]) | null = null;
  const renderCard = (code: string, host: HTMLElement): void => {
    const items: HTMLElement[] = [];
    const nightNow = view.phase === 'night';
    const dn = view.districts.find((x) => x.district === code);
    if (nightNow && dn !== undefined && (dn.missionGhosts > 0 || dn.swallowed)) {
      items.push(
        el(
          doc,
          'p',
          'night-card__state',
          fillTemplate(dn.swallowed ? N.cardSwallowed : N.cardCounts, { model: String(dn.modelGhosts), mission: String(dn.missionGhosts) }),
        ),
      );
    }
    const places = visibleScenes(nowQuarter()).filter((s) => s.district === code && (nightNow || s.kind === 'memorial'));
    const extra = nightNow ? (extraPlaces?.(code) ?? []) : [];
    if (places.length > 0 || extra.length > 0) {
      items.push(el(doc, 'p', 'night-card__head', N.cardNightPlaces));
      const ul = el(doc, 'ul', 'night-card__places');
      for (const s of places) {
        const li = el(doc, 'li', '');
        const b = button(doc, 'night-card__place', '', (btn) => openPlace(s.id, btn));
        b.append(el(doc, 'b', '', s.name), doc.createTextNode(` · ${kindName(s.kind)}`));
        li.append(b);
        ul.append(li);
      }
      for (const x of extra) {
        const li = el(doc, 'li', '');
        const b = button(doc, 'night-card__place', '', (btn) => x.open(btn));
        b.append(el(doc, 'b', '', x.label));
        li.append(b);
        ul.append(li);
      }
      items.push(ul);
    }
    host.replaceChildren(...items);
    host.hidden = items.length === 0;
  };

  const sourceList = (sources: readonly UiSource[]): HTMLElement => {
    const p = el(doc, 'p', 'night-sources');
    p.append(doc.createTextNode(fillTemplate(N.sources, { list: '' })));
    sources.forEach((s, i) => {
      if (i > 0) p.append(doc.createTextNode(ZH ? '；' : '; '));
      const a = el(doc, 'a', '', s.text);
      a.href = s.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      p.append(a);
    });
    return p;
  };

  const placeDialog = createDialogManager(doc, d.fallbackFocus, UI_STRINGS.dialogs.close);
  placeDialog.root.classList.add('night-dialog');
  let ending: Record<string, 'inPlan' | 'notInPlan'> = {};

  const openPlace = (id: string, opener: HTMLElement | null): void => {
    const s = sceneById.get(id);
    if (s === undefined) return;
    d.night.markSeen(id);
    view = d.night.view();
    const body = el(doc, 'div', `night-place night-place--${s.kind}`);
    const actions: HTMLElement[] = [];
    const leave = button(doc, 'dialog__button', N.leave, () => placeDialog.close());
    if (s.kind === 'memorial') {
      body.append(el(doc, 'p', 'night-fact', s.sentence ?? ''));
      if (s.approximate !== null) body.append(el(doc, 'p', 'night-small', fillTemplate(S['memorial.approximate'] ?? '', { reference: s.approximate })));
      body.append(sourceList(s.sources), el(doc, 'p', 'night-small', S['memorial.note'] ?? ''));
      placeDialog.open({ kicker: kindName(s.kind), title: s.name, body, actions: [leave], opener, size: 'md' });
      return;
    }
    if (s.kind === 'A') {
      const top = el(doc, 'div', 'night-place__top');
      if (s.figure !== null) top.append(figureElement(doc, s.figure, 96));
      const set = T.lines[s.id];
      const line = el(doc, 'div', 'night-place__lines');
      let n = 0;
      const showLine = (): void => {
        const pool = n === 0 ? (set?.meet ?? []) : (set?.idle ?? []);
        const text = pickCitizenLine(pool, d.night.seed, s.id, `${n === 0 ? 'meet' : 'idle'}:${n}`, view.quarter ?? '2015Q1');
        if (text !== null) line.replaceChildren(say(text, s.ghostName));
        n += 1;
      };
      showLine();
      top.append(line);
      body.append(
        top,
        labelled(N.legend, s.legend ?? ''),
        labelled(N.today, s.today ?? ''),
      );
      if (s.flag) body.append(el(doc, 'p', 'night-small', S['flagNote'] ?? ''));
      body.append(sourceList(s.sources));
      actions.push(button(doc, 'dialog__button', N.talk, () => showLine()), leave);
      placeDialog.open({ kicker: kindName(s.kind), title: s.name, body, actions, opener, size: 'md' });
      return;
    }
    renderInvestigation(s, opener);
  };
  const labelled = (label: string, text: string): HTMLElement => {
    const p = el(doc, 'p', 'night-fact');
    p.append(el(doc, 'b', '', `${label}${ZH ? '・' : ' · '}`), doc.createTextNode(text));
    return p;
  };

  const renderInvestigation = (s: UiScene, opener: HTMLElement | null): void => {
    const found = view.investigations[s.id] ?? 0;
    const total = s.steps.length;
    const body = el(doc, 'div', `night-place night-place--${s.kind}`);
    if (s.kind === 'B') {
      const top = el(doc, 'div', 'night-place__top');
      if (s.figure !== null) top.append(figureElement(doc, s.figure, 96));
      if (s.question !== null) top.append(say(s.question, s.ghostName));
      body.append(top);
    } else if (s.nightSign !== null) {
      body.append(el(doc, 'p', 'night-sign', s.nightSign));
    }
    const progress = el(doc, 'div', 'night-steps');
    progress.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < total; i++) progress.append(el(doc, 'span', i < found ? 'is-on' : ''));
    body.append(progress);
    s.steps.slice(0, found).forEach((st) => {
      const box = el(doc, 'div', 'night-step');
      const fact = el(doc, 'p', 'night-fact');
      fact.append(el(doc, 'span', 'night-pill night-pill--fact', N.fact), doc.createTextNode(st.fact));
      box.append(fact);
      for (const it of st.items) {
        const card = el(doc, 'p', `night-item ${it.image ? 'night-item--image' : 'night-item--link'}`);
        card.append(el(doc, 'b', '', fillTemplate(S['found'] ?? '{item}', { item: it.title })));
        if (!it.image) card.append(el(doc, 'span', 'night-small', fillTemplate(S['linkOnly'] ?? '', { holder: it.holder })));
        else if (it.note !== '') card.append(el(doc, 'span', 'night-small', it.note));
        box.append(card);
      }
      box.append(sourceList(st.sources));
      body.append(box);
    });
    const actions: HTMLElement[] = [];
    const reopen = () => {
      view = d.night.view();
      renderInvestigation(s, opener);
    };
    if (found < total) {
      const next = s.steps[found]!;
      body.append(el(doc, 'p', 'night-small', fillTemplate(S['step'] ?? '', { n: String(found + 1), total: String(total), place: next.place })));
      actions.push(
        button(doc, 'dialog__button', N.goThere, () => {
          placeDialog.close();
          d.walkToPlace(s.id);
        }),
        button(doc, 'dialog__button dialog__button--primary', N.nextStep, () => {
          if (d.night.findStep(s.id, found).ok) reopen();
        }),
      );
    } else {
      const inPlan = view.heritage.includes(s.id);
      const chosen = inPlan ? 'inPlan' : ending[s.id];
      if (s.kind === 'B' && chosen !== undefined && s.endings !== null) body.append(say(s.endings[chosen], s.ghostName));
      if (inPlan && s.heritage !== null) body.append(el(doc, 'p', 'night-note', s.heritage));
      if (!inPlan) {
        body.append(el(doc, 'p', 'night-small', `${S['heritageAsk'] ?? ''} ${S['heritageNote'] ?? ''}`));
        actions.push(
          button(doc, 'dialog__button', S['heritageNo'] ?? '', () => {
            ending = { ...ending, [s.id]: 'notInPlan' };
            reopen();
          }),
          button(doc, 'dialog__button dialog__button--primary', S['heritageYes'] ?? '', () => {
            if (d.night.addToHeritage(s.id).ok) reopen();
          }),
        );
      }
    }
    actions.unshift(button(doc, 'dialog__button', N.leave, () => placeDialog.close()));
    placeDialog.open({ kicker: fillTemplate(N.investigationEyebrow, { kind: kindName(s.kind) }), title: s.name, body, actions, opener, size: 'lg' });
  };

  // ---- City_Archive -----------------------------------------------------------------------------------------------
  const archiveDialog = createDialogManager(doc, d.fallbackFocus, UI_STRINGS.dialogs.close);
  archiveDialog.root.classList.add('night-dialog');
  const openArchive = (opener: HTMLElement | null): void => {
    view = d.night.view();
    const body = el(doc, 'div', 'night-archive');
    const tabs = el(doc, 'div', 'night-archive__tabs');
    tabs.setAttribute('role', 'tablist');
    const panel = el(doc, 'div', 'night-archive__panel');
    panel.setAttribute('role', 'tabpanel');
    const names = [N.archiveRecords, N.archiveMemorials, N.archiveHeritage, N.archiveMissions, ...extraTabs.map((t) => t.name)];
    const buttons = names.map((name, i) => {
      const b = button(doc, 'night-archive__tab', name, () => show(i));
      b.setAttribute('role', 'tab');
      return b;
    });
    tabs.append(...buttons);
    const show = (i: number): void => {
      buttons.forEach((b, k) => {
        b.setAttribute('aria-selected', String(k === i));
        b.tabIndex = k === i ? 0 : -1;
      });
      panel.replaceChildren(...archivePanel(i));
    };
    body.append(tabs, panel);
    show(0);
    archiveDialog.open({ title: N.archiveTitle, body, opener, size: 'lg' });
  };
  const row = (titleText: string, pill: HTMLElement | null, detail: string | null): HTMLElement => {
    const r = el(doc, 'div', 'night-archive__row');
    const t = el(doc, 'b', '', titleText);
    r.append(t);
    if (pill !== null) r.append(pill);
    if (detail !== null) r.append(el(doc, 'p', 'night-small', detail));
    return r;
  };
  const archivePanel = (i: number): HTMLElement[] => {
    if (i >= 4) return [...(extraTabs[i - 4]?.render() ?? [])];
    const out: HTMLElement[] = [];
    if (i === 0) {
      for (const s of d.scenes) {
        if (s.kind === 'A' || s.kind === 'memorial') continue;
        const found = view.investigations[s.id] ?? 0;
        if (found === 0 && !view.seen.includes(s.id)) continue;
        if (found === 0) {
          out.push(row(s.name, null, N.archiveUnreadable));
          continue;
        }
        out.push(row(s.name, el(doc, 'span', 'night-pill night-pill--fact', N.fact), fillTemplate(N.archiveProgress, { n: String(found), total: String(s.steps.length) })));
        for (const st of s.steps.slice(0, found)) out.push(el(doc, 'p', 'night-archive__fact', st.fact));
        if (s.kind === 'B' && s.ghostName !== null) out.push(row(fillTemplate(N.archiveWords, { place: s.name, ghost: s.ghostName }), invented(), s.question));
      }
      if (out.length === 0) out.push(el(doc, 'p', 'night-small', N.archiveEmpty));
    } else if (i === 1) {
      for (const s of visibleScenes(nowQuarter())) if (s.kind === 'memorial') out.push(row(s.name, null, s.sentence));
    } else if (i === 2) {
      for (const id of view.heritage) {
        const s = sceneById.get(id);
        if (s !== undefined) out.push(row(s.name, null, s.heritage));
      }
      if (out.length === 0) out.push(el(doc, 'p', 'night-small', S['heritageNote'] ?? ''));
    } else {
      for (const x of [...view.closed, ...view.open]) {
        out.push(el(doc, 'p', 'night-archive__fact', fillTemplate(N.archiveMission, { title: title(x.mission), result: statusText(x.mission, x.status), giver: giverText(x.mission) })));
      }
    }
    return out;
  };

  // ---- Settings ---------------------------------------------------------------------------------------------------
  const settings = el(doc, 'fieldset', 'night-settings');
  settings.append(el(doc, 'legend', 'night-settings__legend', N.settingsTimer));
  const lengthGroup = el(doc, 'div', 'night-settings__lengths');
  lengthGroup.setAttribute('role', 'group');
  lengthGroup.setAttribute('aria-label', N.timerSettings);
  const lengthButtons = LENGTHS.map((len) => {
    const b = button(doc, 'dialog__button night-settings__length', fillTemplate(N.timerLength, { n: String(len / 60) }), () => {
      d.night.setTimer({ length: len, off: false });
      timer = newDay(len, 0, false);
      renderAll();
    });
    b.setAttribute('data-menu-stay', '');
    return { len, b };
  });
  lengthGroup.append(...lengthButtons.map((x) => x.b));
  const offButton = button(doc, 'dialog__button night-settings__off', N.timerOff, () => {
    const off = !view.timer.off;
    d.night.setTimer({ length: view.timer.length, off });
    timer = newDay(view.timer.length, 0, off);
    renderAll();
  });
  offButton.setAttribute('data-menu-stay', '');
  settings.append(lengthGroup, offButton, el(doc, 'p', 'night-small', N.timerOffNote));

  // ---- Render -------------------------------------------------------------------------------------------------------
  const renderAll = (): void => {
    view = d.night.view();
    const nightNow = view.phase === 'night';
    phase.textContent = nightNow ? N.phaseNight : N.phaseDay;
    phase.className = `night-phase ${nightNow ? 'is-night' : 'is-day'}`;
    noTimer.hidden = !nightNow;
    startDayButton.hidden = !nightNow;
    for (const { len, b } of lengthButtons) b.setAttribute('aria-pressed', String(!view.timer.off && view.timer.length === len));
    offButton.setAttribute('aria-pressed', String(view.timer.off));
    if (timer.off !== view.timer.off) timer = newDay(view.timer.length, 0, view.timer.off);
    renderTimer();
    renderOpen();
    // Today's requests: once per day, when nothing else is open.
    const q = view.quarter;
    if (!nightNow && q !== null && view.offer.length > 0 && offeredFor !== q && !d.game.blocked() && !anyDialogOpen()) {
      offeredFor = q;
      openOffer();
    }
  };
  const unsubscribe = d.night.subscribe(() => renderAll());
  renderAll();

  return {
    turnBlock,
    narrowBlock,
    settings,
    roots: [offerDialog.root, placeDialog.root, archiveDialog.root],
    briefResults,
    briefTitle,
    renderCard,
    openPlace,
    openArchive,
    addArchiveTab(name, render) {
      extraTabs.push({ name, render });
    },
    setExtraPlaces(provider) {
      extraPlaces = provider;
    },
    startDay,
    update: renderAll,
    visibleScenes,
    dispose() {
      unsubscribe();
      (doc.defaultView ?? window).clearInterval(interval);
    },
  };
}
