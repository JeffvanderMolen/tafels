import {
  defaultSettings,
  localDate,
  progressKey,
  type Answer,
  type FactProgress,
  type ProgressMap,
  type SessionMode,
} from '../engine'
import { detectLocale } from '../i18n/locales'
import { TABLES, latestSchemaVersion, type TafelDb } from './db'
import type { Achievement, AnswerRecord, AppSettings, Learner, Meta, SessionRecord } from './types'

export const defaultAppSettings: AppSettings = { ...defaultSettings, sound: true, restDays: [], readAloud: false }

export function newId(): string {
  return crypto.randomUUID()
}

function freshMeta(): Meta {
  return {
    key: 'main',
    schemaVersion: latestSchemaVersion(),
    persistGranted: null,
    parentCode: null,
    recoveryHash: null,
    failedAttempts: 0,
    lockedUntil: null,
    activeLearnerId: null,
    language: detectLocale(globalThis.navigator?.languages),
  }
}

export async function getMeta(db: TafelDb): Promise<Meta> {
  return db.transaction('rw', db.meta, () => getOrCreateMeta(db))
}

async function getOrCreateMeta(db: TafelDb): Promise<Meta> {
  const meta = await db.meta.get('main')
  if (meta) {
    if (meta.schemaVersion !== latestSchemaVersion()) {
      const updated = { ...meta, schemaVersion: latestSchemaVersion() }
      await db.meta.put(updated)
      return updated
    }
    return meta
  }
  const created = freshMeta()
  await db.meta.put(created)
  return created
}

export async function updateMeta(db: TafelDb, patch: Partial<Omit<Meta, 'key'>>): Promise<Meta> {
  return db.transaction('rw', db.meta, async () => {
    const updated = { ...(await getMeta(db)), ...patch }
    await db.meta.put(updated)
    return updated
  })
}

/** Instellingen aanvullen met standaardwaarden, zodat nieuwe instellingen na een update werken. */
export function withDefaults(settings: Partial<AppSettings> | undefined): AppSettings {
  return { ...defaultAppSettings, ...settings }
}

/** Meer profielen dan dit past niet op één iPad-scherm om uit te kiezen. */
export const MAX_LEARNERS = 4

/** Alle profielen, oudste eerst. */
export async function listLearners(db: TafelDb): Promise<Learner[]> {
  const learners = await db.learners.toArray()
  return learners
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((l) => ({ ...l, settings: withDefaults(l.settings) }))
}

/**
 * Geeft het actieve profiel terug, of het oudste, of maakt er een aan. In één
 * transactie, zodat er nooit twee ontstaan.
 */
export async function loadOrCreateLearner(
  db: TafelDb,
  now: number = Date.now(),
  activeId: string | null = null,
): Promise<Learner> {
  return db.transaction('rw', db.learners, async () => {
    const learners = await db.learners.toArray()
    if (learners.length > 0) {
      const sorted = learners.sort((a, b) => a.createdAt - b.createdAt)
      const chosen = sorted.find((l) => l.id === activeId) ?? sorted[0]
      return { ...chosen, settings: withDefaults(chosen.settings) }
    }
    const learner: Learner = { id: newId(), name: '', settings: defaultAppSettings, createdAt: now }
    await db.learners.put(learner)
    return learner
  })
}

/** Nieuw profiel met de standaardinstellingen. Lukt niet boven het maximum. */
export async function createLearner(db: TafelDb, name: string, now: number = Date.now()): Promise<Learner | null> {
  return db.transaction('rw', db.learners, async () => {
    if ((await db.learners.count()) >= MAX_LEARNERS) return null
    const learner: Learner = { id: newId(), name: name.trim(), settings: defaultAppSettings, createdAt: now }
    await db.learners.put(learner)
    return learner
  })
}

export async function setActiveLearner(db: TafelDb, id: string): Promise<void> {
  await updateMeta(db, { activeLearnerId: id })
}

/**
 * Verwijder een profiel met al zijn voortgang, sessies, antwoorden en badges.
 * Het laatste profiel blijft altijd staan.
 */
export async function deleteLearner(db: TafelDb, id: string): Promise<boolean> {
  return db.transaction('rw', [db.learners, db.factProgress, db.sessions, db.answers, db.achievements], async () => {
    if ((await db.learners.count()) <= 1 || !(await db.learners.get(id))) return false
    const sessionIds = (await db.sessions.where('learnerId').equals(id).toArray()).map((s) => s.id)
    await db.answers.where('sessionId').anyOf(sessionIds).delete()
    await db.sessions.where('learnerId').equals(id).delete()
    await db.factProgress.where('learnerId').equals(id).delete()
    await db.achievements.where('learnerId').equals(id).delete()
    await db.learners.delete(id)
    return true
  })
}

export async function updateLearner(db: TafelDb, learner: Learner): Promise<void> {
  await db.learners.put(learner)
}

export async function loadProgress(db: TafelDb, learnerId: string): Promise<ProgressMap> {
  const rows = await db.factProgress.where('learnerId').equals(learnerId).toArray()
  const map: ProgressMap = {}
  for (const { learnerId: _owner, ...fp } of rows) map[progressKey(fp.factKey, fp.form)] = fp
  return map
}

export async function saveFactProgress(db: TafelDb, learnerId: string, records: FactProgress[]): Promise<void> {
  await db.factProgress.bulkPut(records.map((r) => ({ ...r, learnerId })))
}

export async function startSession(
  db: TafelDb,
  learnerId: string,
  mode: SessionMode,
  now: number = Date.now(),
): Promise<SessionRecord> {
  const session: SessionRecord = {
    id: newId(),
    learnerId,
    mode,
    day: localDate(new Date(now)),
    startedAt: now,
    finishedAt: null,
    total: 0,
    firstTryCorrect: 0,
    avgMs: 0,
    starsEarned: 0,
  }
  await db.sessions.put(session)
  return session
}

export async function saveAnswer(db: TafelDb, sessionId: string, answer: Answer, isCorrect: boolean): Promise<void> {
  const record: AnswerRecord = { id: newId(), sessionId, ...answer, isCorrect }
  await db.answers.put(record)
}

export async function finishSession(db: TafelDb, session: SessionRecord): Promise<void> {
  await db.sessions.put(session)
}

export async function loadSessions(db: TafelDb, learnerId: string): Promise<SessionRecord[]> {
  const sessions = await db.sessions.where('learnerId').equals(learnerId).toArray()
  return sessions.sort((a, b) => a.startedAt - b.startedAt)
}

export async function loadAchievements(db: TafelDb, learnerId: string): Promise<Achievement[]> {
  return db.achievements.where('learnerId').equals(learnerId).toArray()
}

export async function saveAchievements(db: TafelDb, achievements: Achievement[]): Promise<void> {
  await db.achievements.bulkPut(achievements)
}

export async function averageMs(db: TafelDb, sessionId: string): Promise<number> {
  const answers = await db.answers.where('sessionId').equals(sessionId).toArray()
  if (answers.length === 0) return 0
  return Math.round(answers.reduce((sum, a) => sum + a.ms, 0) / answers.length)
}

/** Wis alles op dit apparaat: voortgang, instellingen en oudercode. */
export async function wipeAll(db: TafelDb): Promise<void> {
  await db.transaction('rw', TABLES.map((t) => db[t]), async () => {
    await Promise.all(TABLES.map((t) => db[t].clear()))
  })
}
