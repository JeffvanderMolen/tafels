import { useCallback, useEffect, useMemo, useState } from 'react'
import { earnedTables, newBadges } from './app/badges'
import { compareWithPrevious, testHistory } from './app/overview'
import { currentStreak, lessonsOn, practicedOn, rewardsFromSessions, starsForLesson } from './app/rewards'
import { beep, unlockSound } from './app/sound'
import { useAppData } from './app/useAppData'
import {
  applyAnswer,
  buildLesson,
  buildPlacementTest,
  buildTablePractice,
  buildTestItems,
  canStartLesson,
  isCorrectAnswer,
  learningPath,
  localDate,
  packageFor,
  placementFromSample,
  progressKey,
  scoreTest,
  type Answer,
  type LessonItem,
  type ProgressMap,
  type SessionMode,
} from './engine'
import { DoneScreen, type DoneInfo } from './screens/DoneScreen'
import { HomeScreen } from './screens/HomeScreen'
import { LessonScreen, type LessonSummary } from './screens/LessonScreen'
import { ParentArea } from './screens/parent/ParentArea'
import { PathScreen } from './screens/PathScreen'
import { ProfilePickScreen } from './screens/ProfilePickScreen'
import { QuizScreen, type QuizSummary } from './screens/QuizScreen'
import { PlacementDoneScreen, TestDoneScreen, type TestDoneInfo } from './screens/ResultScreen'
import { TablePickScreen } from './screens/TablePickScreen'
import { LOCALE_TAGS, MESSAGES, packageText } from './i18n'
import { LocaleProvider } from './i18n/LocaleProvider'
import { openDb } from './storage/db'
import {
  averageMs,
  createLearner,
  deleteLearner,
  finishSession,
  newId,
  saveAchievements,
  saveAnswer,
  saveFactProgress,
  setActiveLearner,
  startSession,
  updateMeta,
} from './storage/repo'
import type { SessionRecord, TestResult } from './storage/types'

type View =
  | { name: 'home' }
  | { name: 'lesson'; items: LessonItem[]; session: SessionRecord; table: number | null }
  | { name: 'done'; info: DoneInfo; table: number | null }
  | { name: 'quiz'; items: LessonItem[]; session: SessionRecord; limitMs: number | null }
  | { name: 'placementDone' }
  | { name: 'testDone'; info: TestDoneInfo }
  | { name: 'path' }
  | { name: 'tablePick' }
  | { name: 'parent' }
  | { name: 'profilePick' }

function App() {
  const db = useMemo(() => openDb(), [])
  const app = useAppData(db)
  const locale = app.data?.locale ?? 'nl'

  useEffect(() => {
    document.documentElement.lang = LOCALE_TAGS[locale].slice(0, 2)
  }, [locale])

  return (
    <LocaleProvider locale={locale}>
      <Screens db={db} {...app} />
    </LocaleProvider>
  )
}

