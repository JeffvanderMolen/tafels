import { addDays } from './dates'
import { factWeight, factsFor, isHardest, islandOf, makeFact, parseFactKey } from './facts'
import { arrange, itemFor } from './lesson'
import { packageFor } from './packages'
import {
  BOX_INTERVAL_DAYS,
  isCorrectAnswer,
  placementFromTest,
  progressKey,
  speedLimitFor,
} from './progress'
import { shuffle, weightedIndex } from './random'
import type {
  Fact,
  FactProgress,
  Form,
  LessonItem,
  LocalDate,
  PlacementAnswer,
  ProgressMap,
  Rng,
  Settings,
} from './types'

// ---------------------------------------------------------------------------
// Instaptoets (5.3)
// ---------------------------------------------------------------------------

/** Aantal sommen in de instaptoets. Een steekproef, zodat de toets kort blijft. */
export const PLACEMENT_SIZE = 30
/** Zoveel sommen per groep worden in elk geval gevraagd. */
export const PLACEMENT_PER_GROUP = 2
/** Doos voor een niet gevraagde som als alles in zijn groep goed en snel ging. */
export const INFERRED_BOX_FAST = 2
/** Doos voor een niet gevraagde som als alles in zijn groep goed ging, maar niet alles snel. */
export const INFERRED_BOX_CORRECT = 1

/**
 * Groep voor de instaptoets: het eiland uit het leerpad en de grootste factor.
 * Bijvoorbeeld alle sommen uit de basis met een 4 als grootste factor.
 * Sommen in dezelfde groep zijn ongeveer even moeilijk.
 */
export function placementGroup(fact: Pick<Fact, 'a' | 'b'>): string {
  return `${islandOf(makeFact(fact.a, fact.b))}:${Math.max(fact.a, fact.b)}`
}

/**
 * Stel de instaptoets samen: uit elke groep minstens twee sommen, 7 × 8 en 8 × 7
 * altijd, en aanvullen tot 30 met zwaardere sommen vaker. Alleen keersommen.
 */
export function buildPlacementTest(
  settings: Pick<Settings, 'tables'>,
  rng: Rng = Math.random,
  size: number = PLACEMENT_SIZE,
): LessonItem[] {
  const facts = factsFor(settings)
  const chosen = new Map<string, Fact>()
  for (const fact of facts.filter(isHardest)) chosen.set(fact.key, fact)

  const groups = new Map<string, Fact[]>()
  for (const fact of facts) {
    const g = placementGroup(fact)
    groups.set(g, [...(groups.get(g) ?? []), fact])
  }
  for (const members of groups.values()) {
    let inGroup = members.filter((f) => chosen.has(f.key)).length
    for (const fact of shuffle(members, rng)) {
      if (inGroup >= PLACEMENT_PER_GROUP) break
      if (chosen.has(fact.key)) continue
      chosen.set(fact.key, fact)
      inGroup++
    }
  }

  const rest = facts.filter((f) => !chosen.has(f.key))
  const weights = rest.map((f) => factWeight(f, false))
  while (chosen.size < size && rest.length > 0) {
    const i = weightedIndex(weights, rng)
    chosen.set(rest[i].key, rest[i])
    rest.splice(i, 1)
    weights.splice(i, 1)
  }

  return arrange(
    [...chosen.values()].map((f) => itemFor(f)),
    rng,
  )
}

/**
 * Zet de uitslag van de instaptoets om in leerdozen (5.3). Gevraagde sommen gaan
 * via `placementFromTest`. Een som die niet gevraagd is, krijgt een voorzichtige
 * plek als alle gevraagde sommen uit zijn groep goed waren: doos 2 als ze ook snel
 * waren, anders doos 1. Ging er in de groep iets fout, dan blijft de som nieuw en
 * komt hij later via het leerpad.
 */
export function placementFromSample(
  answers: readonly PlacementAnswer[],
  settings: Pick<Settings, 'tables' | 'speedLimitMs' | 'testDate'>,
  today: LocalDate,
): ProgressMap {
  const result = placementFromTest(answers, today, settings)
  const limit = speedLimitFor(settings, today)

  const outcome = new Map<string, { all: number; correct: number; fast: number }>()
  for (const answer of answers) {
    const fact = parseFactKey(answer.factKey)
    const correct = isCorrectAnswer({ form: 'mul', a: fact.a, b: fact.b }, answer.given)
    const g = placementGroup(fact)
    const o = outcome.get(g) ?? { all: 0, correct: 0, fast: 0 }
    o.all++
    if (correct) o.correct++
    if (correct && answer.ms <= limit) o.fast++
    outcome.set(g, o)
  }

  for (const fact of factsFor(settings)) {
    const key = progressKey(fact.key, 'mul')
    if (result[key]) continue
    const o = outcome.get(placementGroup(fact))
    if (!o || o.all === 0 || o.correct < o.all) continue
    const box = o.fast === o.all ? INFERRED_BOX_FAST : INFERRED_BOX_CORRECT
    result[key] = inferredRecord(fact, box, today)
  }
  return result
}

