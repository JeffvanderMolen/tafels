import { describe, expect, it } from 'vitest'
import { helpAfterWrong, hintFor } from './hints'
import { item } from './testHelpers'

describe('5.4 regel 1: goede antwoord en de som komt terug', () => {
  it('laat het goede antwoord zien bij de eerste fout, zonder hint', () => {
    const help = helpAfterWrong(item(6, 8), 1)
    expect(help.answer).toBe(48)
    expect(help.message).toContain('48')
    expect(help.message).toContain('komt zo nog een keer')
    expect(help.hint).toBeNull()
  })

  it('geeft het goede antwoord voor elke vorm', () => {
    expect(helpAfterWrong(item(7, 8, 'gapRight'), 1).answer).toBe(8)
    expect(helpAfterWrong(item(7, 8, 'gapLeft'), 1).answer).toBe(7)
    expect(helpAfterWrong(item(7, 8, 'div'), 1).answer).toBe(7)
  })
})

describe('5.4 regel 2: hint bij de tweede fout', () => {
  it('geeft een hint bij de tweede fout op dezelfde som', () => {
    expect(helpAfterWrong(item(6, 8), 2).hint).not.toBeNull()
  })

  it('wijst op omdraaien: 6 × 4 is hetzelfde als 4 × 6', () => {
    expect(hintFor({ a: 6, b: 4 }, 'mul')).toEqual({
      kind: 'swap',
      text: '6 × 4 is hetzelfde als 4 × 6.',
    })
  })

  it('rekent vanaf 5 ×: 6 × 8 = 5 × 8 + 1 × 8 = 40 + 8', () => {
    expect(hintFor({ a: 6, b: 8 }, 'mul')).toEqual({
      kind: 'anchor',
      text: '6 × 8 = 5 × 8 + 1 × 8 = 40 + 8.',
    })
  })

  it('rekent vanaf 10 ×: 9 × 7 = 10 × 7 min 7', () => {
    expect(hintFor({ a: 9, b: 7 }, 'mul')).toEqual({
      kind: 'anchor',
      text: '9 × 7 = 10 × 7 min 1 × 7 = 70 min 7.',
    })
  })

  it('geeft de ezelsbrug voor 7 × 8 en 8 × 7', () => {
    expect(hintFor({ a: 7, b: 8 }, 'mul').text).toBe('5, 6, 7, 8: 56 = 7 × 8.')
    expect(hintFor({ a: 8, b: 7 }, 'mul').kind).toBe('mnemonic')
  })

  it('heeft voor elke keersom van 2 t/m 10 een hint die het antwoord niet voorzegt', () => {
    for (let a = 2; a <= 10; a++) {
      for (let b = 1; b <= 10; b++) {
        if ((a === 7 && b === 8) || (a === 8 && b === 7)) continue
        const hint = hintFor({ a, b }, 'mul')
        expect(hint.text.length).toBeGreaterThan(0)
        expect(hint.text).not.toContain(`= ${a * b}.`)
      }
    }
  })
})

