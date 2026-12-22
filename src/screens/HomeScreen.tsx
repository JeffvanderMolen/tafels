import { Badge } from '../components/Badge'
import { currentStreak, isRestDay, lessonsOn, practicedOn, weekDays, type RewardState } from '../app/rewards'
import { Mascot } from '../components/Mascot'
import { BigButton, Card, Pill, Screen } from '../components/ui'
import { daysBetween, type LocalDate, type Settings } from '../engine'

const DAY_NAMES = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo']

interface Props {
  today: LocalDate
  name: string
  rewards: RewardState
  settings: Settings
  /** Tafels met een badge, klein naar groot. */
  badges: number[]
  canStart: boolean
  emptyLesson: boolean
  /** Nog niets geoefend: eerst de instaptoets. */
  needsPlacement: boolean
  onStart: () => void
  onParent: () => void
  /** Alleen als er meer dan één profiel is. */
  onSwitchProfile: (() => void) | null
  onPath: () => void
  onTable: () => void
  onTest: () => void
}

export function HomeScreen({
  today,
  name,
  rewards,
  settings,
  badges,
  canStart,
  emptyLesson,
  needsPlacement,
  onStart,
  onParent,
  onSwitchProfile,
  onPath,
  onTable,
  onTest,
}: Props) {
  const streak = currentStreak(rewards, today)
  const lessonsToday = lessonsOn(rewards, today)

  const sub = needsPlacement
    ? 'Eerst kijken we wat je al kent. Er loopt geen klok, doe gewoon je best.'
    : !canStart
    ? `Je hebt vandaag al ${lessonsToday} lessen gedaan. Morgen weer!`
    : lessonsToday > 0
      ? 'Je les van vandaag is klaar. Wil je nog een rondje?'
      : streak > 0
        ? `Je hebt al ${streak} ${streak === 1 ? 'dag' : 'dagen'} op rij geoefend. Houd je vlammetje brandend!`
        : 'Klaar voor je tafels van vandaag?'

  const buttonText = needsPlacement
    ? 'Start de instaptoets'
    : !canStart
      ? 'Morgen weer!'
      : lessonsToday > 0
        ? 'Nog een rondje'
        : 'Start je les'

  return (
    <Screen>
      <div className="flex items-center gap-3">
        <Pill label="Vlammetje">
          🔥 <span data-testid="home-streak">{streak}</span>
        </Pill>
        <Pill label="Sterren">
          ⭐ <span data-testid="home-stars">{rewards.stars}</span>
        </Pill>
        {onSwitchProfile && (
          <button
            type="button"
            onClick={onSwitchProfile}
            aria-label="Wissel van profiel"
            className="ml-auto min-h-16 rounded-full bg-black/15 px-5 text-lg font-semibold text-white"
          >
            Wissel
          </button>
        )}
        <button
          type="button"
          onClick={onParent}
          aria-label="Voor ouders"
          className={`${onSwitchProfile ? '' : 'ml-auto '}grid size-16 place-items-center rounded-full bg-black/15 text-white`}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="12" cy="12" r="3.2" />
            <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
          </svg>
        </button>
      </div>

      <div className="my-5 grid grid-cols-1 items-center gap-5 text-center text-white sm:grid-cols-[1fr_1.1fr] sm:text-left">
        <div>
          <h1 className="text-[clamp(34px,6vw,52px)] leading-none font-bold">{name ? `Hoi ${name}!` : 'Hoi!'}</h1>
          <p className="mt-2 text-[19px]" data-testid="home-sub">
            {sub}
          </p>
        </div>
        <Mascot className="row-start-1 mx-auto w-full max-w-[220px] drop-shadow-[0_10px_0_rgba(0,0,0,.12)] sm:col-start-2 sm:max-w-[300px]" />
      </div>

      <BigButton onClick={onStart} disabled={!canStart && !needsPlacement}>
        {buttonText}
      </BigButton>
      {!needsPlacement && (
        <div className="mt-4 grid grid-cols-3 gap-3">
          <ModeButton icon="🗺️" label="Leerpad" onClick={onPath} />
          <ModeButton icon="🔢" label="Tafel oefenen" onClick={onTable} />
          <ModeButton icon="⏱" label="Toets oefenen" onClick={onTest} />
        </div>
      )}
      {emptyLesson && (
        <p className="mt-3 text-center text-lg text-white">Er zijn nu geen sommen om te oefenen.</p>
      )}

      {settings.testDate && daysBetween(today, settings.testDate) >= 0 && (
        <Countdown days={daysBetween(today, settings.testDate)} />
      )}

      <Card>
        <h2 className="mb-3 text-[22px] font-bold">Deze week</h2>
        <div className="grid grid-cols-7 gap-2 text-center">
          {weekDays(today).map((day, i) => {
            const done = practicedOn(rewards, day)
            const rest = !done && isRestDay(rewards, day)
            return (
              <div key={day} data-testid={`day-${day}`} data-done={done} data-rest={rest}>
                <b
                  className={`mx-auto mb-1 grid aspect-square max-w-[52px] place-items-center rounded-full text-xl ${
                    done ? 'bg-sun text-navy' : 'bg-tile'
                  } ${day === today ? 'outline-3 outline-offset-2 outline-sun' : ''}`}
                  aria-label={rest ? 'Rustdag' : undefined}
                >
                  {done ? '🔥' : rest ? '❄️' : ''}
                </b>
                <small className="text-sm text-soft">{DAY_NAMES[i]}</small>
              </div>
            )
          })}
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-[22px] font-bold">Jouw badges</h2>
        {badges.length === 0 ? (
          <p className="text-soft">Ken je een hele tafel? Dan krijg je een badge.</p>
        ) : (
          <div className="flex flex-wrap gap-2.5" data-testid="badges">
            {badges.map((t) => (
              <Badge key={t} table={t} />
            ))}
          </div>
        )}
      </Card>
    </Screen>
  )
}

function ModeButton({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-[22px] bg-white px-2 py-3 text-lg font-bold text-navy shadow-[0_6px_0_#c9dbe2] active:translate-y-1"
    >
      <span className="text-3xl" aria-hidden="true">
        {icon}
      </span>
      {label}
    </button>
  )
}

function Countdown({ days }: { days: number }) {
  return (
    <Card>
      <div className="flex items-center gap-3.5">
        <strong className="text-[44px] leading-none">{days === 0 ? '🎉' : days}</strong>
        <div>
          <h2 className="text-[22px] font-bold">
            {days === 0 ? 'Vandaag is de toets!' : days === 1 ? 'dag tot de toets' : 'dagen tot de toets'}
          </h2>
          <div className="text-[15px] text-soft">
            {days === 0 ? 'Je hebt goed geoefend. Succes!' : 'Elke dag een rondje en je bent er klaar voor.'}
          </div>
        </div>
      </div>
    </Card>
  )
}
