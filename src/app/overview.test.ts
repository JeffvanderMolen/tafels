import { describe, expect, it } from 'vitest'
import { progressKey, type FactProgress, type ProgressMap } from '../engine'
import { TODAY, record, settings } from '../engine/testHelpers'
import type { SessionRecord, TestResult } from '../storage/types'
import { compareWithPrevious, factGrid, isBetter, overviewStats, sumText, testHistory, weakestFacts } from './overview'

const mapOf = (...records: FactProgress[]): ProgressMap =>
  Object.fromEntries(records.map((r) => [progressKey(r.factKey, r.form), r]))

const session = (overrides: Partial<SessionRecord> = {}): SessionRecord => ({
  id: crypto.randomUUID(),
  learnerId: 'kind',
  mode: 'daily',
  day: TODAY,
  startedAt: 1,
  finishedAt: 2,
  total: 15,
  firstTryCorrect: 12,
  avgMs: 3000,
  starsEarned: 15,
  ...overrides,
})

describe('raster', () => {
  it('heeft een rij per tafel met 1 × t tot en met 10 × t', () => {
    const grid = factGrid({}, settings())
    expect(grid).toHaveLength(10)
    expect(grid[6].map((c) => c.key)).toEqual(Array.from({ length: 10 }, (_, i) => `mul:${i + 1}x7`))
  })

  it('geeft per som de voortgang mee', () => {
    const grid = factGrid(mapOf(record(7, 8, { box: 2, power: 0.6, speed: 0.4 })), settings())
    expect(grid[7][6].progress).toMatchObject({ box: 2, power: 0.6, speed: 0.4 })
    expect(grid[0][0].progress).toBeNull()
  })

  it('markeert sommen uit tafels die uit staan', () => {
    const grid = factGrid({}, settings({ tables: [7] }))
    expect(grid[6][0].on).toBe(true)
    expect(grid[0][6].on).toBe(true)
    expect(grid[1][1].on).toBe(false)
  })
})

describe('zwakste sommen', () => {
  it('zet lage doos en lage power voorop', () => {
    const weak = weakestFacts(
      mapOf(
        record(2, 2, { box: 3, power: 0.1 }),
        record(7, 8, { box: 0, power: 0.4 }),
        record(6, 7, { box: 0, power: 0.2 }),
        record(9, 9, { box: 1, power: 0.0 }),
      ),
    )
    expect(weak.map((w) => w.factKey)).toEqual(['mul:6x7', 'mul:7x8', 'mul:9x9', 'mul:2x2'])
  })

  it('geeft er hoogstens tien', () => {
    const many = Array.from({ length: 15 }, (_, i) => record(i % 10 + 1, Math.floor(i / 10) + 1))
    expect(weakestFacts(mapOf(...many))).toHaveLength(10)
  })

  it('telt afgeleide sommen uit de instaptoets en andere vormen niet mee', () => {
    const weak = weakestFacts(mapOf(record(4, 4, { seen: 0, box: 1 }), record(7, 8, { box: 0 }, 'gapRight')))
    expect(weak).toEqual([])
  })
})

describe('cijfers', () => {
  it('telt gekende sommen, de nieuwe tien, dagen en gemiddelde tijd', () => {
    const stats = overviewStats(
      mapOf(record(7, 8, { box: 4 }), record(2, 3, { box: 5 }), record(6, 6, { box: 2 })),
      [
        session({ day: '2026-03-01', total: 10, avgMs: 2000 }),
        session({ day: '2026-03-02', total: 30, avgMs: 4000 }),
        session({ day: '2026-03-02', finishedAt: null, total: 0, avgMs: 0 }),
      ],
      settings(),
    )
    expect(stats).toEqual({
      known: 2,
      total: 100,
      newTenKnown: 1,
      newTenTotal: 16,
      daysPracticed: 2,
      averageMs: 3500,
    })
  })

  it('heeft nog geen gemiddelde tijd zonder sessies', () => {
    expect(overviewStats({}, [], settings()).averageMs).toBeNull()
  })
})

