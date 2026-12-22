import { CORE_FACTORS, compareLearningPath, factKey, factsFor, isNewTen, islandOf, makeFact } from './facts'
import { getProgress, isKnown } from './progress'
import type { Fact, FactProgress, Form, PackageId, ProgressMap, Settings } from './types'

/** Vanaf deze doos van de keersom kan een som ook als vleksom komen. */
export const GAP_FROM_BOX = 2

/** Snelheid (0..1) waarmee een gekende som toetsklaar is. */
export const TEST_READY_SPEED = 0.7

/** Is deze som klaar voor de toets: gekend en ook vlot? */
export function isTestReady(fp: FactProgress | undefined): boolean {
  return isKnown(fp) && fp!.speed >= TEST_READY_SPEED
}

type PackageSettings = Pick<Settings, 'tables' | 'divisionEnabled'>

/** Eén eiland van het leerpad, zoals een pakket het beschrijft. */
export interface PathStep {
  id: string
  title: string
  /** Korte uitleg voor het kind. */
  note: string
  /** Sommen van dit eiland en hoeveel daarvan gekend zijn. */
  count: (progress: ProgressMap, facts: Fact[]) => { known: number; total: number }
  /** Staat het eiland uit tot de ouder het aanzet? */
  off?: (settings: PackageSettings) => boolean
}

/** Eén rij van het raster in het ouderoverzicht. */
export interface GridRow {
  label: string
  cells: { a: number; b: number; key: string; on: boolean }[]
}

/**
 * Een oefenpakket (hoofdstuk 7, fase 6): welke sommen, in welke vorm, in welke
 * volgorde ze binnenkomen en welke eilanden het leerpad heeft. De engine leest
 * alles uit het pakket, zodat nieuwe stof geen nieuwe engine nodig heeft.
 */
export interface PracticePackage {
  id: PackageId
  title: string
  /** Uitleg voor de ouder. */
  description: string
  /** De vorm waarin het pakket zijn sommen vraagt, en waar de leerdozen op tellen. */
  primaryForm: Form
  /** Begint dit pakket met de instaptoets als er nog niets geoefend is? */
  hasPlacement: boolean
  /** Tafels die het kind kan kiezen bij tafel oefenen en die meedoen. */
  tables: (settings: Pick<Settings, 'tables'>) => number[]
  /** Kan de ouder kiezen welke tafels meedoen? Bij een vast pakket niet. */
  tablesChoosable: boolean
  /** Alle sommen van het pakket voor de tafels die aan staan. */
  facts: (settings: Pick<Settings, 'tables'>) => Fact[]
  /** Rijen van het raster in het ouderoverzicht. */
  grid: (settings: Pick<Settings, 'tables'>) => GridRow[]
  /** Kopjes boven de tien kolommen van het raster. */
  gridColumns: string[]
  /** Doet de statistiek "van de nieuwe tien" mee? */
  showsNewTen: boolean
  /** Het eiland waar een nieuwe som uit komt. Nieuwe sommen komen per eiland binnen. */
  islandOf: (fact: Fact) => string
  /** Volgorde waarin nieuwe sommen binnenkomen. */
  compareNew: (x: Fact, y: Fact) => number
  /** Vormen waarin een som gevraagd mag worden. De eerste is altijd de hoofdvorm. */
  allowedForms: (fact: Fact, progress: ProgressMap, settings: PackageSettings) => Form[]
  /** Kans dat een som in een andere toegestane vorm komt. Standaard 0,3 (5.2 regel 7). */
  formVariety?: number
  /** Vormen waarin de toets vraagt. Standaard alleen de hoofdvorm. */
  testForms?: Form[]
  /** Extra tijd bovenop de tempogrens, voor grotere sommen. Standaard 0. */
  speedBonusMs?: number
  path: PathStep[]
  /** Naam van één rijtje bij tafel oefenen, bijvoorbeeld `Tafel van 7`. */
  rowLabel: (table: number) => string
  /** Kop van het kiesscherm bij tafel oefenen. */
  rowQuestion: string
}

