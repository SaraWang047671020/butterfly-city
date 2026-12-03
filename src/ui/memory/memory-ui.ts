// The screens of city-memory (task 7, approved Design_Proposal 2026-12-03): the CITY CORE line at the top of the
// Quarter_Brief, the CITY CORE tab of the City report, the City memory tab of the City_Archive, the night marker, the
// Mystery_Line and the Truth_Choice. Every text comes from the approved texts (city-memory.json `texts`, passed in as
// a lookup); every number from the MemoryView. CITY CORE's words are always labelled and followed by the full numbers.
import type { DistrictAnomaly, TruthOption } from '../../game/memory/anomalies.ts';
import type { MemoryResult, MemoryView } from '../../game/memory/controller.ts';
import { MYSTERY_STEPS, TRUTH_OPTIONS } from '../../game/memory/mystery.ts';
import type { PolicyRecord } from '../../game/memory/records.ts';
import type { QuarterKey } from '../../types/data-files.ts';
import { createDialogManager } from '../a11y/dialog.ts';
import { figureElement } from '../city/ghost-art.ts';
import { formatNumber } from '../format/number.ts';
import { cityLabel, fillTemplate, LOCALE, quarterLabel, UI_STRINGS } from '../strings.ts';
import '../../styles/memory.css';

const STAGES = ['normal', 'dissonance', 'absence', 'echo', 'reveal'] as const;
const AVERAGES = ['rentBurden', 'livingCostBurden', 'commuteTime'] as const;
const ZH = LOCALE === 'zh-Hant';
const LIST_SEP = ZH ? '、' : ', ';
/** A label inside an English sentence starts in lower case ("average rent burden"); acronyms stay. */
const mid = (s: string): string => (ZH || s.length < 2 || s[1] === s[1]!.toUpperCase() ? s : s[0]!.toLowerCase() + s.slice(1));

export interface MemoryUiDeps {
  /** The view handed to the last publish (never rebuilt here). */
  readonly view: () => MemoryView;
  /** An approved text at a dotted key (`core.label`), in the game's language; '' when missing. */
  readonly text: (key: string) => string;
  /** An approved list of texts at a dotted key (`core.district`). */
  readonly list: (key: string) => readonly string[];
  /** The invented names, in the game's language (empty when not approved). */
  readonly names: readonly string[];
  readonly seed: () => number;
  readonly districtName: (code: string) => string;
  /** The city of a district ('Taipei' or 'New Taipei'). */
  readonly cityOf: (code: string) => string;
  readonly toolName: (id: string) => string;
  /** The unit of a Policy_Tool field, as shown in the Policy_Dialog. */
  readonly fieldUnit: (tool: string, field: string) => string;
  readonly openAnomaly: (district: string) => MemoryResult;
  readonly findStep: (step: number) => MemoryResult;
  readonly choose: (option: TruthOption) => MemoryResult;
  readonly openPolicy: (tool: string, opener: HTMLElement | null) => void;
  readonly openReport: (opener: HTMLElement | null) => void;
  readonly fallbackFocus: () => HTMLElement | null;
}

