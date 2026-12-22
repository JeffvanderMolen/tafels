import { NewBadges } from '../components/Badge'
import type { Comparison } from '../app/overview'
import { clockText, fullSum } from '../app/format'
import { Confetti } from '../components/Confetti'
import { Mascot, Star } from '../components/Mascot'
import { BigButton, Card, Screen } from '../components/ui'
import type { LessonItem } from '../engine'
import type { TestResult } from '../storage/types'

/** Na de instaptoets: geen cijfer, alleen dat het pad klaarstaat. */
export function PlacementDoneScreen({ onHome }: { onHome: () => void }) {
  return (
    <Screen>
      <Confetti />
      <div className="mt-2 text-center text-white">
        <Mascot className="mx-auto w-full max-w-[240px]" />
        <h1 className="mt-3 text-[clamp(38px,7vw,56px)] leading-none font-bold">Klaar!</h1>
        <p className="mt-3 text-xl">Nu weet ik wat je al kunt. Je leerpad staat klaar.</p>
      </div>
      <BigButton onClick={onHome}>Naar huis</BigButton>
    </Screen>
  )
}

export interface TestDoneInfo {
  result: TestResult
  comparison: Comparison
  missed: LessonItem[]
  starsEarned: number
  /** Tafels die met deze toets een badge opleverden. */
  newBadges?: number[]
}

function resultLine(r: TestResult): string {
  return r.kind === 'fixed'
    ? `${r.correct} van ${r.answered} goed in ${clockText(r.durationMs)}`
    : `${r.correct} goed in ${clockText(r.durationMs)}`
}

/** Uitslag van de toetsmodus, vergeleken met eigen eerdere pogingen. Nooit met anderen. */
export function TestDoneScreen({
  info,
  onHome,
  onAgain,
}: {
  info: TestDoneInfo
  onHome: () => void
  onAgain: () => void
}) {
  const { result, comparison } = info
  const title = comparison.isRecord ? 'Nieuw record!' : 'Toets klaar!'
  const sub = !comparison.previous
    ? 'Je eerste toets. Volgende keer kun je je eigen score verbeteren.'
    : comparison.isRecord
      ? `Beter dan ooit. Je vorige beste was ${resultLine(comparison.best!)}.`
      : `Vorige keer: ${resultLine(comparison.previous)}. Je beste: ${resultLine(comparison.best!)}.`

  return (
    <Screen>
      {comparison.isRecord && <Confetti />}
      <div className="mt-2 text-center text-white">
        <Star className="mx-auto w-28" />
        <h1 className="mt-2 text-[clamp(38px,7vw,56px)] leading-none font-bold">{title}</h1>
        <p className="mt-2 text-xl">{sub}</p>
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <Stat
            value={result.kind === 'fixed' ? `${result.correct}/${result.answered}` : String(result.correct)}
            label="goed"
            testId="test-score"
          />
          <Stat value={clockText(result.durationMs)} label="tijd" testId="test-time" />
          <Stat value={`+${info.starsEarned}`} label="sterren" testId="stars" />
        </div>
      </div>

      <NewBadges tables={info.newBadges ?? []} />

      {info.missed.length > 0 && (
        <Card>
          <h2 className="mb-3 text-[22px] font-bold">Deze komen nog een keer terug</h2>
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
      <BigButton variant="plain" className="text-xl" onClick={onAgain}>
        Nog een toets
      </BigButton>
    </Screen>
  )
}

function Stat({ value, label, testId }: { value: string; label: string; testId: string }) {
  return (
    <div className="rounded-[18px] bg-card p-3 text-center text-ink">
      <strong className="block text-3xl leading-tight tabular-nums" data-testid={testId}>
        {value}
      </strong>
      <span className="text-sm text-soft">{label}</span>
    </div>
  )
}
