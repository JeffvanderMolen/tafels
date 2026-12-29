import { useEffect, useState } from 'react'
import { profileName } from '../../app/format'
import { Card, Screen } from '../../components/ui'
import type { TafelDb } from '../../storage/db'
import { resetWithRecovery, setupParentCode, unlockWithCode } from '../../storage/parentCode'
import { getMeta } from '../../storage/repo'
import type { ProgressMap } from '../../engine'
import type { Learner, SessionRecord } from '../../storage/types'
import { ChangeCode } from './ChangeCode'
import { CodePad } from './CodePad'
import { NewCodeFlow } from './NewCodeFlow'
import { ParentData } from './ParentData'
import { ParentOverview } from './ParentOverview'
import { ParentProfiles } from './ParentProfiles'
import { ParentSettings } from './ParentSettings'
import { RecoveryNotice } from './RecoveryNotice'
import { useT, type Locale } from '../../i18n'

/** Het ouderdeel sluit na 5 minuten niets doen en bij het wisselen van app. */
export const IDLE_CLOSE_MS = 5 * 60_000

type Step =
  | { name: 'loading' }
  | { name: 'setup' }
  | { name: 'enter' }
  | { name: 'recover' }
  | { name: 'recoverNewCode'; recovery: string }
  | { name: 'showRecovery'; code: string }
  | { name: 'open' }

interface Props {
  db: TafelDb
  learner: Learner
  progress: ProgressMap
  sessions: SessionRecord[]
  learners: Learner[]
  onAddLearner: (name: string) => Promise<void>
  onSwitchLearner: (id: string) => Promise<void>
  onDeleteLearner: (id: string) => Promise<void>
  onLearnerChange: (learner: Learner) => void
  onLocaleChange: (locale: Locale) => Promise<void>
  onDataReplaced: () => Promise<void>
  onClose: () => void
}


