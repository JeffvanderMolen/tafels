import { BASE_FACTORS, NEW_FACTORS, isHardest, makeFact } from './facts'
import { expectedAnswer } from './progress'
import type { Fact, Form, Hint, LessonItem, Locale } from './types'

/** De zinnen van de hints per taal. De sommen zelf zijn in elke taal gelijk. */
interface HintWords {
  putZero: (sum: string, n: number) => string
  half: (sum: string, hundred: string, value: number) => string
  double: (sum: string, via: string, value: number) => string
  times: (sum: string, times: number, via: string, value: number) => string
  minus: string
  swap: (a: number, b: number) => string
  one: (b: number) => string
  two: (b: number) => string
  five: (b: number) => string
  fromTen: (b: number) => string
  viaTable: (table: number, product: number) => string
  answer: (answer: number) => string
}

const WORDS: Record<Locale, HintWords> = {
  nl: {
    putZero: (sum, n) => `${sum}: zet een 0 achter de ${n}.`,
    half: (sum, hundred, value) => `${sum} is de helft van ${hundred} = ${value}.`,
    double: (sum, via, value) => `${sum} is het dubbele van ${via} = ${value}.`,
    times: (sum, times, via, value) => `${sum} is ${times} keer ${via} = ${value}.`,
    minus: 'min',
    swap: (a, b) => `${a} × ${b} is hetzelfde als ${b} × ${a}.`,
    one: (b) => `1 × ${b} is gewoon ${b}.`,
    two: (b) => `2 × ${b} is het dubbele van ${b}: ${b} + ${b}.`,
    five: (b) => `5 × ${b} is de helft van 10 × ${b} = ${10 * b}.`,
    fromTen: (b) => `Reken vanaf 10 × ${b} = ${10 * b}.`,
    viaTable: (table, product) => `Welke som uit de tafel van ${table} is ${product}?`,
    answer: (answer) => `Het antwoord is ${answer}. Deze som komt zo nog een keer.`,
  },
  en: {
    putZero: (sum, n) => `${sum}: put a 0 after the ${n}.`,
    half: (sum, hundred, value) => `${sum} is half of ${hundred} = ${value}.`,
    double: (sum, via, value) => `${sum} is double ${via} = ${value}.`,
    times: (sum, times, via, value) => `${sum} is ${times} times ${via} = ${value}.`,
    minus: 'minus',
    swap: (a, b) => `${a} × ${b} is the same as ${b} × ${a}.`,
    one: (b) => `1 × ${b} is just ${b}.`,
    two: (b) => `2 × ${b} is double ${b}: ${b} + ${b}.`,
    five: (b) => `5 × ${b} is half of 10 × ${b} = ${10 * b}.`,
    fromTen: (b) => `Count from 10 × ${b} = ${10 * b}.`,
    viaTable: (table, product) => `Which sum in the ${table} times table makes ${product}?`,
    answer: (answer) => `The answer is ${answer}. This sum will come back soon.`,
  },
  de: {
    putZero: (sum, n) => `${sum}: Häng eine 0 an die ${n}.`,
    half: (sum, hundred, value) => `${sum} ist die Hälfte von ${hundred} = ${value}.`,
    double: (sum, via, value) => `${sum} ist das Doppelte von ${via} = ${value}.`,
    times: (sum, times, via, value) => `${sum} ist ${times} mal ${via} = ${value}.`,
    minus: 'minus',
    swap: (a, b) => `${a} × ${b} ist dasselbe wie ${b} × ${a}.`,
    one: (b) => `1 × ${b} ist einfach ${b}.`,
    two: (b) => `2 × ${b} ist das Doppelte von ${b}: ${b} + ${b}.`,
    five: (b) => `5 × ${b} ist die Hälfte von 10 × ${b} = ${10 * b}.`,
    fromTen: (b) => `Rechne ab 10 × ${b} = ${10 * b}.`,
    viaTable: (table, product) => `Welche Aufgabe aus der ${table}er-Reihe ergibt ${product}?`,
    answer: (answer) => `Die Antwort ist ${answer}. Diese Aufgabe kommt gleich noch einmal.`,
  },
  fr: {
    putZero: (sum, n) => `${sum} : ajoute un 0 après le ${n}.`,
    half: (sum, hundred, value) => `${sum}, c'est la moitié de ${hundred} = ${value}.`,
    double: (sum, via, value) => `${sum}, c'est le double de ${via} = ${value}.`,
    times: (sum, times, via, value) => `${sum}, c'est ${times} fois ${via} = ${value}.`,
    minus: 'moins',
    swap: (a, b) => `${a} × ${b}, c'est pareil que ${b} × ${a}.`,
    one: (b) => `1 × ${b}, c'est simplement ${b}.`,
    two: (b) => `2 × ${b}, c'est le double de ${b} : ${b} + ${b}.`,
    five: (b) => `5 × ${b}, c'est la moitié de 10 × ${b} = ${10 * b}.`,
    fromTen: (b) => `Pars de 10 × ${b} = ${10 * b}.`,
    viaTable: (table, product) => `Quel calcul de la table de ${table} donne ${product} ?`,
    answer: (answer) => `La réponse est ${answer}. Ce calcul va revenir tout à l'heure.`,
  },
  es: {
    putZero: (sum, n) => `${sum}: pon un 0 detrás del ${n}.`,
    half: (sum, hundred, value) => `${sum} es la mitad de ${hundred} = ${value}.`,
    double: (sum, via, value) => `${sum} es el doble de ${via} = ${value}.`,
    times: (sum, times, via, value) => `${sum} es ${times} veces ${via} = ${value}.`,
    minus: 'menos',
    swap: (a, b) => `${a} × ${b} es lo mismo que ${b} × ${a}.`,
    one: (b) => `1 × ${b} es simplemente ${b}.`,
    two: (b) => `2 × ${b} es el doble de ${b}: ${b} + ${b}.`,
    five: (b) => `5 × ${b} es la mitad de 10 × ${b} = ${10 * b}.`,
    fromTen: (b) => `Empieza por 10 × ${b} = ${10 * b}.`,
    viaTable: (table, product) => `¿Qué operación de la tabla del ${table} da ${product}?`,
    answer: (answer) => `La respuesta es ${answer}. Esta operación volverá enseguida.`,
  },
  pt: {
    putZero: (sum, n) => `${sum}: coloque um 0 depois do ${n}.`,
    half: (sum, hundred, value) => `${sum} é a metade de ${hundred} = ${value}.`,
    double: (sum, via, value) => `${sum} é o dobro de ${via} = ${value}.`,
    times: (sum, times, via, value) => `${sum} é ${times} vezes ${via} = ${value}.`,
    minus: 'menos',
    swap: (a, b) => `${a} × ${b} é o mesmo que ${b} × ${a}.`,
    one: (b) => `1 × ${b} é simplesmente ${b}.`,
    two: (b) => `2 × ${b} é o dobro de ${b}: ${b} + ${b}.`,
    five: (b) => `5 × ${b} é a metade de 10 × ${b} = ${10 * b}.`,
    fromTen: (b) => `Comece por 10 × ${b} = ${10 * b}.`,
    viaTable: (table, product) => `Qual conta da tabuada do ${table} dá ${product}?`,
    answer: (answer) => `A resposta é ${answer}. Esta conta vai voltar daqui a pouco.`,
  },
}

