import { daysBetween } from './dates'
import { factWeight, isHardest } from './facts'
import { packageFor } from './packages'
import { MAX_BOX, getProgress, isKnown } from './progress'
import { shuffle, weightedIndex } from './random'
import type {
  Fact,
  FactProgress,
  Form,
  LessonItem,
  LocalDate,
  ProgressMap,
  Rng,
  SessionMode,
  Settings,
} from './types'

export const MAX_NEW_PER_DAY = 3
export const MAX_SAME_TABLE_RUN = 3
export { GAP_FROM_BOX } from './packages'
/** Vanaf deze doos telt een som als gekend genoeg voor onderhoud. */
export const MAINTENANCE_FROM_BOX = 3
/** Aantal gekende sommen dat als onderhoud in een les komt, als er plek is. */
export const MAINTENANCE_COUNT = 3
/** Kans dat een keersom uit doos 2 of hoger in een andere vorm wordt gevraagd. */
export const FORM_VARIETY_CHANCE = 0.3

/** Mag het kind vandaag nog een les doen? Standaard maximaal 10 per dag. */
export function canStartLesson(
  lessonsDoneToday: number,
  settings: Pick<Settings, 'maxLessonsPerDay'>,
): boolean {
  return lessonsDoneToday < settings.maxLessonsPerDay
}

export function itemFor(fact: Fact, form: Form = 'mul'): LessonItem {
  return { factKey: fact.key, form, a: fact.a, b: fact.b }
}

/** Een zichtbare klok staat alleen in de toetsmodus (5.1 regel 7). */
export function showsTimer(mode: SessionMode): boolean {
  return mode === 'test'
}

/** Vormen waarin een som gevraagd mag worden (hoofdstuk 4, 5.2 regel 7), volgens het pakket. */
export function allowedForms(
  fact: Fact,
  progress: ProgressMap,
  settings: Pick<Settings, 'divisionEnabled' | 'tables'> & { packageId?: Settings['packageId'] },
): Form[] {
  return packageFor(settings.packageId).allowedForms(fact, progress, settings)
}

/**
 * Aantal sommen dat vandaag als nieuwe som uit het leerpad is gekomen, in de
 * hoofdvorm van het pakket. Met `keys` tellen alleen de sommen van dat pakket.
 */
export function newFactsIntroducedOn(
  progress: ProgressMap,
  today: LocalDate,
  form: Form = 'mul',
  keys?: ReadonlySet<string>,
): number {
  return Object.values(progress).filter(
    (p) => p.form === form && p.introducedOn === today && (!keys || keys.has(p.factKey)),
  ).length
}

const ALL_TABLES = { tables: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }

interface DueCandidate {
  fact: Fact
  form: Form
  record: FactProgress
  weight: number
}

/** Zwakste eerst: lage doos, dan hoog gewicht, dan lage power, dan langst over tijd. */
function byWeakness(x: DueCandidate, y: DueCandidate): number {
  return (
    x.record.box - y.record.box ||
    y.weight - x.weight ||
    x.record.power - y.record.power ||
    x.record.dueOn.localeCompare(y.record.dueOn)
  )
}

/**
 * Stel de dagelijkse les samen (5.2):
 * 1. sommen die vandaag of eerder terug moesten komen, zwakste eerst;
 * 2. extra herhaling van 7 × 8 en 8 × 7 zolang ze niet gekend zijn;
 * 3. maximaal 3 nieuwe sommen per dag uit het volgende eiland;
 * 4. een paar gekende sommen als onderhoud, dan aanvullen met andere geziene sommen;
 * 5. soms een vleksom of deelsom in plaats van de keersom;
 * 6. hussel met regels voor de volgorde.
 */
