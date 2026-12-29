import { describe, expect, it } from 'vitest'
import { localVoice, spokenSum } from './speech'

const voice = (lang: string, localService: boolean, name = lang) =>
  ({ lang, localService, name, default: false, voiceURI: name }) as SpeechSynthesisVoice

describe('som voorlezen', () => {
  it('maakt van elke vorm een gesproken zin', () => {
    expect(spokenSum({ a: 7, b: 8, form: 'mul' })).toBe('7 keer 8')
    expect(spokenSum({ a: 7, b: 8, form: 'gapRight' })).toBe('7 keer hoeveel is 56')
    expect(spokenSum({ a: 7, b: 8, form: 'gapLeft' })).toBe('hoeveel keer 8 is 56')
    expect(spokenSum({ a: 7, b: 8, form: 'div' })).toBe('56 gedeeld door 8')
  })

  it('maakt in het Engels een Engelse zin', () => {
    expect(spokenSum({ a: 7, b: 8, form: 'mul' }, 'en')).toBe('7 times 8')
    expect(spokenSum({ a: 7, b: 8, form: 'gapRight' }, 'en')).toBe('7 times what is 56')
    expect(spokenSum({ a: 7, b: 8, form: 'gapLeft' }, 'en')).toBe('what times 8 is 56')
    expect(spokenSum({ a: 7, b: 8, form: 'div' }, 'en')).toBe('56 divided by 8')
  })

  it('kiest alleen een Nederlandse stem die op het apparaat zelf staat', () => {
    expect(localVoice([voice('en-US', true), voice('nl-NL', false)])).toBeNull()
    expect(localVoice([voice('nl-BE', true), voice('nl-NL', true, 'Xander')])?.name).toBe('Xander')
    expect(localVoice([voice('nl-BE', true, 'Ellen')])?.name).toBe('Ellen')
  })

  it('kiest in het Engels een lokale Engelse stem, liefst Brits', () => {
    expect(localVoice([voice('nl-NL', true), voice('en-GB', false)], 'en')).toBeNull()
    expect(localVoice([voice('en-US', true, 'Samantha'), voice('en-GB', true, 'Daniel')], 'en')?.name).toBe('Daniel')
    expect(localVoice([voice('en-US', true, 'Samantha')], 'en')?.name).toBe('Samantha')
  })
})
