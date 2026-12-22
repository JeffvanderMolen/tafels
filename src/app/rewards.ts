import { addDays, daysBetween } from '../engine'
import type { LocalDate, SessionMode } from '../engine'

export interface DayLog {
  lessons: number
  firstTryCorrect: number
  total: number
}

export interface RewardState {
  stars: number
  streak: number
  bestStreak: number
  lastDay: LocalDate | null
  days: Record<LocalDate, DayLog>
  /** Rustdagen (ziek of vrij): het vlammetje gaat er niet door uit, maar telt ze ook niet mee. */
  restDays: LocalDate[]
}

export const initialRewards: RewardState = {
  stars: 0,
  streak: 0,
  bestStreak: 0,
  lastDay: null,
  days: {},
  restDays: [],
}

/** Zijn alle dagen tussen `from` en `to` (allebei niet meegeteld) rustdagen? */
export function bridgedByRest(from: LocalDate, to: LocalDate, restDays: readonly LocalDate[]): boolean {
  const gap = daysBetween(from, to)
  for (let i = 1; i < gap; i++) if (!restDays.includes(addDays(from, i))) return false
  return gap >= 1
}

/** Is deze dag een rustdag? */
export function isRestDay(state: RewardState, day: LocalDate): boolean {
  return state.restDays.includes(day)
}

/** Ster per som die in één keer goed is, plus een bonus voor het oefenen zelf. */
export const FIRST_LESSON_BONUS = 3
export const EXTRA_LESSON_BONUS = 1

/** Het vlammetje: aantal dagen op rij geoefend, tot en met vandaag of gisteren. */
export function currentStreak(state: RewardState, today: LocalDate): number {
  if (!state.lastDay) return 0
  return daysBetween(state.lastDay, today) <= 1 || bridgedByRest(state.lastDay, today, state.restDays)
    ? state.streak
    : 0
}

/** Aantal dagelijkse lessen op een dag. Daarop telt de grens per dag. */
export function lessonsOn(state: RewardState, day: LocalDate): number {
  return state.days[day]?.lessons ?? 0
}

/** Heeft het kind op deze dag al iets geoefend, in welke vorm dan ook? */
export function practicedOn(state: RewardState, day: LocalDate): boolean {
  return state.days[day] !== undefined
}

export function starsForLesson(firstTryCorrect: number, isFirstLessonToday: boolean): number {
  return firstTryCorrect + (isFirstLessonToday ? FIRST_LESSON_BONUS : EXTRA_LESSON_BONUS)
}

export interface LessonResult {
  firstTryCorrect: number
  total: number
  /** Ontbreekt bij oudere sessies: dat waren altijd dagelijkse lessen. */
  mode?: SessionMode
}

/** Verwerk een afgeronde les in sterren, vlammetje en dagoverzicht. */
export function recordLesson(
  state: RewardState,
  today: LocalDate,
  result: LessonResult,
): { state: RewardState; starsEarned: number } {
  const previous = state.days[today]
  const isFirstToday = previous === undefined
  const starsEarned = starsForLesson(result.firstTryCorrect, isFirstToday)

  let streak = state.streak
  if (isFirstToday) {
    const continues =
      state.lastDay !== null && (state.lastDay === addDays(today, -1) || bridgedByRest(state.lastDay, today, state.restDays))
    streak = continues ? state.streak + 1 : 1
  }

  return {
    starsEarned,
    state: {
      stars: state.stars + starsEarned,
      streak,
      bestStreak: Math.max(state.bestStreak, streak),
      lastDay: today,
      restDays: state.restDays,
      days: {
        ...state.days,
        [today]: {
          lessons: (previous?.lessons ?? 0) + ((result.mode ?? 'daily') === 'daily' ? 1 : 0),
          firstTryCorrect: (previous?.firstTryCorrect ?? 0) + result.firstTryCorrect,
          total: (previous?.total ?? 0) + result.total,
        },
      },
    },
  }
}

/** Maandag tot en met zondag van de week waar `today` in valt. */
export function weekDays(today: LocalDate): LocalDate[] {
  const [y, m, d] = today.split('-').map(Number)
  const weekday = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => addDays(today, i - weekday))
}

/** Afgeronde sessie zoals hij is opgeslagen. */
export interface FinishedLesson {
  day: LocalDate
  startedAt: number
  finishedAt: number | null
  firstTryCorrect: number
  total: number
  mode?: SessionMode
}

/** Bouw sterren, vlammetje en dagoverzicht opnieuw op uit de opgeslagen sessies. */
export function rewardsFromSessions(
  sessions: readonly FinishedLesson[],
  restDays: readonly LocalDate[] = [],
): RewardState {
  return [...sessions]
    .filter((s) => s.finishedAt !== null)
    .sort((a, b) => a.startedAt - b.startedAt)
    .reduce((state, s) => recordLesson(state, s.day, s).state, { ...initialRewards, restDays: [...restDays] })
}
