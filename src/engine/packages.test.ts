import { describe, expect, it } from 'vitest'
import { helpAfterWrong } from './hints'
import { allowedForms, buildLesson } from './lesson'
import { buildTablePractice, buildTestItems, learningPath } from './modes'
import {
  BIG_TABLES_SPEED_BONUS_MS,
  DIVISION_1_10,
  MIXED_1_10,
  PACKAGES,
  TABLES_11_12,
  TABLES_11_20,
  TABLES_TO_100,
  TIMES_TEN_NUMBERS,
  TABLES_15_20,
  HARD_TABLES_SPEED_BONUS_MS,
  TABLES_1_10,
  divisorOf,
  packageFor,
} from './packages'
import { applyAnswer, getProgress, isKnown, progressKey, speedLimitFor } from './progress'
import { seededRng } from './random'
import { TODAY, record, settings } from './testHelpers'
import type { FactProgress, ProgressMap } from './types'

const mapOf = (...records: FactProgress[]): ProgressMap =>
  Object.fromEntries(records.map((r) => [progressKey(r.factKey, r.form), r]))

const division = settings({ packageId: 'deelsommen-1-10' })

describe('oefenpakketten', () => {
  it('heeft Tafels 1 t/m 10 als standaard, ook voor een onbekend of ontbrekend pakket', () => {
    expect(settings().packageId).toBe('tafels-1-10')
    expect(packageFor(undefined)).toBe(TABLES_1_10)
    expect(packageFor('bestaat-niet')).toBe(TABLES_1_10)
    expect(packageFor('deelsommen-1-10')).toBe(DIVISION_1_10)
  })

  it('heeft unieke ids en elk pakket een leerpad', () => {
    expect(new Set(PACKAGES.map((p) => p.id)).size).toBe(PACKAGES.length)
    for (const p of PACKAGES) expect(p.path.length).toBeGreaterThan(0)
  })

  it('stelt met Tafels 1 t/m 10 precies dezelfde les samen als zonder pakket', () => {
    const progress = mapOf(record(7, 8, { box: 1 }), record(2, 3, { box: 4 }))
    const { packageId: _ignored, ...withoutPackage } = settings()
    const a = buildLesson(progress, settings({ packageId: 'tafels-1-10' }), TODAY, seededRng(9))
    const b = buildLesson(progress, withoutPackage as ReturnType<typeof settings>, TODAY, seededRng(9))
    expect(a).toEqual(b)
  })
})

