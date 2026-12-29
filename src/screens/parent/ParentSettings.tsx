import type { ReactNode } from 'react'
import { Card } from '../../components/ui'
import { PACKAGES, addDays, localDate, packageFor } from '../../engine'
import type { TafelDb } from '../../storage/db'
import { updateLearner } from '../../storage/repo'
import type { AppSettings, Learner } from '../../storage/types'
import { LOCALES, MESSAGES, packageText, useLocale, useT, type Locale } from '../../i18n'

function Row({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3 first:border-t-0">
      <label htmlFor={htmlFor} className="font-semibold">
        {label}
      </label>
      {children}
    </div>
  )
}

function Chips<T extends string | number | boolean>({
  options,
  value,
  onPick,
  label,
}: {
  options: { value: T; label: string }[]
  value: T | ((v: T) => boolean)
  onPick: (v: T) => void
  label: string
}) {
  const isOn = (v: T) => (typeof value === 'function' ? (value as (v: T) => boolean)(v) : value === v)
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={isOn(o.value)}
          onClick={() => onPick(o.value)}
          className={`min-h-12 min-w-13 rounded-xl px-3 text-lg font-bold ${isOn(o.value) ? 'bg-sun text-navy' : 'bg-tile'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

const TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

export function ParentSettings({
  db,
  learner,
  onChange,
  onLocaleChange,
}: {
  db: TafelDb
  learner: Learner
  onChange: (learner: Learner) => void
  onLocaleChange: (locale: Locale) => Promise<void>
}) {
  const t = useT()
  const locale = useLocale()
  const save = (next: Learner) => {
    onChange(next)
    void updateLearner(db, next)
  }
  const set = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) =>
    save({ ...learner, settings: { ...learner.settings, [key]: value } })
  const s = learner.settings
  const pkg = packageFor(s.packageId)
  const pkgText = packageText(pkg, locale)
  const bonusMs = pkg.speedBonusMs ?? 0
  const today = localDate()
  const restDays = s.restDays ?? []

  return (
    <Card>
      <h2 className="mb-1 text-[22px] font-bold">{t.settings.title}</h2>
      <Row label={t.settings.language}>
        <Chips
          label={t.settings.language}
          options={LOCALES.map((l) => ({ value: l, label: MESSAGES[l].languageName }))}
          value={locale}
          onPick={(l) => void onLocaleChange(l)}
        />
      </Row>
      <div className="border-t border-line py-3 first:border-t-0">
        <span className="font-semibold">{t.settings.package}</span>
        <div className="mt-2">
          <Chips
            label={t.settings.package}
            options={PACKAGES.map((p) => ({ value: p.id, label: packageText(p, locale).title }))}
            value={s.packageId}
            onPick={(id) => set('packageId', id)}
          />
        </div>
        <p className="mt-2 text-sm text-soft">
          {pkgText.description} {t.settings.packageKept}
        </p>
      </div>
      <Row label={t.settings.name} htmlFor="name">
        <input
          id="name"
          type="text"
          value={learner.name}
          maxLength={20}
          autoComplete="off"
          placeholder={t.settings.name}
          onChange={(e) => save({ ...learner, name: e.target.value })}
          className="min-h-12 rounded-xl border-2 border-line bg-tile px-3"
        />
      </Row>
      {pkg.tablesChoosable && (
        <div className="border-t border-line py-3">
          <span className="font-semibold">{t.settings.whichTables}</span>
          <div className="mt-2">
            <Chips
              label={t.settings.tables}
              options={TABLES.map((n) => ({ value: n, label: String(n) }))}
              value={(n: number) => s.tables.includes(n)}
              onPick={(n) =>
                set('tables', s.tables.includes(n) ? s.tables.filter((x) => x !== n) : [...s.tables, n].sort((a, b) => a - b))
              }
            />
          </div>
        </div>
      )}
      <Row label={t.settings.lessonSize}>
        <Chips label={t.settings.lessonSize} options={[10, 15, 20].map((n) => ({ value: n, label: String(n) }))} value={s.lessonSize} onPick={(n) => set('lessonSize', n)} />
      </Row>
      <Row label={t.settings.lessonsPerDay}>
        <Chips label={t.settings.lessonsPerDay} options={[1, 3, 5, 10].map((n) => ({ value: n, label: String(n) }))} value={s.maxLessonsPerDay} onPick={(n) => set('maxLessonsPerDay', n)} />
      </Row>
      <Row label={t.settings.speedLimit}>
        <Chips
          label={t.settings.speedLimit}
          options={[3000, 4000, 5000, 6000].map((ms) => ({ value: ms, label: t.settings.seconds(ms / 1000) }))}
          value={s.speedLimitMs}
          onPick={(ms) => set('speedLimitMs', ms)}
        />
      </Row>
      <p className="-mt-2 pb-2 text-sm text-soft">
        {t.settings.speedNote}
        {bonusMs > 0 && t.settings.speedBonus(pkgText.title, bonusMs / 1000)}
      </p>
      <Row label={t.settings.testDate} htmlFor="testDate">
        <div className="flex gap-2">
          <input
            id="testDate"
            type="date"
            value={s.testDate ?? ''}
            onChange={(e) => set('testDate', e.target.value || null)}
            className="min-h-12 rounded-xl border-2 border-line bg-tile px-3"
          />
          {s.testDate && (
            <button type="button" className="min-h-12 rounded-xl bg-tile px-4 font-semibold" onClick={() => set('testDate', null)}>
              {t.common.clear}
            </button>
          )}
        </div>
      </Row>
      <div className="border-t border-line py-3">
        <span className="font-semibold">{t.settings.testFormat}</span>
        <div className="mt-2 flex flex-wrap gap-2">
          <Chips
            label={t.settings.testKind}
            options={[
              { value: 'fixed' as const, label: t.settings.fixed },
              { value: 'timed' as const, label: t.settings.timed },
            ]}
            value={s.testKind}
            onPick={(v) => set('testKind', v)}
          />
        </div>
        <div className="mt-3">
          {s.testKind === 'fixed' ? (
            <Chips
              label={t.settings.testCount}
              options={[20, 30, 40, 50].map((n) => ({ value: n, label: t.settings.sums(n) }))}
              value={s.testCount}
              onPick={(n) => set('testCount', n)}
            />
          ) : (
            <Chips
              label={t.settings.testDuration}
              options={[60, 120, 180].map((sec) => ({ value: sec, label: t.settings.minutes(sec / 60) }))}
              value={s.testSeconds}
              onPick={(sec) => set('testSeconds', sec)}
            />
          )}
        </div>
        <p className="mt-2 text-sm text-soft">{t.settings.testNote}</p>
      </div>
      {s.packageId === 'tafels-1-10' && (
        <Row label={t.settings.division}>
          <Chips
            label={t.settings.division}
            options={[{ value: true, label: t.common.on }, { value: false, label: t.common.off }]}
            value={s.divisionEnabled}
            onPick={(v) => set('divisionEnabled', v)}
          />
        </Row>
      )}
      <div className="border-t border-line py-3">
        <span className="font-semibold">{t.settings.freeze}</span>
        <div className="mt-2">
          <Chips
            label={t.settings.restDay}
            options={[
              { value: addDays(today, -1), label: t.settings.yesterday },
              { value: today, label: t.settings.today },
            ]}
            value={(d: string) => restDays.includes(d)}
            onPick={(d) =>
              set('restDays', restDays.includes(d) ? restDays.filter((x) => x !== d) : [...restDays, d].sort())
            }
          />
        </div>
        <p className="mt-2 text-sm text-soft">
          {t.settings.freezeNote}
        </p>
      </div>
      <Row label={t.settings.readAloud}>
        <Chips
          label={t.settings.readAloud}
          options={[{ value: true, label: t.common.on }, { value: false, label: t.common.off }]}
          value={s.readAloud ?? false}
          onPick={(v) => set('readAloud', v)}
        />
      </Row>
      <p className="-mt-2 pb-2 text-sm text-soft">
        {t.settings.readAloudNote}
      </p>
      <Row label={t.settings.sound}>
        <Chips label={t.settings.sound} options={[{ value: true, label: t.common.on }, { value: false, label: t.common.off }]} value={s.sound} onPick={(v) => set('sound', v)} />
      </Row>
    </Card>
  )
}
