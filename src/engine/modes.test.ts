import { describe, expect, it } from 'vitest'
import { addDays } from './dates'
import { factsFor } from './facts'
import { breaksOrder } from './lesson'
import {
  INFERRED_BOX_CORRECT,
  INFERRED_BOX_FAST,
  ISLAND_DONE_FRACTION,
  PLACEMENT_PER_GROUP,
  PLACEMENT_SIZE,
  buildPlacementTest,
  buildTablePractice,
  buildTestItems,
  learningPath,
  placementFromSample,
  placementGroup,
  scoreTest,
  testLength,
} from './modes'
import { isTestReady } from './packages'
import { getProgress, isKnown, progressKey } from './progress'
import { seededRng } from './random'
import { TODAY, record, settings } from './testHelpers'
import type { PlacementAnswer, ProgressMap } from './types'

const answerFor = (a: number, b: number, ok = true, ms = 1500): PlacementAnswer => ({
  factKey: `mul:${a}x${b}`,
  given: ok ? a * b : a * b + 1,
  ms,
})

describe('5.3 instaptoets als steekproef', () => {
  const items = buildPlacementTest(settings(), seededRng(1))
  const groupsOf = (list: { a: number; b: number }[]) => new Set(list.map(placementGroup))

  it('is kort: 30 sommen, allemaal verschillend', () => {
    expect(items).toHaveLength(PLACEMENT_SIZE)
    expect(new Set(items.map((i) => i.factKey)).size).toBe(PLACEMENT_SIZE)
  })

  it('vraagt alleen keersommen', () => {
    expect(items.every((i) => i.form === 'mul')).toBe(true)
  })

  it('vraagt uit elke groep minstens twee sommen, of alles als de groep kleiner is', () => {
    const all = factsFor(settings())
    for (const group of groupsOf(all)) {
      const size = all.filter((f) => placementGroup(f) === group).length
      const asked = items.filter((i) => placementGroup(i) === group).length
      expect(asked, group).toBeGreaterThanOrEqual(Math.min(PLACEMENT_PER_GROUP, size))
    }
  })

  it('vraagt altijd 7 × 8 en 8 × 7', () => {
    const keys = items.map((i) => i.factKey)
    expect(keys).toContain('mul:7x8')
    expect(keys).toContain('mul:8x7')
  })

  it('volgt de volgorderegels van een les', () => {
    for (let i = 1; i < items.length; i++) expect(breaksOrder(items.slice(0, i), items[i])).toBe(false)
  })

  it('vraagt alleen tafels die aan staan', () => {
    const few = buildPlacementTest(settings({ tables: [2, 3] }), seededRng(2))
    expect(few.every((i) => [2, 3].includes(i.a) || [2, 3].includes(i.b))).toBe(true)
    expect(few.length).toBeLessThanOrEqual(PLACEMENT_SIZE)
  })
})

