import { useState } from 'react'
import { Card } from '../../components/ui'
import type { TafelDb } from '../../storage/db'
import { changeParentCode } from '../../storage/parentCode'
import { CodePad } from './CodePad'
import { NewCodeFlow } from './NewCodeFlow'
import { useT } from '../../i18n'

/** Huidige code invoeren, dan twee keer de nieuwe. */
export function ChangeCode({ db }: { db: TafelDb }) {
  const t = useT()
  const [step, setStep] = useState<'closed' | 'current' | 'new' | 'done'>('closed')
  const [current, setCurrent] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  return (
    <Card>
      <h2 className="mb-3 text-[22px] font-bold">{t.code.changeTitle}</h2>
      {step === 'closed' && (
        <button type="button" className="min-h-12 rounded-xl bg-tile px-5 font-semibold" onClick={() => setStep('current')}>
          {t.code.change}
        </button>
      )}
      {step === 'done' && <p className="font-semibold">{t.code.changed}</p>}
      {step === 'current' && (
        <CodePad
          title={t.code.current}
          error={error}
          onSubmit={(code) => {
            setCurrent(code)
            setError(null)
            setStep('new')
          }}
        />
      )}
      {step === 'new' && (
        <NewCodeFlow
          title={t.code.newCode}
          busy={busy}
          onDone={async (code) => {
            setBusy(true)
            const result = await changeParentCode(db, current, code)
            setBusy(false)
            if (result.ok) setStep('done')
            else {
              setError(result.reason === 'locked' ? t.code.lockedLater : t.code.currentWrong)
              setStep('current')
            }
          }}
        />
      )}
    </Card>
  )
}
