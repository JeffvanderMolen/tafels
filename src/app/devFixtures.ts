import { addDays, factKey, progressKey, type LocalDate, type ProgressMap } from '../engine'

/**
 * Verzonnen voortgang voor ontwikkeling en schermtests, alleen in de dev-server.
 * `?fixture=alles-aan-de-beurt` zet alle 100 sommen in doos 3, vandaag aan de beurt.
 * `?fixture=bijna-badge` zet de hele tafel van 1 op gekend, nog zonder badge.
 * De badge komt bij de eerstvolgende afgeronde les, hoe snel er ook geantwoord wordt.
 */
export function progressFixture(search: string, today: LocalDate): ProgressMap | null {
  const name = new URLSearchParams(search).get('fixture')
  if (name === 'bijna-badge') return almostBadge(today)
  if (name !== 'alles-aan-de-beurt') return null
  const progress: ProgressMap = {}
  for (let a = 1; a <= 10; a++) {
    for (let b = 1; b <= 10; b++) {
      const key = factKey(a, b)
      progress[progressKey(key, 'mul')] = {
        factKey: key,
        form: 'mul',
        box: 3,
        seen: 3,
        wrong: 0,
        correctStreak: 3,
        power: 0.6,
        speed: 0.6,
        avgMs: 2500,
        lastSeenOn: null,
        dueOn: today,
        introducedOn: null,
        lastBoxUpOn: null,
      }
    }
  }
  return progress
}

function almostBadge(today: LocalDate): ProgressMap {
  const progress: ProgressMap = {}
  for (let a = 1; a <= 10; a++) {
    for (let b = 1; b <= 10; b++) {
      const key = factKey(a, b)
      const tableOne = a === 1 || b === 1
      progress[progressKey(key, 'mul')] = {
        factKey: key,
        form: 'mul',
        box: tableOne ? 4 : 3,
        seen: 4,
        wrong: 0,
        correctStreak: 4,
        power: 0.7,
        speed: 0.7,
        avgMs: 2000,
        lastSeenOn: null,
        dueOn: key === 'mul:1x1' ? today : addDays(today, 7),
        introducedOn: null,
        lastBoxUpOn: null,
      }
    }
  }
  return progress
}
