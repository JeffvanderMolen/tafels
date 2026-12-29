import type { LessonItem, Locale } from '../engine'
import { MESSAGES } from '../i18n/messages'

/** De som als gesproken zin, bijvoorbeeld `7 keer 8` of `56 gedeeld door 8`. */
export function spokenSum(item: Pick<LessonItem, 'a' | 'b' | 'form'>, locale: Locale = 'nl'): string {
  const product = item.a * item.b
  const s = MESSAGES[locale].speech
  switch (item.form) {
    case 'mul':
      return s.mul(item.a, item.b)
    case 'gapRight':
      return s.gapRight(item.a, product)
    case 'gapLeft':
      return s.gapLeft(item.b, product)
    case 'div':
      return s.div(product, item.b)
  }
}

/** De voorkeursstem per taal, als die er is. */
const PREFERRED: Record<Locale, string> = { nl: 'nl-nl', en: 'en-gb', de: 'de-de', fr: 'fr-fr', es: 'es-es', pt: 'pt-br' }

/**
 * Een stem in de gekozen taal die op het apparaat zelf staat. Stemmen die via
 * internet werken (localService false) slaan we over: de app maakt geen verbinding naar buiten.
 */
export function localVoice(voices: readonly SpeechSynthesisVoice[], locale: Locale = 'nl'): SpeechSynthesisVoice | null {
  const local = voices.filter((v) => v.localService && v.lang.toLowerCase().replace('_', '-').startsWith(locale))
  return local.find((v) => v.lang.toLowerCase().replace('_', '-') === PREFERRED[locale]) ?? local[0] ?? null
}

/** Lees een tekst voor. Zonder lokale stem in die taal blijft het stil. */
export function speak(text: string, locale: Locale = 'nl'): void {
  if (typeof speechSynthesis === 'undefined') return
  const voices = speechSynthesis.getVoices()
  // Safari laadt de stemmen soms pas na de eerste vraag. Dan zodra ze er zijn.
  if (voices.length === 0) {
    speechSynthesis.addEventListener('voiceschanged', () => speak(text, locale), { once: true })
    return
  }
  const voice = localVoice(voices, locale)
  if (!voice) return
  speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.voice = voice
  utterance.lang = voice.lang
  utterance.rate = 0.9
  speechSynthesis.speak(utterance)
}
