import type { TafelDb } from './db'
import { getMeta, updateMeta } from './repo'
import type { SecretHash } from './types'

/** Aantal PBKDF2-iteraties (SHA-256) voor nieuwe hashes. */
export const PBKDF2_ITERATIONS = 600_000
export const MAX_FREE_ATTEMPTS = 5
export const FIRST_LOCK_MS = 60_000
export const MAX_LOCK_MS = 15 * 60_000

const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const RECOVERY_LENGTH = 12

// ---------- Regels voor de code ----------

export function isValidCodeFormat(code: string): boolean {
  return /^\d{4,6}$/.test(code)
}

/** Zwakke codes: allemaal hetzelfde cijfer (0000) of een oplopende of aflopende reeks (1234, 4321). */
export function isWeakCode(code: string): boolean {
  const digits = [...code].map(Number)
  if (digits.every((d) => d === digits[0])) return true
  const steps = digits.slice(1).map((d, i) => d - digits[i])
  return steps.every((s) => s === 1) || steps.every((s) => s === -1)
}

export type CodeProblem = 'format' | 'weak' | 'mismatch'

export function checkNewCode(code: string, repeat: string): CodeProblem | null {
  if (!isValidCodeFormat(code)) return 'format'
  if (isWeakCode(code)) return 'weak'
  if (code !== repeat) return 'mismatch'
  return null
}

/** Wachttijd na een aantal foute pogingen: na 5 fouten 1 minuut, daarna steeds dubbel, maximaal 15 minuten. */
export function lockDurationMs(failedAttempts: number): number {
  if (failedAttempts < MAX_FREE_ATTEMPTS) return 0
  return Math.min(MAX_LOCK_MS, FIRST_LOCK_MS * 2 ** (failedAttempts - MAX_FREE_ATTEMPTS))
}

// ---------- Hashen met WebCrypto ----------

function toBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
}

async function derive(secret: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
  return new Uint8Array(bits)
}

export async function hashSecret(secret: string, iterations: number = PBKDF2_ITERATIONS): Promise<SecretHash> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derive(secret, salt, iterations)
  return { hash: toBase64(hash), salt: toBase64(salt), iterations }
}

export async function verifySecret(secret: string, stored: SecretHash): Promise<boolean> {
  const actual = await derive(secret, fromBase64(stored.salt), stored.iterations)
  const expected = fromBase64(stored.hash)
  if (actual.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i]
  return diff === 0
}

// ---------- Herstelcode ----------

export function generateRecoveryCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(RECOVERY_LENGTH))
  return [...bytes].map((b) => RECOVERY_ALPHABET[b % RECOVERY_ALPHABET.length]).join('')
}

/** Herstelcode in groepjes van vier, makkelijker over te schrijven. */
export function formatRecoveryCode(code: string): string {
  return code.match(/.{1,4}/g)?.join(' ') ?? code
}

export function normalizeRecoveryCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

// ---------- Oudercode in de opslag ----------

export async function hasParentCode(db: TafelDb): Promise<boolean> {
  return (await getMeta(db)).parentCode !== null
}

/** Stel de oudercode in. Geeft de herstelcode terug, die maar één keer wordt getoond. */
export async function setupParentCode(
  db: TafelDb,
  code: string,
  iterations: number = PBKDF2_ITERATIONS,
): Promise<string> {
  if (!isValidCodeFormat(code) || isWeakCode(code)) throw new Error('Deze code mag niet')
  const recovery = generateRecoveryCode()
  const [parentCode, recoveryHash] = await Promise.all([
    hashSecret(code, iterations),
    hashSecret(recovery, iterations),
  ])
  await updateMeta(db, { parentCode, recoveryHash, failedAttempts: 0, lockedUntil: null })
  return recovery
}

export type UnlockResult =
  | { ok: true }
  | { ok: false; reason: 'wrong'; attemptsLeft: number; lockedUntil: number | null }
  | { ok: false; reason: 'locked'; lockedUntil: number }
  | { ok: false; reason: 'noCode' }

async function registerFailure(db: TafelDb, now: number): Promise<UnlockResult> {
  const meta = await getMeta(db)
  const failedAttempts = meta.failedAttempts + 1
  const lock = lockDurationMs(failedAttempts)
  const lockedUntil = lock > 0 ? now + lock : null
  await updateMeta(db, { failedAttempts, lockedUntil })
  return {
    ok: false,
    reason: 'wrong',
    attemptsLeft: Math.max(0, MAX_FREE_ATTEMPTS - failedAttempts),
    lockedUntil,
  }
}

async function lockedResult(db: TafelDb, now: number): Promise<UnlockResult | null> {
  const meta = await getMeta(db)
  if (meta.lockedUntil !== null && meta.lockedUntil > now) {
    return { ok: false, reason: 'locked', lockedUntil: meta.lockedUntil }
  }
  return null
}

/** Controleer de oudercode. Telt foute pogingen; de wachttijd staat in de opslag en blijft na herladen. */
export async function unlockWithCode(db: TafelDb, code: string, now: number = Date.now()): Promise<UnlockResult> {
  const meta = await getMeta(db)
  if (!meta.parentCode) return { ok: false, reason: 'noCode' }
  const locked = await lockedResult(db, now)
  if (locked) return locked
  if (await verifySecret(code, meta.parentCode)) {
    await updateMeta(db, { failedAttempts: 0, lockedUntil: null })
    return { ok: true }
  }
  return registerFailure(db, now)
}

/** Stel met de herstelcode een nieuwe oudercode in. Geeft een nieuwe herstelcode terug. */
export async function resetWithRecovery(
  db: TafelDb,
  recoveryInput: string,
  newCode: string,
  now: number = Date.now(),
  iterations: number = PBKDF2_ITERATIONS,
): Promise<{ ok: true; recovery: string } | Exclude<UnlockResult, { ok: true }>> {
  const meta = await getMeta(db)
  if (!meta.recoveryHash) return { ok: false, reason: 'noCode' }
  const locked = await lockedResult(db, now)
  if (locked) return locked as Exclude<UnlockResult, { ok: true }>
  if (!(await verifySecret(normalizeRecoveryCode(recoveryInput), meta.recoveryHash))) {
    return registerFailure(db, now) as Promise<Exclude<UnlockResult, { ok: true }>>
  }
  const recovery = await setupParentCode(db, newCode, iterations)
  return { ok: true, recovery }
}

/** Wijzig de code: eerst de huidige code, dan de nieuwe. De herstelcode blijft hetzelfde. */
export async function changeParentCode(
  db: TafelDb,
  currentCode: string,
  newCode: string,
  now: number = Date.now(),
  iterations: number = PBKDF2_ITERATIONS,
): Promise<UnlockResult> {
  if (!isValidCodeFormat(newCode) || isWeakCode(newCode)) throw new Error('Deze code mag niet')
  const result = await unlockWithCode(db, currentCode, now)
  if (!result.ok) return result
  await updateMeta(db, { parentCode: await hashSecret(newCode, iterations) })
  return { ok: true }
}