/** Raster zoals in het prototype: een rij per tafel t, met 1 × t tot en met 10 × t. */
export function gridOneToTen(settings: Pick<Settings, 'tables'>): GridRow[] {
  return Array.from({ length: 10 }, (_, row) => {
    const t = row + 1
    return {
      label: String(t),
      cells: Array.from({ length: 10 }, (_, col) => {
        const a = col + 1
        return { a, b: t, key: factKey(a, t), on: settings.tables.includes(t) || settings.tables.includes(a) }
      }),
    }
  })
}

const countKnown = (facts: Fact[], test: (f: Fact) => boolean) => ({
  known: facts.filter(test).length,
  total: facts.length,
})

// ---------------------------------------------------------------------------
// Tafels 1 tot en met 10
// ---------------------------------------------------------------------------

const mulOf = (progress: ProgressMap, f: Fact) => getProgress(progress, f.key, 'mul')

export const TABLES_1_10: PracticePackage = {
  id: 'tafels-1-10',
  title: 'Tafels 1 t/m 10',
  description: 'Keersommen, vleksommen en desgewenst deelsommen. Groep 4 en 5.',
  primaryForm: 'mul',
  hasPlacement: true,
  tables: (settings) => settings.tables,
  tablesChoosable: true,
  facts: factsFor,
  grid: gridOneToTen,
  gridColumns: Array.from({ length: 10 }, (_, i) => `${i + 1}×`),
  showsNewTen: true,
  islandOf,
  compareNew: compareLearningPath,
  // Hoofdstuk 4 en 5.2 regel 7: vleksommen vanaf doos 2, deelsommen als ze aan staan en de som gekend is.
  allowedForms: (fact, progress, settings) => {
    const mul = mulOf(progress, fact)
    const forms: Form[] = ['mul']
    if (mul && mul.box >= GAP_FROM_BOX) forms.push('gapRight', 'gapLeft')
    if (settings.divisionEnabled && isKnown(mul)) forms.push('div')
    return forms
  },
  // De eilanden uit 5.3.
  path: [
    {
      id: 'basis',
      title: 'Basis herhalen',
      note: '1, 2, 5 en 10, dan 3 en 4',
      count: (p, facts) => countKnown(facts.filter((f) => islandOf(f) === 'basis'), (f) => isKnown(mulOf(p, f))),
    },
    {
      id: 'omdraaien',
      title: 'Omdraaien',
      note: '6 × 4 ken je al als 4 × 6',
      count: (p, facts) => countKnown(facts.filter((f) => islandOf(f) === 'omdraaien'), (f) => isKnown(mulOf(p, f))),
    },
    {
      id: 'nieuweTien',
      title: 'De nieuwe tien',
      note: '6 × 6 tot en met 9 × 9',
      count: (p, facts) => countKnown(facts.filter(isNewTen), (f) => isKnown(mulOf(p, f))),
    },
    {
      id: 'vleksommen',
      title: 'Vleksommen',
      note: '… × 7 = 56',
      count: (p, facts) =>
        countKnown(
          facts,
          (f) => isKnown(getProgress(p, f.key, 'gapRight')) || isKnown(getProgress(p, f.key, 'gapLeft')),
        ),
    },
    {
      id: 'toetsklaar',
      title: 'Toetsklaar',
      note: 'Alles door elkaar, lekker vlot',
      count: (p, facts) => countKnown(facts, (f) => isTestReady(mulOf(p, f))),
    },
    {
      id: 'deelsommen',
      title: 'Deelsommen',
      note: '56 : 8 = …',
      count: (p, facts) => countKnown(facts, (f) => isKnown(getProgress(p, f.key, 'div'))),
      off: (settings) => !settings.divisionEnabled,
    },
  ],
  rowLabel: (t) => `Tafel van ${t}`,
  rowQuestion: 'Welke tafel?',
}

