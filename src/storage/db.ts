import { Dexie, type Table, type Transaction } from 'dexie'
import type {
  Achievement,
  AnswerRecord,
  Learner,
  Meta,
  SessionRecord,
  StoredFactProgress,
} from './types'

export type TafelDb = Dexie & {
  learners: Table<Learner, string>
  factProgress: Table<StoredFactProgress, [string, string, string]>
  sessions: Table<SessionRecord, string>
  answers: Table<AnswerRecord, string>
  achievements: Table<Achievement, string>
  meta: Table<Meta, string>
}

export interface SchemaVersion {
  version: number
  stores: Record<string, string | null>
  /** Zet bestaande gegevens om. Mag nooit voortgang wissen. */
  upgrade?: (tx: Transaction) => Promise<void> | void
}

/**
 * Alle schemaversies, oudste eerst. Een nieuwe versie komt er altijd bij;
 * bestaande versies worden nooit aangepast. Zo blijft voortgang na een update bestaan.
 */
export const SCHEMA_VERSIONS: SchemaVersion[] = [
  {
    version: 1,
    stores: {
      learners: 'id',
      factProgress: '[learnerId+factKey+form], learnerId',
      sessions: 'id, learnerId, day',
      answers: 'id, sessionId',
      achievements: 'id, learnerId',
      meta: 'key',
    },
  },
]

export const DB_NAME = 'tafelheld'

export function latestSchemaVersion(versions: SchemaVersion[] = SCHEMA_VERSIONS): number {
  return Math.max(...versions.map((v) => v.version))
}

export function openDb(name: string = DB_NAME, versions: SchemaVersion[] = SCHEMA_VERSIONS): TafelDb {
  const db = new Dexie(name) as TafelDb
  for (const v of versions) {
    const version = db.version(v.version).stores(v.stores)
    if (v.upgrade) version.upgrade(v.upgrade)
  }
  return db
}

export const TABLES = ['learners', 'factProgress', 'sessions', 'answers', 'achievements', 'meta'] as const