export function ParentArea({
  db,
  learner,
  progress,
  sessions,
  learners,
  onAddLearner,
  onSwitchLearner,
  onDeleteLearner,
  onLearnerChange,
  onLocaleChange,
  onDataReplaced,
  onClose,
}: Props) {
  const t = useT()
  const [step, setStep] = useState<Step>({ name: 'loading' })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [lockedUntil, setLockedUntil] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    void getMeta(db).then((meta) => {
      setLockedUntil(meta.lockedUntil)
      setStep(meta.parentCode ? { name: 'enter' } : { name: 'setup' })
    })
  }, [db])

  // Automatisch dicht na 5 minuten niets doen en bij wisselen van app.
  useEffect(() => {
    let timer = setTimeout(onClose, IDLE_CLOSE_MS)
    const activity = () => {
      clearTimeout(timer)
      timer = setTimeout(onClose, IDLE_CLOSE_MS)
    }
    const visibility = () => {
      if (document.visibilityState === 'hidden') onClose()
    }
    addEventListener('pointerdown', activity)
    addEventListener('keydown', activity)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      clearTimeout(timer)
      removeEventListener('pointerdown', activity)
      removeEventListener('keydown', activity)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [onClose])

  // Aftellen tijdens de wachttijd.
  const isLocked = lockedUntil !== null && lockedUntil > now
  useEffect(() => {
    if (!isLocked) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [isLocked])

  const lockMessage = isLocked
    ? t.parent.locked(t.parent.minutes(Math.ceil((lockedUntil! - now) / 60_000)))
    : null

  const handleFailure = (result: { reason: string; lockedUntil?: number | null; attemptsLeft?: number }) => {
    setNow(Date.now())
    if (result.lockedUntil) {
      setLockedUntil(result.lockedUntil)
      setError(null)
    } else if (result.reason === 'wrong') {
      setError(t.parent.wrongCode(result.attemptsLeft ?? 0))
    }
  }

  let content
  switch (step.name) {
    case 'loading':
      content = <p className="text-center">{t.common.busy}</p>
      break
    case 'setup':
      content = (
        <NewCodeFlow
          title={t.parent.chooseCode}
          busy={busy}
          onDone={async (code) => {
            setBusy(true)
            const recovery = await setupParentCode(db, code)
            setBusy(false)
            setStep({ name: 'showRecovery', code: recovery })
          }}
        />
      )
      break
    case 'showRecovery':
      content = <RecoveryNotice code={step.code} onConfirm={() => setStep({ name: 'open' })} />
      break
    case 'enter':
      content = (
        <>
          <CodePad
            title={t.parent.parentsOnly}
            note={t.parent.enterCode}
            error={lockMessage ?? error}
            disabled={isLocked}
            busy={busy}
            onSubmit={async (code) => {
              setBusy(true)
              const result = await unlockWithCode(db, code)
              setBusy(false)
              if (result.ok) setStep({ name: 'open' })
              else handleFailure(result)
            }}
          />
          <button
            type="button"
            className="mx-auto mt-5 block min-h-12 px-4 font-semibold text-soft underline"
            onClick={() => {
              setError(null)
              setStep({ name: 'recover' })
            }}
          >
            {t.parent.forgot}
          </button>
        </>
      )
      break
    case 'recover':
      content = (
        <RecoverForm
          error={lockMessage ?? error}
          disabled={isLocked}
          onSubmit={(recovery) => {
            setError(null)
            setStep({ name: 'recoverNewCode', recovery })
          }}
        />
      )
      break
    case 'recoverNewCode':
      content = (
        <NewCodeFlow
          title={t.parent.chooseNewCode}
          busy={busy}
          onDone={async (code) => {
            setBusy(true)
            const result = await resetWithRecovery(db, step.recovery, code)
            setBusy(false)
            if (result.ok) setStep({ name: 'showRecovery', code: result.recovery })
            else {
              handleFailure(result)
              if (result.reason === 'wrong') setError(t.parent.wrongRecovery)
              setStep({ name: 'recover' })
            }
          }}
        />
      )
      break
    case 'open':
      return (
        <Screen>
          <div className="flex items-center justify-between text-white">
            <h1 className="text-3xl font-bold">{t.parent.title}</h1>
            <button
              type="button"
              onClick={onClose}
              className="min-h-14 rounded-full bg-black/15 px-6 text-lg font-semibold"
            >
              {t.parent.close}
            </button>
          </div>
          {learners.length > 1 && (
            <p className="text-lg font-semibold text-white" data-testid="parent-profile">
              {t.parent.profile(profileName(learner, learners.findIndex((l) => l.id === learner.id), t))}
            </p>
          )}
          <ParentOverview progress={progress} sessions={sessions} settings={learner.settings} />
          <ParentSettings db={db} learner={learner} onChange={onLearnerChange} onLocaleChange={onLocaleChange} />
          <ParentProfiles
            learners={learners}
            activeId={learner.id}
            onAdd={onAddLearner}
            onSwitch={onSwitchLearner}
            onDelete={onDeleteLearner}
          />
          <ParentData
            db={db}
            onDataReplaced={onDataReplaced}
            onWiped={async () => {
              await onDataReplaced()
              onClose()
            }}
          />
          <ChangeCode db={db} />
        </Screen>
      )
  }

  return (
    <Screen>
      <div className="flex justify-end">
        <button type="button" onClick={onClose} className="min-h-14 rounded-full bg-black/15 px-6 text-lg font-semibold text-white">
          {t.common.back}
        </button>
      </div>
      <Card className="mx-auto max-w-xl">{content}</Card>
    </Screen>
  )
}

function RecoverForm({
  error,
  disabled,
  onSubmit,
}: {
  error: string | null
  disabled: boolean
  onSubmit: (recovery: string) => void
}) {
  const t = useT()
  const [value, setValue] = useState('')
  return (
    <form
      className="text-center"
      onSubmit={(e) => {
        e.preventDefault()
        if (value.trim()) onSubmit(value)
      }}
    >
      <h2 className="text-2xl font-bold">{t.parent.recoverTitle}</h2>
      <p className="mt-1 text-[15px] text-soft">{t.parent.recoverNote}</p>
      <input
        aria-label={t.parent.recoveryCode}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="mt-4 w-full max-w-xs rounded-xl border-2 border-line bg-tile p-3 text-center font-mono text-xl tracking-widest uppercase"
      />
      <p className="min-h-6 font-semibold text-no-dark" role="alert">
        {error}
      </p>
      <button
        type="submit"
        disabled={disabled}
        className="mt-3 min-h-14 rounded-2xl bg-sun px-6 text-xl font-bold text-navy disabled:opacity-40"
      >
        {t.common.next}
      </button>
    </form>
  )
}
