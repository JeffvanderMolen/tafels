import { fullSum } from '../app/format'
import { NewBadges } from '../components/Badge'
import { Confetti } from '../components/Confetti'
import { Star } from '../components/Mascot'
import { BigButton, Card, Screen } from '../components/ui'
import type { LessonItem } from '../engine'

export interface DoneInfo {
  firstTryCorrect: number
  total: number
  starsEarned: number
  streak: number
  isFirstToday: boolean
  missed: LessonItem[]
  canPlayAgain: boolean
  /** Tafels die in deze les een badge opleverden. */
  newBadges?: number[]
}

export function DoneScreen({
  info,
  onHome,
  onAgain,
}: {
  info: DoneInfo
  onHome: () => void
  onAgain: () => void
}) {
  const { firstTryCorrect, total } = info
  const title =
    firstTryCorrect === total
      ? 'Alles in één keer goed!'
      : firstTryCorrect >= total * 0.7
        ? 'Super gedaan!'
        : 'Goed geoefend!'
  const sub = info.isFirstToday
    ? info.streak > 1
      ? `Je vlammetje brandt al ${info.streak} dagen!`
      : 'Je vlammetje brandt!'
    : 'Extra rondje gedaan, knap!'

  return (
    <Screen>
      <Confetti />
      <div className="mt-2 text-center text-white">
        <Star className="mx-auto w-32" />
        <h1 className="mt-2 text-[clamp(38px,7vw,56px)] leading-none font-bold">{title}</h1>
        <p className="mt-2 text-xl">{sub}</p>
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <Stat value={`${firstTryCorrect}/${total}`} label="in één keer goed" testId="score" />
          <Stat value={`+${info.starsEarned}`} label="sterren" testId="stars" />
          <Stat value={`🔥 ${info.streak}`} label={info.streak === 1 ? 'dag op rij' : 'dagen op rij'} testId="streak" />
        </div>
      </div>

      <NewBadges tables={info.newBadges ?? []} />

      {info.missed.length > 0 && (
        <Card>
          <h2 className="mb-3 text-[22px] font-bold">Deze oefenen we morgen nog een keer</h2>
          <div className="flex flex-wrap gap-2" data-testid="missed">
            {info.missed.map((item) => (
              <span key={item.factKey} className="rounded-xl bg-tile px-3 py-1.5 font-semibold">
                {fullSum(item)}
              </span>
            ))}
          </div>
        </Card>
      )}

      <BigButton onClick={onHome}>Naar huis</BigButton>
      {info.canPlayAgain && (
        <BigButton variant="plain" className="text-xl" onClick={onAgain}>
          Nog een rondje
        </BigButton>
      )}
    </Screen>
  )
}

function Stat({ value, label, testId }: { value: string; label: string; testId: string }) {
  return (
    <div className="rounded-[18px] bg-card p-3 text-center text-ink">
      <strong className="block text-3xl leading-tight" data-testid={testId}>
        {value}
      </strong>
      <span className="text-sm text-soft">{label}</span>
    </div>
  )
}