export function buildLesson(
  progress: ProgressMap,
  settings: Settings,
  today: LocalDate,
  rng: Rng = Math.random,
): LessonItem[] {
  const pkg = packageFor(settings.packageId)
  const primary = pkg.primaryForm
  const size = Math.max(1, Math.round(settings.lessonSize))
  const facts = pkg.facts(settings)
  const chosen = new Map<string, LessonItem>()
  const add = (fact: Fact, form: Form) => chosen.set(fact.key, itemFor(fact, form))
  // De leerdozen van het pakket tellen op de hoofdvorm: de keersom, of de deelsom bij delen.
  const mulOf = (fact: Fact) => getProgress(progress, fact.key, primary)

  // 1. Sommen die aan de beurt zijn.
  const due: DueCandidate[] = []
  for (const fact of facts) {
    const weight = factWeight(fact, isKnown(mulOf(fact)))
    for (const form of pkg.allowedForms(fact, progress, settings)) {
      const record = getProgress(progress, fact.key, form)
      if (record && record.dueOn <= today) due.push({ fact, form, record, weight })
    }
  }
  due.sort(byWeakness)
  for (const c of due) {
    if (chosen.size >= size) break
    if (!chosen.has(c.fact.key)) add(c.fact, c.form)
  }

  // 2. Vaste extra herhaling voor de lastigste som.
  for (const fact of facts.filter(isHardest)) {
    const mul = mulOf(fact)
    if (mul && !isKnown(mul) && !chosen.has(fact.key) && chosen.size < size) add(fact, primary)
  }

  // 3. Nieuwe sommen uit het volgende eiland.
  const newAllowed = Math.max(
    0,
    Math.min(MAX_NEW_PER_DAY, settings.newPerDay) -
      // Elk pakket heeft zijn eigen maximum: wisselen van pakket geeft die dag ook nieuwe sommen.
      newFactsIntroducedOn(progress, today, primary, new Set(pkg.facts(ALL_TABLES).map((f) => f.key))),
  )
  const unseen = facts.filter((f) => !mulOf(f)).sort(pkg.compareNew)
  if (unseen.length > 0 && newAllowed > 0) {
    const island = pkg.islandOf(unseen[0])
    for (const fact of unseen.filter((f) => pkg.islandOf(f) === island).slice(0, newAllowed)) {
      if (chosen.size >= size) break
      add(fact, primary)
    }
  }

  // 4. Een paar gekende sommen als onderhoud, daarna aanvullen met andere
  // sommen die al eens gezien zijn, zwakkere vaker. Zo heeft ook een extra les
  // op dezelfde dag genoeg sommen.
  const fill = (minBox: number, limit: number, boxWeight: (box: number) => number) => {
    const pool = facts.filter((f) => {
      const mul = mulOf(f)
      return mul !== undefined && mul.box >= minBox && !chosen.has(f.key)
    })
    const weights = pool.map((f) => {
      const mul = mulOf(f)!
      const daysAway = mul.lastSeenOn ? Math.max(0, daysBetween(mul.lastSeenOn, today)) : 0
      return factWeight(f, isKnown(mul)) * boxWeight(mul.box) * (1 + daysAway / 7)
    })
    while (chosen.size < limit && pool.length > 0) {
      const i = weightedIndex(weights, rng)
      add(pool[i], primary)
      pool.splice(i, 1)
      weights.splice(i, 1)
    }
  }
  fill(MAINTENANCE_FROM_BOX, Math.min(size, chosen.size + MAINTENANCE_COUNT), () => 1)
  fill(0, size, (box) => MAX_BOX + 1 - box)

  // 5. Soms een andere vorm.
  const items = [...chosen.values()].map((item) => {
    if (item.form !== primary) return item
    const fact = facts.find((f) => f.key === item.factKey)!
    const others = pkg.allowedForms(fact, progress, settings).filter((f) => f !== primary)
    if (others.length === 0 || rng() >= (pkg.formVariety ?? FORM_VARIETY_CHANCE)) return item
    return itemFor(fact, others[Math.floor(rng() * others.length)])
  })

  return arrange(items, rng)
}

function factorsOf(item: LessonItem): number[] {
  return item.a === item.b ? [item.a] : [item.a, item.b]
}

/** Zou `next` na `sequence` een regel uit 5.2 regel 4 breken? */
export function breaksOrder(sequence: readonly LessonItem[], next: LessonItem): boolean {
  const last = sequence[sequence.length - 1]
  if (last && last.factKey === next.factKey) return true
  if (sequence.length < MAX_SAME_TABLE_RUN) return false
  const run = [...sequence.slice(-MAX_SAME_TABLE_RUN), next]
  return factorsOf(next).some((t) => run.every((item) => factorsOf(item).includes(t)))
}

/**
 * Hussel zo dat dezelfde som nooit twee keer achter elkaar komt en geen tafel
 * meer dan drie keer op rij. Lukt dat niet, dan de volgorde met de minste overtredingen.
 */
export function arrange(items: readonly LessonItem[], rng: Rng = Math.random): LessonItem[] {
  let best: LessonItem[] = [...items]
  let bestViolations = Infinity
  for (let attempt = 0; attempt < 50; attempt++) {
    const remaining = shuffle(items, rng)
    const sequence: LessonItem[] = []
    let violations = 0
    while (remaining.length > 0) {
      const fitting = remaining
        .map((item, i) => (breaksOrder(sequence, item) ? -1 : i))
        .filter((i) => i >= 0)
      let pick: number
      if (fitting.length > 0) {
        pick = fitting[Math.floor(rng() * fitting.length)]
      } else {
        violations++
        pick = Math.floor(rng() * remaining.length)
      }
      sequence.push(remaining[pick])
      remaining.splice(pick, 1)
    }
    if (violations === 0) return sequence
    if (violations < bestViolations) {
      best = sequence
      bestViolations = violations
    }
  }
  return best
}

/**
 * Een foute som komt in dezelfde les terug na twee of drie andere sommen (5.1 regel 3).
 * `upcoming` zijn de sommen die nog komen. Zijn dat er te weinig, dan worden er
 * sommen uit `alreadyDone` tussen gezet zodat de som niet direct terugkomt.
 */
export function requeueAfterWrong(
  upcoming: readonly LessonItem[],
  item: LessonItem,
  rng: Rng = Math.random,
  alreadyDone: readonly LessonItem[] = [],
): LessonItem[] {
  const gap = rng() < 0.5 ? 2 : 3
  const result = [...upcoming]
  if (result.length >= gap) {
    result.splice(gap, 0, item)
    return result
  }
  if (result.length >= 2) {
    result.push(item)
    return result
  }
  const fillers = shuffle(
    alreadyDone.filter(
      (d) =>
        d.factKey !== item.factKey && !result.some((r) => r.factKey === d.factKey),
    ),
    rng,
  )
  const unique = fillers.filter((f, i) => fillers.findIndex((g) => g.factKey === f.factKey) === i)
  while (result.length < 2 && unique.length > 0) result.push(unique.shift()!)
  result.push(item)
  return result
}
