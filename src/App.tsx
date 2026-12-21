import { useCallback, useState } from 'react'
import { initialRewards, lessonsOn, recordLesson, currentStreak, type RewardState } from './app/rewards'
import { progressFixture } from './app/devFixtures'
import {
  applyAnswer,
  buildLesson,
  canStartLesson,
  defaultSettings,
  localDate,
  type Answer,
  type LessonItem,
  type ProgressMap,
} from './engine'
import { DoneScreen, type DoneInfo } from './screens/DoneScreen'
import { HomeScreen } from './screens/HomeScreen'
import { LessonScreen, type LessonSummary } from './screens/LessonScreen'

type View =
  | { name: 'home' }
  | { name: 'lesson'; items: LessonItem[]; id: number }
  | { name: 'done'; info: DoneInfo }

function initialProgress(): ProgressMap {
  if (import.meta.env.DEV) return progressFixture(location.search, localDate()) ?? {}
  return {}
}

// Fase 2: alles staat in het geheugen. Opslaan in IndexedDB volgt in fase 3.
function App() {
  const [settings] = useState(defaultSettings)
  const [progress, setProgress] = useState<ProgressMap>(initialProgress)
  const [rewards, setRewards] = useState<RewardState>(initialRewards)
  const [view, setView] = useState<View>({ name: 'home' })
  const [emptyLesson, setEmptyLesson] = useState(false)

  const today = localDate()
  const canStart = canStartLesson(lessonsOn(rewards, today), settings)

  const start = useCallback(() => {
    const day = localDate()
    if (!canStartLesson(lessonsOn(rewards, day), settings)) return
    const items = buildLesson(progress, settings, day)
    if (items.length === 0) {
      setEmptyLesson(true)
      setView({ name: 'home' })
      return
    }
    setEmptyLesson(false)
    setView({ name: 'lesson', items, id: Date.now() })
  }, [progress, rewards, settings])

  const onAnswer = useCallback(
    (answer: Answer) => setProgress((p) => applyAnswer(p, answer, localDate(), settings)),
    [settings],
  )

  const onFinish = useCallback(
    (summary: LessonSummary) => {
      const day = localDate()
      const isFirstToday = lessonsOn(rewards, day) === 0
      const { state, starsEarned } = recordLesson(rewards, day, summary)
      setRewards(state)
      setView({
        name: 'done',
        info: {
          ...summary,
          starsEarned,
          isFirstToday,
          streak: currentStreak(state, day),
          canPlayAgain: canStartLesson(lessonsOn(state, day), settings),
        },
      })
    },
    [rewards, settings],
  )

  const home = useCallback(() => setView({ name: 'home' }), [])

  switch (view.name) {
    case 'lesson':
      return <LessonScreen key={view.id} items={view.items} onAnswer={onAnswer} onFinish={onFinish} onQuit={home} />
    case 'done':
      return <DoneScreen info={view.info} onHome={home} onAgain={start} />
    case 'home':
      return (
        <HomeScreen
          today={today}
          rewards={rewards}
          settings={settings}
          canStart={canStart}
          emptyLesson={emptyLesson}
          onStart={start}
        />
      )
  }
}

export default App
