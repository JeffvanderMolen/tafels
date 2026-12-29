import type { Locale } from '../engine'
import { de } from './de'
import { en } from './en'
import { es } from './es'
import { fr } from './fr'
import { pt } from './pt'
import { nl, type Messages } from './nl'

export const MESSAGES: Record<Locale, Messages> = { nl, en, de, fr, es, pt }