describe('pakket Deelsommen 1 t/m 10', () => {
  it('vraagt een deelsom als (a × b) : b, dus 56 : 8 is mul:7x8 in de vorm div', () => {
    const facts = DIVISION_1_10.facts(division)
    expect(facts).toHaveLength(100)
    const f = facts.find((x) => x.key === 'mul:7x8')!
    expect(divisorOf(f)).toBe(8)
    expect(f.product / divisorOf(f)).toBe(7)
  })

  it('deelt alleen door de tafels die aan staan', () => {
    const facts = DIVISION_1_10.facts(settings({ tables: [7] }))
    expect(facts.map((f) => `${f.product}:${divisorOf(f)}`)).toEqual(
      Array.from({ length: 10 }, (_, i) => `${(i + 1) * 7}:7`),
    )
  })

  it('begint met hoogstens drie nieuwe deelsommen, door 1, 2, 5 of 10', () => {
    const lesson = buildLesson({}, division, TODAY, seededRng(1))
    expect(lesson).toHaveLength(3)
    expect(lesson.every((i) => i.form === 'div')).toBe(true)
    expect(lesson.every((i) => [1, 2, 5, 10].includes(i.b))).toBe(true)
  })

  it('begint met delen door 2 en bewaart delen door 1 voor het eind van de basis', () => {
    const order = [...DIVISION_1_10.facts(division)].sort(DIVISION_1_10.compareNew)
    expect(order.slice(0, 3).map((f) => `${f.product}:${f.b}`)).toEqual(['2:2', '4:2', '6:2'])
    expect(order.slice(30, 40).every((f) => f.b === 1)).toBe(true)
    expect(order[40].b).toBe(3)
  })

  it('laat delen door 3 en 4 pas komen als delen door 1, 2, 5 en 10 allemaal gezien zijn', () => {
    const basis = DIVISION_1_10.facts(division).filter((f) => [1, 2, 5, 10].includes(f.b))
    const seen = mapOf(...basis.map((f) => record(f.a, f.b, { box: 2, dueOn: '2026-03-10' }, 'div')))
    const lesson = buildLesson(seen, division, TODAY, seededRng(2))
    const fresh = lesson.filter((i) => !seen[progressKey(i.factKey, 'div')])
    expect(fresh.length).toBeGreaterThan(0)
    expect(fresh.every((i) => i.b === 3)).toBe(true)
  })

  it('zet deelsommen die aan de beurt zijn voorop, zwakste eerst', () => {
    const progress = mapOf(
      record(7, 8, { box: 0 }, 'div'),
      record(6, 7, { box: 2 }, 'div'),
      record(3, 4, { box: 1, dueOn: '2026-03-20' }, 'div'),
    )
    const lesson = buildLesson(progress, settings({ packageId: 'deelsommen-1-10', lessonSize: 2, newPerDay: 0 }), TODAY, seededRng(3))
    expect(lesson.map((i) => i.factKey).sort()).toEqual(['mul:6x7', 'mul:7x8'])
  })

  it('telt de voortgang van de keersom niet als voortgang op de deelsom', () => {
    const mulKnown = mapOf(...DIVISION_1_10.facts(division).map((f) => record(f.a, f.b, { box: 5 })))
    const lesson = buildLesson(mulKnown, division, TODAY, seededRng(4))
    expect(lesson).toHaveLength(3)
    expect(lesson.every((i) => i.form === 'div')).toBe(true)
  })

  it('vraagt alleen deelsommen, ook als een som al lang gekend is', () => {
    const fact = DIVISION_1_10.facts(division)[0]
    const progress = mapOf(record(fact.a, fact.b, { box: 5 }, 'div'), record(fact.a, fact.b, { box: 5 }))
    expect(allowedForms(fact, progress, division)).toEqual(['div'])
  })

  it('verwerkt een goed antwoord op de deelsom alleen in de deelsom', () => {
    const p = applyAnswer({}, { factKey: 'mul:7x8', form: 'div', given: 7, ms: 1500, attempt: 1 }, TODAY)
    expect(getProgress(p, 'mul:7x8', 'div')!.box).toBe(1)
    expect(getProgress(p, 'mul:7x8', 'mul')).toBeUndefined()
  })

  it('geeft bij een fout de hulp via de tafel van de deler', () => {
    const help = helpAfterWrong({ factKey: 'mul:7x8', form: 'div', a: 7, b: 8 }, 2)
    expect(help.answer).toBe(7)
    expect(help.hint).toMatchObject({ kind: 'viaMultiplication' })
    expect(help.hint?.text).toContain('tafel van 8')
  })

  it('heeft een eigen leerpad: door 1, 2, 5, 10, dan 3 en 4, dan 6 t/m 9, dan toetsklaar', () => {
    const path = learningPath({}, division)
    expect(path.map((i) => i.id)).toEqual(['deelBasis', 'deelDrieVier', 'deelNieuw', 'deelToetsklaar'])
    expect(path.map((i) => i.total)).toEqual([40, 20, 40, 100])
    expect(path[0].status).toBe('current')
  })

  it('kleurt het leerpad met gekende deelsommen', () => {
    const basis = DIVISION_1_10.facts(division).filter((f) => [1, 2, 5, 10].includes(f.b))
    const path = learningPath(mapOf(...basis.map((f) => record(f.a, f.b, { box: 4 }, 'div'))), division)
    expect(path[0]).toMatchObject({ status: 'done', known: 40 })
    expect(path[1].status).toBe('current')
  })

  it('maakt een toets met alleen deelsommen', () => {
    const items = buildTestItems({ ...division, testCount: 20 }, seededRng(5))
    expect(items).toHaveLength(20)
    expect(items.every((i) => i.form === 'div')).toBe(true)
  })

  it('oefent één deler: eerst 7 : 7 tot en met 70 : 7, daarna door elkaar', () => {
    const items = buildTablePractice(7, seededRng(6), DIVISION_1_10.primaryForm)
    expect(items.slice(0, 10).map((i) => `${i.a * i.b}:${i.b}`)).toEqual(
      Array.from({ length: 10 }, (_, i) => `${(i + 1) * 7}:7`),
    )
    expect(items.every((i) => i.form === 'div')).toBe(true)
  })

  it('laat bestaande keersom-voortgang ongemoeid als het kind deelsommen oefent', () => {
    const before = mapOf(record(7, 8, { box: 4 }))
    const after = applyAnswer(before, { factKey: 'mul:7x8', form: 'div', given: 7, ms: 1500, attempt: 1 }, TODAY)
    expect(after[progressKey('mul:7x8', 'mul')]).toEqual(before[progressKey('mul:7x8', 'mul')])
    expect(isKnown(getProgress(after, 'mul:7x8', 'mul'))).toBe(true)
  })
})

