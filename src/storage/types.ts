import type { FactProgress, Form, LocalDate, Locale, PackageId, SessionMode, Settings, TestKind } from '../engine'

export interface AppSettings extends Settings {
  sound: boolean
  /** Rustdagen (ziek of vrij), door de ouder gekozen. Het vlammetje gaat er niet door uit. */
  restDays: LocalDate[]
  /** De som voorlezen met een stem op de iPad zelf. */
  readAloud: boolean
}

export interface Learner {
  id: string
  /** Alleen op dit apparaat. Komt nooit in de code of de repository. */
  name: string
  settings: AppSettings
  createdAt: number
}

export interface StoredFactProgress extends FactProgress {
  learnerId: string
}

export interface SessionRecord {
  id: string
  learnerId: string
  mode: SessionMode
  /** Lokale datum waarop de sessie begon. */
  day: LocalDate
  startedAt: number
  finishedAt: number | null
  total: number
  firstTryCorrect: number
  avgMs: number
  starsEarned: number
  /** Alleen bij de toetsmodus: de uitslag. Ontbreekt bij oudere sessies en andere modi. */
  test?: TestResult
}

export interface TestResult {
  kind: TestKind
  correct: number
  answered: number
  /** Gebruikte tijd. Bij een tempotoets de duur van de toets. */
  durationMs: number
  /** Het oefenpakket van de toets. Ontbreekt bij toetsen van voor fase 6: dat waren tafels. */
  packageId?: PackageId
}

export interface AnswerRecord {
  id: string
  sessionId: string
  factKey: string
  form: Form
  given: number | null
  isCorrect: boolean
  ms: number
  attempt: number
}

export interface Achievement {
  id: string
  learnerId: string
  code: string
  earnedOn: LocalDate
}

/** Hash van een geheim met PBKDF2 (SHA-256). Het geheim zelf wordt nergens bewaard. */
export interface SecretHash {
  hash: string
  salt: string
  iterations: number
}

export interface Meta {
  key: 'main'
  schemaVersion: number
  /** Null zolang er nog niet om blijvende opslag is gevraagd. */
  persistGranted: boolean | null
  parentCode: SecretHash | null
  recoveryHash: SecretHash | null
  failedAttempts: number
  /** Tijdstip (ms) tot wanneer het ouderdeel op slot zit. */
  lockedUntil: number | null
  /** Het profiel dat nu oefent. Ontbreekt of onbekend: het oudste profiel. */
  /** Taal van de app op dit apparaat. Ontbreekt bij installaties van voor de taalkeuze: dan Nederlands. */
  language?: Locale
  activeLearnerId?: string | null
}
