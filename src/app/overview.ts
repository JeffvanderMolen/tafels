import {
  factKey,
  factsFor,
  getProgress,
  isKnown,
  isNewTen,
  makeFact,
  type FactProgress,
  type Form,
  type PackageId,
  type ProgressMap,
  type Settings,
  type TestKind,
} from '../engine'
import type { SessionRecord, TestResult } from '../storage/types'

export interface GridCell {
  a: number
  b: number
  key: string
  /** Staat de tafel aan? */
  on: boolean
  progress: FactProgress | null
}

/**
 * Raster van alle keersommen zoals in het prototype: een rij per tafel t,
 * met 1 × t tot en met 10 × t.
 */
export function factGrid(progress: ProgressMap, settings: Pick<Settings, 'tables'>, form: Form = 'mul'): GridCell[][] {
  return Array.from({ length: 10 }, (_, row) => {
    const t = row + 1
    return Array.from({ length: 10 }, (_, col) => {
      const a = col + 1
      const key = factKey(a, t)
      return {
        a,
        b: t,
        key,
        on: settings.tables.includes(t) || settings.tables.includes(a),
        progress: getProgress(progress, key, form) ?? null,
      }
    })
  })
}

/**
 * De zwakste keersommen die al eens gevraagd zijn: lage doos eerst, dan
 * lage power, dan lage speed. Afgeleide sommen uit de instaptoets tellen niet mee.
 */
export function weakestFacts(progress: ProgressMap, count = 10, form: Form = 'mul'): FactProgress[] {
  return Object.values(progress)
    .filter((p) => p.form === form && p.seen > 0)
    .sort((x, y) => x.box - y.box || x.power - y.power || x.speed - y.speed || x.factKey.localeCompare(y.factKey))
    .slice(0, count)
}

export interface OverviewStats {
  known: number
  total: number
  newTenKnown: number
  newTenTotal: number
  daysPracticed: number
  /** Gemiddelde tijd per som over alle afgeronde sessies, of null als er nog niets is. */
  averageMs: number | null
}

export function overviewStats(
  progress: ProgressMap,
  sessions: readonly SessionRecord[],
  settings: Pick<Settings, 'tables'>,
  form: Form = 'mul',
): OverviewStats {
  const facts = factsFor(settings)
  const newTen = facts.filter(isNewTen)
  const knownMul = (key: string) => isKnown(getProgress(progress, key, form))
  const finished = sessions.filter((s) => s.finishedAt !== null && s.total > 0)
  const weighted = finished.filter((s) => s.avgMs > 0)
  const count = weighted.reduce((n, s) => n + s.total, 0)
  return {
    known: facts.filter((f) => knownMul(f.key)).length,
    total: facts.length,
    newTenKnown: newTen.filter((f) => knownMul(f.key)).length,
    newTenTotal: newTen.length,
    daysPracticed: new Set(finished.map((s) => s.day)).size,
    averageMs: count === 0 ? null : Math.round(weighted.reduce((n, s) => n + s.avgMs * s.total, 0) / count),
  }
}

export interface TestAttempt extends TestResult {
  day: string
  startedAt: number
}

/** Alle afgeronde toetsen van één soort en één oefenpakket, oudste eerst. */
export function testHistory(
  sessions: readonly SessionRecord[],
  kind: TestKind,
  packageId: PackageId = 'tafels-1-10',
): TestAttempt[] {
  return sessions
    .filter(
      (s) =>
        s.mode === 'test' &&
        s.finishedAt !== null &&
        s.test?.kind === kind &&
        (s.test.packageId ?? 'tafels-1-10') === packageId,
    )
    .sort((x, y) => x.startedAt - y.startedAt)
    .map((s) => ({ ...s.test!, day: s.day, startedAt: s.startedAt }))
}

/** Is `x` beter dan `y`? Meer goed is beter. Bij een vast aantal en gelijk aantal goed: sneller is beter. */
export function isBetter(x: TestResult, y: TestResult): boolean {
  if (x.correct !== y.correct) return x.correct > y.correct
  return x.kind === 'fixed' && x.durationMs < y.durationMs
}

export interface Comparison {
  previous: TestResult | null
  best: TestResult | null
  isRecord: boolean
}

/** Vergelijk een nieuwe uitslag met eigen eerdere pogingen van dezelfde soort. */
export function compareWithPrevious(earlier: readonly TestResult[], result: TestResult): Comparison {
  const same = earlier.filter((r) => r.kind === result.kind)
  if (same.length === 0) return { previous: null, best: null, isRecord: false }
  const best = same.reduce((b, r) => (isBetter(r, b) ? r : b))
  return { previous: same.at(-1)!, best, isRecord: isBetter(result, best) }
}

/** Tekst voor een som, bijvoorbeeld `7 × 8`, of `56 : 8` als deelsom. */
export function sumText(key: string, form: Form = 'mul'): string {
  const m = /^mul:(\d+)x(\d+)$/.exec(key)
  if (!m) return key
  const f = makeFact(Number(m[1]), Number(m[2]))
  return form === 'div' ? `${f.product} : ${f.b}` : `${f.a} × ${f.b}`
}