describe('pakket Tafels 11 en 12', () => {
  const big = settings({ packageId: 'tafels-11-12' })

  it('heeft de 40 sommen van de tafels van 11 en 12, los van de gekozen tafels', () => {
    const facts = TABLES_11_12.facts(settings({ tables: [2, 3] }))
    expect(facts).toHaveLength(40)
    expect(facts.every((f) => f.a >= 11 || f.b >= 11)).toBe(true)
    expect(facts.map((f) => f.key)).toContain('mul:12x7')
    expect(facts.map((f) => f.key)).toContain('mul:7x12')
    expect(TABLES_11_12.tables(settings({ tables: [2, 3] }))).toEqual([11, 12])
  })

  it('begint met hoogstens drie nieuwe sommen uit de tafel van 11, klein naar groot', () => {
    const lesson = buildLesson({}, big, TODAY, seededRng(1))
    expect(lesson.map((i) => i.factKey).sort()).toEqual(['mul:11x1', 'mul:11x2', 'mul:1x11'])
    expect(lesson.every((i) => i.form === 'mul')).toBe(true)
  })

  it('heeft een eigen maximum aan nieuwe sommen per dag, los van Tafels 1 t/m 10', () => {
    const today = mapOf(
      record(6, 7, { introducedOn: TODAY, dueOn: '2026-03-10' }),
      record(6, 8, { introducedOn: TODAY, dueOn: '2026-03-10' }),
      record(6, 9, { introducedOn: TODAY, dueOn: '2026-03-10' }),
    )
    expect(buildLesson(today, settings(), TODAY, seededRng(7)).filter((i) => !today[progressKey(i.factKey, 'mul')])).toHaveLength(0)
    expect(buildLesson(today, big, TODAY, seededRng(7))).toHaveLength(3)
  })

  it('laat de tafel van 12 pas komen als de tafel van 11 helemaal gezien is', () => {
    const eleven = TABLES_11_12.facts(big).filter((f) => f.a === 11 || f.b === 11)
    const seen = mapOf(...eleven.map((f) => record(f.a, f.b, { box: 2, dueOn: '2026-03-10' })))
    const lesson = buildLesson(seen, big, TODAY, seededRng(2))
    const fresh = lesson.filter((i) => !seen[progressKey(i.factKey, 'mul')])
    expect(fresh.map((i) => i.factKey).sort()).toEqual(['mul:12x1', 'mul:12x2', 'mul:1x12'])
  })

  it('vraagt geen sommen uit de tafels van 1 t/m 10, ook niet als die aan de beurt zijn', () => {
    const progress = mapOf(record(7, 8, { box: 0 }), record(11, 4, { box: 1 }))
    const lesson = buildLesson(progress, big, TODAY, seededRng(3))
    expect(lesson.map((i) => i.factKey)).not.toContain('mul:7x8')
    expect(lesson.map((i) => i.factKey)).toContain('mul:11x4')
  })

  it('geeft vleksommen vanaf doos 2 en nooit deelsommen', () => {
    const fact = TABLES_11_12.facts(big).find((f) => f.key === 'mul:12x7')!
    const withDivision = { ...big, divisionEnabled: true }
    expect(allowedForms(fact, mapOf(record(12, 7, { box: 1 })), withDivision)).toEqual(['mul'])
    expect(allowedForms(fact, mapOf(record(12, 7, { box: 5 })), withDivision)).toEqual(['mul', 'gapRight', 'gapLeft'])
  })

  it('heeft geen sommen gemeen met Tafels 1 t/m 10, dus de voortgang blijft gescheiden', () => {
    const keys1to10 = new Set(TABLES_1_10.facts(settings()).map((f) => f.key))
    expect(TABLES_11_12.facts(big).some((f) => keys1to10.has(f.key))).toBe(false)
  })

  it('heeft een leerpad: tafel van 11, tafel van 12, toetsklaar', () => {
    const path = learningPath({}, big)
    expect(path.map((i) => [i.id, i.total])).toEqual([
      ['elf', 20],
      ['twaalf', 20],
      ['groteToetsklaar', 40],
    ])
    expect(path[0].status).toBe('current')
  })

  it('maakt een toets en tafel oefenen met sommen tot 12 × 10', () => {
    const items = buildTestItems({ ...big, testCount: 40 }, seededRng(4))
    expect(new Set(items.map((i) => i.factKey)).size).toBe(40)
    const row = buildTablePractice(12, seededRng(5))
    expect(row.slice(0, 10).map((i) => i.a * i.b)).toEqual([12, 24, 36, 48, 60, 72, 84, 96, 108, 120])
  })

  it('heeft een raster met een rij per volgorde: 1 × 11 en 11 × 1', () => {
    const rows = TABLES_11_12.grid(big)
    expect(rows.map((r) => r.label)).toEqual(['× 11', '11 ×', '× 12', '12 ×'])
    expect(rows[1].cells[6].key).toBe('mul:11x7')
    expect(rows[2].cells[6].key).toBe('mul:7x12')
  })
})

