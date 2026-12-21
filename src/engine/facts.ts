import type { Fact, Settings } from './types'

/** Tafels uit groep 4: 1 t/m 5 en 10. */
export const BASE_FACTORS: readonly number[] = [1, 2, 3, 4, 5, 10]
/** De kern van het basiseiland: 1, 2, 5 en 10. */
export const CORE_FACTORS: readonly number[] = [1, 2, 5, 10]
/** Nieuw in groep 5: 6 t/m 9. */
export const NEW_FACTORS: readonly number[] = [6, 7, 8, 9]
/** Tafels die minder vaak voorkomen. */
export const EASY_FACTORS: readonly number[] = [1, 10]

export function factKey(a: number, b: number): string {
  return `mul:${a}x${b}`
}

export function makeFact(a: number, b: number): Fact {
  return { key: factKey(a, b), a, b, product: a * b }
}

export function parseFactKey(key: string): Fact {
  const match = /^mul:(\d+)x(\d+)$/.exec(key)
  if (!match) throw new Error(`Onbekende som: ${key}`)
  return makeFact(Number(match[1]), Number(match[2]))
}

/**
 * Alle sommen voor de tafels die aan staan. Een tafel t geeft t × 1 t/m t × 10
 * en de omkeersommen 1 × t t/m 10 × t. `3 × 7` en `7 × 3` zijn aparte sommen.
 */
export function factsFor(settings: Pick<Settings, 'tables'>): Fact[] {
  const keys = new Set<string>()
  const facts: Fact[] = []
  const add = (a: number, b: number) => {
    const key = factKey(a, b)
    if (keys.has(key)) return
    keys.add(key)
    facts.push(makeFact(a, b))
  }
  for (const t of [...settings.tables].sort((x, y) => x - y)) {
    for (let k = 1; k <= 10; k++) {
      add(t, k)
      add(k, t)
    }
  }
  return facts.sort((x, y) => x.a - y.a || x.b - y.b)
}

/** De nieuwe tien: 6×6 tot en met 9×9, in beide volgordes. */
export function isNewTen(fact: Fact): boolean {
  return NEW_FACTORS.includes(fact.a) && NEW_FACTORS.includes(fact.b)
}

/** 7 × 8 en 8 × 7, de lastigste som. */
export function isHardest(fact: Fact): boolean {
  return (fact.a === 7 && fact.b === 8) || (fact.a === 8 && fact.b === 7)
}

export function involvesEasyTable(fact: Fact): boolean {
  return EASY_FACTORS.includes(fact.a) || EASY_FACTORS.includes(fact.b)
}

/**
 * Gewicht van een som bij het samenstellen van een les (5.2 regel 5 en 6).
 * Hoger betekent: vaker en eerder.
 */
export function factWeight(fact: Fact, known: boolean): number {
  if (!known && isHardest(fact)) return 3
  if (!known && isNewTen(fact)) return 2
  if (involvesEasyTable(fact)) return 0.5
  return 1
}

export type IslandId = 'basis' | 'omdraaien' | 'nieuweTien' | 'extra'

/** Het eiland uit het leerpad (5.3) waar een keersom bij hoort. */
export function islandOf(fact: Fact): IslandId {
  const aBase = BASE_FACTORS.includes(fact.a)
  const bBase = BASE_FACTORS.includes(fact.b)
  const aNew = NEW_FACTORS.includes(fact.a)
  const bNew = NEW_FACTORS.includes(fact.b)
  if (aBase && bBase) return 'basis'
  if (aNew && bNew) return 'nieuweTien'
  if ((aNew && bBase) || (aBase && bNew)) return 'omdraaien'
  return 'extra'
}

const ISLAND_RANK: Record<IslandId, number> = {
  basis: 0,
  omdraaien: 1,
  nieuweTien: 2,
  extra: 3,
}

/**
 * Volgorde waarin nieuwe sommen uit het leerpad komen. Binnen het basiseiland
 * eerst 1, 2, 5 en 10, dan 3 en 4.
 */
function learningPathOrder(fact: Fact): number[] {
  const island = islandOf(fact)
  const isCore = CORE_FACTORS.includes(fact.a) && CORE_FACTORS.includes(fact.b)
  const step = island === 'basis' && !isCore ? 1 : 0
  return [
    ISLAND_RANK[island],
    step,
    Math.max(fact.a, fact.b),
    Math.min(fact.a, fact.b),
    fact.a > fact.b ? 1 : 0,
  ]
}

export function compareLearningPath(x: Fact, y: Fact): number {
  const ox = learningPathOrder(x)
  const oy = learningPathOrder(y)
  for (let i = 0; i < ox.length; i++) {
    if (ox[i] !== oy[i]) return ox[i] - oy[i]
  }
  return 0
}
