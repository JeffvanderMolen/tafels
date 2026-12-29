import { createContext, useContext } from 'react'
import type { Locale } from '../engine'
import { MESSAGES } from './messages'
import type { Messages } from './nl'

export const LocaleContext = createContext<Locale>('nl')

export function useLocale(): Locale {
  return useContext(LocaleContext)
}

/** De teksten in de gekozen taal: `const t = useT()` en dan `t.home.ready`. */
export function useT(): Messages {
  return MESSAGES[useContext(LocaleContext)]
}
