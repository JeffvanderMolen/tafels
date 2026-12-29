import { Screen } from '../components/ui'
import { profileName } from '../app/format'
import type { Learner } from '../storage/types'
import { useT } from '../i18n'

/** Wie gaat er oefenen? Grote knoppen, één per profiel. */
export function ProfilePickScreen({
  learners,
  activeId,
  onPick,
  onHome,
}: {
  learners: Learner[]
  activeId: string
  onPick: (id: string) => void
  onHome: () => void
}) {
  const t = useT()
  return (
    <Screen>
      <div className="flex items-center justify-between text-white">
        <h1 className="text-[clamp(30px,5vw,42px)] font-bold">{t.profiles.who}</h1>
        <button type="button" onClick={onHome} className="min-h-16 rounded-full bg-black/15 px-6 text-lg font-semibold">
          {t.common.back}
        </button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {learners.map((l, i) => (
          <button
            key={l.id}
            type="button"
            onClick={() => onPick(l.id)}
            aria-pressed={l.id === activeId}
            className={`min-h-24 rounded-[22px] bg-card px-6 text-3xl font-bold text-navy shadow-[0_6px_0_rgba(0,0,0,.12)] active:translate-y-1 ${
              l.id === activeId ? 'outline-4 outline-offset-2 outline-sun' : ''
            }`}
          >
            {profileName(l, i, t)}
          </button>
        ))}
      </div>
    </Screen>
  )
}
