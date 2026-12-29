import { useEffect, useState } from 'react'
import { useT } from '../../i18n'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'] as const
export const MAX_CODE_LENGTH = 6

interface Props {
  title: string
  note?: string
  error?: string | null
  disabled?: boolean
  busy?: boolean
  onSubmit: (code: string) => void
}

/**
 * Cijferscherm voor de oudercode, met bolletjes in plaats van cijfers. Bewust anders
 * dan de cijfertoetsen bij de sommen: klein, rond en donker.
 */
export function CodePad({ title, note, error, disabled = false, busy = false, onSubmit }: Props) {
  const t = useT()
  const [code, setCode] = useState('')
  const locked = disabled || busy

  const press = (key: (typeof KEYS)[number]) => {
    if (locked) return
    if (key === 'del') setCode((c) => c.slice(0, -1))
    else if (key === 'ok') {
      if (code.length >= 4) {
        onSubmit(code)
        setCode('')
      }
    } else setCode((c) => (c.length >= MAX_CODE_LENGTH ? c : c + key))
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      if (/^\d$/.test(e.key)) press(e.key as (typeof KEYS)[number])
      else if (e.key === 'Backspace') press('del')
      else if (e.key === 'Enter') press('ok')
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  return (
    <div className="text-center">
      <h2 className="text-2xl font-bold">{title}</h2>
      {note && <p className="mt-1 text-[15px] text-soft">{note}</p>}
      <div className="my-5 flex justify-center gap-3" aria-label={t.code.filled(code.length)} data-testid="code-dots">
        {Array.from({ length: MAX_CODE_LENGTH }, (_, i) => (
          <span
            key={i}
            className={`size-4 rounded-full border-2 border-navy dark:border-ink ${i < code.length ? 'bg-navy dark:bg-ink' : ''} ${
              i >= 4 && i >= code.length ? 'opacity-30' : ''
            }`}
          />
        ))}
      </div>
      <p className="min-h-6 font-semibold text-no-dark" role="alert">
        {busy ? t.common.busy : error}
      </p>
      <div className="mx-auto mt-3 grid max-w-[300px] grid-cols-3 gap-3">
        {KEYS.map((key) => (
          <button
            key={key}
            type="button"
            disabled={locked || (key === 'ok' && code.length < 4)}
            onClick={() => press(key)}
            aria-label={key === 'del' ? t.code.eraseDigit : key === 'ok' ? t.code.confirm : t.code.digit(key)}
            className={`mx-auto grid size-16 place-items-center rounded-full text-2xl font-semibold disabled:opacity-40 ${
              key === 'ok' ? 'bg-sun text-navy' : 'bg-navy text-white'
            }`}
          >
            {key === 'del' ? '⌫' : key === 'ok' ? '✓' : key}
          </button>
        ))}
      </div>
    </div>
  )
}
