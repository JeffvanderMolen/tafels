import { describe, expect, it } from 'vitest'
import { applyAnswer, progressKey } from './progress'
import { factKey, involvesEasyTable, isNewTen, islandOf, parseFactKey } from './facts'
import {
  arrange,
  breaksOrder,
  buildLesson,
  canStartLesson,
  newFactsIntroducedOn,
  requeueAfterWrong,
  showsTimer,
} from './lesson'
import { seededRng } from './random'
import { TODAY, allFactsIn, item, mapOf, record, settings } from './testHelpers'
import type { LessonItem, ProgressMap } from './types'

const seeds = Array.from({ length: 40 }, (_, i) => i + 1)

function hasAdjacentDuplicate(items: LessonItem[]): boolean {
  return items.some((it, i) => i > 0 && items[i - 1].factKey === it.factKey)
}

function longestTableRun(items: LessonItem[]): number {
  let longest = 0
  for (let t = 1; t <= 10; t++) {
    let run = 0
    for (const it of items) {
      run = it.a === t || it.b === t ? run + 1 : 0
      longest = Math.max(longest, run)
    }
  }
  return longest
}

describe('5.1 regel 7: geen zichtbare klok in de dagelijkse les', () => {
  it('toont alleen een klok in de toetsmodus', () => {
    expect(showsTimer('daily')).toBe(false)
    expect(showsTimer('table')).toBe(false)
    expect(showsTimer('placement')).toBe(false)
    expect(showsTimer('test')).toBe(true)
  })
})

describe('5.1 regel 3: foute som komt in dezelfde les terug', () => {
  const upcoming = [item(2, 3), item(4, 5), item(6, 2), item(3, 9), item(5, 5)]
  const wrong = item(7, 8)

  it('komt terug na twee of drie andere sommen', () => {
    const positions = new Set<number>()
    for (const seed of seeds) {
      const next = requeueAfterWrong(upcoming, wrong, seededRng(seed))
      const index = next.findIndex((i) => i.factKey === wrong.factKey)
      expect([2, 3]).toContain(index)
      positions.add(index)
      expect(next).toHaveLength(upcoming.length + 1)
    }
    expect(positions).toEqual(new Set([2, 3]))
  })

  it('komt aan het eind als er nog maar twee sommen over zijn', () => {
    const next = requeueAfterWrong(upcoming.slice(0, 2), wrong, seededRng(1))
    expect(next.map((i) => i.factKey)).toEqual([factKey(2, 3), factKey(4, 5), factKey(7, 8)])
  })

  it('zet er eerder gedane sommen tussen als de les bijna af is', () => {
    const done = [item(2, 3), item(4, 5), item(7, 8)]
    const next = requeueAfterWrong([], wrong, seededRng(1), done)
    expect(next).toHaveLength(3)
    expect(next[2].factKey).toBe(wrong.factKey)
    expect(hasAdjacentDuplicate(next)).toBe(false)
  })

  it('werkt samen met applyAnswer: fout zet de som in doos 0 en terug in de les', () => {
    let progress: ProgressMap = mapOf(record(7, 8, { box: 3 }))
    progress = applyAnswer(progress, { factKey: 'mul:7x8', form: 'mul', given: 54, ms: 2000, attempt: 1 }, TODAY)
    expect(progress[progressKey('mul:7x8', 'mul')].box).toBe(0)
    const next = requeueAfterWrong(upcoming, wrong, seededRng(3))
    expect(next.some((i) => i.factKey === 'mul:7x8')).toBe(true)
  })
})