// ---------------------------------------------------------------------------
// Deelsommen 1 tot en met 10
// ---------------------------------------------------------------------------

/**
 * Een deelsom hoort bij de keersom `a × b` en wordt gevraagd als `(a × b) : b = a`.
 * De deler is dus `b`. `56 : 8` is `mul:7x8` in de vorm `div`.
 */
export function divisorOf(fact: Pick<Fact, 'b'>): number {
  return fact.b
}

/** Volgorde van de delers. Delen door 1 is weinig nieuws en komt als laatste van de basis. */
const DIVISOR_ORDER: readonly number[] = [2, 5, 10, 1, 3, 4, 6, 7, 8, 9]

function divIslandOf(fact: Fact): string {
  const d = divisorOf(fact)
  if (CORE_FACTORS.includes(d)) return 'deelBasis'
  if (d === 3 || d === 4) return 'deelDrieVier'
  return 'deelNieuw'
}

const divOf = (progress: ProgressMap, f: Fact) => getProgress(progress, f.key, 'div')

export const DIVISION_1_10: PracticePackage = {
  id: 'deelsommen-1-10',
  title: 'Deelsommen 1 t/m 10',
  description: 'Delen door 1 tot en met 10, zoals 56 : 8. Tweede helft groep 5 en groep 6.',
  primaryForm: 'div',
  hasPlacement: false,
  tables: (settings) => settings.tables,
  tablesChoosable: true,
  grid: gridOneToTen,
  gridColumns: Array.from({ length: 10 }, (_, i) => `${i + 1}×`),
  showsNewTen: true,
  // Delen door de tafels die aan staan: 7, 14, … 70 gedeeld door 7.
  facts: (settings) => {
    const facts: Fact[] = []
    for (const d of [...settings.tables].sort((x, y) => x - y)) {
      for (let k = 1; k <= 10; k++) facts.push(makeFact(k, d))
    }
    return facts
  },
  islandOf: divIslandOf,
  // Eerst delen door 2, 5, 10 en 1, dan 3 en 4, dan 6 tot en met 9. Binnen een deler klein naar groot.
  compareNew: (x, y) =>
    DIVISOR_ORDER.indexOf(divisorOf(x)) - DIVISOR_ORDER.indexOf(divisorOf(y)) || x.a - y.a,
  allowedForms: () => ['div'],
  path: [
    {
      id: 'deelBasis',
      title: 'Delen door 1, 2, 5 en 10',
      note: '20 : 5 = …',
      count: (p, facts) => countKnown(facts.filter((f) => divIslandOf(f) === 'deelBasis'), (f) => isKnown(divOf(p, f))),
    },
    {
      id: 'deelDrieVier',
      title: 'Delen door 3 en 4',
      note: '24 : 4 = …',
      count: (p, facts) =>
        countKnown(facts.filter((f) => divIslandOf(f) === 'deelDrieVier'), (f) => isKnown(divOf(p, f))),
    },
    {
      id: 'deelNieuw',
      title: 'Delen door 6 tot en met 9',
      note: '56 : 8 = …',
      count: (p, facts) => countKnown(facts.filter((f) => divIslandOf(f) === 'deelNieuw'), (f) => isKnown(divOf(p, f))),
    },
    {
      id: 'deelToetsklaar',
      title: 'Toetsklaar',
      note: 'Alle deelsommen door elkaar, lekker vlot',
      count: (p, facts) => countKnown(facts, (f) => isTestReady(divOf(p, f))),
    },
  ],
  rowLabel: (t) => `Delen door ${t}`,
  rowQuestion: 'Waardoor wil je delen?',
}

// ---------------------------------------------------------------------------
// Gemengd keer en delen
// ---------------------------------------------------------------------------

/** Vanaf deze doos van de keersom komt de som in Gemengd ook als deelsom. */
export const MIXED_DIV_FROM_BOX = 2