describe('5.3 uitslag van de steekproef', () => {
  it('zet gevraagde sommen zoals de instaptoets: snel doos 3, traag doos 1, fout doos 0', () => {
    const p = placementFromSample(
      [answerFor(2, 5), answerFor(6, 7, true, 9000), answerFor(7, 8, false)],
      settings(),
      TODAY,
    )
    expect(getProgress(p, 'mul:2x5', 'mul')!.box).toBe(3)
    expect(getProgress(p, 'mul:6x7', 'mul')!.box).toBe(1)
    expect(getProgress(p, 'mul:7x8', 'mul')!.box).toBe(0)
  })

  it('zet een niet gevraagde som in doos 2 als zijn groep goed en snel ging', () => {
    // Groep basis:4 met 3 × 4 en 4 × 2 gevraagd.
    const p = placementFromSample([answerFor(3, 4), answerFor(4, 2)], settings(), TODAY)
    const inferred = getProgress(p, 'mul:4x4', 'mul')!
    expect(inferred.box).toBe(INFERRED_BOX_FAST)
    expect(inferred.seen).toBe(0)
    expect(inferred.introducedOn).toBeNull()
    expect(inferred.dueOn).toBe(addDays(TODAY, 2))
    expect(isKnown(inferred)).toBe(false)
  })

  it('zet hem in doos 1 als zijn groep goed maar niet helemaal snel ging', () => {
    const p = placementFromSample([answerFor(3, 4), answerFor(4, 2, true, 9000)], settings(), TODAY)
    expect(getProgress(p, 'mul:4x4', 'mul')!.box).toBe(INFERRED_BOX_CORRECT)
  })

  it('laat hem nieuw als er in zijn groep iets fout ging', () => {
    const p = placementFromSample([answerFor(7, 8), answerFor(8, 6, false)], settings(), TODAY)
    expect(getProgress(p, 'mul:8x8', 'mul')).toBeUndefined()
  })

  it('leidt niets af voor een groep die niet gevraagd is', () => {
    const p = placementFromSample([answerFor(3, 4)], settings(), TODAY)
    expect(getProgress(p, 'mul:9x9', 'mul')).toBeUndefined()
  })

  it('maakt nooit een som gekend zonder dat hij gevraagd is', () => {
    const all = factsFor(settings()).map((f) => answerFor(f.a, f.b))
    const p = placementFromSample(all.slice(0, 40), settings(), TODAY)
    const asked = new Set(all.slice(0, 40).map((a) => progressKey(a.factKey, 'mul')))
    for (const [key, fp] of Object.entries(p)) if (!asked.has(key)) expect(isKnown(fp)).toBe(false)
  })

  it('gebruikt de tempogrens van de laatste twee weken voor de toets', () => {
    const near = settings({ testDate: addDays(TODAY, 7) })
    const p = placementFromSample([answerFor(3, 4, true, 4000), answerFor(4, 2, true, 4000)], near, TODAY)
    expect(getProgress(p, 'mul:3x4', 'mul')!.box).toBe(1)
    expect(getProgress(p, 'mul:4x4', 'mul')!.box).toBe(INFERRED_BOX_CORRECT)
  })
})

describe('toetsmodus', () => {
  it('heeft bij een vast aantal precies zoveel sommen', () => {
    const items = buildTestItems(settings({ testKind: 'fixed', testCount: 30 }), seededRng(3))
    expect(items).toHaveLength(30)
    expect(new Set(items.map((i) => i.factKey)).size).toBe(30)
  })

  it('heeft bij een tempotoets genoeg sommen voor één per seconde', () => {
    const s = settings({ testKind: 'timed', testSeconds: 120 })
    expect(testLength(s)).toBe(120)
    expect(buildTestItems(s, seededRng(4))).toHaveLength(120)
  })

  it('herhaalt een som pas als alle andere geweest zijn, en nooit direct achter elkaar', () => {
    const s = settings({ tables: [2], testKind: 'timed', testSeconds: 60 })
    const items = buildTestItems(s, seededRng(5))
    const round = factsFor(s).length
    expect(new Set(items.slice(0, round).map((i) => i.factKey)).size).toBe(round)
    for (let i = 1; i < items.length; i++) expect(items[i].factKey).not.toBe(items[i - 1].factKey)
  })

  it('vraagt alleen keersommen uit de tafels die aan staan', () => {
    const items = buildTestItems(settings({ tables: [6, 7], testCount: 20 }), seededRng(6))
    expect(items.every((i) => i.form === 'mul' && ([6, 7].includes(i.a) || [6, 7].includes(i.b)))).toBe(true)
  })

  it('telt het aantal goed', () => {
    expect(
      scoreTest([
        { factKey: 'mul:7x8', form: 'mul', given: 56 },
        { factKey: 'mul:6x7', form: 'mul', given: 41 },
        { factKey: 'mul:3x4', form: 'mul', given: null },
      ]),
    ).toEqual({ correct: 1, answered: 3 })
  })
})

describe('tafel oefenen', () => {
  const items = buildTablePractice(7, seededRng(7))

  it('begint met het rijtje op volgorde', () => {
    expect(items.slice(0, 10).map((i) => `${i.a}x${i.b}`)).toEqual(
      Array.from({ length: 10 }, (_, i) => `${i + 1}x7`),
    )
  })

  it('doet daarna dezelfde sommen door elkaar', () => {
    const ordered = items.slice(0, 10).map((i) => i.factKey)
    const mixed = items.slice(10).map((i) => i.factKey)
    expect([...mixed].sort()).toEqual([...ordered].sort())
    expect(mixed).not.toEqual(ordered)
    expect(mixed[0]).not.toBe(ordered[9])
  })
})