describe('5.2 regel 1: eerst sommen die aan de beurt zijn, zwakste eerst', () => {
  it('neemt alle sommen die vandaag of eerder terug moesten komen', () => {
    const progress = {
      ...allFactsIn(4),
      ...mapOf(
        record(3, 4, { box: 1, dueOn: TODAY }),
        record(4, 3, { box: 2, dueOn: '2026-02-20' }),
        record(2, 9, { box: 1, dueOn: '2026-03-03' }),
      ),
    }
    const lesson = buildLesson(progress, settings(), TODAY, seededRng(1))
    const keys = lesson.map((i) => i.factKey)
    expect(keys).toContain('mul:3x4')
    expect(keys).toContain('mul:4x3')
    expect(keys).not.toContain('mul:2x9')
  })

  it('kiest de zwakste sommen als er meer aan de beurt zijn dan in de les passen', () => {
    const records = []
    for (let b = 1; b <= 10; b++) records.push(record(3, b, { box: 2 }))
    for (let b = 1; b <= 10; b++) records.push(record(4, b, { box: 0 }))
    const lesson = buildLesson(mapOf(...records), settings({ lessonSize: 10, newPerDay: 0 }), TODAY, seededRng(2))
    expect(lesson).toHaveLength(10)
    expect(lesson.every((i) => i.a === 4)).toBe(true)
  })
})

describe('5.2 regel 2: maximaal 3 nieuwe sommen per dag uit het volgende eiland', () => {
  it('geeft een lege voortgang 3 nieuwe sommen uit het basiseiland', () => {
    const lesson = buildLesson({}, settings(), TODAY, seededRng(1))
    expect(lesson).toHaveLength(3)
    expect(lesson.every((i) => islandOf(parseFactKey(i.factKey)) === 'basis')).toBe(true)
    expect(lesson.every((i) => [1, 2, 5, 10].includes(i.a) && [1, 2, 5, 10].includes(i.b))).toBe(true)
  })

  it('geeft nooit meer dan 3 nieuwe sommen, ook als dat is ingesteld', () => {
    const lesson = buildLesson({}, settings({ newPerDay: 8 }), TODAY, seededRng(1))
    expect(lesson).toHaveLength(3)
  })

  it('geeft in een tweede les op dezelfde dag geen nieuwe sommen meer', () => {
    let progress: ProgressMap = {}
    for (const it of buildLesson({}, settings(), TODAY, seededRng(1))) {
      progress = applyAnswer(progress, { factKey: it.factKey, form: it.form, given: it.a * it.b, ms: 1500, attempt: 1 }, TODAY)
    }
    expect(newFactsIntroducedOn(progress, TODAY)).toBe(3)
    const second = buildLesson(progress, settings(), TODAY, seededRng(2))
    expect(second.length).toBeGreaterThan(0)
    expect(second.every((i) => progress[progressKey(i.factKey, 'mul')] !== undefined)).toBe(true)
  })

  it('neemt nieuwe sommen alleen uit het volgende eiland', () => {
    // Basis gekend, op 2 × 6 en 6 × 2 na die nog nieuw zijn.
    const progress = allFactsIn(4)
    for (let a = 1; a <= 10; a++) {
      for (let b = 1; b <= 10; b++) {
        if (islandOf(parseFactKey(factKey(a, b))) !== 'basis') delete progress[progressKey(factKey(a, b), 'mul')]
      }
    }
    const lesson = buildLesson(progress, settings(), TODAY, seededRng(4))
    const newOnes = lesson.filter((i) => !progress[progressKey(i.factKey, 'mul')])
    expect(newOnes).toHaveLength(3)
    expect(newOnes.every((i) => islandOf(parseFactKey(i.factKey)) === 'omdraaien')).toBe(true)
  })

  it('wacht met het volgende eiland tot het huidige eiland is geïntroduceerd', () => {
    const progress = allFactsIn(4)
    delete progress[progressKey('mul:3x4', 'mul')]
    delete progress[progressKey('mul:6x7', 'mul')]
    const lesson = buildLesson(progress, settings(), TODAY, seededRng(1))
    const keys = lesson.map((i) => i.factKey)
    expect(keys).toContain('mul:3x4')
    expect(keys).not.toContain('mul:6x7')
  })
})

