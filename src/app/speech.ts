import type { LessonItem } from '../engine'

/** De som als gesproken zin, bijvoorbeeld `7 keer 8` of `56 gedeeld door 8`. */
export function spokenSum(item: Pick<LessonItem, 'a' | 'b' | 'form'>): string {
  const product = item.a * item.b
  switch (item.form) {
    case 'mul':
      return `${item.a} keer ${item.b}`
    case 'gapRight':
      return `${item.a} keer hoeveel is ${product}`
    case 'gapLeft':
      return `hoeveel keer ${item.b} is ${product}`
    case 'div':
      return `${product} gedeeld door ${item.b}`
  }
}

/**
 * Een Nederlandse stem die op het apparaat zelf staat. Stemmen die via internet
 * werken (localService false) slaan we over: de app maakt geen verbinding naar buiten.
 */
export function localDutchVoice(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const local = voices.filter((v) => v.localService && v.lang.toLowerCase().startsWith('nl'))
  return local.find((v) => v.lang.toLowerCase() === 'nl-nl') ?? local[0] ?? null
}

/** Lees een tekst voor. Zonder lokale Nederlandse stem blijft het stil. */
export function speak(text: string): void {
  if (typeof speechSynthesis === 'undefined') return
  const voices = speechSynthesis.getVoices()
  // Safari laadt de stemmen soms pas na de eerste vraag. Dan zodra ze er zijn.
  if (voices.length === 0) {
    speechSynthesis.addEventListener('voiceschanged', () => speak(text), { once: true })
    return
  }
  const voice = localDutchVoice(voices)
  if (!voice) return
  speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.voice = voice
  utterance.lang = voice.lang
  utterance.rate = 0.9
  speechSynthesis.speak(utterance)
}
