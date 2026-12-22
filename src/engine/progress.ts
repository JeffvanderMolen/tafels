import { addDays, daysBetween } from './dates'
import { parseFactKey } from './facts'
import { packageFor } from './packages'
import type {
  Answer,
  FactProgress,
  Form,
  LessonItem,
  LocalDate,
  PlacementAnswer,
  ProgressMap,
  Settings,
} from './types'

export const MAX_BOX = 5
/** Dagen tot het volgende herhaalmoment per doos (5.1). Doos 0 komt ook in dezelfde les terug. */
export const BOX_INTERVAL_DAYS: readonly number[] = [1, 1, 2, 4, 7, 14]
/** Vanaf deze doos telt een som als gekend. */
export const KNOWN_BOX = 4

export const DEFAULT_SPEED_LIMIT_MS = 5000
export const FINAL_SPEED_LIMIT_MS = 3000
/** Laatste twee weken voor de toetsdatum. */
export const FINAL_PERIOD_DAYS = 14

const LEARN_RATE = 0.3
const FORGET_FACTOR = 0.5

export const defaultSettings: Settings = {
  tables: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  lessonSize: 15,
  newPerDay: 3,
  speedLimitMs: DEFAULT_SPEED_LIMIT_MS,
  testDate: null,
  divisionEnabled: false,
  maxLessonsPerDay: 10,
  testKind: 'fixed',
  testCount: 30,
  testSeconds: 120,
  packageId: 'tafels-1-10',
}

export function progressKey(factKey: string, form: Form): string {
  return `${factKey}#${form}`
}

export function getProgress(
  progress: ProgressMap,
  factKey: string,
  form: Form,
): FactProgress | undefined {
  return progress[progressKey(factKey, form)]
}

/** Tempogrens voor vandaag (5.1 regel 5). */
export function speedLimitFor(
  settings: Pick<Settings, 'speedLimitMs' | 'testDate'> & { packageId?: Settings['packageId'] },
  today: LocalDate,
): number {
  // Grotere sommen krijgen extra tijd van hun pakket, ook in de laatste twee weken.
  const bonus = packageFor(settings.packageId).speedBonusMs ?? 0
  if (settings.testDate) {
    const daysLeft = daysBetween(today, settings.testDate)
    if (daysLeft >= 0 && daysLeft <= FINAL_PERIOD_DAYS) {
      return Math.min(settings.speedLimitMs, FINAL_SPEED_LIMIT_MS) + bonus
    }
  }
  return settings.speedLimitMs + bonus
}

/**
 * Een som is gekend vanaf doos 4. Omdat een som maximaal één doos per dag stijgt,
 * is hij dan op minstens vier verschillende dagen goed en snel beantwoord.
 */
export function isKnown(fp: FactProgress | undefined): boolean {
  return fp !== undefined && fp.box >= KNOWN_BOX
}

export function expectedAnswer(item: Pick<LessonItem, 'form' | 'a' | 'b'>): number {
  switch (item.form) {
    case 'mul':
      return item.a * item.b
    case 'gapRight':
      return item.b
    case 'gapLeft':
      return item.a
    case 'div':
      return item.a
  }
}

export function isCorrectAnswer(item: Pick<LessonItem, 'form' | 'a' | 'b'>, given: number | null): boolean {
  return given !== null && given === expectedAnswer(item)
}

function freshRecord(factKey: string, form: Form, today: LocalDate): FactProgress {
  return {
    factKey,
    form,
    box: 0,
    seen: 0,
    wrong: 0,
    correctStreak: 0,
    power: 0,
    speed: 0,
    avgMs: 0,
    lastSeenOn: null,
    dueOn: today,
    introducedOn: today,
    lastBoxUpOn: null,
  }
}

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n))
}

/**
 * Verwerk één antwoord tot nieuwe voortgang (5.1). Geeft een nieuwe map terug;
 * de oude blijft ongewijzigd. Een som gaat alleen een doos omhoog als hij aan de
 * beurt is. Zo blijven de herhaalmomenten kloppen als er meerdere lessen per dag zijn.
 */
export function applyAnswer(
  progress: ProgressMap,
  answer: Answer,
  today: LocalDate,
  settings: Pick<Settings, 'speedLimitMs' | 'testDate'> = defaultSettings,
): ProgressMap {
  const fact = parseFactKey(answer.factKey)
  const key = progressKey(answer.factKey, answer.form)
  const existing = progress[key]
  const before = existing ?? freshRecord(answer.factKey, answer.form, today)
  const isDue = existing === undefined || existing.dueOn <= today
  const correct = isCorrectAnswer({ form: answer.form, a: fact.a, b: fact.b }, answer.given)
  const fast = correct && answer.ms <= speedLimitFor(settings, today)

  let box = before.box
  let lastBoxUpOn = before.lastBoxUpOn
  let power = before.power
  let speed = before.speed

  if (!correct) {
    box = 0
    power *= FORGET_FACTOR
    speed *= FORGET_FACTOR
  } else {
    power += (1 - power) * LEARN_RATE
    if (fast) {
      speed += (1 - speed) * LEARN_RATE
      if (isDue && lastBoxUpOn !== today && box < MAX_BOX) {
        box += 1
        lastBoxUpOn = today
      }
    }
  }

  const seen = before.seen + 1
  const after: FactProgress = {
    ...before,
    box,
    seen,
    wrong: before.wrong + (correct ? 0 : 1),
    correctStreak: correct ? before.correctStreak + 1 : 0,
    power: clamp01(power),
    speed: clamp01(speed),
    avgMs: Math.round((before.avgMs * before.seen + answer.ms) / seen),
    lastSeenOn: today,
    // Extra oefenen voor het herhaalmoment verschuift het herhaalmoment niet.
    dueOn: correct && !isDue ? before.dueOn : addDays(today, BOX_INTERVAL_DAYS[box]),
    lastBoxUpOn,
  }
  return { ...progress, [key]: after }
}

/**
 * Zet de uitslag van de instaptoets om in leerdozen (5.3).
 * Fout: doos 0 en vandaag nog oefenen. Goed maar traag: doos 1. Goed en snel: doos 3.
 */
export function placementFromTest(
  answers: readonly PlacementAnswer[],
  today: LocalDate,
  settings: Pick<Settings, 'speedLimitMs' | 'testDate'> = defaultSettings,
): ProgressMap {
  const limit = speedLimitFor(settings, today)
  const result: ProgressMap = {}
  for (const answer of answers) {
    const fact = parseFactKey(answer.factKey)
    const correct = isCorrectAnswer({ form: 'mul', a: fact.a, b: fact.b }, answer.given)
    const fast = correct && answer.ms <= limit
    const box = !correct ? 0 : fast ? 3 : 1
    const key = progressKey(answer.factKey, 'mul')
    const existing = result[key]
    if (existing && existing.box <= box) continue
    result[key] = {
      factKey: answer.factKey,
      form: 'mul',
      box,
      seen: 1,
      wrong: correct ? 0 : 1,
      correctStreak: correct ? 1 : 0,
      power: correct ? 0.5 : 0,
      speed: fast ? 0.5 : 0,
      avgMs: Math.round(answer.ms),
      lastSeenOn: today,
      dueOn: correct ? addDays(today, BOX_INTERVAL_DAYS[box]) : today,
      introducedOn: null,
      lastBoxUpOn: null,
    }
  }
  return result
}