function Screens({ db, data, latest, setData, reload }: { db: ReturnType<typeof openDb> } & ReturnType<typeof useAppData>) {
  const [view, setView] = useState<View>({ name: 'home' })
  const [emptyLesson, setEmptyLesson] = useState(false)

  const restDays = data?.learner.settings.restDays
  const rewards = useMemo(() => rewardsFromSessions(data?.sessions ?? [], restDays), [data?.sessions, restDays])
  // Nog nooit iets geoefend: eerst de instaptoets. Bestaande voortgang slaat hem over.
  const pkg = packageFor(data?.learner.settings.packageId)
  const needsPlacement =
    data !== null &&
    pkg.hasPlacement &&
    Object.keys(data.progress).length === 0 &&
    !data.sessions.some((s) => s.finishedAt !== null)

  const begin = useCallback(
    async (mode: SessionMode) => {
      unlockSound()
      return startSession(db, latest.current!.learner.id, mode)
    },
    [db, latest],
  )

  const startPlacement = useCallback(async () => {
    const current = latest.current
    if (!current) return
    const items = buildPlacementTest(current.learner.settings)
    const session = await begin('placement')
    setView({ name: 'quiz', items, session, limitMs: null })
  }, [latest, begin])

  const start = useCallback(async () => {
    const current = latest.current
    if (!current) return
    const { learner, progress, sessions } = current
    const day = localDate()
    if (!canStartLesson(lessonsOn(rewardsFromSessions(sessions, learner.settings.restDays), day), learner.settings)) return
    const items = buildLesson(progress, learner.settings, day)
    if (items.length === 0) {
      setEmptyLesson(true)
      setView({ name: 'home' })
      return
    }
    setEmptyLesson(false)
    const session = await begin('daily')
    setView({ name: 'lesson', items, session, table: null })
  }, [latest, begin])

  const startTable = useCallback(
    async (table: number) => {
      const form = packageFor(latest.current?.learner.settings.packageId).primaryForm
      const session = await begin('table')
      setView({ name: 'lesson', items: buildTablePractice(table, Math.random, form), session, table })
    },
    [begin, latest],
  )

  const startTest = useCallback(async () => {
    const current = latest.current
    if (!current) return
    const settings = current.learner.settings
    const items = buildTestItems(settings)
    if (items.length === 0) return
    const session = await begin('test')
    setView({
      name: 'quiz',
      items,
      session,
      limitMs: settings.testKind === 'timed' ? settings.testSeconds * 1000 : null,
    })
  }, [latest, begin])

  /** Antwoord in een les, bij tafel oefenen of in de toetsmodus: telt mee voor de leerdozen. */
  const onAnswer = useCallback(
    (session: SessionRecord, answer: Answer, correct: boolean, withSound: boolean) => {
      const current = latest.current
      if (!current) return
      const progress = applyAnswer(current.progress, answer, localDate(), current.learner.settings)
      setData({ ...current, progress })
      if (withSound && current.learner.settings.sound) beep(correct)
      void saveFactProgress(db, current.learner.id, [progress[progressKey(answer.factKey, answer.form)]])
      void saveAnswer(db, session.id, answer, correct)
    },
    [db, latest, setData],
  )

  /** Sla een afgeronde sessie op en geef de nieuwe stand terug. */
  const finish = useCallback(
    async (session: SessionRecord, total: number, firstTryCorrect: number, extra: Partial<SessionRecord> = {}) => {
      const before = rewardsFromSessions(latest.current!.sessions, latest.current!.learner.settings.restDays)
      const isFirstToday = !practicedOn(before, session.day)
      const finished: SessionRecord = {
        ...session,
        finishedAt: Date.now(),
        total,
        firstTryCorrect,
        avgMs: await averageMs(db, session.id),
        starsEarned: starsForLesson(firstTryCorrect, isFirstToday),
        ...extra,
      }
      await finishSession(db, finished)
      const current = latest.current!
      const sessions = [...current.sessions.filter((s) => s.id !== session.id), finished]
      // Een badge per tafel die nu helemaal gekend is. Eenmaal verdiend blijft hij.
      const badges = newBadges(current.progress, current.achievements)
      const earned = badges.map((t) => ({
        id: newId(),
        learnerId: current.learner.id,
        code: `tafel:${t}`,
        earnedOn: session.day,
      }))
      if (earned.length > 0) await saveAchievements(db, earned)
      const updated = { ...current, sessions, achievements: [...current.achievements, ...earned] }
      setData(updated)
      return {
        finished,
        isFirstToday,
        after: rewardsFromSessions(sessions, current.learner.settings.restDays),
        updated,
        badges,
      }
    },
    [db, latest, setData],
  )

  const onLessonFinish = useCallback(
    async (session: SessionRecord, summary: LessonSummary, table: number | null) => {
      if (!latest.current) return
      const { finished, isFirstToday, after, updated, badges } = await finish(
        session,
        summary.total,
        summary.firstTryCorrect,
      )
      setView({
        name: 'done',
        table,
        info: {
          ...summary,
          starsEarned: finished.starsEarned,
          isFirstToday,
          streak: currentStreak(after, session.day),
          canPlayAgain: table !== null || canStartLesson(lessonsOn(after, localDate()), updated.learner.settings),
          newBadges: badges,
        },
      })
    },
    [latest, finish],
  )

  const onQuizFinish = useCallback(
    async (session: SessionRecord, summary: QuizSummary) => {
      const current = latest.current
      if (!current) return
      if (summary.answers.length === 0) {
        setView({ name: 'home' })
        return
      }
      const score = scoreTest(summary.answers)

      if (session.mode === 'placement') {
        // Alleen sommen toevoegen die nog geen voortgang hebben. Bestaande voortgang blijft.
        const placed = placementFromSample(
          summary.answers.map((a) => ({ factKey: a.factKey, given: a.given, ms: a.ms })),
          current.learner.settings,
          session.day,
        )
        const added: ProgressMap = {}
        for (const [key, fp] of Object.entries(placed)) if (!current.progress[key]) added[key] = fp
        await saveFactProgress(db, current.learner.id, Object.values(added))
        setData({ ...current, progress: { ...current.progress, ...added } })
        await finish(session, score.answered, score.correct)
        setView({ name: 'placementDone' })
        return
      }

      const settings = current.learner.settings
      const result: TestResult = {
        kind: settings.testKind,
        correct: score.correct,
        answered: score.answered,
        durationMs: summary.durationMs,
        packageId: settings.packageId,
      }
      const earlier = testHistory(current.sessions, settings.testKind, settings.packageId)
      const { finished, badges } = await finish(session, score.answered, score.correct, { test: result })
      const missed: LessonItem[] = []
      summary.items.forEach((item, i) => {
        if (!isCorrectAnswer(item, summary.answers[i].given) && !missed.some((m) => m.factKey === item.factKey)) {
          missed.push(item)
        }
      })
      setView({
        name: 'testDone',
        info: {
          result,
          comparison: compareWithPrevious(earlier, result),
          missed,
          starsEarned: finished.starsEarned,
          newBadges: badges,
        },
      })
    },
    [db, latest, setData, finish],
  )

  const home = useCallback(() => setView({ name: 'home' }), [])

  /** Wissel van profiel: alles opnieuw laden voor dat profiel. */
  const switchLearner = useCallback(
    async (id: string) => {
      await setActiveLearner(db, id)
      setEmptyLesson(false)
      await reload()
    },
    [db, reload],
  )

  if (!data) return null
  const t = MESSAGES[data.locale]
  const pkgText = packageText(pkg, data.locale)
  const today = localDate()
  const canStart = canStartLesson(lessonsOn(rewards, today), data.learner.settings)
  const startText = !canStart
    ? t.common.tomorrowAgain
    : lessonsOn(rewards, today) > 0
      ? t.common.oneMoreRound
      : t.common.startLesson

  switch (view.name) {
    case 'lesson':
      return (
        <LessonScreen
          key={view.session.id}
          items={view.items}
          onAnswer={(answer, correct) => onAnswer(view.session, answer, correct, true)}
          onFinish={(summary) => void onLessonFinish(view.session, summary, view.table)}
          onQuit={home}
          readAloud={data.learner.settings.readAloud}
        />
      )
    case 'done': {
      const table = view.table
      return (
        <DoneScreen info={view.info} onHome={home} onAgain={() => void (table === null ? start() : startTable(table))} />
      )
    }
    case 'quiz': {
      const session = view.session
      return (
        <QuizScreen
          key={session.id}
          items={view.items}
          clock={session.mode === 'test' ? { limitMs: view.limitMs } : null}
          onAnswer={(answer, correct) => {
            // De toets telt mee voor de leerdozen. De instaptoets telt pas aan het eind, via de plaatsing.
            if (session.mode === 'test') onAnswer(session, answer, correct, false)
            else void saveAnswer(db, session.id, answer, correct)
          }}
          onFinish={(summary) => void onQuizFinish(session, summary)}
          onQuit={home}
        />
      )
    }
    case 'placementDone':
      return <PlacementDoneScreen onHome={home} />
    case 'testDone':
      return <TestDoneScreen info={view.info} onHome={home} onAgain={() => void startTest()} />
    case 'path':
      return (
        <PathScreen
          islands={learningPath(data.progress, data.learner.settings)}
          packageTitle={pkgText.title}
          steps={pkgText.steps}
          onHome={home}
          onStart={() => void start()}
          canStart={canStart}
          startText={startText}
        />
      )
    case 'tablePick':
      return (
        <TablePickScreen
          tables={pkg.tables(data.learner.settings)}
          title={pkgText.rowQuestion}
          rowLabel={pkgText.rowLabel}
          onPick={(t) => void startTable(t)}
          onHome={home}
        />
      )
    case 'parent':
      return (
        <ParentArea
          db={db}
          learner={data.learner}
          progress={data.progress}
          sessions={data.sessions}
          learners={data.learners}
          onAddLearner={async (name) => {
            await createLearner(db, name)
            await reload()
          }}
          onSwitchLearner={switchLearner}
          onDeleteLearner={async (id) => {
            await deleteLearner(db, id)
            await reload()
          }}
          onLocaleChange={async (locale) => {
            await updateMeta(db, { language: locale })
            setData({ ...data, locale })
          }}
          onLearnerChange={(learner) =>
            setData({ ...data, learner, learners: data.learners.map((l) => (l.id === learner.id ? learner : l)) })
          }
          onDataReplaced={async () => {
            await reload()
          }}
          onClose={home}
        />
      )
    case 'profilePick':
      return (
        <ProfilePickScreen
          learners={data.learners}
          activeId={data.learner.id}
          onPick={(id) => {
            void switchLearner(id).then(home)
          }}
          onHome={home}
        />
      )
    case 'home':
      return (
        <HomeScreen
          today={today}
          name={data.learner.name}
          rewards={rewards}
          settings={data.learner.settings}
          badges={earnedTables(data.achievements)}
          canStart={canStart}
          emptyLesson={emptyLesson}
          needsPlacement={needsPlacement}
          onStart={() => void (needsPlacement ? startPlacement() : start())}
          onParent={() => setView({ name: 'parent' })}
          onSwitchProfile={data.learners.length > 1 ? () => setView({ name: 'profilePick' }) : null}
          onPath={() => setView({ name: 'path' })}
          onTable={() => setView({ name: 'tablePick' })}
          onTest={() => void startTest()}
        />
      )
  }
}

export default App