export interface MemoryUi {
  readonly roots: readonly HTMLElement[];
  /** The CITY CORE line at the top of the Quarter_Brief of a quarter; null before the city memory has a quarter. */
  briefLead(quarter: QuarterKey): HTMLElement | null;
  /** Fills the CITY CORE tab of the City report. */
  renderCoreTab(host: HTMLElement): void;
  /** The City memory tab of the City_Archive. */
  archivePanel(): HTMLElement[];
  /** The districts with a night marker (an Anomaly at absence or later, still going). */
  markerDistricts(): string[];
  openMarker(district: string, opener: HTMLElement | null): void;
  /** The Ending sentence. */
  endingLine(): string;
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
const persons = (n: number) => formatNumber(Math.round(n), 0);

export function createMemoryUi(doc: Document, d: MemoryUiDeps): MemoryUi {
  const t = d.text;
  const U = UI_STRINGS.districtPanel;
  const averageName = (id: (typeof AVERAGES)[number]) => U.rows[id];
  const averageValue = (id: (typeof AVERAGES)[number], v: number | null) =>
    v === null ? '—' : id === 'commuteTime' ? `${formatNumber(v, 1)} ${U.units.minutes}` : `${formatNumber(v, 1)}${U.units.percent}`;
  const areaName = (area: string) => (area === 'Taipei' || area === 'New Taipei' ? cityLabel(area) : d.districtName(area));
  const cityOfArea = (area: string) => (area === 'Taipei' || area === 'New Taipei' ? area : d.cityOf(area));
  const stageName = (s: string) => t(`ui.stage.${s}`);
  const stagePill = (s: string) => el(doc, 'span', `memory-stage memory-stage--${s}`, stageName(s));
  const optionName = (o: TruthOption) => t(`choice.${o}`);

  /** CITY CORE's words: the label of an invented AI advisor, then the line. */
  const coreSays = (line: string, extra?: string): HTMLElement => {
    const box = el(doc, 'div', 'memory-core');
    box.append(el(doc, 'span', 'memory-core__label', extra === undefined ? t('core.label') : `${t('core.label')}${ZH ? '・' : ' · '}${extra}`));
    box.append(el(doc, 'span', 'memory-core__line', line));
    return box;
  };
  const latest = (v: MemoryView, code: string) => v.costs[v.costs.length - 1]?.districts[code];
  const fullRow = (v: MemoryView, code: string): string => {
    const g = latest(v, code);
    return fillTemplate(t('core.fullRow'), { district: d.districtName(code), aboveLine: persons(g?.aboveLine ?? 0), movedOut: persons(g?.movedOut ?? 0) });
  };
  const recordsReaching = (v: MemoryView, code: string): PolicyRecord[] => v.records.filter((r) => r.reached.includes(code));

  // ---- the Quarter_Brief -------------------------------------------------------------------------------------------
  const briefLead = (quarter: QuarterKey): HTMLElement | null => {
    const v = d.view();
    const core = v.core;
    if (core === null || core.quarter !== quarter) return null;
    const level = core.defensiveness;
    let line: string;
    if (core.leftOut.length === 0) {
      const shown = core.shownInFull[0];
      line = shown !== undefined ? fillTemplate(t('core.briefPublic'), { district: d.districtName(shown) }) : t('core.briefNone');
    } else {
      line = fillTemplate(d.list('core.brief')[level] ?? '', { n: String(core.leftOut.length) });
    }
    const box = coreSays(line);
    box.classList.add('memory-core--brief');
    if (core.leftOut.length > 0) box.append(button(doc, 'memory-link', t('core.fullNumbers'), (b) => d.openReport(b)));
    return box;
  };

  // ---- the CITY CORE tab of the City report ---------------------------------------------------------------------------
  const renderCoreTab = (host: HTMLElement): void => {
    const v = d.view();
    const out: HTMLElement[] = [el(doc, 'p', 'memory-intro', t('core.tabIntro'))];
    const core = v.core;
    if (core !== null) {
      const box = coreSays('', quarterLabel(core.quarter));
      box.querySelector('.memory-core__line')?.remove();
      for (const city of Object.keys(core.averages).sort()) {
        for (const id of AVERAGES) {
          const a = core.averages[city]?.[id];
          if (a === undefined) continue;
          box.append(
            el(doc, 'span', 'memory-core__line', fillTemplate(t('core.averageRow'), { city: cityLabel(city), unit: mid(averageName(id)), value: averageValue(id, a.player), real: averageValue(id, a.real) })),
          );
        }
      }
      out.push(box);
      if (core.leftOut.length > 0) {
        out.push(el(doc, 'h3', 'memory-head', t('core.leftOutHead')));
        const words = d.list('core.district');
        for (const lo of core.leftOut) {
          const row = el(doc, 'div', 'memory-row');
          const head = el(doc, 'p', 'memory-row__head');
          head.append(stagePill(lo.stage), el(doc, 'b', '', d.districtName(lo.district)));
          row.append(head, coreSays(fillTemplate(words[core.defensiveness] ?? '', { district: d.districtName(lo.district) })));
          const full = el(doc, 'p', 'memory-full');
          full.append(el(doc, 'b', '', `${t('core.fullNumbers')}${ZH ? '：' : ': '}`), doc.createTextNode(fillTemplate(t('core.fullRow'), { district: d.districtName(lo.district), aboveLine: persons(lo.aboveLine), movedOut: persons(lo.movedOut) })));
          row.append(full);
          out.push(row);
        }
      }
      if (core.shownInFull.length > 0) {
        out.push(el(doc, 'p', 'memory-small', t('core.shownInFull')));
        for (const code of core.shownInFull) out.push(el(doc, 'p', 'memory-full', fullRow(v, code)));
      }
    }
    out.push(el(doc, 'p', 'memory-small', t('core.levelNote')));
    host.replaceChildren(...out);
  };

  // ---- Anomaly records ----------------------------------------------------------------------------------------------
  /** The quarter an Anomaly stopped, when it did: the first quarter after its last Hidden_Cost. */
  const endedAt = (v: MemoryView, code: string): QuarterKey | null => {
    for (let i = v.costs.length - 1; i > 0; i--) if (v.costs[i - 1]!.districts[code]?.hidden === true && v.costs[i]!.districts[code]?.hidden !== true) return v.costs[i]!.quarter;
    return null;
  };
  const anomalyEntries = (v: MemoryView, a: DistrictAnomaly): HTMLElement[] => {
    const out: HTMLElement[] = [];
    const district = d.districtName(a.district);
    const groupAt = (q: QuarterKey) => v.costs.find((c) => c.quarter === q)?.districts[a.district]?.persons ?? 0;
    const first = recordsReaching(v, a.district)[0];
    for (const s of STAGES) {
      const q = a.reached[s];
      if (q === undefined) continue;
      const values: Record<string, string> = { quarter: quarterLabel(q), district, persons: persons(groupAt(q)) };
      if (s === 'echo') Object.assign(values, { recordQuarter: first === undefined ? '' : quarterLabel(first.quarter), tool: first === undefined ? '' : mid(d.toolName(first.tool)) });
      const p = el(doc, 'div', 'memory-row');
      const line = el(doc, 'p', 'memory-row__head');
      line.append(stagePill(s), doc.createTextNode(fillTemplate(t(`anomalies.${s}`), values)));
      p.append(line);
      if (s === 'dissonance') {
        const r = el(doc, 'p', 'memory-small');
        r.append(el(doc, 'span', 'night-pill night-pill--invented', t('ui.residentLabel')), doc.createTextNode(t('anomalies.dissonanceResident')));
        p.append(r);
      }
      out.unshift(p);
    }
    if (!a.active) {
      const q = endedAt(v, a.district);
      if (q !== null) out.unshift(el(doc, 'p', 'memory-row memory-row__head', fillTemplate(t('anomalies.ended'), { quarter: quarterLabel(q), district })));
    }
    return out;
  };

  // ---- Policy records ------------------------------------------------------------------------------------------------
  const recordLine = (r: PolicyRecord): HTMLElement => {
    const box = el(doc, 'div', 'memory-row');
    const unit = d.fieldUnit(r.tool, r.field);
    const values = { quarter: quarterLabel(r.quarter), tool: d.toolName(r.tool), area: areaName(r.area), change: formatNumber(Math.abs(r.change), Number.isInteger(r.change) ? 0 : 2), unit };
    const key = Math.abs(r.change) < 1e-9 ? 'records.same' : r.change > 0 ? 'records.more' : 'records.less';
    box.append(el(doc, 'p', 'memory-row__head memory-row__head--strong', fillTemplate(t(key), values)));
    const after = r.after[r.after.length - 1];
    if (after !== undefined) {
      const city = cityOfArea(r.area);
      const avg = after.averages[city];
      if (avg !== undefined) {
        const id = AVERAGES.reduce((best, x) => (Math.abs(avg[x]) > Math.abs(avg[best]) ? x : best), AVERAGES[0]);
        box.append(
          el(
            doc,
            'p',
            'memory-small',
            fillTemplate(t('records.after'), { quarter: quarterLabel(after.quarter), city: cityLabel(city), unit: mid(averageName(id)), delta: formatNumber(Math.abs(avg[id]), 2), n: String(r.reached.length), persons: persons(after.persons) }),
          ),
        );
      }
    }
    return box;
  };

  // ---- the Mystery_Line ----------------------------------------------------------------------------------------------
  const lineDialog = createDialogManager(doc, d.fallbackFocus, UI_STRINGS.dialogs.close);
  lineDialog.root.classList.add('night-dialog', 'memory-dialog');

  const subjectFacts = (v: MemoryView, code: string) => {
    const a = v.anomalies.find((x) => x.district === code);
    const g = latest(v, code);
    const city = d.cityOf(code);
    const from = a?.reached.normal ?? v.quarter ?? '2015Q1';
    const reached = recordsReaching(v, code);
    const tools = [...new Set(reached.map((r) => r.tool))].map((x) => mid(d.toolName(x)));
    return {
      district: d.districtName(code),
      city: cityLabel(city),
      persons: persons(g?.persons ?? 0),
      aboveLine: persons(g?.aboveLine ?? 0),
      movedOut: persons(g?.movedOut ?? 0),
      from: quarterLabel(from),
      recordsFrom: reached[0] === undefined ? quarterLabel(from) : quarterLabel(reached[0].quarter),
      tools: tools.join(LIST_SEP),
      quarter: quarterLabel(v.quarter ?? from),
      memoQuarter: quarterLabel(a?.reached.absence ?? v.quarter ?? from),
    };
  };
  const stepBox = (v: MemoryView, code: string, i: number): HTMLElement => {
    const f = subjectFacts(v, code);
    const g = latest(v, code);
    const moved = (g?.movedOut ?? 0) > (g?.aboveLine ?? 0);
    const step = MYSTERY_STEPS[i]!;
    const box = el(doc, 'section', `memory-step memory-step--${step}`);
    box.append(el(doc, 'h3', 'memory-step__title', fillTemplate(t(`steps.${step}.title`), f)));
    if (step === 'memo') {
      const memo = el(doc, 'div', 'memory-memo');
      for (const k of ['header', 'subject', 'body', 'advice']) memo.append(el(doc, 'p', '', fillTemplate(t(`memo.${k}`), { ...f, quarter: f.memoQuarter })));
      box.append(memo);
    } else if (step === 'letters') {
      box.append(el(doc, 'p', 'memory-small', t('ui.residentLabel')));
      // The same game and district always show the same invented name.
      const name = d.names.length === 0 ? '' : d.names[[...code].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, d.seed() >>> 0) % d.names.length]!;
      const pair = el(doc, 'div', 'memory-letters');
      d.list(moved ? 'letters.moved' : 'letters.above').forEach((txt, n) => {
        const letter = el(doc, 'div', 'memory-letter');
        const full = fillTemplate(txt, { district: f.district, name });
        // The signature ("——{name}" or "— {name}") goes on its own line, as in the approved design.
        const cut = full.search(/\s*—{1,2}\s*[^—]*$/);
        const words = cut < 0 ? full : full.slice(0, cut);
        letter.append(el(doc, 'b', '', t(n === 0 ? 'ui.letterFirst' : 'ui.letterSecond')), el(doc, 'p', '', words));
        if (cut >= 0) letter.append(el(doc, 'p', 'memory-letter__sig', full.slice(cut).trim()));
        pair.append(letter);
      });
      box.append(pair);
    } else {
      box.append(el(doc, 'p', '', fillTemplate(t(`steps.${step}.text`), { ...f, from: step === 'records' ? f.recordsFrom : f.from })));
    }
    return box;
  };

