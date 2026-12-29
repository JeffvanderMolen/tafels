import type { LocalDate } from '../engine'
import { latestSchemaVersion, type TafelDb } from './db'
import { getMeta } from './repo'
import type {
  Achievement,
  AnswerRecord,
  Learner,
  Meta,
  SessionRecord,
  StoredFactProgress,
} from './types'

export const BACKUP_FORMAT = 'tafelheld-backup'
export const BACKUP_VERSION = 1

/** Wat er in een back-up staat. `persistGranted` en de wachttijd horen bij het apparaat en gaan niet mee. */
export interface BackupData {
  learners: Learner[]
  factProgress: StoredFactProgress[]
  sessions: SessionRecord[]
  answers: AnswerRecord[]
  achievements: Achievement[]
  meta: Pick<Meta, 'parentCode' | 'recoveryHash'>
}

export interface BackupFile {
  format: typeof BACKUP_FORMAT
  version: number
  schemaVersion: number
  exportedAt: number
  data: BackupData
}

export type BackupErrorCode = 'notBackup' | 'newer' | 'damaged' | 'noProfile'

/** Fout bij het lezen van een back-up. De code is er voor de vertaling op het scherm. */
export class BackupError extends Error {
  readonly code: BackupErrorCode
  constructor(message: string, code: BackupErrorCode) {
    super(message)
    this.code = code
  }
}

export async function exportBackup(db: TafelDb, now: number = Date.now()): Promise<BackupFile> {
  return db.transaction('r', [db.learners, db.factProgress, db.sessions, db.answers, db.achievements, db.meta], async () => {
    const meta = await db.meta.get('main')
    return {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      schemaVersion: latestSchemaVersion(),
      exportedAt: now,
      data: {
        learners: await db.learners.toArray(),
        factProgress: await db.factProgress.toArray(),
        sessions: await db.sessions.toArray(),
        answers: await db.answers.toArray(),
        achievements: await db.achievements.toArray(),
        meta: { parentCode: meta?.parentCode ?? null, recoveryHash: meta?.recoveryHash ?? null },
      },
    }
  })
}

/** Bestandsnaam eindigt op `.backup.json`, zodat hij nooit in de repository komt. */
export function backupFileName(today: LocalDate): string {
  return `tafelheld-${today}.backup.json`
}

export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup)
}

// ---------- Controle op het formaat ----------

type Check = (value: unknown) => boolean
const isString: Check = (v) => typeof v === 'string'
const isNumber: Check = (v) => typeof v === 'number' && Number.isFinite(v)
const isBool: Check = (v) => typeof v === 'boolean'
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const nullable = (check: Check): Check => (v) => v === null || check(v)
const isForm: Check = (v) => v === 'mul' || v === 'gapRight' || v === 'gapLeft' || v === 'div'
const isDate: Check = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const isHash: Check = (v) => isObject(v) && isString(v.hash) && isString(v.salt) && isNumber(v.iterations)

function shape(fields: Record<string, Check>): Check {
  return (v) => isObject(v) && Object.entries(fields).every(([key, check]) => check(v[key]))
}

const ROW_CHECKS: Record<keyof Omit<BackupData, 'meta'>, Check> = {
  learners: shape({ id: isString, name: isString, settings: isObject, createdAt: isNumber }),
  factProgress: shape({
    learnerId: isString,
    factKey: (v) => typeof v === 'string' && /^mul:\d+x\d+$/.test(v),
    form: isForm,
    box: (v) => isNumber(v) && (v as number) >= 0 && (v as number) <= 5,
    seen: isNumber,
    wrong: isNumber,
    correctStreak: isNumber,
    power: isNumber,
    speed: isNumber,
    avgMs: isNumber,
    lastSeenOn: nullable(isDate),
    dueOn: isDate,
    introducedOn: nullable(isDate),
    lastBoxUpOn: nullable(isDate),
  }),
  sessions: shape({
    id: isString,
    learnerId: isString,
    mode: isString,
    day: isDate,
    startedAt: isNumber,
    finishedAt: nullable(isNumber),
    total: isNumber,
    firstTryCorrect: isNumber,
  }),
  answers: shape({
    id: isString,
    sessionId: isString,
    factKey: isString,
    form: isForm,
    given: nullable(isNumber),
    isCorrect: isBool,
    ms: isNumber,
    attempt: isNumber,
  }),
  achievements: shape({ id: isString, learnerId: isString, code: isString, earnedOn: isDate }),
}

/** Lees en controleer een back-upbestand. Gooit een BackupError met uitleg als het niet klopt. */
export function parseBackup(text: string): BackupFile {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError('Dit bestand is geen back-up van Tafelheld.', 'notBackup')
  }
  if (!isObject(raw) || raw.format !== BACKUP_FORMAT) {
    throw new BackupError('Dit bestand is geen back-up van Tafelheld.', 'notBackup')
  }
  if (!isNumber(raw.version) || (raw.version as number) > BACKUP_VERSION) {
    throw new BackupError('Deze back-up komt uit een nieuwere versie van de app. Werk de app eerst bij.', 'newer')
  }
  if (!isNumber(raw.schemaVersion) || (raw.schemaVersion as number) > latestSchemaVersion()) {
    throw new BackupError('Deze back-up komt uit een nieuwere versie van de app. Werk de app eerst bij.', 'newer')
  }
  const data = raw.data
  if (!isObject(data)) throw new BackupError('De back-up is beschadigd.', 'damaged')
  for (const [table, check] of Object.entries(ROW_CHECKS)) {
    const rows = data[table]
    if (!Array.isArray(rows) || !rows.every(check)) {
      throw new BackupError('De back-up is beschadigd.', 'damaged')
    }
  }
  const meta = data.meta
  if (!isObject(meta) || !nullable(isHash)(meta.parentCode) || !nullable(isHash)(meta.recoveryHash)) {
    throw new BackupError('De back-up is beschadigd.', 'damaged')
  }
  if ((data.learners as unknown[]).length === 0) {
    throw new BackupError('De back-up bevat geen profiel.', 'noProfile')
  }
  return raw as unknown as BackupFile
}

/** Vervang alles op dit apparaat door de back-up. Alles of niets. */
export async function importBackup(db: TafelDb, backup: BackupFile): Promise<void> {
  const { data } = backup
  await db.transaction('rw', [db.learners, db.factProgress, db.sessions, db.answers, db.achievements, db.meta], async () => {
    const meta = await getMeta(db)
    await Promise.all([
      db.learners.clear(),
      db.factProgress.clear(),
      db.sessions.clear(),
      db.answers.clear(),
      db.achievements.clear(),
    ])
    await db.learners.bulkPut(data.learners)
    await db.factProgress.bulkPut(data.factProgress)
    await db.sessions.bulkPut(data.sessions)
    await db.answers.bulkPut(data.answers)
    await db.achievements.bulkPut(data.achievements)
    await db.meta.put({
      ...meta,
      parentCode: data.meta.parentCode,
      recoveryHash: data.meta.recoveryHash,
      failedAttempts: 0,
      lockedUntil: null,
    })
  })
}
