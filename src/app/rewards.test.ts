import { describe, expect, it } from 'vitest'
import {
  bridgedByRest,
  currentStreak,
  initialRewards,
  lessonsOn,
  practicedOn,
  recordLesson,
  rewardsFromSessions,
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

  it('telt alleen dagelijkse lessen mee voor de grens per dag', () => {
    let s = recordLesson(initialRewards, '2026-03-02', { ...result, mode: 'test' }).state
    s = recordLesson(s, '2026-03-02', { ...result, mode: 'table' }).state
    s = recordLesson(s, '2026-03-02', { ...result, mode: 'placement' }).state
    expect(lessonsOn(s, '2026-03-02')).toBe(0)
    expect(practicedOn(s, '2026-03-02')).toBe(true)
    s = recordLesson(s, '2026-03-02', { ...result, mode: 'daily' }).state
    expect(lessonsOn(s, '2026-03-02')).toBe(1)
  })

  it('laat ook een toets of tafel oefenen het vlammetje branden', () => {
    const s = recordLesson(initialRewards, '2026-03-02', { ...result, mode: 'test' }).state
    expect(currentStreak(s, '2026-03-02')).toBe(1)
  })

  it('geeft maandag tot en met zondag', () => {
    // 2026-03-04 is een woensdag.
    expect(weekDays('2026-03-04')).toEqual([
      '2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07', '2026-03-08',
    ])
    expect(weekDays('2026-03-08')[0]).toBe('2026-03-02')
  })
})

describe('na herladen', () => {
  it('bouwt sterren en vlammetje opnieuw op uit de sessies', () => {
    const sessions = [
      { day: '2026-03-03', startedAt: 3, finishedAt: 4, firstTryCorrect: 10, total: 15 },
      { day: '2026-03-02', startedAt: 1, finishedAt: 2, firstTryCorrect: 12, total: 15 },
      { day: '2026-03-03', startedAt: 5, finishedAt: null, firstTryCorrect: 0, total: 0 },
    ]
    let expected = recordLesson(initialRewards, '2026-03-02', sessions[1]).state
    expected = recordLesson(expected, '2026-03-03', sessions[0]).state
    expect(rewardsFromSessions(sessions)).toEqual(expected)
    expect(expected.stars).toBe(15 + 13)
    expect(expected.streak).toBe(2)
  })
})

describe('vlammetje bevriezen', () => {
  const result = { firstTryCorrect: 10, total: 15 }
  const resting = (...days: string[]) => ({ ...initialRewards, restDays: days })

  it('herkent een gat dat helemaal uit rustdagen bestaat', () => {
    expect(bridgedByRest('2026-03-02', '2026-03-05', ['2026-03-03', '2026-03-04'])).toBe(true)
    expect(bridgedByRest('2026-03-02', '2026-03-05', ['2026-03-03'])).toBe(false)
    expect(bridgedByRest('2026-03-02', '2026-03-03', [])).toBe(true)
  })

  it('laat het vlammetje branden over een zieke dag, zonder die dag mee te tellen', () => {
    let s = recordLesson(resting('2026-03-03'), '2026-03-02', result).state
    expect(currentStreak(s, '2026-03-04')).toBe(1)
    s = recordLesson(s, '2026-03-04', result).state
    expect(currentStreak(s, '2026-03-04')).toBe(2)
  })

  it('laat het vlammetje uitgaan als er een gewone dag tussen zit', () => {
    let s = recordLesson(resting('2026-03-03'), '2026-03-02', result).state
    expect(currentStreak(s, '2026-03-05')).toBe(0)
    s = recordLesson(s, '2026-03-05', result).state
    expect(currentStreak(s, '2026-03-05')).toBe(1)
  })

  it('neemt rustdagen mee bij het opnieuw opbouwen uit sessies', () => {
    const sessions = [
      { day: '2026-03-02', startedAt: 1, finishedAt: 2, firstTryCorrect: 5, total: 5 },
      { day: '2026-03-05', startedAt: 3, finishedAt: 4, firstTryCorrect: 5, total: 5 },
    ]
    expect(rewardsFromSessions(sessions).streak).toBe(1)
    expect(rewardsFromSessions(sessions, ['2026-03-03', '2026-03-04']).streak).toBe(2)
  })
})
