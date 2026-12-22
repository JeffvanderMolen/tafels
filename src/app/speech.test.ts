import { describe, expect, it } from 'vitest'
import { localDutchVoice, spokenSum } from './speech'

const voice = (lang: string, localService: boolean, name = lang) =>
  ({ lang, localService, name, default: false, voiceURI: name }) as SpeechSynthesisVoice

describe('som voorlezen', () => {
  it('maakt van elke vorm een gesproken zin', () => {
    expect(spokenSum({ a: 7, b: 8, form: 'mul' })).toBe('7 keer 8')
    expect(spokenSum({ a: 7, b: 8, form: 'gapRight' })).toBe('7 keer hoeveel is 56')
    expect(spokenSum({ a: 7, b: 8, form: 'gapLeft' })).toBe('hoeveel keer 8 is 56')
    expect(spokenSum({ a: 7, b: 8, form: 'div' })).toBe('56 gedeeld door 8')
  })

  it('kiest alleen een Nederlandse stem die op het apparaat zelf staat', () => {
    expect(localDutchVoice([voice('en-US', true), voice('nl-NL', false)])).toBeNull()
    expect(localDutchVoice([voice('nl-BE', true), voice('nl-NL', true, 'Xander')])?.name).toBe('Xander')
    expect(localDutchVoice([voice('nl-BE', true, 'Ellen')])?.name).toBe('Ellen')
  })
})