function inferredRecord(fact: Fact, box: number, today: LocalDate): FactProgress {
  return {
    factKey: fact.key,
    form: 'mul',
    box,
    seen: 0,
    wrong: 0,
    correctStreak: 0,
    power: box === INFERRED_BOX_FAST ? 0.4 : 0.3,
    speed: box === INFERRED_BOX_FAST ? 0.3 : 0,
    avgMs: 0,
    lastSeenOn: null,
    dueOn: addDays(today, BOX_INTERVAL_DAYS[box]),
    introducedOn: null,
    lastBoxUpOn: null,
  }
}

// ---------------------------------------------------------------------------
// Toetsmodus (hoofdstuk 6)
// ---------------------------------------------------------------------------

/** Genoeg sommen voor een tempotoets: nooit meer dan één som per seconde. */
export function testLength(settings: Pick<Settings, 'testKind' | 'testCount' | 'testSeconds'>): number {
  return settings.testKind === 'fixed' ? Math.max(1, settings.testCount) : Math.max(1, settings.testSeconds)
}

/**
 * Gemengde sommen uit de tafels die aan staan, zoals op de toets, in de hoofdvorm
 * van het pakket. Elke som komt pas terug als alle andere aan de beurt zijn
 * geweest, en nooit twee keer achter elkaar.
 */
export function buildTestItems(
  settings: Pick<Settings, 'tables' | 'testKind' | 'testCount' | 'testSeconds'> & {
    packageId?: Settings['packageId']
  },
  rng: Rng = Math.random,
): LessonItem[] {
  const pkg = packageFor(settings.packageId)
  const facts = pkg.facts(settings)
  const length = testLength(settings)
  const items: LessonItem[] = []
  while (items.length < length && facts.length > 0) {
    let round = shuffle(facts, rng)
    const last = items.at(-1)
    if (last && round.length > 1 && round[0].key === last.factKey) round = [...round.slice(1), round[0]]
    for (const fact of round) {
      if (items.length >= length) break
      const forms = pkg.testForms ?? [pkg.primaryForm]
      // Bij één vorm geen extra toeval, zodat de toets van een pakket met één vorm gelijk blijft.
      const form = forms.length === 1 ? forms[0] : forms[Math.floor(rng() * forms.length)]
      items.push(itemFor(fact, form))
    }
  }
  return items
}

export interface TestScore {
  correct: number
  answered: number
}

export function scoreTest(
  answers: readonly { factKey: string; form: Form; given: number | null }[],
): TestScore {
  let correct = 0
  for (const a of answers) {
    const fact = parseFactKey(a.factKey)
    if (isCorrectAnswer({ form: a.form, a: fact.a, b: fact.b }, a.given)) correct++
  }
  return { correct, answered: answers.length }
}

// ---------------------------------------------------------------------------
// Tafel oefenen (hoofdstuk 6)
// ---------------------------------------------------------------------------

/**
 * Eén tafel oefenen: eerst het rijtje op volgorde (1 × 7, 2 × 7, … 10 × 7),
 * daarna dezelfde sommen door elkaar. Bij deelsommen: 7 : 7, 14 : 7, … 70 : 7.
 */
export function buildTablePractice(table: number, rng: Rng = Math.random, form: Form = 'mul'): LessonItem[] {
  const row = Array.from({ length: 10 }, (_, i) => itemFor(makeFact(i + 1, table), form))
  let mixed = shuffle(row, rng)
  // Niet met dezelfde som beginnen als waar het rijtje eindigde.
  if (mixed[0].factKey === row.at(-1)!.factKey) mixed = [...mixed.slice(1), mixed[0]]
  return [...row, ...mixed]
}

// ---------------------------------------------------------------------------
// Leerpad (5.3), volgens het pakket
// ---------------------------------------------------------------------------

export interface PathIsland {
  id: string
  title: string
  note: string
  known: number
  total: number
  /** 0..1, voor het inkleuren. */
  fraction: number
  status: 'done' | 'current' | 'next' | 'off'
}

/** Een eiland is af als bijna alles gekend is. Eén lastige som houdt het pad niet tegen. */
export const ISLAND_DONE_FRACTION = 0.9

/**
 * De eilanden van het pakket met hoeveel er gekend is. Het eerste eiland dat nog
 * niet af is, is het huidige. Een eiland dat uit staat, telt niet mee.
 */
export function learningPath(
  progress: ProgressMap,
  settings: Pick<Settings, 'tables' | 'divisionEnabled'> & { packageId?: Settings['packageId'] },
): PathIsland[] {
  const pkg = packageFor(settings.packageId)
  const facts = pkg.facts(settings)
  let currentFound = false
  return pkg.path
    .map((step) => ({ step, ...step.count(progress, facts) }))
    .filter((r) => r.total > 0)
    .map(({ step, known, total }) => {
      const fraction = known / total
      let status: PathIsland['status']
      if (step.off?.(settings)) status = 'off'
      else if (fraction >= ISLAND_DONE_FRACTION && !currentFound) status = 'done'
      else if (!currentFound) {
        status = 'current'
        currentFound = true
      } else status = 'next'
      return { id: step.id, title: step.title, note: step.note, known, total, fraction, status }
    })
}
