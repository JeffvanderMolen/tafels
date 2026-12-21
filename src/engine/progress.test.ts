import { describe, expect, it } from 'vitest'
import { addDays } from './dates'
import {
  applyAnswer,
  getProgress,
  isKnown,
  placementFromTest,
  speedLimitFor,
} from './progress'
import { TODAY, mapOf, record, settings } from './testHelpers'
import type { Answer, ProgressMap } from './types'

function answer(given: number | null, ms: number, overrides: Partial<Answer> = {}): Answer {
  return { factKey: 'mul:7x8', form: 'mul', given, ms, attempt: 1, ...overrides }
}

const fast = 2000
const slow = 6000

function at(progress: ProgressMap) {
  return getProgress(progress, 'mul:7x8', 'mul')!
}

describe('5.1 regel 1: goed en snel', () => {
  it('gaat één doos omhoog', () => {
    const before = mapOf(record(7, 8, { box: 2 }))
    expect(at(applyAnswer(before, answer(56, fast), TODAY)).box).toBe(3)
  })

  it('zet een nieuwe som in doos 1', () => {
    expect(at(applyAnswer({}, answer(56, fast), TODAY)).box).toBe(1)
  })

  it('blijft in doos 5 als hoogste doos', () => {
    const before = mapOf(record(7, 8, { box: 5 }))
    expect(at(applyAnswer(before, answer(56, fast), TODAY)).box).toBe(5)
  })

  it('wijzigt de oude voortgang niet', () => {
    const before = mapOf(record(7, 8, { box: 2 }))
    applyAnswer(before, answer(56, fast), TODAY)
    expect(at(before).box).toBe(2)
  })
})

describe('5.1 regel 2: goed maar traag', () => {
  it('blijft in dezelfde doos', () => {
    const before = mapOf(record(7, 8, { box: 2 }))
    expect(at(applyAnswer(before, answer(56, slow), TODAY)).box).toBe(2)
  })
})

describe('5.1 regel 3: fout', () => {
  it('gaat terug naar doos 0', () => {
    const before = mapOf(record(7, 8, { box: 4 }))
    const after = at(applyAnswer(before, answer(54, fast), TODAY))
    expect(after.box).toBe(0)
    expect(after.wrong).toBe(1)
    expect(after.correctStreak).toBe(0)
  })

  it('telt geen antwoord als fout', () => {
    expect(at(applyAnswer({}, answer(null, fast), TODAY)).box).toBe(0)
  })

  it('komt morgen terug', () => {
    const before = mapOf(record(7, 8, { box: 4 }))
    expect(at(applyAnswer(before, answer(54, fast), TODAY)).dueOn).toBe(addDays(TODAY, 1))
  })
})

describe('5.1 herhaalmomenten per doos', () => {
  it.each([
    [0, 1, 1],
    [1, 2, 2],
    [2, 3, 4],
    [3, 4, 7],
    [4, 5, 14],
  ])('van doos %i naar doos %i komt terug over %i dagen', (from, to, days) => {
    const after = at(applyAnswer(mapOf(record(7, 8, { box: from })), answer(56, fast), TODAY))
    expect(after.box).toBe(to)
    expect(after.dueOn).toBe(addDays(TODAY, days))
  })
})

describe('5.1 regel 4: maximaal één doos per dag', () => {
  it('gaat bij twee keer goed en snel op één dag maar één doos omhoog', () => {
    let p = mapOf(record(7, 8, { box: 1 }))
    p = applyAnswer(p, answer(56, fast), TODAY)
    p = applyAnswer(p, answer(56, fast, { attempt: 2 }), TODAY)
    expect(at(p).box).toBe(2)
  })

  it('gaat op het volgende herhaalmoment weer een doos omhoog', () => {
    let p = mapOf(record(7, 8, { box: 1 }))
    p = applyAnswer(p, answer(56, fast), TODAY)
    expect(at(p).dueOn).toBe(addDays(TODAY, 2))
    p = applyAnswer(p, answer(56, fast), at(p).dueOn)
    expect(at(p).box).toBe(3)
  })
})

