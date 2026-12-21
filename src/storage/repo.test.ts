import { describe, expect, it } from 'vitest'
import { applyAnswer, progressKey } from '../engine'
import { SCHEMA_VERSIONS, latestSchemaVersion } from './db'
import {
  finishSession,
  getMeta,
  loadOrCreateLearner,
  loadProgress,
  loadSessions,
  saveFactProgress,
  startSession,
  updateLearner,
  wipeAll,
} from './repo'
import { freshDbName, testDb } from './testDb'

describe('profiel en voortgang', () => {
  it('maakt bij de eerste start één profiel en vindt dat daarna terug', async () => {
    const name = freshDbName()
    const first = await loadOrCreateLearner(testDb(name), 1000)
    const again = await loadOrCreateLearner(testDb(name), 2000)
    expect(again.id).toBe(first.id)
    expect(await testDb(name).learners.count()).toBe(1)
  })

  it('maakt nooit twee profielen, ook niet bij twee gelijktijdige starts', async () => {
    const name = freshDbName()
    const [a, b] = await Promise.all([loadOrCreateLearner(testDb(name)), loadOrCreateLearner(testDb(name))])
    expect(a.id).toBe(b.id)
    expect(await testDb(name).learners.count()).toBe(1)
  })

  it('bewaart voortgang en geeft die na herladen terug', async () => {
    const name = freshDbName()
    const db = testDb(name)
    const learner = await loadOrCreateLearner(db)
    const progress = applyAnswer({}, { factKey: 'mul:7x8', form: 'mul', given: 56, ms: 2000, attempt: 1 }, '2026-03-02')
    await saveFactProgress(db, learner.id, Object.values(progress))
    db.close()

    const reopened = await loadProgress(testDb(name), learner.id)
    expect(reopened).toEqual(progress)
    expect(reopened[progressKey('mul:7x8', 'mul')].box).toBe(1)
  })

  it('vult instellingen aan met standaardwaarden na een update', async () => {
    const db = testDb()
    const learner = await loadOrCreateLearner(db)
    const { maxLessonsPerDay: _old, ...olderSettings } = learner.settings
    await updateLearner(db, { ...learner, settings: olderSettings as typeof learner.settings })
    expect((await loadOrCreateLearner(db)).settings.maxLessonsPerDay).toBe(10)
  })

  it('bewaart sessies in volgorde', async () => {
    const db = testDb()
    const learner = await loadOrCreateLearner(db)
    const late = await startSession(db, learner.id, 'daily', 2000)
    const early = await startSession(db, learner.id, 'daily', 1000)
    await finishSession(db, { ...early, finishedAt: 1500, total: 15, firstTryCorrect: 14 })
    const sessions = await loadSessions(db, learner.id)
    expect(sessions.map((s) => s.id)).toEqual([early.id, late.id])
    expect(sessions[0].finishedAt).toBe(1500)
  })

  it('wist alles bij Alles wissen', async () => {
    const db = testDb()
    const learner = await loadOrCreateLearner(db)
    await startSession(db, learner.id, 'daily')
    await wipeAll(db)
    expect(await db.learners.count()).toBe(0)
    expect(await db.sessions.count()).toBe(0)
  })
})

describe('schemaVersion en migraties', () => {
  it('zet de schemaVersion in meta', async () => {
    expect((await getMeta(testDb())).schemaVersion).toBe(latestSchemaVersion())
  })

  it('wist geen voortgang bij een nieuwe schemaversie', async () => {
    const name = freshDbName()
    const v1 = testDb(name)
    const learner = await loadOrCreateLearner(v1)
    const progress = applyAnswer({}, { factKey: 'mul:6x7', form: 'mul', given: 42, ms: 1500, attempt: 1 }, '2026-03-02')
    await saveFactProgress(v1, learner.id, Object.values(progress))
    await startSession(v1, learner.id, 'daily', 1000)
    v1.close()

    // Een denkbeeldige volgende versie: nieuwe index en een migratie die een veld toevoegt.
    const next = [
      ...SCHEMA_VERSIONS,
      {
        version: latestSchemaVersion() + 1,
        stores: { sessions: 'id, learnerId, day, mode' },
        upgrade: async (tx: import('dexie').Transaction) => {
          await tx.table('learners').toCollection().modify((l: Record<string, unknown>) => {
            l.migrated = true
          })
        },
      },
    ]
    const v2 = testDb(name, next)
    expect(await loadProgress(v2, learner.id)).toEqual(progress)
    expect(await v2.sessions.where('mode').equals('daily').count()).toBe(1)
    expect(((await v2.learners.get(learner.id)) as unknown as Record<string, unknown>).migrated).toBe(true)
  })
})