/**
 * Hint bij een getal boven de 10. Splitsen in tientallen en eenheden:
 * 12 × 7 = 10 × 7 + 2 × 7 = 70 + 14. Bij een rond getal via 10 ×: 20 × 7 is
 * het dubbele van 10 × 7.
 */
function bigHint(big: number, small: number, bigFirst: boolean, w: HintWords): Hint {
  const sum = bigFirst ? `${big} × ${small}` : `${small} × ${big}`
  if (small === 10) return { kind: 'basic', text: w.putZero(sum, big) }
  const tens = Math.floor(big / 10) * 10
  const units = big - tens
  if (units === 0) {
    const times = tens / 10
    const via = bigFirst ? `10 × ${small}` : `${small} × 10`
    if (times === 5) {
      const hundred = bigFirst ? `100 × ${small}` : `${small} × 100`
      return { kind: 'split', text: w.half(sum, hundred, 100 * small) }
    }
    const text = times === 2 ? w.double(sum, via, 10 * small) : w.times(sum, times, via, 10 * small)
    return { kind: 'split', text }
  }
  const text = bigFirst
    ? `${sum} = ${tens} × ${small} + ${units} × ${small} = ${tens * small} + ${units * small}.`
    : `${sum} = ${small} × ${tens} + ${small} × ${units} = ${small * tens} + ${small * units}.`
  return { kind: 'split', text }
}

