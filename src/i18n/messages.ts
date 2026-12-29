import type { Locale } from '../engine'
import { en } from './en'
import { nl, type Messages } from './nl'

export const MESSAGES: Record<Locale, Messages> = { nl, en }