describe('pakket Gemengd keer en delen', () => {
  const mixed = settings({ packageId: 'gemengd-1-10' })

  it('introduceert nieuwe sommen zoals Tafels 1 t/m 10, als keersom', () => {
    const lesson = buildLesson({}, mixed, TODAY, seededRng(1))
    const plain = buildLesson({}, settings(), TODAY, seededRng(1))
    expect(lesson.map((i) => i.factKey)).toEqual(plain.map((i) => i.factKey))
    expect(lesson.every((i) => i.form === 'mul')).toBe(true)
  })

  it('vraagt een som vanaf doos 2 ook als deelsom, zonder dat deelsommen aan staan', () => {
    const fact = MIXED_1_10.facts(mixed).find((f) => f.key === 'mul:6x9')!
    expect(allowedForms(fact, mapOf(record(6, 9, { box: 1 })), mixed)).toEqual(['mul'])
    expect(allowedForms(fact, mapOf(record(6, 9, { box: 2 })), mixed)).toContain('div')
    expect(mixed.divisionEnabled).toBe(false)
  })

  it('mengt in een les met bekende sommen keer- en deelsommen', () => {
    const progress = mapOf(...MIXED_1_10.facts(mixed).map((f) => record(f.a, f.b, { box: 3 })))
    const forms = new Set<string>()
    for (let seed = 1; seed <= 5; seed++) {
      for (const item of buildLesson(progress, mixed, TODAY, seededRng(seed))) forms.add(item.form)
    }
    expect(forms.has('mul')).toBe(true)
    expect(forms.has('div')).toBe(true)
  })

  it('maakt een toets met keer- en deelsommen door elkaar', () => {
    const items = buildTestItems({ ...mixed, testCount: 40 }, seededRng(5))
    const div = items.filter((i) => i.form === 'div').length
    expect(div).toBeGreaterThan(5)
    expect(div).toBeLessThan(35)
    expect(items.every((i) => i.form === 'mul' || i.form === 'div')).toBe(true)
  })

  it('houdt de toets van Tafels 1 t/m 10 gelijk', () => {
    const items = buildTestItems({ ...settings(), testCount: 30 }, seededRng(5))
    expect(items.every((i) => i.form === 'mul')).toBe(true)
  })

  it('heeft een leerpad: keersommen, deelsommen, toetsklaar', () => {
    expect(learningPath({}, mixed).map((i) => i.id)).toEqual(['keerGekend', 'deelGekend', 'gemengdToetsklaar'])
  })
})

