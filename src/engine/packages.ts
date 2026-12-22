import { CORE_FACTORS, compareLearningPath, factsFor, isNewTen, islandOf, makeFact } from './facts'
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
  /** Alle sommen van het pakket voor de tafels die aan staan. */
  facts: (settings: Pick<Settings, 'tables'>) => Fact[]
  /** Het eiland waar een nieuwe som uit komt. Nieuwe sommen komen per eiland binnen. */
  islandOf: (fact: Fact) => string
  /** Volgorde waarin nieuwe sommen binnenkomen. */
  compareNew: (x: Fact, y: Fact) => number
  /** Vormen waarin een som gevraagd mag worden. De eerste is altijd de hoofdvorm. */
  allowedForms: (fact: Fact, progress: ProgressMap, settings: PackageSettings) => Form[]
  path: PathStep[]
  /** Naam van één rijtje bij tafel oefenen, bijvoorbeeld `Tafel van 7`. */
  rowLabel: (table: number) => string
  /** Kop van het kiesscherm bij tafel oefenen. */
  rowQuestion: string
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
  facts: factsFor,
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

export const PACKAGES: readonly PracticePackage[] = [TABLES_1_10, DIVISION_1_10]

export const DEFAULT_PACKAGE_ID: PackageId = 'tafels-1-10'

/** Het pakket bij een id. Een onbekend id (bijvoorbeeld uit een oude back-up) wordt Tafels 1 t/m 10. */
export function packageFor(id: string | undefined): PracticePackage {
  return PACKAGES.find((p) => p.id === id) ?? TABLES_1_10
}
