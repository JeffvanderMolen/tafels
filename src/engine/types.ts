/** Lokale datum in Europe/Amsterdam, als `YYYY-MM-DD`. */
export type LocalDate = string

/** Een som als feit, bijvoorbeeld `mul:7x8` voor 7 × 8. */
export interface Fact {
  key: string
  a: number
  b: number
  product: number
}

/**
 * De vier vormen waarin een som gevraagd kan worden.
 * - `mul`: 7 × 8 = …
 * - `gapRight`: 7 × … = 56
 * - `gapLeft`: … × 8 = 56
 * - `div`: 56 : 8 = …
 */
export type Form = 'mul' | 'gapRight' | 'gapLeft' | 'div'

export type SessionMode = 'daily' | 'test' | 'table' | 'placement'

export interface Settings {
  /** Tafels die aan staan, bijvoorbeeld 1 t/m 10. */
  tables: number[]
  /** Aantal sommen in een dagelijkse les (10 tot 20). */
  lessonSize: number
  /** Maximaal aantal nieuwe sommen per dag (hoogstens 3). */
  newPerDay: number
  /** Tempogrens buiten de laatste twee weken voor de toets. */
  speedLimitMs: number
  /** Toetsdatum, of null als die nog niet bekend is. */
  testDate: LocalDate | null
  /** Deelsommen aan zodra de school ermee begint. */
  divisionEnabled: boolean
  /** Maximaal aantal dagelijkse lessen per dag. */
  maxLessonsPerDay: number
  /** Toetsformaat in de toetsmodus: een vast aantal sommen of een tempotoets. */
  testKind: TestKind
  /** Aantal sommen bij een toets met een vast aantal. */
  testCount: number
  /** Duur van de tempotoets in seconden. */
  testSeconds: number
  /** Het oefenpakket dat het kind nu oefent (fase 6). */
  packageId: PackageId
}

/** Oefenpakketten uit hoofdstuk 7. */
export type PackageId = 'tafels-1-10' | 'deelsommen-1-10' | 'gemengd-1-10' | 'tafels-11-12' | 'tafels-15-20' | 'tafels-11-20' | 'tafels-tot-100'

/** `fixed`: vast aantal sommen, uitslag in tijd en aantal goed. `timed`: zoveel mogelijk goed binnen de tijd. */
export type TestKind = 'fixed' | 'timed'

/** Voortgang van één som in één vorm. */
export interface FactProgress {
  factKey: string
  form: Form
  /** Leerdoos 0 t/m 5. Geen record betekent: nieuw. */
  box: number
  seen: number
  wrong: number
  correctStreak: number
  /** Kan het kind de som goed uitrekenen (0..1). */
  power: number
  /** Weet het kind het antwoord meteen (0..1). */
  speed: number
  avgMs: number
  lastSeenOn: LocalDate | null
  dueOn: LocalDate
  /** Dag waarop de som als nieuwe som uit het leerpad kwam. Null na de instaptoets. */
  introducedOn: LocalDate | null
  /** Dag waarop de som voor het laatst een doos omhoog ging. */
  lastBoxUpOn: LocalDate | null
}

/** Voortgang van alle sommen, met `progressKey(factKey, form)` als sleutel. */
export type ProgressMap = Record<string, FactProgress>

/** Eén som zoals hij in een les gevraagd wordt. */
export interface LessonItem {
  factKey: string
  form: Form
  a: number
  b: number
}

export interface Answer {
  factKey: string
  form: Form
  /** Het gegeven antwoord, of null als er niets is ingevuld. */
  given: number | null
  ms: number
  /** 1 bij de eerste poging, 2 als de som in dezelfde les terugkomt, enzovoort. */
  attempt: number
}

export interface PlacementAnswer {
  factKey: string
  given: number | null
  ms: number
}

/** Taal van de app. Nederlands is de bron en de standaard. */
export type Locale = 'nl' | 'en' | 'de' | 'fr' | 'es' | 'pt'

export interface Hint {
  kind: 'mnemonic' | 'swap' | 'anchor' | 'basic' | 'viaMultiplication' | 'split'
  text: string
}

/** Willekeurig getal in [0, 1), zoals `Math.random`. */
export type Rng = () => number
