/**
 * Strategies of the city-memory measurement (2026-12-03, KIRO-LOG): changes of the real track that a player might
 * make, applied from a quarter on to a tool field in some areas. Used by `npm run memory-probe` and its test.
 */
import { quarterIndex } from '../../src/simulation/quarter.ts';
import type { PolicyTimeline } from '../../src/types/simulation.ts';
import type { QuarterKey } from '../../src/types/data-files.ts';

export interface StrategyEdit {
  readonly tool: string;
  readonly field: string;
  /** Area keys (a city or a District_Code), or every area of the field. */
  readonly areas: 'all' | readonly string[];
  readonly from: QuarterKey;
  readonly change: (value: number) => number;
}

export interface Strategy {
  readonly name: string;
  /** True when the strategy only adds to real history (the rule must not fire). */
  readonly onlyAdds: boolean;
  readonly edits: readonly StrategyEdit[];
}

export const STRATEGIES: readonly Strategy[] = [
  { name: 'rent subsidy at 50 %', onlyAdds: false, edits: [{ tool: 'rentSubsidy', field: 'amount', areas: 'all', from: '2015Q1', change: (v) => Math.round(v * 0.5) }] },
  { name: 'rent subsidy at 80 %', onlyAdds: false, edits: [{ tool: 'rentSubsidy', field: 'amount', areas: 'all', from: '2015Q1', change: (v) => Math.round(v * 0.8) }] },
  { name: 'sublease at 50 %', onlyAdds: false, edits: [{ tool: 'sublease', field: 'unitsMatched', areas: 'all', from: '2015Q1', change: (v) => Math.round(v * 0.5) }] },
  { name: 'sublease at 70 %', onlyAdds: false, edits: [{ tool: 'sublease', field: 'unitsMatched', areas: 'all', from: '2015Q1', change: (v) => Math.round(v * 0.7) }] },
  {
    name: 'rent subsidy Taipei 150 %, New Taipei 50 %',
    onlyAdds: false,
    edits: [
      { tool: 'rentSubsidy', field: 'amount', areas: ['Taipei'], from: '2015Q1', change: (v) => Math.round(v * 1.5) },
      { tool: 'rentSubsidy', field: 'amount', areas: ['New Taipei'], from: '2015Q1', change: (v) => Math.round(v * 0.5) },
    ],
  },
  { name: 'no sublease (a large cut)', onlyAdds: false, edits: [{ tool: 'sublease', field: 'unitsMatched', areas: 'all', from: '2015Q1', change: () => 0 }] },
  {
    name: 'more childcare and elder care places (10 %)',
    onlyAdds: true,
    edits: [
      { tool: 'childcare', field: 'places', areas: 'all', from: '2015Q1', change: (v) => Math.round(v * 1.1) },
      { tool: 'elderCare', field: 'places', areas: 'all', from: '2015Q1', change: (v) => Math.round(v * 1.1) },
    ],
  },
];

/** The real track with a strategy applied. */
export function applyStrategy(track: PolicyTimeline, s: Strategy): PolicyTimeline {
  return track.map((setting) => {
    let tools = setting.tools as Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, number>>>>>>;
    for (const e of s.edits) {
      if (quarterIndex(setting.quarter) < quarterIndex(e.from)) continue;
      const tool = tools[e.tool];
      const field = tool?.[e.field];
      if (tool === undefined || field === undefined) continue;
      const next: Record<string, number> = { ...field };
      for (const k of Object.keys(field)) if (e.areas === 'all' || e.areas.includes(k)) next[k] = e.change(field[k]!);
      tools = { ...tools, [e.tool]: { ...tool, [e.field]: next } };
    }
    return { ...setting, tools } as typeof setting;
  });
}
