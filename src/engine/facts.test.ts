import { describe, expect, it } from 'vitest'
import {
  compareLearningPath,
  factWeight,
  factsFor,
  islandOf,
  isNewTen,
  makeFact,
  parseFactKey,
} from './facts'

describe('factsFor', () => {
  it('geeft 100 sommen voor de tafels 1 t/m 10', () => {
    const facts = factsFor({ tables: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] })
    expect(facts).toHaveLength(100)
    expect(new Set(facts.map((f) => f.key)).size).toBe(100)
  })

  it('ziet 3 × 7 en 7 × 3 als aparte sommen', () => {
    const keys = factsFor({ tables: [7] }).map((f) => f.key)
    expect(keys).toContain('mul:3x7')
    expect(keys).toContain('mul:7x3')
  })

  it('geeft voor één tafel de som en de omkeersom, 7 × 7 één keer', () => {
    expect(factsFor({ tables: [7] })).toHaveLength(19)
  })

  it('leest een somsleutel', () => {
    expect(parseFactKey('mul:7x8')).toEqual({ key: 'mul:7x8', a: 7, b: 8, product: 56 })
    expect(() => parseFactKey('7x8')).toThrow()
  })
})

describe('de nieuwe tien', () => {
  it('zijn 6×6 tot en met 9×9 in beide volgordes', () => {
    const newTen = factsFor({ tables: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }).filter(isNewTen)
    // 10 feiten, waarvan 6 met twee volgordes: 4 + 6 × 2 = 16 sommen.
    expect(newTen).toHaveLength(16)
  })
})

describe('gewicht (5.2 regel 5 en 6)', () => {
  it('geeft 7 × 8 en 8 × 7 het hoogste gewicht zolang ze niet gekend zijn', () => {
    expect(factWeight(makeFact(7, 8), false)).toBeGreaterThan(factWeight(makeFact(6, 9), false))
    expect(factWeight(makeFact(8, 7), false)).toBeGreaterThan(factWeight(makeFact(6, 9), false))
  })

  it('geeft de nieuwe tien meer gewicht dan andere sommen', () => {
    expect(factWeight(makeFact(6, 9), false)).toBeGreaterThan(factWeight(makeFact(3, 4), false))
  })

  it('verliest het extra gewicht als de som gekend is', () => {
    expect(factWeight(makeFact(7, 8), true)).toBe(factWeight(makeFact(3, 4), true))
  })

  it('geeft sommen met 1 of 10 minder gewicht', () => {
    expect(factWeight(makeFact(1, 7), false)).toBeLessThan(factWeight(makeFact(3, 7), false))
    expect(factWeight(makeFact(6, 10), false)).toBeLessThan(factWeight(makeFact(3, 7), false))
  })
})

describe('leerpad (5.3)', () => {
  it('deelt sommen in bij het juiste eiland', () => {
    expect(islandOf(makeFact(2, 5))).toBe('basis')
    expect(islandOf(makeFact(3, 4))).toBe('basis')
    expect(islandOf(makeFact(6, 4))).toBe('omdraaien')
    expect(islandOf(makeFact(4, 6))).toBe('omdraaien')
    expect(islandOf(makeFact(7, 8))).toBe('nieuweTien')
  })

  it('volgt de volgorde 1, 2, 5 en 10, dan 3 en 4, dan omdraaien, dan de nieuwe tien', () => {
    const ordered = factsFor({ tables: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }).sort(compareLearningPath)
    const firstWithThreeOrFour = ordered.findIndex((f) => [3, 4].includes(f.a) || [3, 4].includes(f.b))
    const firstOmdraaien = ordered.findIndex((f) => islandOf(f) === 'omdraaien')
    const firstNewTen = ordered.findIndex((f) => islandOf(f) === 'nieuweTien')
    expect(ordered.slice(0, firstWithThreeOrFour).every((f) => [1, 2, 5, 10].includes(f.a) && [1, 2, 5, 10].includes(f.b))).toBe(true)
    expect(firstWithThreeOrFour).toBe(16)
    expect(firstOmdraaien).toBe(36)
    expect(firstNewTen).toBe(84)
  })
})
