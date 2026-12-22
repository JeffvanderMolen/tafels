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
  onDataReplaced: () => Promise<void>
  onClose: () => void
}

function minutesText(ms: number): string {
  const minutes = Math.ceil(ms / 60_000)
  return minutes === 1 ? '1 minuut' : `${minutes} minuten`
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
  onDataReplaced,
  onClose,
}: Props) {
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
    ? `Te vaak een verkeerde code. Probeer het over ${minutesText(lockedUntil! - now)} opnieuw.`
    : null

  const handleFailure = (result: { reason: string; lockedUntil?: number | null; attemptsLeft?: number }) => {
    setNow(Date.now())
    if (result.lockedUntil) {
      setLockedUntil(result.lockedUntil)
      setError(null)
    } else if (result.reason === 'wrong') {
      setError(
        result.attemptsLeft === 1
          ? 'Deze code klopt niet. Nog 1 poging.'
          : `Deze code klopt niet. Nog ${result.attemptsLeft} pogingen.`,
      )
    }
  }

  let content
  switch (step.name) {
    case 'loading':
      content = <p className="text-center">Even bezig…</p>
      break
    case 'setup':
      content = (
        <NewCodeFlow
          title="Kies een oudercode"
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
            title="Alleen voor ouders"
            note="Voer de oudercode in."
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
            Code vergeten?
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
          title="Kies een nieuwe oudercode"
          busy={busy}
          onDone={async (code) => {
            setBusy(true)
            const result = await resetWithRecovery(db, step.recovery, code)
            setBusy(false)
            if (result.ok) setStep({ name: 'showRecovery', code: result.recovery })
            else {
              handleFailure(result)
              if (result.reason === 'wrong') setError('Deze herstelcode klopt niet.')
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
            <h1 className="text-3xl font-bold">Ouderdeel</h1>
            <button
              type="button"
              onClick={onClose}
              className="min-h-14 rounded-full bg-black/15 px-6 text-lg font-semibold"
            >
              Klaar
            </button>
          </div>
          {learners.length > 1 && (
            <p className="text-lg font-semibold text-white" data-testid="parent-profile">
              Profiel: {profileName(learner, learners.findIndex((l) => l.id === learner.id))}
            </p>
          )}
          <ParentOverview progress={progress} sessions={sessions} settings={learner.settings} />
          <ParentSettings db={db} learner={learner} onChange={onLearnerChange} />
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
          Terug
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
  const [value, setValue] = useState('')
  return (
    <form
      className="text-center"
      onSubmit={(e) => {
        e.preventDefault()
        if (value.trim()) onSubmit(value)
      }}
    >
      <h2 className="text-2xl font-bold">Herstelcode invoeren</h2>
      <p className="mt-1 text-[15px] text-soft">De code van 12 tekens die je kreeg bij het instellen.</p>
      <input
        aria-label="Herstelcode"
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
        Verder
      </button>
    </form>
  )
}
