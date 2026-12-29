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

  it('maakt in het Duits, Frans en Spaans een zin in die taal', () => {
    expect(spokenSum({ a: 7, b: 8, form: 'mul' }, 'de')).toBe('7 mal 8')
    expect(spokenSum({ a: 7, b: 8, form: 'div' }, 'de')).toBe('56 geteilt durch 8')
    expect(spokenSum({ a: 7, b: 8, form: 'mul' }, 'fr')).toBe('7 fois 8')
    expect(spokenSum({ a: 7, b: 8, form: 'div' }, 'fr')).toBe('56 divisé par 8')
    expect(spokenSum({ a: 7, b: 8, form: 'mul' }, 'es')).toBe('7 por 8')
    expect(spokenSum({ a: 7, b: 8, form: 'div' }, 'es')).toBe('56 entre 8')
    expect(spokenSum({ a: 7, b: 8, form: 'mul' }, 'pt')).toBe('7 vezes 8')
    expect(spokenSum({ a: 7, b: 8, form: 'gapLeft' }, 'pt')).toBe('quanto vezes 8 é 56')
  })

  it('kiest per taal een lokale stem, liefst uit het land zelf', () => {
    const voices = [voice('de-AT', true, 'Anna AT'), voice('de-DE', true, 'Anna'), voice('fr-CA', true, 'Amélie'), voice('es-MX', true, 'Paulina'), voice('es-ES', false, 'Online')]
    expect(localVoice(voices, 'de')?.name).toBe('Anna')
    expect(localVoice(voices, 'fr')?.name).toBe('Amélie')
    expect(localVoice(voices, 'es')?.name).toBe('Paulina')
    const portuguese = [voice('pt-PT', true, 'Joana'), voice('pt-BR', true, 'Luciana')]
    expect(localVoice(portuguese, 'pt')?.name).toBe('Luciana')
  })
})