describe('toetsresultaten', () => {
  const fixed = (correct: number, durationMs: number): TestResult => ({ kind: 'fixed', correct, answered: 30, durationMs })
  const timed = (correct: number): TestResult => ({ kind: 'timed', correct, answered: correct + 2, durationMs: 120_000 })

  it('geeft alleen afgeronde toetsen van één soort, oudste eerst', () => {
    const history = testHistory(
      [
        session({ mode: 'test', startedAt: 5, test: fixed(25, 90_000) }),
        session({ mode: 'test', startedAt: 3, test: fixed(20, 100_000) }),
        session({ mode: 'test', startedAt: 4, test: timed(30) }),
        session({ mode: 'test', startedAt: 6, finishedAt: null }),
        session({ mode: 'daily', startedAt: 7 }),
      ],
      'fixed',
    )
    expect(history.map((h) => h.correct)).toEqual([20, 25])
  })

  it('houdt toetsen per oefenpakket apart, oude toetsen tellen als tafels', () => {
    const sessions = [
      session({ mode: 'test', startedAt: 1, test: fixed(20, 100_000) }),
      session({ mode: 'test', startedAt: 2, test: { ...fixed(25, 90_000), packageId: 'deelsommen-1-10' } }),
      session({ mode: 'test', startedAt: 3, test: { ...fixed(22, 95_000), packageId: 'tafels-1-10' } }),
    ]
    expect(testHistory(sessions, 'fixed').map((h) => h.correct)).toEqual([20, 22])
    expect(testHistory(sessions, 'fixed', 'deelsommen-1-10').map((h) => h.correct)).toEqual([25])
  })

  it('vindt meer goed beter, en bij een vast aantal ook sneller', () => {
    expect(isBetter(fixed(26, 100_000), fixed(25, 50_000))).toBe(true)
    expect(isBetter(fixed(25, 80_000), fixed(25, 90_000))).toBe(true)
    expect(isBetter(timed(30), timed(30))).toBe(false)
  })

  it('vergelijkt met de vorige keer en het eigen record', () => {
    const c = compareWithPrevious([timed(20), timed(28), timed(24)], timed(30))
    expect(c.previous!.correct).toBe(24)
    expect(c.best!.correct).toBe(28)
    expect(c.isRecord).toBe(true)
  })

  it('is geen record bij de eerste poging', () => {
    expect(compareWithPrevious([], timed(10))).toEqual({ previous: null, best: null, isRecord: false })
  })

  it('vergelijkt niet met een andere soort toets', () => {
    expect(compareWithPrevious([fixed(29, 60_000)], timed(10)).best).toBeNull()
  })
})

it('schrijft een som als tekst', () => {
  expect(sumText('mul:7x8')).toBe('7 × 8')
  expect(sumText('mul:7x8', 'div')).toBe('56 : 8')
})

describe('overzicht bij deelsommen', () => {
  const progress = mapOf(record(7, 8, { box: 4 }, 'div'), record(6, 7, { box: 0 }, 'div'), record(2, 2, { box: 0 }))

  it('toont in het raster de deelsom-voortgang', () => {
    const grid = factGrid(progress, settings(), 'div')
    expect(grid[7][6].progress).toMatchObject({ form: 'div', box: 4 })
    expect(grid[1][1].progress).toBeNull()
  })

  it('toont alleen de zwakste sommen van het pakket', () => {
    const mixed = mapOf(record(7, 8, { box: 0 }), record(12, 7, { box: 1 }))
    expect(weakestFacts(mixed, 10, 'mul', new Set(['mul:12x7'])).map((w) => w.factKey)).toEqual(['mul:12x7'])
  })

  it('telt alleen deelsommen bij zwakste en gekend', () => {
    expect(weakestFacts(progress, 10, 'div').map((w) => w.factKey)).toEqual(['mul:6x7', 'mul:7x8'])
    expect(overviewStats(progress, [], settings(), 'div').known).toBe(1)
  })
})