describe('5.4 regel 3: vleksom en deelsom verwijzen naar de keersom', () => {
  it('vraagt bij 7 × … = 56 naar de tafel van 7', () => {
    expect(hintFor({ a: 7, b: 8 }, 'gapRight').text).toBe('Welke som uit de tafel van 7 is 56?')
  })

  it('vraagt bij … × 7 = 56 naar de tafel van 7', () => {
    expect(hintFor({ a: 8, b: 7 }, 'gapLeft').text).toBe('Welke som uit de tafel van 7 is 56?')
  })

  it('vraagt bij 56 : 7 naar de tafel van 7', () => {
    expect(hintFor({ a: 8, b: 7 }, 'div')).toEqual({
      kind: 'viaMultiplication',
      text: 'Welke som uit de tafel van 7 is 56?',
    })
  })

  it('splitst bij de tafels van 11 en 12: 12 × 7 = 10 × 7 + 2 × 7 = 70 + 14', () => {
    expect(hintFor({ a: 12, b: 7 }, 'mul')).toEqual({ kind: 'split', text: '12 × 7 = 10 × 7 + 2 × 7 = 70 + 14.' })
    expect(hintFor({ a: 7, b: 12 }, 'mul')).toEqual({ kind: 'split', text: '7 × 12 = 7 × 10 + 7 × 2 = 70 + 14.' })
    expect(hintFor({ a: 11, b: 4 }, 'mul').text).toBe('11 × 4 = 10 × 4 + 1 × 4 = 40 + 4.')
  })

  it('houdt de eenvoudige hint voor 1 ×, 2 × en 10 × bij 11 en 12', () => {
    expect(hintFor({ a: 2, b: 12 }, 'mul').kind).toBe('basic')
    expect(hintFor({ a: 10, b: 11 }, 'mul').text).toBe('10 × 11: zet een 0 achter de 11.')
  })

  it('heeft voor elke som van 11 en 12 een hint die het antwoord niet voorzegt', () => {
    for (const t of [11, 12]) {
      for (let k = 2; k <= 10; k++) {
        for (const [a, b] of [[t, k], [k, t]]) {
          if (a === 10 || b === 10) continue
          const text = hintFor({ a, b }, 'mul').text
          expect(text, `${a} × ${b}`).not.toMatch(new RegExp(`\\b${a * b}\\b`))
        }
      }
    }
  })

  it('helpt bij 15 en 20: splitsen en het dubbele van 10 ×', () => {
    expect(hintFor({ a: 15, b: 4 }, 'mul').text).toBe('15 × 4 = 10 × 4 + 5 × 4 = 40 + 20.')
    expect(hintFor({ a: 3, b: 15 }, 'mul').text).toBe('3 × 15 = 3 × 10 + 3 × 5 = 30 + 15.')
    expect(hintFor({ a: 20, b: 7 }, 'mul').text).toBe('20 × 7 is het dubbele van 10 × 7 = 70.')
    expect(hintFor({ a: 7, b: 20 }, 'mul').text).toBe('7 × 20 is het dubbele van 7 × 10 = 70.')
    expect(hintFor({ a: 15, b: 10 }, 'mul').text).toBe('15 × 10: zet een 0 achter de 15.')
  })

  it('heeft voor elke som van 13 tot en met 20 een hint die het antwoord niet voorzegt', () => {
    for (let t = 13; t <= 20; t++) {
      for (let k = 2; k <= 9; k++) {
        for (const [a, b] of [[t, k], [k, t]]) {
          if (a === 2 || b === 2) continue
          const text = hintFor({ a, b }, 'mul').text
          expect(text, `${a} × ${b}`).not.toMatch(new RegExp(`\\b${a * b}\\b`))
        }
      }
    }
  })

  it('helpt bij grotere getallen: keer tien, 50 en 25', () => {
    expect(hintFor({ a: 10, b: 45 }, 'mul').text).toBe('10 × 45: zet een 0 achter de 45.')
    expect(hintFor({ a: 45, b: 10 }, 'mul').text).toBe('45 × 10: zet een 0 achter de 45.')
    expect(hintFor({ a: 50, b: 6 }, 'mul').text).toBe('50 × 6 is de helft van 100 × 6 = 600.')
    expect(hintFor({ a: 6, b: 50 }, 'mul').text).toBe('6 × 50 is de helft van 6 × 100 = 600.')
    expect(hintFor({ a: 25, b: 4 }, 'mul').text).toBe('25 × 4 = 20 × 4 + 5 × 4 = 80 + 20.')
  })
})