describe('pakket Tafels 15 en 20', () => {
  const pkg = settings({ packageId: 'tafels-15-20' })

  it('heeft de 40 sommen van de tafels van 15 en 20', () => {
    const facts = TABLES_15_20.facts(pkg)
    expect(facts).toHaveLength(40)
    expect(facts.every((f) => [15, 20].includes(f.a) || [15, 20].includes(f.b))).toBe(true)
    expect(TABLES_15_20.tables(pkg)).toEqual([15, 20])
  })

  it('begint met de tafel van 20, dan pas 15', () => {
    const lesson = buildLesson({}, pkg, TODAY, seededRng(1))
    expect(lesson.map((i) => i.factKey).sort()).toEqual(['mul:1x20', 'mul:20x1', 'mul:20x2'])
    const order = [...TABLES_15_20.facts(pkg)].sort(TABLES_15_20.compareNew)
    expect(order.slice(0, 20).every((f) => f.a === 20 || f.b === 20)).toBe(true)
    expect(order[20].key).toBe('mul:15x1')
  })

  it('heeft een leerpad: tafel van 20, tafel van 15, toetsklaar', () => {
    expect(learningPath({}, pkg).map((i) => [i.id, i.total])).toEqual([
      ['twintig', 20],
      ['vijftien', 20],
      ['groteToetsklaar', 40],
    ])
  })

  it('geeft extra tijd: een antwoord in 6 seconden is nog snel', () => {
    expect(speedLimitFor(pkg, TODAY)).toBe(5000 + BIG_TABLES_SPEED_BONUS_MS)
    expect(speedLimitFor({ ...pkg, testDate: '2026-03-10' }, TODAY)).toBe(3000 + BIG_TABLES_SPEED_BONUS_MS)
    const p = applyAnswer({}, { factKey: 'mul:15x4', form: 'mul', given: 60, ms: 6000, attempt: 1 }, TODAY, pkg)
    expect(getProgress(p, 'mul:15x4', 'mul')!.box).toBe(1)
  })

  it('houdt de tempogrens van de andere pakketten gelijk', () => {
    expect(speedLimitFor(settings(), TODAY)).toBe(5000)
    expect(speedLimitFor(settings({ packageId: 'tafels-11-12' }), TODAY)).toBe(5000)
  })
})