describe('5.3 leerpad', () => {
  const known = (a: number, b: number, form: 'mul' | 'gapRight' | 'div' = 'mul', speed = 0.5) =>
    record(a, b, { box: 4, speed }, form)
  const mapOf = (...records: ReturnType<typeof record>[]): ProgressMap =>
    Object.fromEntries(records.map((r) => [progressKey(r.factKey, r.form), r]))
  const allKnown = (filter: (a: number, b: number) => boolean, form: 'mul' | 'gapRight' | 'div' = 'mul', speed = 0.5) =>
    factsFor(settings())
      .filter((f) => filter(f.a, f.b))
      .map((f) => known(f.a, f.b, form, speed))
  const isBase = (n: number) => [1, 2, 3, 4, 5, 10].includes(n)
  const isNew = (n: number) => n >= 6 && n <= 9

  it('heeft de eilanden uit 5.3 in volgorde', () => {
    expect(learningPath({}, settings({ divisionEnabled: true })).map((i) => i.id)).toEqual([
      'basis',
      'omdraaien',
      'nieuweTien',
      'vleksommen',
      'toetsklaar',
      'deelsommen',
    ])
  })

  it('begint bij de basis', () => {
    const path = learningPath({}, settings())
    expect(path[0].status).toBe('current')
    expect(path.slice(1).every((i) => i.status !== 'current')).toBe(true)
  })

  it('telt gekende sommen per eiland', () => {
    const path = learningPath(mapOf(known(2, 5), known(5, 2), known(7, 8)), settings())
    const basis = path.find((i) => i.id === 'basis')!
    const nieuweTien = path.find((i) => i.id === 'nieuweTien')!
    expect(basis.known).toBe(2)
    expect(nieuweTien.known).toBe(1)
    expect(nieuweTien.total).toBe(16)
  })

  it('schuift door naar omdraaien als de basis af is', () => {
    const path = learningPath(mapOf(...allKnown((a, b) => isBase(a) && isBase(b))), settings())
    expect(path[0]).toMatchObject({ id: 'basis', status: 'done', fraction: 1 })
    expect(path[1]).toMatchObject({ id: 'omdraaien', status: 'current' })
  })

  it('telt een eiland als af bij 90 procent, zodat één lastige som het pad niet tegenhoudt', () => {
    const basis = allKnown((a, b) => isBase(a) && isBase(b))
    const path = learningPath(mapOf(...basis.slice(1)), settings())
    expect(path[0].fraction).toBeGreaterThanOrEqual(ISLAND_DONE_FRACTION)
    expect(path[0].status).toBe('done')
  })

  it('telt vleksommen apart', () => {
    const path = learningPath(mapOf(known(7, 8, 'gapRight')), settings())
    expect(path.find((i) => i.id === 'vleksommen')!.known).toBe(1)
  })

  it('telt een som pas als toetsklaar als hij gekend en vlot is', () => {
    expect(isTestReady(known(7, 8, 'mul', 0.5))).toBe(false)
    expect(isTestReady(known(7, 8, 'mul', 0.8))).toBe(true)
    expect(isTestReady(record(7, 8, { box: 3, speed: 0.9 }))).toBe(false)
  })

  it('laat deelsommen uit staan tot de ouder ze aanzet', () => {
    const off = learningPath({}, settings({ divisionEnabled: false }))
    expect(off.find((i) => i.id === 'deelsommen')!.status).toBe('off')
    const on = learningPath(mapOf(known(7, 8, 'div')), settings({ divisionEnabled: true }))
    expect(on.find((i) => i.id === 'deelsommen')).toMatchObject({ status: 'next', known: 1 })
  })

  it('heeft alleen sommen uit de tafels die aan staan', () => {
    const path = learningPath({}, settings({ tables: [2, 5] }))
    expect(path.map((i) => i.id)).not.toContain('nieuweTien')
    const facts = factsFor(settings({ tables: [2, 5] }))
    const basis = path.find((i) => i.id === 'basis')!.total
    const omdraaien = path.find((i) => i.id === 'omdraaien')!.total
    expect(basis + omdraaien).toBe(facts.length)
    expect(path.find((i) => i.id === 'toetsklaar')!.total).toBe(facts.length)
  })

  it('blijft bij het huidige eiland als een later eiland al bijna af is', () => {
    const newDone = allKnown((a, b) => isNew(a) && isNew(b))
    const path = learningPath(mapOf(...newDone), settings())
    expect(path.find((i) => i.id === 'nieuweTien')!.status).toBe('next')
    expect(path[0].status).toBe('current')
  })
})