describe('5.4 hints in het Engels', () => {
  it('geeft dezelfde rekenhulp in het Engels', () => {
    expect(hintFor({ a: 9, b: 7 }, 'mul', 'en').text).toBe('9 × 7 = 10 × 7 minus 1 × 7 = 70 minus 7.')
    expect(hintFor({ a: 6, b: 4 }, 'mul', 'en')).toEqual({ kind: 'swap', text: '6 × 4 is the same as 4 × 6.' })
    expect(hintFor({ a: 8, b: 7 }, 'div', 'en').text).toBe('Which sum in the 7 times table makes 56?')
    expect(hintFor({ a: 12, b: 7 }, 'mul', 'en').text).toBe('12 × 7 = 10 × 7 + 2 × 7 = 70 + 14.')
    expect(hintFor({ a: 20, b: 7 }, 'mul', 'en').text).toBe('20 × 7 is double 10 × 7 = 70.')
    expect(hintFor({ a: 50, b: 6 }, 'mul', 'en').text).toBe('50 × 6 is half of 100 × 6 = 600.')
    expect(hintFor({ a: 10, b: 45 }, 'mul', 'en').text).toBe('10 × 45: put a 0 after the 45.')
  })

  it('heeft dezelfde soort hint als in het Nederlands, en verklapt het antwoord niet', () => {
    for (const form of ['mul', 'gapRight', 'gapLeft', 'div'] as const) {
      for (let a = 1; a <= 20; a++) {
        for (let b = 1; b <= 10; b++) {
          const en = hintFor({ a, b }, form, 'en')
          expect(en.kind).toBe(hintFor({ a, b }, form).kind)
          if (form === 'mul' && a > 1 && b > 1) expect(en.text).not.toContain(`= ${a * b}.`)
        }
      }
    }
  })

  it('zegt na een fout het goede antwoord in het Engels', () => {
    const help = helpAfterWrong({ factKey: 'mul:6x8', form: 'mul', a: 6, b: 8 }, 2, 'en')
    expect(help.message).toBe('The answer is 48. This sum will come back soon.')
    expect(help.hint?.text).toBe('6 × 8 = 5 × 8 + 1 × 8 = 40 + 8.')
  })
})

describe('5.4 hints in het Duits, Frans en Spaans', () => {
  it('geeft dezelfde rekenhulp in elke taal', () => {
    expect(hintFor({ a: 9, b: 7 }, 'mul', 'de').text).toBe('9 × 7 = 10 × 7 minus 1 × 7 = 70 minus 7.')
    expect(hintFor({ a: 9, b: 7 }, 'mul', 'fr').text).toBe('9 × 7 = 10 × 7 moins 1 × 7 = 70 moins 7.')
    expect(hintFor({ a: 9, b: 7 }, 'mul', 'es').text).toBe('9 × 7 = 10 × 7 menos 1 × 7 = 70 menos 7.')
    expect(hintFor({ a: 8, b: 7 }, 'div', 'de').text).toBe('Welche Aufgabe aus der 7er-Reihe ergibt 56?')
    expect(hintFor({ a: 8, b: 7 }, 'div', 'fr').text).toBe('Quel calcul de la table de 7 donne 56 ?')
    expect(hintFor({ a: 8, b: 7 }, 'div', 'es').text).toBe('¿Qué operación de la tabla del 7 da 56?')
    expect(hintFor({ a: 9, b: 7 }, 'mul', 'pt').text).toBe('9 × 7 = 10 × 7 menos 1 × 7 = 70 menos 7.')
    expect(hintFor({ a: 8, b: 7 }, 'div', 'pt').text).toBe('Qual conta da tabuada do 7 dá 56?')
  })

  it('heeft in elke taal dezelfde soort hint en verklapt het antwoord niet', () => {
    for (const locale of ['de', 'fr', 'es', 'pt'] as const) {
      for (const form of ['mul', 'gapRight', 'gapLeft', 'div'] as const) {
        for (let a = 1; a <= 20; a++) {
          for (let b = 1; b <= 10; b++) {
            const hint = hintFor({ a, b }, form, locale)
            expect(hint.kind).toBe(hintFor({ a, b }, form).kind)
            if (form === 'mul' && a > 1 && b > 1) expect(hint.text).not.toContain(`= ${a * b}.`)
          }
        }
      }
    }
  })

  it('zegt na een fout het goede antwoord in elke taal', () => {
    const item = { factKey: 'mul:6x8', form: 'mul' as const, a: 6, b: 8 }
    expect(helpAfterWrong(item, 1, 'de').message).toBe('Die Antwort ist 48. Diese Aufgabe kommt gleich noch einmal.')
    expect(helpAfterWrong(item, 1, 'fr').message).toBe("La réponse est 48. Ce calcul va revenir tout à l'heure.")
    expect(helpAfterWrong(item, 1, 'es').message).toBe('La respuesta es 48. Esta operación volverá enseguida.')
    expect(helpAfterWrong(item, 1, 'pt').message).toBe('A resposta é 48. Esta conta vai voltar daqui a pouco.')
  })
})
