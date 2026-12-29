import { speak, spokenSum } from '../app/speech'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Answer, LessonItem, WrongAnswerHelp } from '../engine'
import { answerCurrent, isFinished, nextItem, startRun, type LessonRun } from '../app/lessonRun'
import { fullSum, promptParts } from '../app/format'
import { NumberPad, type PadKey } from '../components/NumberPad'
import { hintFor } from '../engine'
import { useLocale, useT } from '../i18n'

const MAX_DIGITS = 3

interface Feedback {
  correct: boolean
  item: LessonItem
  help: WrongAnswerHelp | null
  praise: string
}

export interface LessonSummary {
  firstTryCorrect: number
  total: number
  missed: LessonItem[]
}

interface Props {
  items: LessonItem[]
  onAnswer: (answer: Answer, correct: boolean) => void
  onFinish: (summary: LessonSummary) => void
  onQuit: () => void
  /** Lees elke som voor, met een knop om hem nog een keer te horen. */
  readAloud?: boolean
}

export function LessonScreen({ items, onAnswer, onFinish, onQuit, readAloud = false }: Props) {
  const t = useT()
  const locale = useLocale()
  const [run, setRun] = useState<LessonRun>(() => startRun(items))
  const [input, setInput] = useState('')
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  // Na de laatste som: niets meer tonen of aannemen terwijl de les wordt opgeslagen.
  const [finished, setFinished] = useState(false)
  const shownAt = useRef(0)
  const nextButton = useRef<HTMLButtonElement>(null)

  const current = run.current

  useEffect(() => {
    shownAt.current = performance.now()
  }, [current, run.answered.length])

  // Voorlezen bij elke nieuwe som, één keer per som.
  const spokenFor = useRef<string | null>(null)
  useEffect(() => {
    const id = current ? `${current.factKey}-${current.form}-${run.answered.length}` : null
    if (!readAloud || !current || finished || spokenFor.current === id) return
    spokenFor.current = id
    speak(spokenSum(current, locale), locale)
  }, [readAloud, current, run.answered.length, finished, locale])

  useEffect(() => {
    if (feedback) nextButton.current?.focus()
  }, [feedback])

  const check = useCallback(() => {
    if (!current || feedback || finished || input === '') return
    const ms = performance.now() - shownAt.current
    const outcome = answerCurrent(run, Number(input), ms, Math.random)
    onAnswer(outcome.answer, outcome.correct)
    setRun(outcome.run)
    setFeedback({
      correct: outcome.correct,
      item: current,
      help: outcome.help,
      praise: t.lesson.praise[Math.floor(Math.random() * t.lesson.praise.length)],
    })
  }, [current, feedback, finished, input, run, onAnswer, t])

  const goOn = useCallback(() => {
    if (!feedback || finished) return
    const next = nextItem(run)
    setFeedback(null)
    setInput('')
    if (isFinished(next)) {
      setFinished(true)
      onFinish({ firstTryCorrect: next.firstTryCorrect, total: next.total, missed: next.missed })
    } else {
      setRun(next)
    }
  }, [feedback, finished, run, onFinish])

  const press = useCallback(
    (key: PadKey) => {
      if (feedback) return
      if (key === 'ok') check()
      else if (key === 'del') setInput((v) => v.slice(0, -1))
      else setInput((v) => (v.length >= MAX_DIGITS ? v : (v + key).replace(/^0+(?=\d)/, '')))
    },
    [feedback, check],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (feedback) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          goOn()
        }
        return
      }
      if (/^\d$/.test(e.key)) press(e.key as PadKey)
      else if (e.key === 'Backspace') press('del')
      else if (e.key === 'Enter') {
        e.preventDefault()
        press('ok')
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [feedback, goOn, press])

  if (!current || finished) return null
  const { before, after } = promptParts(current)
  const progress = run.total === 0 ? 0 : (run.done / run.total) * 100
  const answerBox = (
    <span
      data-testid="answer"
      className="inline-block min-w-[1.6em] border-b-[5px] border-line px-1 text-center"
    >
      {input || <span className="text-line">?</span>}
    </span>
  )

  return (
    <div className="mx-auto max-w-[900px] px-5 pt-5 pb-48">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={onQuit}
          aria-label={t.lesson.stop}
          className="grid size-16 shrink-0 place-items-center rounded-full bg-black/20 text-white"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
        <div
          className="h-5 flex-1 overflow-hidden rounded-full bg-black/20"
          role="progressbar"
          aria-label={t.lesson.progress}
          aria-valuemin={0}
          aria-valuemax={run.total}
          aria-valuenow={run.done}
        >
          <i className="block h-full rounded-full bg-sun transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
        {readAloud && (
          <button
            type="button"
            onClick={() => speak(spokenSum(current, locale), locale)}
            aria-label={t.lesson.readAloud}
            className="grid size-16 shrink-0 place-items-center rounded-full bg-black/15 text-2xl text-white"
          >
            🔊
          </button>
        )}
        <div className="rounded-full bg-black/15 px-4 py-2 text-lg font-semibold text-white" data-testid="count">
          {run.done}/{run.total}
        </div>
      </div>

      <div
        key={`${current.factKey}-${current.form}-${run.answered.length}`}
        data-testid="question"
        data-a={current.a}
        data-b={current.b}
        data-form={current.form}
        className={`mt-5 rounded-[28px] bg-card px-5 py-7 text-center shadow-[0_7px_0_rgba(0,0,0,.08)] ${
          feedback && !feedback.correct ? 'animate-shake' : 'animate-pop'
        }`}
      >
        {run.isRetry && (
          <div className="mb-2 inline-block rounded-full bg-tile px-3 py-1 text-[15px] text-soft">{t.lesson.again}</div>
        )}
        <div className="text-[clamp(52px,10vw,92px)] leading-tight font-bold" data-testid="sum">
          {before && <span>{before} </span>}
          {answerBox}
          {after && <span> {after}</span>}
        </div>
      </div>

      <NumberPad onPress={press} disabled={feedback !== null} />

      <div
        role="status"
        aria-live="polite"
        className={`fixed inset-x-0 bottom-0 z-20 px-5 pt-5 pb-[calc(20px+env(safe-area-inset-bottom))] text-white transition-transform duration-200 ${
          feedback ? 'translate-y-0' : 'invisible translate-y-[110%]'
        } ${feedback?.correct ? 'bg-ok' : 'bg-no'}`}
      >
        {feedback && (
          <div className="mx-auto flex max-w-[900px] flex-wrap items-center gap-4">
            <div>
              <h3 className="text-3xl font-bold">{feedback.correct ? feedback.praise : t.lesson.almost}</h3>
              <p className="mt-1 text-xl">
                {feedback.correct ? fullSum(feedback.item) : feedback.help && t.lesson.wrong(feedback.help.answer)}
              </p>
              {feedback.help?.hint && (
                <p className="mt-1 text-xl font-semibold">{hintFor(feedback.item, feedback.item.form, locale).text}</p>
              )}
            </div>
            <button
              ref={nextButton}
              type="button"
              onClick={goOn}
              className={`ml-auto min-h-16 rounded-[18px] bg-white px-8 text-[22px] font-bold shadow-[0_5px_0_rgba(0,0,0,.18)] ${
                feedback.correct ? 'text-ok-dark' : 'text-no-dark'
              }`}
            >
              {t.common.next}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
