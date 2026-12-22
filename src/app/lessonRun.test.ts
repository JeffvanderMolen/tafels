import { describe, expect, it } from 'vitest'
import { seededRng, type LessonItem } from '../engine'
import { answerCurrent, isFinished, nextItem, startRun, type LessonRun } from './lessonRun'
import { fullSum, promptParts } from './format'

function item(a: number, b: number, form: LessonItem['form'] = 'mul'): LessonItem {
  return { factKey: `mul:${a}x${b}`, form, a, b }
}

const items = [item(2, 3), item(4, 5), item(6, 7), item(7, 8), item(9, 9)]

function correctAnswer(it: LessonItem): number {
  return it.form === 'mul' ? it.a * it.b : it.form === 'gapRight' ? it.b : it.a
}

describe('een les doorlopen', () => {
  it('telt een som die bewust twee keer in de les staat niet als herkansing', () => {
    // Zoals bij tafel oefenen: eerst op volgorde, daarna dezelfde sommen door elkaar.
    let run = startRun([item(1, 7), item(2, 7), item(2, 7), item(1, 7)])
    const rng = seededRng(3)
    const retries: boolean[] = []
    while (!isFinished(run)) {
      retries.push(run.isRetry)
      const outcome = answerCurrent(run, correctAnswer(run.current!), 1500, rng)
      expect(outcome.answer.attempt).toBe(1)
      run = nextItem(outcome.run)
    }
    expect(retries).toEqual([false, false, false, false])
    expect(run.firstTryCorrect).toBe(4)
  })

  it('eindigt na alle sommen goed, alles in één keer', () => {
    let run = startRun(items)
    const rng = seededRng(1)
    while (!isFinished(run)) {
      run = answerCurrent(run, correctAnswer(run.current!), 1500, rng).run
      run = nextItem(run)
    }
    expect(run.done).toBe(5)
    expect(run.firstTryCorrect).toBe(5)
    expect(run.missed).toEqual([])
  })

  it('laat een foute som terugkomen en telt hem niet als in één keer goed', () => {
    let run = startRun(items)
    const rng = seededRng(2)
    const first = run.current!
    const outcome = answerCurrent(run, 999, 1500, rng)
    expect(outcome.correct).toBe(false)
    expect(outcome.help?.answer).toBe(6)
    expect(outcome.help?.hint).toBeNull()
    run = nextItem(outcome.run)

    let retries = 0
    while (!isFinished(run)) {
      if (run.current!.factKey === first.factKey) {
        expect(run.isRetry).toBe(true)
        retries++
      }
      run = nextItem(answerCurrent(run, correctAnswer(run.current!), 1500, rng).run)
    }
    expect(retries).toBe(1)
    expect(run.done).toBe(5)
    expect(run.firstTryCorrect).toBe(4)
    expect(run.missed.map((m) => m.factKey)).toEqual([first.factKey])
  })

  it('geeft een hint bij de tweede fout op dezelfde som', () => {
    let run: LessonRun = startRun([item(6, 8), item(2, 2), item(3, 3)])
    const rng = seededRng(3)
    run = nextItem(answerCurrent(run, 1, 1000, rng).run)
    while (run.current!.factKey !== 'mul:6x8') run = nextItem(answerCurrent(run, correctAnswer(run.current!), 1000, rng).run)
    const second = answerCurrent(run, 1, 1000, rng)
    expect(second.help?.hint?.text).toBe('6 × 8 = 5 × 8 + 1 × 8 = 40 + 8.')
    expect(second.answer.attempt).toBe(2)
  })
})

describe('somweergave', () => {
  it('zet het invulvak op de goede plek', () => {
    expect(promptParts(item(7, 8))).toEqual({ before: '7 × 8 =', after: '' })
    expect(promptParts(item(7, 8, 'gapRight'))).toEqual({ before: '7 ×', after: '= 56' })
    expect(promptParts(item(7, 8, 'gapLeft'))).toEqual({ before: '', after: '× 8 = 56' })
    expect(promptParts(item(7, 8, 'div'))).toEqual({ before: '56 : 8 =', after: '' })
  })

  it('schrijft de hele som uit', () => {
    expect(fullSum(item(7, 8))).toBe('7 × 8 = 56')
    expect(fullSum(item(7, 8, 'div'))).toBe('56 : 8 = 7')
  })
})