describe('5.2 regel 3: aanvullen met gekende sommen', () => {
  it('vult de les aan tot de ingestelde lengte met sommen uit doos 3 of hoger', () => {
    const progress = { ...allFactsIn(4), ...mapOf(record(3, 4, { box: 1 })) }
    const lesson = buildLesson(progress, settings({ lessonSize: 15 }), TODAY, seededRng(1))
    expect(lesson).toHaveLength(15)
    expect(lesson.map((i) => i.factKey)).toContain('mul:3x4')
  })

  it('neemt gekende sommen als onderhoud mee, ook als er veel zwakkere zijn', () => {
    const progress = { ...allFactsIn(1), ...mapOf(record(2, 2, { box: 5, dueOn: '2026-04-01' }), record(5, 5, { box: 5, dueOn: '2026-04-01' })) }
    for (const seed of seeds.slice(0, 10)) {
      const keys = buildLesson(progress, settings({ lessonSize: 15 }), TODAY, seededRng(seed)).map((i) => i.factKey)
      expect(keys).toHaveLength(15)
      expect(keys).toContain('mul:2x2')
      expect(keys).toContain('mul:5x5')
    }
  })

  it('vult een extra les aan met sommen die nog niet aan de beurt zijn, zwakkere vaker', () => {
    const progress = {
      ...allFactsIn(5),
      ...Object.fromEntries(
        Object.entries(allFactsIn(1)).filter(([, r]) => r.factKey.startsWith('mul:3x')),
      ),
    }
    let weak = 0
    let total = 0
    for (const seed of seeds) {
      const lesson = buildLesson(progress, settings({ lessonSize: 15 }), TODAY, seededRng(seed))
      expect(lesson).toHaveLength(15)
      weak += lesson.filter((i) => i.a === 3).length
      total += lesson.length
    }
    // 10 van de 100 sommen zitten in doos 1. Gelijk verdeeld zou dat 10% zijn.
    expect(weak / total).toBeGreaterThan(0.2)
  })
})

describe('maximaal 10 lessen per dag', () => {
  it('staat standaard 10 lessen per dag toe', () => {
    expect(canStartLesson(0, settings())).toBe(true)
    expect(canStartLesson(9, settings())).toBe(true)
    expect(canStartLesson(10, settings())).toBe(false)
  })

  it('volgt een andere ingestelde grens', () => {
    expect(canStartLesson(2, settings({ maxLessonsPerDay: 3 }))).toBe(true)
    expect(canStartLesson(3, settings({ maxLessonsPerDay: 3 }))).toBe(false)
  })
})

describe('5.2 regel 4: hussel met regels', () => {
  it('zet nooit twee keer dezelfde som achter elkaar', () => {
    const items = [item(7, 8), item(7, 8), item(3, 4), item(6, 9), item(2, 5)]
    for (const seed of seeds) {
      expect(hasAdjacentDuplicate(arrange(items, seededRng(seed)))).toBe(false)
    }
  })

  it('zet nooit meer dan drie sommen uit dezelfde tafel op rij', () => {
    for (const seed of seeds) {
      const lesson = buildLesson(allFactsIn(3, { dueOn: '2026-01-01' }), settings({ lessonSize: 20 }), TODAY, seededRng(seed))
      expect(lesson).toHaveLength(20)
      expect(longestTableRun(lesson)).toBeLessThanOrEqual(3)
      expect(hasAdjacentDuplicate(lesson)).toBe(false)
    }
  })

  it('herkent een vierde som uit dezelfde tafel als overtreding', () => {
    const run = [item(7, 2), item(3, 7), item(7, 7)]
    expect(breaksOrder(run, item(7, 9))).toBe(true)
    expect(breaksOrder(run, item(6, 9))).toBe(false)
  })

  it('bevat geen som twee keer in een nieuwe les', () => {
    const lesson = buildLesson(allFactsIn(3, { dueOn: '2026-01-01' }), settings({ lessonSize: 20 }), TODAY, seededRng(9))
    expect(new Set(lesson.map((i) => i.factKey)).size).toBe(lesson.length)
  })
})

describe('5.2 regel 5: tafels van 1 en 10 minder vaak', () => {
  it('komen minder vaak voor bij onderhoud', () => {
    // Van de 100 sommen bevatten er 36 een 1 of 10. Gelijk verdeeld zou dat 36% zijn.
    let easy = 0
    let total = 0
    for (const seed of seeds) {
      const lesson = buildLesson(allFactsIn(5), settings({ lessonSize: 15 }), TODAY, seededRng(seed))
      easy += lesson.filter((i) => involvesEasyTable(parseFactKey(i.factKey))).length
      total += lesson.length
    }
    expect(easy / total).toBeLessThan(0.3)
  })

  it('komen als laatste als er meer aan de beurt is dan past', () => {
    const records = []
    for (let b = 1; b <= 10; b++) records.push(record(1, b, { box: 1 }), record(3, b, { box: 1 }))
    const lesson = buildLesson(mapOf(...records), settings({ lessonSize: 9, newPerDay: 0 }), TODAY, seededRng(1))
    expect(lesson.filter((i) => i.a === 3 && i.b !== 1 && i.b !== 10)).toHaveLength(8)
  })
})

