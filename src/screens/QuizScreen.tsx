import { useCallback, useEffect, useRef, useState } from 'react'
import { clockText, promptParts } from '../app/format'
import { NumberPad, type PadKey } from '../components/NumberPad'
import { isCorrectAnswer, type Answer, type LessonItem } from '../engine'
import { useT } from '../i18n'

const MAX_DIGITS = 3

export interface QuizSummary {
  answers: Answer[]
  /** Item per antwoord, in dezelfde volgorde. */
  items: LessonItem[]
  durationMs: number
}

interface Props {
  items: LessonItem[]
  /** `null`: geen klok (instaptoets). Anders een zichtbare klok, die bij `limitMs` aftelt. */
  clock: null | { limitMs: number | null }
  onAnswer: (answer: Answer, correct: boolean) => void
  onFinish: (summary: QuizSummary) => void
  onQuit: () => void
}

/**
 * Toets zonder hulp: som, cijfertoetsen en meteen de volgende som. Voor de
 * instaptoets zonder klok, voor de toetsmodus met een zichtbare klok.
 */
export function QuizScreen({ items, clock, onAnswer, onFinish, onQuit }: Props) {
  const t = useT()
  const [index, setIndex] = useState(0)
  const [input, setInput] = useState('')
  const [finished, setFinished] = useState(false)
  const [startedAt] = useState(() => performance.now())
  const [now, setNow] = useState(startedAt)
  const shownAt = useRef(0)
  const answers = useRef<Answer[]>([])
  const asked = useRef<LessonItem[]>([])

  const current = items[index] ?? null
  const limitMs = clock?.limitMs ?? null

  const finish = useCallback(() => {
    if (finished) return
    setFinished(true)
    const durationMs = Math.round(
      limitMs === null ? performance.now() - startedAt : Math.min(limitMs, performance.now() - startedAt),
    )
    onFinish({ answers: answers.current, items: asked.current, durationMs })
  }, [finished, limitMs, onFinish, startedAt])

  // Klok laten lopen, en bij een tempotoets stoppen als de tijd om is.
  useEffect(() => {
    if (!clock || finished) return
    const id = setInterval(() => {
      const t = performance.now()
      setNow(t)
      if (limitMs !== null && t - startedAt >= limitMs) finish()
    }, 200)
    return () => clearInterval(id)
  }, [clock, finished, finish, limitMs, startedAt])

  // Tijd per som telt vanaf het moment dat de som in beeld komt.
  useEffect(() => {
    shownAt.current = performance.now()
  }, [index])

  const check = useCallback(() => {
    if (!current || finished || input === '') return
    const given = Number(input)
    const answer: Answer = {
      factKey: current.factKey,
      form: current.form,
      given,
      ms: Math.round(performance.now() - shownAt.current),
      attempt: 1,
    }
    answers.current = [...answers.current, answer]
    asked.current = [...asked.current, current]
    onAnswer(answer, isCorrectAnswer(current, given))
    setInput('')
    if (index + 1 >= items.length) finish()
    else setIndex(index + 1)
  }, [current, finished, input, onAnswer, index, items.length, finish])

  const press = useCallback(
    (key: PadKey) => {
      if (finished) return
      if (key === 'ok') check()
      else if (key === 'del') setInput((v) => v.slice(0, -1))
      else setInput((v) => (v.length >= MAX_DIGITS ? v : (v + key).replace(/^0+(?=\d)/, '')))
    },
    [finished, check],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key as PadKey)
      else if (e.key === 'Backspace') press('del')
      else if (e.key === 'Enter') {
        e.preventDefault()
        press('ok')
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [press])

  if (!current || finished) return null
  const { before, after } = promptParts(current)
  const elapsed = now - startedAt
  const fixedLength = limitMs === null
  const progress = fixedLength ? (index / items.length) * 100 : Math.min(100, (elapsed / limitMs) * 100)

  return (
    <div className="mx-auto max-w-[900px] px-5 pt-5 pb-10">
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
        <div className="h-5 flex-1 overflow-hidden rounded-full bg-black/20" aria-hidden="true">
          <i className="block h-full rounded-full bg-sun transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
        {clock && (
          <div className="rounded-full bg-white px-4 py-2 text-lg font-bold text-navy tabular-nums" data-testid="clock" aria-label={t.quiz.time}>
            ⏱ {clockText(limitMs === null ? elapsed : limitMs - elapsed)}
          </div>
        )}
        <div className="rounded-full bg-black/15 px-4 py-2 text-lg font-semibold text-white" data-testid="count">
          {fixedLength ? `${index}/${items.length}` : t.quiz.done(index)}
        </div>
      </div>

      <div
        key={index}
        data-testid="question"
        data-index={index}
        data-a={current.a}
        data-b={current.b}
        data-form={current.form}
        className="mt-5 animate-pop rounded-[28px] bg-card px-5 py-7 text-center shadow-[0_7px_0_rgba(0,0,0,.08)]"
      >
        <div className="text-[clamp(52px,10vw,92px)] leading-tight font-bold" data-testid="sum">
          {before && <span>{before} </span>}
          <span data-testid="answer" className="inline-block min-w-[1.6em] border-b-[5px] border-line px-1 text-center">
            {input || <span className="text-line">?</span>}
          </span>
          {after && <span> {after}</span>}
        </div>
      </div>

      <NumberPad onPress={press} disabled={false} />
    </div>
  )
}
