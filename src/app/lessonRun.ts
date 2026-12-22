import {
  helpAfterWrong,
  isCorrectAnswer,
  requeueAfterWrong,
  type Answer,
  type LessonItem,
  type Rng,
  type WrongAnswerHelp,
} from '../engine'

/** De toestand van een lopende les. */
export interface LessonRun {
  current: LessonItem | null
  queue: LessonItem[]
  /** Aantal sommen waarmee de les begon. */
  total: number
  /** Aantal sommen dat (eventueel na een herkansing) goed is. */
  done: number
  firstTryCorrect: number
  /** Is de huidige som een herkansing? */
  isRetry: boolean
  attempts: Record<string, number>
  wrongCounts: Record<string, number>
  answered: LessonItem[]
  missed: LessonItem[]
}

export function startRun(items: readonly LessonItem[]): LessonRun {
  return {
    current: items[0] ?? null,
    queue: items.slice(1),
    total: items.length,
    done: 0,
    firstTryCorrect: 0,
    isRetry: false,
    attempts: {},
    wrongCounts: {},
    answered: [],
    missed: [],
  }
}

export interface AnswerOutcome {
  run: LessonRun
  answer: Answer
  correct: boolean
  help: WrongAnswerHelp | null
}

/** Verwerk een antwoord op de huidige som. De som blijft staan tot `nextItem`. */
export function answerCurrent(run: LessonRun, given: number | null, ms: number, rng: Rng): AnswerOutcome {
  const item = run.current
  if (!item) throw new Error('Er is geen som om te beantwoorden')
  const key = item.factKey
  const attempt = (run.attempts[key] ?? 0) + 1
  const correct = isCorrectAnswer(item, given)
  const answer: Answer = { factKey: key, form: item.form, given, ms: Math.round(ms), attempt }
  const attempts = { ...run.attempts, [key]: attempt }
  const answered = [...run.answered, item]

  if (correct) {
    // Goed: komt dezelfde som later in de les nog eens voor (zoals bij tafel oefenen),
    // dan is dat een nieuwe vraag en geen herkansing.
    const { [key]: _done, ...stillOpen } = attempts
    return {
      correct,
      answer,
      help: null,
      run: {
        ...run,
        attempts: stillOpen,
        answered,
        done: run.done + 1,
        firstTryCorrect: run.firstTryCorrect + (attempt === 1 ? 1 : 0),
      },
    }
  }

  const wrongCount = (run.wrongCounts[key] ?? 0) + 1
  return {
    correct,
    answer,
    help: helpAfterWrong(item, wrongCount),
    run: {
      ...run,
      attempts,
      answered,
      wrongCounts: { ...run.wrongCounts, [key]: wrongCount },
      missed: run.missed.some((m) => m.factKey === key) ? run.missed : [...run.missed, item],
      queue: requeueAfterWrong(run.queue, item, rng, run.answered),
    },
  }
}

export function nextItem(run: LessonRun): LessonRun {
  const [current = null, ...queue] = run.queue
  return {
    ...run,
    current,
    queue,
    isRetry: current !== null && (run.attempts[current.factKey] ?? 0) > 0,
  }
}

export function isFinished(run: LessonRun): boolean {
  return run.current === null
}