function multiplicationHint(a: number, b: number, w: HintWords): Hint {
  if (a > 10) return bigHint(a, b, true, w)
  if (b > 10 && ![1, 2, 10].includes(a)) return bigHint(b, a, false, w)
  const fact = makeFact(a, b)
  if (isHardest(fact)) {
    return { kind: 'mnemonic', text: '5, 6, 7, 8: 56 = 7 × 8.' }
  }
  if (NEW_FACTORS.includes(a) && BASE_FACTORS.includes(b)) {
    return { kind: 'swap', text: w.swap(a, b) }
  }
  const m = w.minus
  switch (a) {
    case 1:
      return { kind: 'basic', text: w.one(b) }
    case 2:
      return { kind: 'basic', text: w.two(b) }
    case 3:
      return { kind: 'anchor', text: `3 × ${b} = 2 × ${b} + 1 × ${b} = ${2 * b} + ${b}.` }
    case 4:
      return { kind: 'anchor', text: `4 × ${b} = 5 × ${b} ${m} 1 × ${b} = ${5 * b} ${m} ${b}.` }
    case 5:
      return { kind: 'anchor', text: w.five(b) }
    case 6:
      return { kind: 'anchor', text: `6 × ${b} = 5 × ${b} + 1 × ${b} = ${5 * b} + ${b}.` }
    case 7:
      return { kind: 'anchor', text: `7 × ${b} = 5 × ${b} + 2 × ${b} = ${5 * b} + ${2 * b}.` }
    case 8:
      return { kind: 'anchor', text: `8 × ${b} = 10 × ${b} ${m} 2 × ${b} = ${10 * b} ${m} ${2 * b}.` }
    case 9:
      return { kind: 'anchor', text: `9 × ${b} = 10 × ${b} ${m} 1 × ${b} = ${10 * b} ${m} ${b}.` }
    case 10:
      return { kind: 'basic', text: w.putZero(`10 × ${b}`, b) }
    default:
      return { kind: 'anchor', text: w.fromTen(b) }
  }
}

/** Hint voor een som in een bepaalde vorm (5.4), in de gekozen taal. */
export function hintFor(fact: Pick<Fact, 'a' | 'b'>, form: Form, locale: Locale = 'nl'): Hint {
  const { a, b } = fact
  const w = WORDS[locale]
  const product = a * b
  switch (form) {
    case 'mul':
      return multiplicationHint(a, b, w)
    case 'gapRight':
      return { kind: 'viaMultiplication', text: w.viaTable(a, product) }
    case 'gapLeft':
    case 'div':
      return { kind: 'viaMultiplication', text: w.viaTable(b, product) }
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
export function helpAfterWrong(item: LessonItem, wrongCountInLesson: number, locale: Locale = 'nl'): WrongAnswerHelp {
  const answer = expectedAnswer(item)
  return {
    answer,
    message: WORDS[locale].answer(answer),
    hint: wrongCountInLesson >= 2 ? hintFor(item, item.form, locale) : null,
  }
}