describe('5.2 regel 6: de nieuwe tien krijgen voorrang', () => {
  it('gaan voor bij sommen in dezelfde doos', () => {
    const records = []
    for (let a = 2; a <= 9; a++) {
      for (let b = 2; b <= 9; b++) records.push(record(a, b, { box: 1 }))
    }
    const lesson = buildLesson(mapOf(...records), settings({ lessonSize: 16, newPerDay: 0 }), TODAY, seededRng(1))
    expect(lesson).toHaveLength(16)
    expect(lesson.every((i) => isNewTen(parseFactKey(i.factKey)))).toBe(true)
  })

  it('geeft 7 × 8 en 8 × 7 extra herhaling zolang ze niet gekend zijn', () => {
    const progress = {
      ...allFactsIn(5),
      ...mapOf(record(7, 8, { box: 2, dueOn: '2026-03-05' }), record(8, 7, { box: 3, dueOn: '2026-03-08' })),
    }
    for (const seed of seeds.slice(0, 10)) {
      const keys = buildLesson(progress, settings(), TODAY, seededRng(seed)).map((i) => i.factKey)
      expect(keys).toContain('mul:7x8')
      expect(keys).toContain('mul:8x7')
    }
  })

  it('geeft geen extra herhaling meer als 7 × 8 gekend is', () => {
    const progress = allFactsIn(4, { dueOn: '2026-03-20' })
    const lessons = seeds.map((seed) => buildLesson(progress, settings({ lessonSize: 10 }), TODAY, seededRng(seed)))
    const withHardest = lessons.filter((l) => l.some((i) => i.factKey === 'mul:7x8'))
    expect(withHardest.length).toBeLessThan(lessons.length / 2)
  })
})

describe('5.2 regel 7: vleksommen pas vanaf doos 2', () => {
  function formsAcrossSeeds(progress: ProgressMap, divisionEnabled = false) {
    const forms = new Set<string>()
    for (const seed of seeds) {
      for (const it of buildLesson(progress, settings({ divisionEnabled }), TODAY, seededRng(seed))) forms.add(it.form)
    }
    return forms
  }

  it('vraagt een keersom in doos 0 of 1 nooit als vleksom', () => {
    const records = []
    for (let b = 1; b <= 10; b++) records.push(record(6, b, { box: 0 }), record(7, b, { box: 1 }))
    expect(formsAcrossSeeds(mapOf(...records))).toEqual(new Set(['mul']))
  })

  it('vraagt een keersom vanaf doos 2 soms als vleksom', () => {
    const records = []
    for (let b = 1; b <= 10; b++) records.push(record(6, b, { box: 2 }), record(7, b, { box: 2 }))
    const forms = formsAcrossSeeds(mapOf(...records))
    expect(forms).toContain('mul')
    expect(forms).toContain('gapRight')
    expect(forms).toContain('gapLeft')
    expect(forms).not.toContain('div')
  })

  it('vraagt deelsommen alleen als het pakket aan staat en de keersom gekend is', () => {
    expect(formsAcrossSeeds(allFactsIn(4, { dueOn: TODAY }))).not.toContain('div')
    expect(formsAcrossSeeds(allFactsIn(3, { dueOn: TODAY }), true)).not.toContain('div')
    expect(formsAcrossSeeds(allFactsIn(4, { dueOn: TODAY }), true)).toContain('div')
  })

  it('vraagt een vleksom die aan de beurt is niet als de keersom terugviel naar doos 0', () => {
    const progress = mapOf(record(6, 7, { box: 0 }), record(6, 7, { box: 3 }, 'gapLeft'))
    expect(formsAcrossSeeds(progress)).toEqual(new Set(['mul']))
  })
})