describe('pakket Tafels 11 t/m 20', () => {
  const pkg = settings({ packageId: 'tafels-11-20' })

  it('heeft de 200 sommen van de tafels van 11 tot en met 20', () => {
    const facts = TABLES_11_20.facts(pkg)
    expect(facts).toHaveLength(200)
    expect(TABLES_11_20.tables(pkg)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20])
  })

  it('laat nieuwe sommen komen in de volgorde 11, 12, 20, 15, 13, 14, 16, 17, 18, 19', () => {
    const order = [...TABLES_11_20.facts(pkg)].sort(TABLES_11_20.compareNew)
    const tables = order.map((f) => (f.a > 10 ? f.a : f.b)).filter((t, i, all) => all.indexOf(t) === i)
    expect(tables).toEqual([11, 12, 20, 15, 13, 14, 16, 17, 18, 19])
  })

  it('neemt voortgang mee uit Tafels 11 en 12', () => {
    const eleven = TABLES_11_12.facts(settings()).map((f) => record(f.a, f.b, { box: 4, dueOn: '2026-03-20' }))
    const path = learningPath(mapOf(...eleven), pkg)
    expect(path[0]).toMatchObject({ id: 'elfTwaalf', known: 40, status: 'done' })
    expect(path[1]).toMatchObject({ id: 'vijftienTwintig', status: 'current' })
    const seen = mapOf(...eleven)
    const fresh = buildLesson(seen, pkg, TODAY, seededRng(3)).filter((i) => !seen[progressKey(i.factKey, 'mul')])
    expect(fresh).toHaveLength(3)
    expect(fresh.every((i) => i.a === 20 || i.b === 20)).toBe(true)
  })

  it('geeft 3 seconden extra tijd', () => {
    expect(speedLimitFor(pkg, TODAY)).toBe(5000 + HARD_TABLES_SPEED_BONUS_MS)
  })

  it('heeft een raster met twee rijen per tafel', () => {
    expect(TABLES_11_20.grid(pkg)).toHaveLength(20)
  })
})

describe('pakket Tafels tot en met 100', () => {
  const pkg = settings({ packageId: 'tafels-tot-100' })

  it('heeft keer tien met getallen tot 100 en de tafels van 25 en 50', () => {
    const keys = TABLES_TO_100.facts(pkg).map((f) => f.key)
    expect(keys).toHaveLength(60)
    expect(new Set(keys).size).toBe(60)
    expect(keys).toContain('mul:10x45')
    expect(keys).toContain('mul:45x10')
    expect(keys).toContain('mul:25x4')
    expect(keys).toContain('mul:6x50')
    expect(Math.max(...TABLES_TO_100.facts(pkg).map((f) => f.product))).toBeLessThan(1000)
  })

  it('begint met keer tien, dan 50, dan 25', () => {
    const order = [...TABLES_TO_100.facts(pkg)].sort(TABLES_TO_100.compareNew)
    expect(order.slice(0, 20).every((f) => TABLES_TO_100.islandOf(f) === 'keerTien')).toBe(true)
    expect(order.slice(20, 40).every((f) => f.a === 50 || f.b === 50)).toBe(true)
    expect(order.slice(40).every((f) => f.a === 25 || f.b === 25)).toBe(true)
    const lesson = buildLesson({}, pkg, TODAY, seededRng(1))
    expect(lesson.map((i) => i.factKey).sort()).toEqual(['mul:10x13', 'mul:13x10', 'mul:24x10'])
  })

  it('laat bij tafel oefenen alleen 25 en 50 kiezen', () => {
    expect(TABLES_TO_100.tables(pkg)).toEqual([25, 50])
  })

  it('heeft een leerpad en een raster met keer tien', () => {
    expect(learningPath({}, pkg).map((i) => [i.id, i.total])).toEqual([
      ['keerTien', 20],
      ['vijftig', 20],
      ['vijfentwintig', 20],
      ['groteToetsklaar', 60],
    ])
    const rows = TABLES_TO_100.grid(pkg)
    expect(rows.map((r) => r.label)).toEqual(['10 ×', '× 10', '× 50', '50 ×', '× 25', '25 ×'])
    expect(rows[0].cells.map((c) => c.b)).toEqual([...TIMES_TEN_NUMBERS])
  })
})