describe('meerdere lessen per dag: alleen omhoog als de som aan de beurt is', () => {
  it('blijft bij extra oefenen voor het herhaalmoment in dezelfde doos', () => {
    const before = mapOf(record(7, 8, { box: 2, dueOn: addDays(TODAY, 3) }))
    const after = at(applyAnswer(before, answer(56, fast), TODAY))
    expect(after.box).toBe(2)
    expect(after.dueOn).toBe(addDays(TODAY, 3))
  })

  it('telt extra oefenen wel mee voor power en speed', () => {
    const before = mapOf(record(7, 8, { box: 2, power: 0.5, speed: 0.5, dueOn: addDays(TODAY, 3) }))
    const after = at(applyAnswer(before, answer(56, fast), TODAY))
    expect(after.power).toBeGreaterThan(0.5)
    expect(after.speed).toBeGreaterThan(0.5)
  })

  it('zet een som die bij extra oefenen fout gaat wel terug naar doos 0', () => {
    const before = mapOf(record(7, 8, { box: 3, dueOn: addDays(TODAY, 3) }))
    const after = at(applyAnswer(before, answer(54, fast), TODAY))
    expect(after.box).toBe(0)
    expect(after.dueOn).toBe(addDays(TODAY, 1))
  })

  it('laat een foute som die later in de les goed gaat in doos 0, morgen terug', () => {
    let p = mapOf(record(7, 8, { box: 3 }))
    p = applyAnswer(p, answer(54, fast), TODAY)
    p = applyAnswer(p, answer(56, fast, { attempt: 2 }), TODAY)
    expect(at(p).box).toBe(0)
    expect(at(p).dueOn).toBe(addDays(TODAY, 1))
  })

  it('maakt een som niet sneller gekend door tien lessen per dag', () => {
    let p: ProgressMap = {}
    for (let day = 0; day < 5; day++) {
      for (let lesson = 0; lesson < 10; lesson++) p = applyAnswer(p, answer(56, fast), addDays(TODAY, day))
    }
    // Dag 0 doos 1, dag 1 doos 2, dag 3 doos 3. Dag 2 en 4 is hij niet aan de beurt.
    expect(at(p).box).toBe(3)
    expect(isKnown(at(p))).toBe(false)
  })
})

describe('5.1 regel 5: tempogrens', () => {
  it('is standaard 5 seconden', () => {
    expect(speedLimitFor(settings(), TODAY)).toBe(5000)
  })

  it('is 3 seconden in de laatste twee weken voor de toetsdatum', () => {
    const s = settings({ testDate: '2026-03-16' })
    expect(speedLimitFor(s, '2026-03-01')).toBe(5000)
    expect(speedLimitFor(s, '2026-03-02')).toBe(3000)
    expect(speedLimitFor(s, '2026-03-16')).toBe(3000)
  })

  it('gaat terug naar 5 seconden na de toetsdatum', () => {
    expect(speedLimitFor(settings({ testDate: '2026-03-16' }), '2026-03-17')).toBe(5000)
  })

  it('maakt een strengere eigen grens niet ruimer', () => {
    expect(speedLimitFor(settings({ speedLimitMs: 2000, testDate: TODAY }), TODAY)).toBe(2000)
  })

  it('telt 4 seconden als snel, maar niet meer vlak voor de toets', () => {
    const before = mapOf(record(7, 8, { box: 2 }))
    const normal = applyAnswer(before, answer(56, 4000), TODAY, settings())
    const final = applyAnswer(before, answer(56, 4000), TODAY, settings({ testDate: addDays(TODAY, 7) }))
    expect(at(normal).box).toBe(3)
    expect(at(final).box).toBe(2)
  })
})

