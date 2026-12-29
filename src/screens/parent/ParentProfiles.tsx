import { useState } from 'react'
import { Card } from '../../components/ui'
import { MAX_LEARNERS } from '../../storage/repo'
import type { Learner } from '../../storage/types'
import { profileName } from '../../app/format'
import { useT } from '../../i18n'

/** Profielen beheren: toevoegen, wisselen en verwijderen (met bevestiging). */
export function ParentProfiles({
  learners,
  activeId,
  onAdd,
  onSwitch,
  onDelete,
}: {
  learners: Learner[]
  activeId: string
  onAdd: (name: string) => Promise<void>
  onSwitch: (id: string) => Promise<void>
  onDelete: (id: string) => Promise<void>
}) {
  const t = useT()
  const [name, setName] = useState('')
  const [confirm, setConfirm] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const run = async (work: () => Promise<void>) => {
    setBusy(true)
    try {
      await work()
    } finally {
      setBusy(false)
    }
  }
  const full = learners.length >= MAX_LEARNERS

  return (
    <Card>
      <h2 className="mb-1 text-[22px] font-bold">{t.profilesParent.title}</h2>
      <p className="mb-3 text-sm text-soft">
        {t.profilesParent.note}
      </p>
      <ul className="divide-y divide-line" data-testid="profiles">
        {learners.map((l, i) => (
          <li key={l.id} className="flex flex-wrap items-center gap-2 py-2.5">
            <span className="mr-auto text-lg font-bold">
              {profileName(l, i, t)}
              {l.id === activeId && <span className="ml-2 text-sm font-semibold text-soft">{t.profilesParent.active}</span>}
            </span>
            {l.id !== activeId && confirm !== l.id && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(() => onSwitch(l.id))}
                  className="min-h-12 rounded-xl bg-tile px-4 font-bold"
                >
                  {t.profilesParent.pick(profileName(l, i, t))}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirm(l.id)}
                  className="min-h-12 rounded-xl bg-tile px-4 font-bold text-no-dark"
                >
                  {t.profilesParent.remove}
                </button>
              </>
            )}
            {confirm === l.id && (
              <div className="flex w-full flex-wrap items-center gap-2 rounded-xl bg-tile p-3">
                <span className="mr-auto">{t.profilesParent.removeWarning(profileName(l, i, t))}</span>
                <button type="button" onClick={() => setConfirm(null)} className="min-h-12 rounded-xl bg-card px-4 font-bold">
                  {t.profilesParent.keep}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await onDelete(l.id)
                      setConfirm(null)
                    })
                  }
                  className="min-h-12 rounded-xl bg-no px-4 font-bold text-white"
                >
                  {t.profilesParent.yesRemove(profileName(l, i, t))}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {full ? (
        <p className="mt-3 text-sm text-soft">{t.profilesParent.max(MAX_LEARNERS)}</p>
      ) : (
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            void run(async () => {
              await onAdd(name)
              setName('')
            })
          }}
        >
          <label htmlFor="newProfile" className="sr-only">
            {t.profilesParent.newProfile}
          </label>
          <input
            id="newProfile"
            value={name}
            maxLength={20}
            autoComplete="off"
            placeholder={t.profilesParent.namePlaceholder}
            onChange={(e) => setName(e.target.value)}
            className="min-h-12 flex-1 rounded-xl border-2 border-line bg-tile px-3"
          />
          <button type="submit" disabled={busy || !name.trim()} className="min-h-12 rounded-xl bg-sun px-4 font-bold text-navy disabled:opacity-50">
            {t.profilesParent.add}
          </button>
        </form>
      )}
    </Card>
  )
}
