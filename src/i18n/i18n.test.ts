import { describe, expect, it } from 'vitest'
import { PACKAGES, defaultSettings } from '../engine'
import { LOCALES, MESSAGES, detectLocale, packageText } from '.'

/** Alle teksten uit een woordenboek, met voorbeeldwaarden voor de functies. */
function allTexts(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (typeof value === 'function') {
    try {
      return [String(value(3, 4, '1:05'))]
    } catch {
      return [String(value([3, 4]))]
    }
  }
  if (Array.isArray(value)) return value.flatMap(allTexts)
  if (value && typeof value === 'object') return Object.values(value).flatMap(allTexts)
  return []
}

describe('vertalingen', () => {
  it('heeft in elke taal alle teksten gevuld', () => {
    for (const locale of LOCALES) {
      for (const text of allTexts(MESSAGES[locale])) expect(text.trim().length).toBeGreaterThan(0)
    }
  })

  it('heeft dezelfde lengte voor de lijsten met dagen en complimenten', () => {
    for (const locale of LOCALES) {
      expect(MESSAGES[locale].common.dayNames).toHaveLength(7)
      expect(MESSAGES[locale].lesson.praise.length).toBeGreaterThan(0)
    }
  })

  it('vertaalt elk oefenpakket en elke stap van het leerpad', () => {
    for (const locale of LOCALES) {
      for (const pkg of PACKAGES) {
        const text = packageText(pkg, locale)
        expect(text.title).not.toBe('')
        expect(text.rowLabel(7)).toContain('7')
        for (const step of pkg.path) {
          expect(text.steps[step.id], `${locale} ${pkg.id} ${step.id}`).toBeDefined()
        }
        expect(Object.keys(text.steps).sort()).toEqual(pkg.path.map((s) => s.id).sort())
        // Een eigen vertaling, geen terugval op het Nederlands.
        if (locale !== 'nl') expect(text.title, `${locale} ${pkg.id}`).not.toBe(pkg.title)
      }
    }
  })

  it('gebruikt in het Nederlands de teksten uit de engine', () => {
    const pkg = PACKAGES[0]
    expect(packageText(pkg, 'nl').title).toBe(pkg.title)
    expect(packageText(pkg, 'nl').rowLabel(7)).toBe('Tafel van 7')
    expect(packageText(pkg, 'en').rowLabel(7)).toBe('7 times table')
    expect(pkg.tables(defaultSettings).length).toBeGreaterThan(0)
  })
})

describe('taal bij een nieuwe installatie', () => {
  it('volgt de taal van het apparaat', () => {
    expect(detectLocale(['nl-NL'])).toBe('nl')
    expect(detectLocale(['nl-BE', 'en-GB'])).toBe('nl')
    expect(detectLocale(['en-US'])).toBe('en')
    expect(detectLocale(['de-DE', 'nl-NL'])).toBe('de')
    expect(detectLocale(['fr-BE'])).toBe('fr')
    expect(detectLocale(['es-MX'])).toBe('es')
    expect(detectLocale(['pt-BR'])).toBe('pt')
  })

  it('wordt Engels bij een taal die de app nog niet heeft', () => {
    expect(detectLocale(['pl-PL'])).toBe('en')
    expect(detectLocale(['tr-TR', 'it-IT'])).toBe('en')
    expect(detectLocale([])).toBe('en')
    expect(detectLocale(undefined)).toBe('en')
  })
})
