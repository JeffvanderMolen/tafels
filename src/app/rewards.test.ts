import { describe, expect, it } from 'vitest'
import {
  currentStreak,
  initialRewards,
  lessonsOn,
  recordLesson,
  starsForLesson,
  weekDays,
} from './rewards'

const result = { firstTryCorrect: 12, total: 15 }

describe('vlammetje', () => {
  it('brandt na de eerste les', () => {
    const { state } = recordLesson(initialRewards, '2026-03-02', result)
    expect(currentStreak(state, '2026-03-02')).toBe(1)
  })

  it('groeit met een dag als je de volgende dag oefent', () => {
    let s = recordLesson(initialRewards, '2026-03-02', result).state
    s = recordLesson(s, '2026-03-03', result).state
    expect(currentStreak(s, '2026-03-03')).toBe(2)
    expect(s.bestStreak).toBe(2)
  })

  it('telt een extra les op dezelfde dag niet dubbel', () => {
    let s = recordLesson(initialRewards, '2026-03-02', result).state
    s = recordLesson(s, '2026-03-02', result).state
    expect(currentStreak(s, '2026-03-02')).toBe(1)
  })

  it('blijft de volgende dag nog staan zolang je nog niet geoefend hebt', () => {
    const s = recordLesson(initialRewards, '2026-03-02', result).state
    expect(currentStreak(s, '2026-03-03')).toBe(1)
  })

  it('begint opnieuw na een gemiste dag, maar het record blijft', () => {
    let s = recordLesson(initialRewards, '2026-03-02', result).state
    s = recordLesson(s, '2026-03-03', result).state
    expect(currentStreak(s, '2026-03-05')).toBe(0)
    s = recordLesson(s, '2026-03-05', result).state
    expect(currentStreak(s, '2026-03-05')).toBe(1)
    expect(s.bestStreak).toBe(2)
  })
})

describe('sterren', () => {
  it('geeft een ster per som die in één keer goed is, plus 3 voor de eerste les van de dag', () => {
    expect(starsForLesson(12, true)).toBe(15)
  })

  it('geeft 1 bonusster voor een extra les', () => {
    expect(starsForLesson(12, false)).toBe(13)
  })

  it('telt sterren op over lessen', () => {
    let s = recordLesson(initialRewards, '2026-03-02', result).state
    s = recordLesson(s, '2026-03-02', result).state
    expect(s.stars).toBe(15 + 13)
  })
})

describe('dagoverzicht', () => {
  it('telt het aantal lessen per dag', () => {
    let s = recordLesson(initialRewards, '2026-03-02', result).state
    s = recordLesson(s, '2026-03-02', result).state
    expect(lessonsOn(s, '2026-03-02')).toBe(2)
    expect(lessonsOn(s, '2026-03-03')).toBe(0)
  })

  it('geeft maandag tot en met zondag', () => {
    // 2026-03-04 is een woensdag.
    expect(weekDays('2026-03-04')).toEqual([
      '2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07', '2026-03-08',
    ])
    expect(weekDays('2026-03-08')[0]).toBe('2026-03-02')
  })
})