export const MIXED_1_10: PracticePackage = {
  ...TABLES_1_10,
  id: 'gemengd-1-10',
  title: 'Gemengd keer en delen',
  description: 'Keer- en deelsommen door elkaar, zoals 6 × 9 en 54 : 6. Voor de toetsvoorbereiding.',
  hasPlacement: false,
  // Een som komt als deelsom zodra de keersom een beetje zit, ook zonder de schakelaar voor deelsommen.
  allowedForms: (fact, progress) => {
    const mul = mulOf(progress, fact)
    const forms: Form[] = ['mul']
    if (mul && mul.box >= GAP_FROM_BOX) forms.push('gapRight', 'gapLeft')
    if (mul && mul.box >= MIXED_DIV_FROM_BOX) forms.push('div')
    return forms
  },
  formVariety: 0.5,
  testForms: ['mul', 'div'],
  path: [
    {
      id: 'keerGekend',
      title: 'Keersommen',
      note: '6 × 9 = …',
      count: (p, facts) => countKnown(facts, (f) => isKnown(mulOf(p, f))),
    },
    {
      id: 'deelGekend',
      title: 'Deelsommen',
      note: '54 : 6 = …',
      count: (p, facts) => countKnown(facts, (f) => isKnown(getProgress(p, f.key, 'div'))),
    },
    {
      id: 'gemengdToetsklaar',
      title: 'Toetsklaar',
      note: 'Keer en delen door elkaar, lekker vlot',
      count: (p, facts) =>
        countKnown(facts, (f) => isTestReady(mulOf(p, f)) && isTestReady(getProgress(p, f.key, 'div'))),
    },
  ],
}

// ---------------------------------------------------------------------------
// Tafels 11 en 12
// ---------------------------------------------------------------------------

/** Een groep tafels die samen één eiland van het leerpad vormen. */
interface TableGroup {
  id: string
  title: string
  note: string
  tables: number[]
  /**
   * Alleen keer tien met deze getallen (10 × 45 en 45 × 10) in plaats van de hele
   * tafel. Zo'n groep staat niet bij tafel oefenen.
   */
  timesTenOnly?: boolean
}

const timesTenFacts = (numbers: readonly number[]) => numbers.flatMap((n) => [makeFact(10, n), makeFact(n, 10)])

const bigFactorOf = (fact: Pick<Fact, 'a' | 'b'>) => (fact.a > 10 ? fact.a : fact.b)

/**
 * Een pakket met tafels boven de 10, zoals 11 en 12 of 15 en 20. De groepen
 * bepalen de eilanden en de volgorde: groep na groep, binnen een groep tafel
 * na tafel, klein naar groot, en eerst 12 × 4, dan 4 × 12.
 */
