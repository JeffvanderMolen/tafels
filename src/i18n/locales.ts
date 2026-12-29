import type { Locale } from '../engine'

export const LOCALES: Locale[] = ['nl', 'en', 'de', 'fr', 'es', 'pt']

/** Taalcode voor `lang` en voor datums en getallen. */
export const LOCALE_TAGS: Record<Locale, string> = { nl: 'nl-NL', en: 'en-GB', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', pt: 'pt-BR' }

/**
 * De taal bij een nieuwe installatie, uit de taal van het apparaat. Onbekende
 * talen worden Engels. Een bestaande installatie zonder taalkeuze blijft Nederlands.
 */
export function detectLocale(languages: readonly string[] | undefined): Locale {
  for (const lang of languages ?? []) {
    const code = lang.toLowerCase().split('-')[0]
    if ((LOCALES as string[]).includes(code)) return code as Locale
  }
  return 'en'
}
