import { Mascot } from '../components/Mascot'
import { BigButton, Screen } from '../components/ui'
import type { PathIsland } from '../engine'

const NOTE: Record<PathIsland['id'], string> = {
  basis: '1, 2, 5 en 10, dan 3 en 4',
  omdraaien: '6 × 4 ken je al als 4 × 6',
  nieuweTien: '6 × 6 tot en met 9 × 9',
  vleksommen: '… × 7 = 56',
  toetsklaar: 'Alles door elkaar, lekker vlot',
  deelsommen: '56 : 8 = …',
}

/** Het leerpad uit 5.3: een kronkelend pad met een eiland per stap. */
export function PathScreen({
  islands,
  onStart,
  onHome,
  startText,
  canStart,
}: {
  islands: PathIsland[]
  onStart: () => void
  onHome: () => void
  startText: string
  canStart: boolean
}) {
  return (
    <Screen>
      <div className="flex items-center justify-between text-white">
        <h1 className="text-[clamp(30px,5vw,42px)] font-bold">Jouw leerpad</h1>
        <button type="button" onClick={onHome} className="min-h-16 rounded-full bg-black/15 px-6 text-lg font-semibold">
          Naar huis
        </button>
      </div>

      <ol className="mt-4">
        {islands.map((island, i) => (
          <li key={island.id}>
            {i > 0 && <Connector fromLeft={i % 2 === 1} />}
            <Island island={island} index={i} right={i % 2 === 1} />
          </li>
        ))}
      </ol>

      <BigButton onClick={onStart} disabled={!canStart}>
        {startText}
      </BigButton>
    </Screen>
  )
}

function Connector({ fromLeft }: { fromLeft: boolean }) {
  const [x1, x2] = fromLeft ? [8, 92] : [92, 8]
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="block h-10 w-full" aria-hidden="true">
      <path
        d={`M${x1} 0 C${x1} 22 ${x2} 18 ${x2} 40`}
        fill="none"
        stroke="white"
        strokeOpacity="0.7"
        strokeWidth="3"
        strokeDasharray="2 5"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function Island({ island, index, right }: { island: PathIsland; index: number; right: boolean }) {
  const pct = Math.round(island.fraction * 100)
  const ring =
    island.status === 'done' ? 'var(--color-ok)' : island.status === 'off' ? 'var(--color-line)' : 'var(--color-sun)'
  const statusText =
    island.status === 'done'
      ? 'Af!'
      : island.status === 'current'
        ? 'Hier ben je'
        : island.status === 'off'
          ? 'Staat nog uit'
          : 'Komt nog'

  return (
    <div
      data-testid={`island-${island.id}`}
      data-status={island.status}
      className={`flex w-full items-center gap-4 sm:w-[62%] ${right ? 'ml-auto flex-row-reverse text-right' : ''} ${
        island.status === 'off' ? 'opacity-50' : ''
      }`}
    >
      <div
        className="relative grid size-28 shrink-0 place-items-center rounded-full p-2 shadow-[0_6px_0_rgba(0,0,0,.12)]"
        style={{ background: `conic-gradient(${ring} ${pct}%, rgba(255,255,255,.35) 0)` }}
        role="img"
        aria-label={`${island.title}: ${island.known} van ${island.total} gekend`}
      >
        <div
          className={`grid size-full place-items-center rounded-full text-4xl font-bold ${
            island.status === 'current' ? 'bg-sun text-navy' : 'bg-card text-ink'
          }`}
        >
          {island.status === 'done' ? '✓' : index + 1}
        </div>
        {island.status === 'current' && (
          <Mascot className={`absolute -top-6 w-14 drop-shadow ${right ? '-left-4' : '-right-4'}`} />
        )}
      </div>
      <div className="min-w-0 flex-1 rounded-3xl bg-card p-4 shadow-[0_6px_0_rgba(0,0,0,.08)]">
        <div className={`text-sm font-bold uppercase ${island.status === 'done' ? 'text-ok-dark' : 'text-soft'}`}>
          {statusText}
        </div>
        <h2 className="text-[22px] leading-tight font-bold">{island.title}</h2>
        <p className="text-[15px] text-soft">{NOTE[island.id]}</p>
        <p className="mt-1 font-semibold tabular-nums" data-testid={`island-${island.id}-count`}>
          {island.known} van {island.total}
        </p>
      </div>
    </div>
  )
}
