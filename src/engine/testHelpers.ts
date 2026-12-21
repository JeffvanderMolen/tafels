import { factKey } from './facts'
import { defaultSettings, progressKey } from './progress'
import type { FactProgress, Form, LessonItem, ProgressMap, Settings } from './types'

export const TODAY = '2026-03-02'

export function settings(overrides: Partial<Settings> = {}): Settings {
  return { ...defaultSettings, ...overrides }
}

export function record(
  a: number,
  b: number,
  overrides: Partial<FactProgress> = {},
  form: Form = 'mul',
): FactProgress {
  return {
    factKey: factKey(a, b),
    form,
    box: 0,
    seen: 1,
    wrong: 0,
    correctStreak: 0,
    power: 0.5,
    speed: 0.5,
    avgMs: 2000,
    lastSeenOn: '2026-03-01',
    dueOn: TODAY,
    introducedOn: null,
    lastBoxUpOn: null,
    ...overrides,
  }
}

export function mapOf(...records: FactProgress[]): ProgressMap {
  return Object.fromEntries(records.map((r) => [progressKey(r.factKey, r.form), r]))
}

/** Alle 100 keersommen van 1 t/m 10 in dezelfde doos, nu niet aan de beurt. */
export function allFactsIn(box: number, overrides: Partial<FactProgress> = {}): ProgressMap {
  const records: FactProgress[] = []
  for (let a = 1; a <= 10; a++) {
    for (let b = 1; b <= 10; b++) {
      records.push(record(a, b, { box, dueOn: '2026-04-01', ...overrides }))
    }
  }
  return mapOf(...records)
}

export function item(a: number, b: number, form: Form = 'mul'): LessonItem {
  return { factKey: factKey(a, b), form, a, b }
}
