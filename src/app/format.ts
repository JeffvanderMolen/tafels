import type { LessonItem } from '../engine'
import type { Messages } from '../i18n'

/** Tekst links en rechts van het invulvak, bijvoorbeeld `7 ×` en `= 56`. */
export function promptParts(item: LessonItem): { before: string; after: string } {
  const product = item.a * item.b
  switch (item.form) {
    case 'mul':
      return { before: `${item.a} × ${item.b} =`, after: '' }
    case 'gapRight':
      return { before: `${item.a} ×`, after: `= ${product}` }
    case 'gapLeft':
      return { before: '', after: `× ${item.b} = ${product}` }
    case 'div':
      return { before: `${product} : ${item.b} =`, after: '' }
  }
}

/** De hele som met antwoord, voor feedback en het klaar-scherm. */
export function fullSum(item: LessonItem): string {
  const product = item.a * item.b
  return item.form === 'div'
    ? `${product} : ${item.b} = ${item.a}`
    : `${item.a} × ${item.b} = ${product}`
}

/** Minuten en seconden, bijvoorbeeld `1:05`. */
export function clockText(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** Naam van een profiel, of een nette vervanging als er nog geen naam is. */
export function profileName(learner: { name: string }, index: number, t: Messages): string {
  return learner.name.trim() || t.common.profile(index + 1)
}
