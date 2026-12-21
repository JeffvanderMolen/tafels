import { useState } from 'react'
import { checkNewCode } from '../../storage/parentCode'
import { CodePad } from './CodePad'

const PROBLEMS = {
  format: 'Kies 4 tot 6 cijfers.',
  weak: 'Deze code is te makkelijk te raden. Kies een andere.',
  mismatch: 'De codes zijn niet hetzelfde. Probeer het opnieuw.',
} as const

/** Nieuwe code kiezen en twee keer invoeren. */
export function NewCodeFlow({
  title,
  busy,
  onDone,
}: {
  title: string
  busy: boolean
  onDone: (code: string) => void
}) {
  const [first, setFirst] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (first === null) {
    return (
      <CodePad
        key="first"
        title={title}
        note="4 tot 6 cijfers. Niet 0000 of 1234."
        error={error}
        onSubmit={(code) => {
          const problem = checkNewCode(code, code)
          if (problem) setError(PROBLEMS[problem])
          else {
            setError(null)
            setFirst(code)
          }
        }}
      />
    )
  }
  return (
    <CodePad
      key="repeat"
      title="Voer de code nog een keer in"
      busy={busy}
      onSubmit={(code) => {
        const problem = checkNewCode(first, code)
        if (problem) {
          setError(PROBLEMS[problem])
          setFirst(null)
        } else onDone(code)
      }}
    />
  )
}
