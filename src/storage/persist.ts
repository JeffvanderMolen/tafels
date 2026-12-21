import type { TafelDb } from './db'
import { getMeta, updateMeta } from './repo'

/** Vraag bij de eerste start om blijvende opslag. Daarna niet opnieuw. */
export async function requestPersistenceOnce(db: TafelDb): Promise<void> {
  const meta = await getMeta(db)
  if (meta.persistGranted !== null || !navigator.storage?.persist) return
  const granted = await navigator.storage.persist().catch(() => false)
  await updateMeta(db, { persistGranted: granted })
}

/** Is de opslag nu blijvend? Null als de browser dat niet kan zeggen. */
export async function persistStatus(): Promise<boolean | null> {
  if (!navigator.storage?.persisted) return null
  return navigator.storage.persisted().catch(() => null)
}

/** Vraag opnieuw om blijvende opslag, bijvoorbeeld na zetten op het beginscherm. */
export async function requestPersistence(db: TafelDb): Promise<boolean> {
  const granted = navigator.storage?.persist ? await navigator.storage.persist().catch(() => false) : false
  await updateMeta(db, { persistGranted: granted })
  return granted
}