function bigTablesPackage(config: {
  id: PackageId
  title: string
  description: string
  groups: TableGroup[]
  readyNote: string
  speedBonusMs?: number
  /** Kopjes boven het raster. Standaard 1 tot en met 10. */
  gridColumns?: string[]
}): PracticePackage {
  const order = config.groups.flatMap((g) => g.tables)
  const all = [...order].sort((x, y) => x - y)
  const whole = config.groups.filter((g) => !g.timesTenOnly).flatMap((g) => g.tables).sort((x, y) => x - y)
  const timesTen = config.groups.filter((g) => g.timesTenOnly).flatMap((g) => g.tables)
  const allFacts = () =>
    timesTen.length === 0 ? factsFor({ tables: all }) : [...timesTenFacts(timesTen), ...factsFor({ tables: whole })]
  const groupOf = (fact: Fact) => config.groups.find((g) => g.tables.includes(bigFactorOf(fact)))!
  return {
    id: config.id,
    title: config.title,
    description: config.description,
    primaryForm: 'mul',
    hasPlacement: false,
    tables: () => [...whole],
    tablesChoosable: false,
    facts: allFacts,
    islandOf: (fact) => groupOf(fact).id,
    compareNew: (x, y) =>
      order.indexOf(bigFactorOf(x)) - order.indexOf(bigFactorOf(y)) ||
      Math.min(x.a, x.b) - Math.min(y.a, y.b) ||
      (x.a > 10 ? 0 : 1) - (y.a > 10 ? 0 : 1) ||
      x.a - y.a,
    allowedForms: (fact, progress) => {
      const mul = mulOf(progress, fact)
      const forms: Form[] = ['mul']
      if (mul && mul.box >= GAP_FROM_BOX) forms.push('gapRight', 'gapLeft')
      return forms
    },
    speedBonusMs: config.speedBonusMs,
    grid: () => [
      ...(timesTen.length === 0
        ? []
        : [
            {
              label: '10 ×',
              cells: timesTen.map((n) => ({ a: 10, b: n, key: factKey(10, n), on: true })),
            },
            {
              label: '× 10',
              cells: timesTen.map((n) => ({ a: n, b: 10, key: factKey(n, 10), on: true })),
            },
          ]),
      ...config.groups
        .filter((g) => !g.timesTenOnly)
        .flatMap((g) => g.tables)
        .flatMap((t) => [
        {
          label: `× ${t}`,
          cells: Array.from({ length: 10 }, (_, i) => ({ a: i + 1, b: t, key: factKey(i + 1, t), on: true })),
        },
        {
          label: `${t} ×`,
          cells: Array.from({ length: 10 }, (_, i) => ({ a: t, b: i + 1, key: factKey(t, i + 1), on: true })),
        },
      ]),
    ],
    gridColumns: config.gridColumns ?? Array.from({ length: 10 }, (_, i) => String(i + 1)),
    showsNewTen: false,
    path: [
      ...config.groups.map(
        (g): PathStep => ({
          id: g.id,
          title: g.title,
          note: g.note,
          count: (p, facts) => countKnown(facts.filter((f) => groupOf(f).id === g.id), (f) => isKnown(mulOf(p, f))),
        }),
      ),
      {
        id: 'groteToetsklaar',
        title: 'Toetsklaar',
        note: config.readyNote,
        count: (p, facts) => countKnown(facts, (f) => isTestReady(mulOf(p, f))),
      },
    ],
    rowLabel: (t) => `Tafel van ${t}`,
    rowQuestion: 'Welke tafel?',
  }
}

/** De tafels van 11 en 12. Ze horen bij de rekenmethode op school. */
export const TABLES_11_12_FACTORS: readonly number[] = [11, 12]

export const TABLES_11_12 = bigTablesPackage({
  id: 'tafels-11-12',
  title: 'Tafels 11 en 12',
  description: 'De tafels van 11 en 12, met splitsen als hulp: 12 × 7 = 10 × 7 + 2 × 7.',
  groups: [
    { id: 'elf', title: 'De tafel van 11', note: '11 × 4 = 44, 4 × 11 = 44', tables: [11] },
    { id: 'twaalf', title: 'De tafel van 12', note: '12 × 7 = 10 × 7 + 2 × 7', tables: [12] },
  ],
  readyNote: '11 en 12 door elkaar, lekker vlot',
})

// ---------------------------------------------------------------------------
// Tafels 15 en 20
// ---------------------------------------------------------------------------

/** Extra tijd per som bij tafels boven de 10: er valt meer uit te rekenen. */
export const BIG_TABLES_SPEED_BONUS_MS = 2000

export const TABLES_15_20 = bigTablesPackage({
  id: 'tafels-15-20',
  title: 'Tafels 15 en 20',
  description: 'De tafels van 20 en 15, handig bij klokkijken: 3 × 15 minuten is drie kwartier.',
  groups: [
    { id: 'twintig', title: 'De tafel van 20', note: '4 × 20 is het dubbele van 4 × 10', tables: [20] },
    { id: 'vijftien', title: 'De tafel van 15', note: '3 × 15 minuten is drie kwartier', tables: [15] },
  ],
  readyNote: '15 en 20 door elkaar, lekker vlot',
  speedBonusMs: BIG_TABLES_SPEED_BONUS_MS,
})

