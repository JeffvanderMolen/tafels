import { describe, expect, it } from 'vitest'
import {
  changeParentCode,
  checkNewCode,
  formatRecoveryCode,
  generateRecoveryCode,
  hashSecret,
  isWeakCode,
  lockDurationMs,
  normalizeRecoveryCode,
  resetWithRecovery,
  setupParentCode,
  unlockWithCode,
  verifySecret,
} from './parentCode'
import { getMeta } from './repo'
import { FAST_ITERATIONS, freshDbName, testDb } from './testDb'

const NOW = 1_800_000_000_000

describe('regels voor de oudercode', () => {
  it('weigert zwakke codes', () => {
    for (const code of ['0000', '1111', '1234', '4321', '0123', '123456', '999999']) {
      expect(isWeakCode(code), code).toBe(true)
    }
    expect(isWeakCode('2580')).toBe(false)
    expect(isWeakCode('739164')).toBe(false)
  })

  it('vraagt 4 tot 6 cijfers, twee keer hetzelfde', () => {
    expect(checkNewCode('123', '123')).toBe('format')
    expect(checkNewCode('1234567', '1234567')).toBe('format')
    expect(checkNewCode('12a4', '12a4')).toBe('format')
    expect(checkNewCode('1234', '1234')).toBe('weak')
    expect(checkNewCode('2580', '2581')).toBe('mismatch')
    expect(checkNewCode('2580', '2580')).toBeNull()
  })

  it('wacht na 5 fouten 1 minuut, daarna langer, maximaal 15 minuten', () => {
    expect(lockDurationMs(4)).toBe(0)
    expect(lockDurationMs(5)).toBe(60_000)
    expect(lockDurationMs(6)).toBe(120_000)
    expect(lockDurationMs(7)).toBe(240_000)
    expect(lockDurationMs(9)).toBe(15 * 60_000)
    expect(lockDurationMs(20)).toBe(15 * 60_000)
  })
})

describe('hash met PBKDF2', () => {
  it('bewaart de code niet, alleen een hash met salt', async () => {
    const stored = await hashSecret('2580', FAST_ITERATIONS)
    expect(JSON.stringify(stored)).not.toContain('2580')
    expect(stored.iterations).toBe(FAST_ITERATIONS)
    expect(await verifySecret('2580', stored)).toBe(true)
    expect(await verifySecret('2581', stored)).toBe(false)
  })

  it('gebruikt elke keer een andere salt', async () => {
    const a = await hashSecret('2580', FAST_ITERATIONS)
    const b = await hashSecret('2580', FAST_ITERATIONS)
    expect(a.salt).not.toBe(b.salt)
    expect(a.hash).not.toBe(b.hash)
  })
})

describe('herstelcode', () => {
  it('heeft 12 tekens zonder verwarrende letters', () => {
    const code = generateRecoveryCode()
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{12}$/)
    expect(formatRecoveryCode('ABCDEFGHJKLM')).toBe('ABCD EFGH JKLM')
    expect(normalizeRecoveryCode('abcd-efgh jklm')).toBe('ABCDEFGHJKLM')
  })
})

describe('oudercode in de opslag', () => {
  it('opent met de juiste code en niet met een foute', async () => {
    const db = testDb()
    await setupParentCode(db, '2580', FAST_ITERATIONS)
    expect(await unlockWithCode(db, '2580', NOW)).toEqual({ ok: true })
    expect((await unlockWithCode(db, '1357', NOW)).ok).toBe(false)
  })

  it('bewaart de code en de herstelcode nergens leesbaar', async () => {
    const db = testDb()
    const recovery = await setupParentCode(db, '2580', FAST_ITERATIONS)
    const meta = JSON.stringify(await getMeta(db))
    expect(meta).not.toContain('2580')
    expect(meta).not.toContain(recovery)
  })

  it('weigert een zwakke code bij instellen', async () => {
    await expect(setupParentCode(testDb(), '1234', FAST_ITERATIONS)).rejects.toThrow()
  })

  it('zet na 5 fouten een wachttijd die blijft na herladen', async () => {
    const name = freshDbName()
    const db = testDb(name)
    await setupParentCode(db, '2580', FAST_ITERATIONS)
    for (let i = 0; i < 4; i++) {
      const r = await unlockWithCode(db, '1357', NOW)
      expect(r).toMatchObject({ ok: false, reason: 'wrong', lockedUntil: null })
    }
    expect(await unlockWithCode(db, '1357', NOW)).toMatchObject({ ok: false, reason: 'wrong', lockedUntil: NOW + 60_000 })
    db.close()

    // Herladen: nieuwe verbinding met dezelfde database.
    const reloaded = testDb(name)
    expect(await unlockWithCode(reloaded, '2580', NOW + 30_000)).toEqual({ ok: false, reason: 'locked', lockedUntil: NOW + 60_000 })
    expect(await unlockWithCode(reloaded, '2580', NOW + 60_001)).toEqual({ ok: true })
  })

  it('maakt de wachttijd langer bij nog een fout na de eerste wachttijd', async () => {
    const db = testDb()
    await setupParentCode(db, '2580', FAST_ITERATIONS)
    for (let i = 0; i < 5; i++) await unlockWithCode(db, '1357', NOW)
    const later = NOW + 60_001
    expect(await unlockWithCode(db, '1357', later)).toMatchObject({ lockedUntil: later + 120_000 })
  })

  it('zet met de herstelcode een nieuwe code', async () => {
    const db = testDb()
    const recovery = await setupParentCode(db, '2580', FAST_ITERATIONS)
    const result = await resetWithRecovery(db, formatRecoveryCode(recovery).toLowerCase(), '7391', NOW, FAST_ITERATIONS)
    expect(result.ok).toBe(true)
    expect(await unlockWithCode(db, '7391', NOW)).toEqual({ ok: true })
    expect((await unlockWithCode(db, '2580', NOW)).ok).toBe(false)
  })

  it('weigert een foute herstelcode en telt die als foute poging', async () => {
    const db = testDb()
    await setupParentCode(db, '2580', FAST_ITERATIONS)
    const result = await resetWithRecovery(db, 'AAAABBBBCCCC', '7391', NOW, FAST_ITERATIONS)
    expect(result.ok).toBe(false)
    expect((await getMeta(db)).failedAttempts).toBe(1)
    expect(await unlockWithCode(db, '2580', NOW)).toEqual({ ok: true })
  })

  it('wijzigt de code alleen met de juiste huidige code', async () => {
    const db = testDb()
    await setupParentCode(db, '2580', FAST_ITERATIONS)
    expect((await changeParentCode(db, '1111', '7391', NOW, FAST_ITERATIONS)).ok).toBe(false)
    expect(await changeParentCode(db, '2580', '7391', NOW, FAST_ITERATIONS)).toEqual({ ok: true })
    expect(await unlockWithCode(db, '7391', NOW)).toEqual({ ok: true })
  })
})