describe('5.1 regel 6: power en speed', () => {
  const base = mapOf(record(7, 8, { box: 2, power: 0.5, speed: 0.5 }))

  it('verhoogt bij goed maar traag alleen power', () => {
    const after = at(applyAnswer(base, answer(56, slow), TODAY))
    expect(after.power).toBeGreaterThan(0.5)
    expect(after.speed).toBe(0.5)
  })

  it('verhoogt bij goed en snel power en speed', () => {
    const after = at(applyAnswer(base, answer(56, fast), TODAY))
    expect(after.power).toBeGreaterThan(0.5)
    expect(after.speed).toBeGreaterThan(0.5)
  })

  it('verlaagt bij fout power en speed', () => {
    const after = at(applyAnswer(base, answer(54, fast), TODAY))
    expect(after.power).toBeLessThan(0.5)
    expect(after.speed).toBeLessThan(0.5)
  })

  it('houdt seen en gemiddelde tijd bij', () => {
    const after = at(applyAnswer(mapOf(record(7, 8, { seen: 1, avgMs: 2000 })), answer(56, 4000), TODAY))
    expect(after.seen).toBe(2)
    expect(after.avgMs).toBe(3000)
    expect(after.lastSeenOn).toBe(TODAY)
  })
})

describe('vormen hebben eigen voortgang', () => {
  it('controleert een vleksom op de ontbrekende factor', () => {
    const p = applyAnswer({}, answer(8, fast, { form: 'gapRight' }), TODAY)
    expect(getProgress(p, 'mul:7x8', 'gapRight')!.box).toBe(1)
    expect(getProgress(p, 'mul:7x8', 'mul')).toBeUndefined()
  })

  it('controleert een deelsom: 56 : 8 = 7', () => {
    const p = applyAnswer({}, answer(7, fast, { form: 'div' }), TODAY)
    expect(getProgress(p, 'mul:7x8', 'div')!.box).toBe(1)
  })
})

describe('isKnown', () => {
  it('telt een som als gekend vanaf doos 4', () => {
    expect(isKnown(record(7, 8, { box: 3 }))).toBe(false)
    expect(isKnown(record(7, 8, { box: 4 }))).toBe(true)
    expect(isKnown(undefined)).toBe(false)
  })

  it('vraagt meerdere keren goed en snel op verschillende dagen', () => {
    let sameDay: ProgressMap = {}
    for (let i = 0; i < 10; i++) sameDay = applyAnswer(sameDay, answer(56, fast), TODAY)
    expect(isKnown(at(sameDay))).toBe(false)

    // Steeds op het herhaalmoment: dag 0, 1, 3 en 7.
    let p: ProgressMap = applyAnswer({}, answer(56, fast), TODAY)
    for (let i = 0; i < 3; i++) p = applyAnswer(p, answer(56, fast), at(p).dueOn)
    expect(at(p).lastSeenOn).toBe(addDays(TODAY, 7))
    expect(isKnown(at(p))).toBe(true)
  })

  it('is niet gekend als de antwoorden traag zijn', () => {
    let p: ProgressMap = {}
    for (let day = 0; day < 10; day++) p = applyAnswer(p, answer(56, slow), addDays(TODAY, day))
    expect(isKnown(at(p))).toBe(false)
  })
})

describe('5.3 instaptoets', () => {
  const placed = placementFromTest(
    [
      { factKey: 'mul:2x5', given: 10, ms: 1500 },
      { factKey: 'mul:6x7', given: 42, ms: 8000 },
      { factKey: 'mul:7x8', given: 54, ms: 3000 },
      { factKey: 'mul:9x9', given: null, ms: 10000 },
    ],
    TODAY,
  )

  it('zet goed en snel in doos 3', () => {
    expect(getProgress(placed, 'mul:2x5', 'mul')!.box).toBe(3)
  })

  it('zet goed maar traag in doos 1', () => {
    expect(getProgress(placed, 'mul:6x7', 'mul')!.box).toBe(1)
  })

  it('zet fout in doos 0, vandaag nog te oefenen', () => {
    const wrong = getProgress(placed, 'mul:7x8', 'mul')!
    expect(wrong.box).toBe(0)
    expect(wrong.dueOn).toBe(TODAY)
    expect(getProgress(placed, 'mul:9x9', 'mul')!.box).toBe(0)
  })

  it('telt instaptoetssommen niet als nieuwe sommen van vandaag', () => {
    expect(Object.values(placed).every((p) => p.introducedOn === null)).toBe(true)
  })
})
