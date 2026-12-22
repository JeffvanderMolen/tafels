import { Screen } from '../components/ui'

/** Kies één tafel om te oefenen: eerst op volgorde, daarna door elkaar. */
export function TablePickScreen({
  tables,
  title,
  rowLabel,
  onPick,
  onHome,
}: {
  tables: number[]
  title: string
  rowLabel: (table: number) => string
  onPick: (table: number) => void
  onHome: () => void
}) {
  return (
    <Screen>
      <div className="flex items-center justify-between text-white">
        <h1 className="text-[clamp(30px,5vw,42px)] font-bold">{title}</h1>
        <button type="button" onClick={onHome} className="min-h-16 rounded-full bg-black/15 px-6 text-lg font-semibold">
          Naar huis
        </button>
      </div>
      <p className="mt-1 text-xl text-white">Eerst het rijtje op volgorde, daarna door elkaar.</p>
      <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5">
        {tables.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onPick(t)}
            aria-label={rowLabel(t)}
            className="min-h-24 rounded-[22px] bg-card text-4xl font-bold text-navy shadow-[0_6px_0_rgba(0,0,0,.12)] active:translate-y-1"
          >
            {t}
          </button>
        ))}
      </div>
    </Screen>
  )
}
