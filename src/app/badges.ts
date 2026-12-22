import { factsFor, getProgress, isKnown, type ProgressMap } from '../engine'
import type { Achievement } from '../storage/types'

/** Alle tafels waar een badge voor bestaat: 1 tot en met 20, 25 en 50, uit alle oefenpakketten. */
export const BADGE_TABLES: readonly number[] = [...Array.from({ length: 20 }, (_, i) => i + 1), 25, 50]

export const badgeCode = (table: number) => `tafel:${table}`

/** De tafel van een badge, of null als de code geen tafelbadge is. */
export function tableOfBadge(code: string): number | null {
  const m = /^tafel:(\d+)$/.exec(code)
  return m ? Number(m[1]) : null
}

/** Is de hele tafel gekend: elke keersom met deze tafel, in beide volgordes? */
export function tableKnown(progress: ProgressMap, table: number): boolean {
  return factsFor({ tables: [table] }).every((f) => isKnown(getProgress(progress, f.key, 'mul')))
}

/** Tafels die nu gekend zijn en nog geen badge hebben. */
export function newBadges(progress: ProgressMap, achievements: readonly Achievement[]): number[] {
  const earned = new Set(achievements.map((a) => a.code))
  return BADGE_TABLES.filter((t) => !earned.has(badgeCode(t)) && tableKnown(progress, t))
}

/** Verdiende tafels, klein naar groot. Een badge blijft, ook als een som later terugvalt. */
export function earnedTables(achievements: readonly Achievement[]): number[] {
  return achievements
    .map((a) => tableOfBadge(a.code))
    .filter((t): t is number => t !== null)
    .sort((x, y) => x - y)
}