// ---------------------------------------------------------------------------
// Tafels 11 tot en met 20
// ---------------------------------------------------------------------------

/** Extra tijd per som bij alle tafels van 11 tot en met 20, zoals 17 × 8. */
export const HARD_TABLES_SPEED_BONUS_MS = 3000

/**
 * Verdieping. Eerst wat het kind misschien al kent (11 en 12, 20 en 15), dan de
 * rest in paren. Sommen die ook in Tafels 11 en 12 of 15 en 20 zitten, nemen hun
 * voortgang mee.
 */
export const TABLES_11_20 = bigTablesPackage({
  id: 'tafels-11-20',
  title: 'Tafels 11 t/m 20',
  description: 'Alle tafels van 11 tot en met 20, zoals 13 × 7. Verdieping, met splitsen als hulp.',
  groups: [
    { id: 'elfTwaalf', title: '11 en 12', note: '12 × 7 = 10 × 7 + 2 × 7', tables: [11, 12] },
    { id: 'vijftienTwintig', title: '20 en 15', note: '4 × 20 is het dubbele van 4 × 10', tables: [20, 15] },
    { id: 'dertienVeertien', title: '13 en 14', note: '13 × 7 = 10 × 7 + 3 × 7', tables: [13, 14] },
    { id: 'zestienZeventien', title: '16 en 17', note: '16 × 4 = 10 × 4 + 6 × 4', tables: [16, 17] },
    { id: 'achttienNegentien', title: '18 en 19', note: '19 × 3 = 10 × 3 + 9 × 3', tables: [18, 19] },
  ],
  readyNote: 'Alles van 11 tot en met 20 door elkaar',
  speedBonusMs: HARD_TABLES_SPEED_BONUS_MS,
})

// ---------------------------------------------------------------------------
// Tafels tot en met 100
// ---------------------------------------------------------------------------

/** Getallen voor keer tien: van alles wat tot 100, zonder 25 en 50 (die hebben een eigen eiland). */
export const TIMES_TEN_NUMBERS: readonly number[] = [13, 24, 36, 45, 57, 62, 75, 88, 91, 99]

export const TABLES_TO_100 = bigTablesPackage({
  id: 'tafels-tot-100',
  title: 'Tafels tot en met 100',
  description: 'Rekenen met grotere getallen: 10 × 45, 50 × 6 en 25 × 4. Verdieping, met splitsen als hulp.',
  groups: [
    { id: 'keerTien', title: 'Keer tien', note: '10 × 45: zet een 0 achter de 45', tables: [...TIMES_TEN_NUMBERS], timesTenOnly: true },
    { id: 'vijftig', title: 'De tafel van 50', note: '50 × 6 is de helft van 100 × 6', tables: [50] },
    { id: 'vijfentwintig', title: 'De tafel van 25', note: '25 × 4 = 100, vier kwartjes is een euro', tables: [25] },
  ],
  readyNote: 'Alles door elkaar, lekker vlot',
  speedBonusMs: HARD_TABLES_SPEED_BONUS_MS,
  gridColumns: Array.from({ length: 10 }, () => ''),
})

export const PACKAGES: readonly PracticePackage[] = [
  TABLES_1_10,
  DIVISION_1_10,
  MIXED_1_10,
  TABLES_11_12,
  TABLES_15_20,
  TABLES_11_20,
  TABLES_TO_100,
]

export const DEFAULT_PACKAGE_ID: PackageId = 'tafels-1-10'

/** Het pakket bij een id. Een onbekend id (bijvoorbeeld uit een oude back-up) wordt Tafels 1 t/m 10. */
export function packageFor(id: string | undefined): PracticePackage {
  return PACKAGES.find((p) => p.id === id) ?? TABLES_1_10
}
