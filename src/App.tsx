import { useCallback, useMemo, useState } from 'react'
import { currentStreak, lessonsOn, rewardsFromSessions, starsForLesson } from './app/rewards'
import { beep, unlockSound } from './app/sound'
import { useAppData } from './app/useAppData'
import {
  applyAnswer,
  buildLesson,
  canStartLesson,
  localDate,
  progressKey,
  type Answer,
  type LessonItem,
} from './engine'
import { DoneScreen, type DoneInfo } from './screens/DoneScreen'
import { HomeScreen } from './screens/HomeScreen'
import { LessonScreen, type LessonSummary } from './screens/LessonScreen'
import { ParentArea } from './screens/parent/ParentArea'
import { openDb } from './storage/db'
import { averageMs, finishSession, saveAnswer, saveFactProgress, startSession } from './storage/repo'
import type { SessionRecord } from './storage/types'

type View =
  | { name: 'home' }
  | { name: 'lesson'; items: LessonItem[]; session: SessionRecord }
  | { name: 'done'; info: DoneInfo }
  | { name: 'parent' }

function App() {
  const db = useMemo(() => openDb(), [])
  const { data, latest, setData, reload } = useAppData(db)
  const [view, setView] = useState<View>({ name: 'home' })
  const [emptyLesson, setEmptyLesson] = useState(false)

  const rewards = useMemo(() => rewardsFromSessions(data?.sessions ?? []), [data?.sessions])

  const start = useCallback(async () => {
    const current = latest.current
    if (!current) return
    const { learner, progress, sessions } = current
    const day = localDate()
    if (!canStartLesson(lessonsOn(rewardsFromSessions(sessions), day), learner.settings)) return
    unlockSound()
    const items = buildLesson(progress, learner.settings, day)
    if (items.length === 0) {
      setEmptyLesson(true)
      setView({ name: 'home' })
      return
    }
    setEmptyLesson(false)
    const session = await startSession(db, learner.id, 'daily')
    setView({ name: 'lesson', items, session })
  }, [db, latest])

  const onAnswer = useCallback(
    (session: SessionRecord, answer: Answer, correct: boolean) => {
      const current = latest.current
      if (!current) return
      const progress = applyAnswer(current.progress, answer, localDate(), current.learner.settings)
      setData({ ...current, progress })
      if (current.learner.settings.sound) beep(correct)
      void saveFactProgress(db, current.learner.id, [progress[progressKey(answer.factKey, answer.form)]])
      void saveAnswer(db, session.id, answer, correct)
    },
    [db, latest, setData],
  )

  const onFinish = useCallback(
    async (session: SessionRecord, summary: LessonSummary) => {
      const current = latest.current
      if (!current) return
      const before = rewardsFromSessions(current.sessions)
      const isFirstToday = lessonsOn(before, session.day) === 0
      const finished: SessionRecord = {
        ...session,
        finishedAt: Date.now(),
        total: summary.total,
        firstTryCorrect: summary.firstTryCorrect,
        avgMs: await averageMs(db, session.id),
        starsEarned: starsForLesson(summary.firstTryCorrect, isFirstToday),
      }
      await finishSession(db, finished)
      const sessions = [...current.sessions.filter((s) => s.id !== session.id), finished]
      setData({ ...current, sessions })
      const after = rewardsFromSessions(sessions)
      setView({
        name: 'done',
        info: {
          ...summary,
          starsEarned: finished.starsEarned,
          isFirstToday,
          streak: currentStreak(after, session.day),
          canPlayAgain: canStartLesson(lessonsOn(after, localDate()), current.learner.settings),
        },
      })
    },
    [db, latest, setData],
  )

  const home = useCallback(() => setView({ name: 'home' }), [])

  if (!data) return null

  switch (view.name) {
    case 'lesson':
      return (
        <LessonScreen
          key={view.session.id}
          items={view.items}
          onAnswer={(answer, correct) => onAnswer(view.session, answer, correct)}
          onFinish={(summary) => void onFinish(view.session, summary)}
          onQuit={home}
        />
      )
    case 'done':
      return <DoneScreen info={view.info} onHome={home} onAgain={() => void start()} />
    case 'parent':
      return (
        <ParentArea
          db={db}
          learner={data.learner}
          onLearnerChange={(learner) => setData({ ...data, learner })}
          onDataReplaced={async () => {
            await reload()
          }}
          onClose={home}
        />
      )
    case 'home': {
      const today = localDate()
      return (
        <HomeScreen
          today={today}
          name={data.learner.name}
          rewards={rewards}
          settings={data.learner.settings}
          canStart={canStartLesson(lessonsOn(rewards, today), data.learner.settings)}
          emptyLesson={emptyLesson}
          onStart={() => void start()}
          onParent={() => setView({ name: 'parent' })}
        />
      )
    }
  }
}

export default App
