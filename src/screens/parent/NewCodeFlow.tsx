import { useState } from 'react'
import { checkNewCode } from '../../storage/parentCode'
import { useT } from '../../i18n'
import { CodePad } from './CodePad'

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
  const t = useT()
  const [first, setFirst] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (first === null) {
    return (
      <CodePad
        key="first"
        title={title}
        note={t.code.newNote}
        error={error}
        onSubmit={(code) => {
          const problem = checkNewCode(code, code)
          if (problem) setError(t.code[problem])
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
      title={t.code.repeat}
      busy={busy}
      onSubmit={(code) => {
        const problem = checkNewCode(first, code)
        if (problem) {
          setError(t.code[problem])
          setFirst(null)
        } else onDone(code)
      }}
    />
  )
}
