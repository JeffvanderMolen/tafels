import { openDb, type SchemaVersion, SCHEMA_VERSIONS } from './db'

let counter = 0

/** Een nieuwe, lege testdatabase met een eigen naam. */
export function freshDbName(): string {
  counter += 1
  return `tafelheld-test-${counter}-${Math.random().toString(36).slice(2)}`
}

export function testDb(name: string = freshDbName(), versions: SchemaVersion[] = SCHEMA_VERSIONS) {
  return openDb(name, versions)
}

/** Lage iteraties zodat de tests snel zijn. De app gebruikt PBKDF2_ITERATIONS. */
export const FAST_ITERATIONS = 1000
