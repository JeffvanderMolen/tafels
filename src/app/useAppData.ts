import { useCallback, useEffect, useRef, useState } from 'react'
import { localDate, type ProgressMap } from '../engine'
import type { TafelDb } from '../storage/db'
import { requestPersistenceOnce } from '../storage/persist'
import { loadAchievements, loadOrCreateLearner, loadProgress, loadSessions, saveFactProgress } from '../storage/repo'
import type { Achievement, Learner, SessionRecord } from '../storage/types'
import { progressFixture } from './devFixtures'

export interface AppData {
  learner: Learner
  progress: ProgressMap
  sessions: SessionRecord[]
  achievements: Achievement[]
}

/** Laadt alles uit IndexedDB en houdt het in React bij. */
export function useAppData(db: TafelDb) {
  const [data, setDataState] = useState<AppData | null>(null)
  const latest = useRef<AppData | null>(null)

  const setData = useCallback((next: AppData) => {
    latest.current = next
    setDataState(next)
  }, [])

  const reload = useCallback(async () => {
    const learner = await loadOrCreateLearner(db)
    let progress = await loadProgress(db, learner.id)
    if (import.meta.env.DEV && Object.keys(progress).length === 0) {
      const fixture = progressFixture(location.search, localDate())
      if (fixture) {
        await saveFactProgress(db, learner.id, Object.values(fixture))
        progress = fixture
      }
    }
    const sessions = await loadSessions(db, learner.id)
    const achievements = await loadAchievements(db, learner.id)
    setData({ learner, progress, sessions, achievements })
  }, [db, setData])

  useEffect(() => {
    void requestPersistenceOnce(db)
    // Laden gebeurt asynchroon uit IndexedDB, een extern systeem.
    // oxlint-disable-next-line react/set-state-in-effect
    void reload()
  }, [db, reload])

  return { data, latest, setData, reload }
}