  const openLine = (opener: HTMLElement | null): void => {
    const v = d.view();
    const code = v.mystery.subject;
    if (code === null) return;
    const body = el(doc, 'div', 'memory-line');
    const progress = el(doc, 'div', 'night-steps');
    progress.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < v.mystery.steps; i++) progress.append(el(doc, 'span', i < v.mystery.found ? 'is-on' : ''));
    body.append(progress);
    for (let i = 0; i < v.mystery.found; i++) body.append(stepBox(v, code, i));
    const actions: HTMLElement[] = [button(doc, 'dialog__button', UI_STRINGS.night.leave, () => lineDialog.close())];
    if (!v.mystery.complete) {
      actions.push(
        button(doc, 'dialog__button dialog__button--primary', UI_STRINGS.night.nextStep, () => {
          if (d.findStep(v.mystery.found).ok) openLine(opener);
        }),
      );
    } else if (v.choice === null) {
      actions.push(button(doc, 'dialog__button dialog__button--primary', t('choice.title'), () => openChoice(opener)));
    } else {
      body.append(outcomeBox(v));
    }
    lineDialog.open({ kicker: t('records.tabTitle'), title: d.districtName(code), body, actions, opener, size: 'lg' });
    body.querySelector('.memory-step:last-of-type')?.scrollIntoView?.({ block: 'nearest' });
  };

  // ---- the Truth_Choice -------------------------------------------------------------------------------------------------
  const toolsText = (v: MemoryView, o: TruthOption) => v.tools[o].map((x) => mid(d.toolName(x))).join(LIST_SEP);
  const outcomeBox = (v: MemoryView): HTMLElement => {
    const c = v.choice!;
    const box = el(doc, 'div', 'memory-outcome');
    const values = { quarter: quarterLabel(c.quarter), district: d.districtName(c.district), option: optionName(c.option), tools: toolsText(v, c.option) };
    const tools = c.option === 'compensate' || c.option === 'replan';
    box.append(el(doc, 'p', 'memory-row__head memory-row__head--strong', fillTemplate(t(tools ? 'outcome.tools' : `outcome.${c.option}`), values)));
    const reaction = c.option === 'public' ? fillTemplate(t('core.briefPublic'), values) : t(tools ? 'reaction.tools' : `reaction.${c.option}`);
    box.append(coreSays(reaction));
    if (tools) {
      const row = el(doc, 'div', 'memory-tools');
      for (const id of v.tools[c.option]) row.append(button(doc, 'dialog__button', d.toolName(id), (b) => {
        lineDialog.close();
        d.openPolicy(id, b);
      }));
      box.append(row);
    }
    return box;
  };

  const openChoice = (opener: HTMLElement | null): void => {
    const v = d.view();
    const code = v.mystery.subject;
    if (code === null || !v.mystery.complete) return;
    const f = subjectFacts(v, code);
    const body = el(doc, 'div', 'memory-choice');
    body.append(el(doc, 'p', 'memory-intro', fillTemplate(t('choice.intro'), { district: f.district, persons: f.persons })));
    const group = el(doc, 'div', 'memory-options');
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-label', t('choice.title'));
    let picked: TruthOption | null = null;
    const choose = button(doc, 'dialog__button dialog__button--primary', t('choice.choose'), () => {
      if (picked === null) return;
      if (d.choose(picked).ok) openLine(opener);
    });
    choose.disabled = true;
    const name = `memory-choice-${Math.floor(Math.random() * 1e9)}`;
    for (const o of TRUTH_OPTIONS) {
      const needsTools = o === 'compensate' || o === 'replan';
      const none = needsTools && v.tools[o].length === 0;
      const label = el(doc, 'label', 'memory-option');
      const input = el(doc, 'input', '');
      input.type = 'radio';
      input.name = name;
      input.value = o;
      input.disabled = none;
      input.addEventListener('change', () => {
        picked = o;
        choose.disabled = false;
        for (const x of group.querySelectorAll('.memory-option')) x.classList.toggle('is-selected', x === label);
      });
      const words = el(doc, 'span', 'memory-option__words');
      words.append(el(doc, 'b', '', optionName(o)), el(doc, 'span', '', none ? t('choice.noTools') : fillTemplate(t(`choice.${o}Does`), { district: f.district, tools: toolsText(v, o) })));
      label.append(input, words);
      group.append(label);
    }
    body.append(group, el(doc, 'p', 'memory-small', t('choice.once')));
    lineDialog.open({ kicker: f.district, title: t('choice.title'), body, actions: [button(doc, 'dialog__button', UI_STRINGS.night.leave, () => lineDialog.close()), choose], opener, size: 'md' });
  };

  // ---- the City_Archive tab ---------------------------------------------------------------------------------------------
  const archivePanel = (): HTMLElement[] => {
    const v = d.view();
    const out: HTMLElement[] = [el(doc, 'p', 'memory-intro', t('records.tabIntro'))];
    const code = v.mystery.subject;
    if (code !== null) {
      const lead = coreSays(fillTemplate(t('anomalies.absenceLead'), { district: d.districtName(code) }));
      lead.classList.add('memory-core--lead');
      lead.querySelector('.memory-core__label')?.remove();
      const label = v.mystery.found === 0 ? fillTemplate(t('ui.investigate'), { district: d.districtName(code) }) : t('ui.continueLine');
      lead.append(button(doc, 'dialog__button dialog__button--primary memory-lead__button', label, (b) => openLine(b)));
      out.push(lead);
      if (v.choice !== null) out.push(outcomeBox(v));
    } else if (v.quarter === '2025Q4') {
      out.push(el(doc, 'p', 'memory-small', t('records.noLine')));
    }
    out.push(el(doc, 'h3', 'memory-head', t('records.anomaliesHead')));
    const list = [...v.anomalies].sort((a, b) => STAGES.indexOf(b.stage) - STAGES.indexOf(a.stage) || a.district.localeCompare(b.district));
    for (const a of list) {
      const box = el(doc, 'div', 'memory-anomaly');
      box.append(el(doc, 'p', 'memory-anomaly__district', d.districtName(a.district)), ...anomalyEntries(v, a));
      if (v.opened[a.district] === undefined) {
        box.append(
          button(doc, 'dialog__button memory-open', t('ui.openRecord'), (b) => {
            d.openAnomaly(a.district);
            b.remove();
          }),
        );
      }
      out.push(box);
    }
    out.push(el(doc, 'p', 'memory-small', t('ui.stageNote')));
    out.push(el(doc, 'h3', 'memory-head', t('records.recordsHead')));
    if (v.records.length === 0) out.push(el(doc, 'p', 'memory-small', t('records.noRecords')));
    for (const r of [...v.records].reverse()) out.push(recordLine(r));
    return out;
  };

  // ---- the night marker -------------------------------------------------------------------------------------------------
  const markerDistricts = (): string[] =>
    d
      .view()
      .anomalies.filter((a) => a.active && STAGES.indexOf(a.stage) >= STAGES.indexOf('absence'))
      .map((a) => a.district);
  const openMarker = (code: string, opener: HTMLElement | null): void => {
    const v = d.view();
    const g = latest(v, code);
    const body = el(doc, 'div', 'memory-marker');
    const top = el(doc, 'div', 'night-place__top');
    top.append(figureElement(doc, 'record', 96));
    const p = el(doc, 'p', 'night-fact');
    p.append(doc.createTextNode(fillTemplate(t('marker.panel'), { district: d.districtName(code), persons: persons(g?.persons ?? 0) })));
    top.append(p);
    body.append(top);
    const actions: HTMLElement[] = [button(doc, 'dialog__button', UI_STRINGS.night.leave, () => lineDialog.close())];
    if (v.mystery.subject === code) {
      const label = v.mystery.found === 0 ? fillTemplate(t('ui.investigate'), { district: d.districtName(code) }) : t('ui.continueLine');
      actions.push(button(doc, 'dialog__button dialog__button--primary', label, () => openLine(opener)));
    }
    if (v.opened[code] === undefined) d.openAnomaly(code);
    lineDialog.open({ kicker: d.districtName(code), title: t('marker.name'), body, actions, opener, size: 'md' });
  };

  // ---- the Ending -------------------------------------------------------------------------------------------------------
  const endingLine = (): string => {
    const v = d.view();
    const c = v.choice;
    if (c !== null) return fillTemplate(t('ending.chosen'), { year: c.quarter.slice(0, 4), district: d.districtName(c.district), option: optionName(c.option) });
    if (v.mystery.subject !== null) return fillTemplate(t('ending.open'), { district: d.districtName(v.mystery.subject) });
    return t('ending.none');
  };

  return { roots: [lineDialog.root], briefLead, renderCoreTab, archivePanel, markerDistricts, openMarker, endingLine };
}
