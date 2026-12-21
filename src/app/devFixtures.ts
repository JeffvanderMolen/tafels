import { factKey, progressKey, type LocalDate, type ProgressMap } from '../engine'

/**
 * Verzonnen voortgang voor ontwikkeling en schermtests, alleen in de dev-server.
 * `?fixture=alles-aan-de-beurt` zet alle 100 sommen in doos 3, vandaag aan de beurt.
 */
export function progressFixture(search: string, today: LocalDate): ProgressMap | null {
  const name = new URLSearchParams(search).get('fixture')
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
