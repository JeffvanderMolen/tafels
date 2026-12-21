import { describe, expect, it } from 'vitest'
import { applyAnswer, type ProgressMap } from '../engine'
import {
  BackupError,
  backupFileName,
  exportBackup,
  importBackup,
  parseBackup,
  serializeBackup,
} from './backup'
import { setupParentCode, unlockWithCode } from './parentCode'
import {
  finishSession,
  loadOrCreateLearner,
  loadProgress,
  loadSessions,
  saveAnswer,
  saveFactProgress,
  startSession,
  updateLearner,
  updateMeta,
} from './repo'
import { FAST_ITERATIONS, testDb } from './testDb'

async function filledDb() {
  const db = testDb()
  const learner = await loadOrCreateLearner(db, 1000)
  await updateLearner(db, { ...learner, name: 'Testkind', settings: { ...learner.settings, testDate: '2026-04-01' } })
  let progress: ProgressMap = {}
  const session = await startSession(db, learner.id, 'daily', 2000)
  for (const [a, b, given] of [[7, 8, 56], [6, 9, 52], [3, 4, 12]]) {
    const answer = { factKey: `mul:${a}x${b}`, form: 'mul' as const, given, ms: 1800, attempt: 1 }
    progress = applyAnswer(progress, answer, '2026-03-02')
    await saveAnswer(db, session.id, answer, given === a * b)
  }
  await saveFactProgress(db, learner.id, Object.values(progress))
  await finishSession(db, { ...session, finishedAt: 3000, total: 3, firstTryCorrect: 2, starsEarned: 5 })
  await setupParentCode(db, '2580', FAST_ITERATIONS)
  return { db, learner, progress }
}

describe('back-up maken en terugzetten', () => {
  it('geeft na terugzetten in een lege app precies dezelfde gegevens', async () => {
    const { db, learner, progress } = await filledDb()
    const text = serializeBackup(await exportBackup(db, 5000))

    const empty = testDb()
    await importBackup(empty, parseBackup(text))

    const restored = await loadOrCreateLearner(empty)
    expect(restored).toEqual(await loadOrCreateLearner(db))
    expect(restored.name).toBe('Testkind')
    expect(await loadProgress(empty, learner.id)).toEqual(progress)
    expect(await loadSessions(empty, learner.id)).toEqual(await loadSessions(db, learner.id))
    expect(await empty.answers.toArray()).toEqual(await db.answers.toArray())
    // Wat erin gaat komt er hetzelfde uit.
    expect(serializeBackup(await exportBackup(empty, 5000))).toBe(text)
  })

  it('neemt de oudercode mee, zodat die na terugzetten hetzelfde blijft', async () => {
    const { db } = await filledDb()
    const empty = testDb()
    await importBackup(empty, parseBackup(serializeBackup(await exportBackup(db))))
    expect(await unlockWithCode(empty, '2580')).toEqual({ ok: true })
  })

  it('vervangt bestaande gegevens helemaal', async () => {
    const { db } = await filledDb()
    const backup = await exportBackup(db)
    const other = testDb()
    const stranger = await loadOrCreateLearner(other)
    await startSession(other, stranger.id, 'daily')
    await importBackup(other, backup)
    expect(await other.learners.count()).toBe(1)
    expect(await other.learners.get(stranger.id)).toBeUndefined()
    expect(await other.sessions.count()).toBe(1)
  })

  it('neemt de wachttijd en blijvende opslag niet mee', async () => {
    const { db } = await filledDb()
    await updateMeta(db, { failedAttempts: 6, lockedUntil: 99, persistGranted: true })
    const backup = await exportBackup(db)
    expect(JSON.stringify(backup.data.meta)).not.toContain('failedAttempts')
    expect(JSON.stringify(backup.data.meta)).not.toContain('persistGranted')
  })

  it('heeft een bestandsnaam die in .gitignore staat', () => {
    expect(backupFileName('2026-03-02')).toBe('tafelheld-2026-03-02.backup.json')
  })
})

describe('controle op het formaat', () => {
  async function validText(): Promise<Record<string, unknown>> {
    const { db } = await filledDb()
    return JSON.parse(serializeBackup(await exportBackup(db)))
  }

  it('weigert iets dat geen JSON is', () => {
    expect(() => parseBackup('hallo')).toThrow(BackupError)
  })

  it('weigert JSON van iets anders', () => {
    expect(() => parseBackup('{"format":"iets-anders"}')).toThrow('geen back-up van Tafelheld')
  })

  it('weigert een back-up uit een nieuwere versie', async () => {
    const raw = await validText()
    raw.schemaVersion = 999
    expect(() => parseBackup(JSON.stringify(raw))).toThrow('nieuwere versie')
  })

  it('weigert een beschadigde back-up', async () => {
    const raw = await validText()
    const data = raw.data as Record<string, unknown[]>
    ;(data.factProgress[0] as Record<string, unknown>).box = 9
    expect(() => parseBackup(JSON.stringify(raw))).toThrow('beschadigd')
  })

  it('weigert een back-up zonder profiel', async () => {
    const raw = await validText()
    ;(raw.data as Record<string, unknown>).learners = []
    expect(() => parseBackup(JSON.stringify(raw))).toThrow('geen profiel')
  })

  it('laat bestaande gegevens staan als de back-up niet klopt', async () => {
    const { db, learner } = await filledDb()
    expect(() => parseBackup('{}')).toThrow()
    expect((await loadProgress(db, learner.id))['mul:7x8#mul']).toBeDefined()
  })
})
