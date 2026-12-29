import type { ReactNode } from 'react'
import type { Locale } from '../engine'
import { LocaleContext } from './context'

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}
