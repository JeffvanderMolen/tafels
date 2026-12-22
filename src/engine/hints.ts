import { BASE_FACTORS, NEW_FACTORS, isHardest, makeFact } from './facts'
import { expectedAnswer } from './progress'
import type { Fact, Form, Hint, LessonItem } from './types'

/**
 * Hint bij een getal boven de 10. Splitsen in tientallen en eenheden:
 * 12 × 7 = 10 × 7 + 2 × 7 = 70 + 14. Bij een rond getal via 10 ×: 20 × 7 is
 * het dubbele van 10 × 7.
 */
function bigHint(big: number, small: number, bigFirst: boolean): Hint {
  const sum = bigFirst ? `${big} × ${small}` : `${small} × ${big}`
  if (small === 10) return { kind: 'basic', text: `${sum}: zet een 0 achter de ${big}.` }
  const tens = Math.floor(big / 10) * 10
  const units = big - tens
  if (units === 0) {
    const times = tens / 10
    const via = bigFirst ? `10 × ${small}` : `${small} × 10`
    if (times === 5) {
      const hundred = bigFirst ? `100 × ${small}` : `${small} × 100`
      return { kind: 'split', text: `${sum} is de helft van ${hundred} = ${100 * small}.` }
    }
    const word = times === 2 ? 'het dubbele van' : `${times} keer`
    return { kind: 'split', text: `${sum} is ${word} ${via} = ${10 * small}.` }
  }
  const text = bigFirst
    ? `${sum} = ${tens} × ${small} + ${units} × ${small} = ${tens * small} + ${units * small}.`
    : `${sum} = ${small} × ${tens} + ${small} × ${units} = ${small * tens} + ${small * units}.`
  return { kind: 'split', text }
}

function multiplicationHint(a: number, b: number): Hint {
  if (a > 10) return bigHint(a, b, true)
  if (b > 10 && ![1, 2, 10].includes(a)) return bigHint(b, a, false)
  const fact = makeFact(a, b)
  if (isHardest(fact)) {
    return { kind: 'mnemonic', text: '5, 6, 7, 8: 56 = 7 × 8.' }
  }
  if (NEW_FACTORS.includes(a) && BASE_FACTORS.includes(b)) {
    return { kind: 'swap', text: `${a} × ${b} is hetzelfde als ${b} × ${a}.` }
  }
  switch (a) {
    case 1:
      return { kind: 'basic', text: `1 × ${b} is gewoon ${b}.` }
    case 2:
      return { kind: 'basic', text: `2 × ${b} is het dubbele van ${b}: ${b} + ${b}.` }
    case 3:
      return { kind: 'anchor', text: `3 × ${b} = 2 × ${b} + 1 × ${b} = ${2 * b} + ${b}.` }
    case 4:
      return { kind: 'anchor', text: `4 × ${b} = 5 × ${b} min 1 × ${b} = ${5 * b} min ${b}.` }
    case 5:
      return { kind: 'anchor', text: `5 × ${b} is de helft van 10 × ${b} = ${10 * b}.` }
    case 6:
      return { kind: 'anchor', text: `6 × ${b} = 5 × ${b} + 1 × ${b} = ${5 * b} + ${b}.` }
    case 7:
      return { kind: 'anchor', text: `7 × ${b} = 5 × ${b} + 2 × ${b} = ${5 * b} + ${2 * b}.` }
    case 8:
      return { kind: 'anchor', text: `8 × ${b} = 10 × ${b} min 2 × ${b} = ${10 * b} min ${2 * b}.` }
    case 9:
      return { kind: 'anchor', text: `9 × ${b} = 10 × ${b} min 1 × ${b} = ${10 * b} min ${b}.` }
    case 10:
      return { kind: 'basic', text: `10 × ${b}: zet een 0 achter de ${b}.` }
    default:
      return { kind: 'anchor', text: `Reken vanaf 10 × ${b} = ${10 * b}.` }
  }
}

/** Hint voor een som in een bepaalde vorm (5.4). */
export function hintFor(fact: Pick<Fact, 'a' | 'b'>, form: Form): Hint {
  const { a, b } = fact
  const product = a * b
  switch (form) {
    case 'mul':
      return multiplicationHint(a, b)
    case 'gapRight':
      return { kind: 'viaMultiplication', text: `Welke som uit de tafel van ${a} is ${product}?` }
    case 'gapLeft':
    case 'div':
      return { kind: 'viaMultiplication', text: `Welke som uit de tafel van ${b} is ${product}?` }
  }
}

export interface WrongAnswerHelp {
  answer: number
  message: string
  hint: Hint | null
}

/**
 * Hulp na een fout antwoord (5.4). Altijd het goede antwoord en dat de som
 * terugkomt. Vanaf de tweede fout op dezelfde som in de les ook een hint.
 */
export function helpAfterWrong(item: LessonItem, wrongCountInLesson: number): WrongAnswerHelp {
  const answer = expectedAnswer(item)
  return {
    answer,
    message: `Het antwoord is ${answer}. Deze som komt zo nog een keer.`,
    hint: wrongCountInLesson >= 2 ? hintFor(item, item.form) : null,
  }
}
