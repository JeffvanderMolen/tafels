import { useState } from 'react'
import { clockText } from '../../app/format'
import { factGrid, overviewStats, sumText, testHistory, weakestFacts, type TestAttempt } from '../../app/overview'
import { Card } from '../../components/ui'
import { packageFor, type FactProgress, type PackageId, type ProgressMap, type TestKind } from '../../engine'
import type { AppSettings, SessionRecord } from '../../storage/types'
import { LOCALE_TAGS, packageText, useLocale, useT, type Locale, type Messages } from '../../i18n'

/** Kleuren per doos, zoals in het prototype. */
const BOX_STYLE: Record<number, string> = {
  0: 'bg-[#ffb3ad] text-[#7a1d16]',
  1: 'bg-[#fff09a] text-[#5b4b00]',
  2: 'bg-[#fff09a] text-[#5b4b00]',
  3: 'bg-[#c8efb2] text-[#1e5a10]',
  4: 'bg-ok text-white',
  5: 'bg-ok text-white',
}

const pct = (n: number) => `${Math.round(n * 100)}%`
const seconds = (ms: number, locale: Locale) =>
  `${(ms / 1000).toLocaleString(LOCALE_TAGS[locale], { maximumFractionDigits: 1 })} s`

function detail(fp: FactProgress, t: Messages, locale: Locale): string {
  const parts = [t.overview.box(fp.box), `power ${pct(fp.power)}`, `speed ${pct(fp.speed)}`]
  if (fp.seen > 0) parts.push(t.overview.avg(seconds(fp.avgMs, locale)))
  else parts.push(t.overview.fromPlacement)
  return parts.join(', ')
}

export function ParentOverview({
  progress,
  sessions,
  settings,
}: {
  progress: ProgressMap
  sessions: SessionRecord[]
  settings: AppSettings
}) {
  const t = useT()
  const locale = useLocale()
  const [selected, setSelected] = useState<string | null>(null)
  const pkg = packageFor(settings.packageId)
  const form = pkg.primaryForm
  const stats = overviewStats(progress, sessions, settings, form, pkg.facts(settings))
  const rows = pkg.grid(settings)
  const grid = factGrid(progress, settings, form, rows)
  const weakest = weakestFacts(progress, 10, form, new Set(pkg.facts(settings).map((f) => f.key)))
  const selectedFp = selected ? progress[`${selected}#${form}`] : undefined

  return (
    <>
      <Card>
        <h2 className="text-[22px] font-bold">{t.overview.title}</h2>
        <p className="mb-3 text-sm text-soft" data-testid="overview-package">
          {packageText(pkg, locale).title}
        </p>
        <div className={`grid grid-cols-2 gap-2.5 ${pkg.showsNewTen ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
          <Stat value={`${stats.known}/${stats.total}`} label={t.overview.known} testId="stat-known" />
          {pkg.showsNewTen && (
            <Stat value={`${stats.newTenKnown}/${stats.newTenTotal}`} label={t.overview.newTen} testId="stat-newten" />
          )}
          <Stat value={String(stats.daysPracticed)} label={t.overview.days} testId="stat-days" />
          <Stat
            value={stats.averageMs === null ? '–' : seconds(stats.averageMs, locale)}
            label={t.overview.average}
            testId="stat-avg"
          />
        </div>

        <div
          className="mt-4 grid grid-cols-[auto_repeat(10,minmax(0,1fr))] gap-1 text-sm"
          role="group"
          aria-label={t.overview.gridLabel}
          data-testid="fact-grid"
        >
          <div className="self-center text-xs font-semibold text-soft">{t.overview.table}</div>
          {pkg.gridColumns.map((label, i) => (
            <div key={i} className="text-center font-semibold text-soft">
              {label}
            </div>
          ))}
          {grid.map((row, r) => (
            <div key={r} className="contents">
              <div className="self-center pr-1 text-right font-semibold whitespace-nowrap text-soft">{rows[r].label}</div>
              {row.map((cell) => {
                const fp = cell.progress
                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelected(cell.key === selected ? null : cell.key)}
                    aria-label={`${sumText(cell.key, form)}: ${fp ? detail(fp, t, locale) : t.overview.notPracticed}`}
                    aria-pressed={cell.key === selected}
                    data-box={fp?.box ?? ''}
                    className={`grid aspect-square place-items-center rounded-[7px] text-xs font-semibold ${
                      fp ? BOX_STYLE[fp.box] : 'bg-tile text-transparent'
                    } ${cell.on ? '' : 'opacity-25'} ${cell.key === selected ? 'outline-3 outline-offset-1 outline-navy' : ''}`}
                  >
                    {fp ? cell.a * cell.b : ''}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        <p className="mt-2 min-h-6 font-semibold" data-testid="fact-detail" aria-live="polite">
          {selected ? `${sumText(selected, form)}: ${selectedFp ? detail(selectedFp, t, locale) : t.overview.notPracticed}` : ''}
        </p>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-2 text-sm text-soft">
          <Legend className="bg-[#ffb3ad]" label={t.overview.hard} />
          <Legend className="bg-[#fff09a]" label={t.overview.better} />
          <Legend className="bg-[#c8efb2]" label={t.overview.almost} />
          <Legend className="bg-ok" label={t.overview.knownLegend} />
          <Legend className="bg-tile" label={t.overview.notPracticedLegend} />
        </div>
        <p className="mt-2 text-sm text-soft">
          {t.overview.powerSpeed}
        </p>
      </Card>

      <Card>
        <h2 className="mb-3 text-[22px] font-bold">{t.overview.weakest}</h2>
        {weakest.length === 0 ? (
          <p className="text-soft">{t.overview.nothingYet}</p>
        ) : (
          <ol className="divide-y divide-line" data-testid="weakest">
            {weakest.map((fp) => (
              <li key={fp.factKey} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                <span className="text-lg font-bold">{sumText(fp.factKey, form)}</span>
                <span className="text-sm text-soft tabular-nums">
                  {t.overview.box(fp.box)} · power {pct(fp.power)} · speed {pct(fp.speed)} · {seconds(fp.avgMs, locale)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <TestResults sessions={sessions} packageId={pkg.id} />
    </>
  )
}

function TestResults({ sessions, packageId }: { sessions: SessionRecord[]; packageId: PackageId }) {
  const t = useT()
  const fixed = testHistory(sessions, 'fixed', packageId)
  const timed = testHistory(sessions, 'timed', packageId)
  return (
    <Card>
      <h2 className="mb-1 text-[22px] font-bold">{t.overview.tests}</h2>
      {fixed.length === 0 && timed.length === 0 ? (
        <p className="text-soft">{t.overview.noTests}</p>
      ) : (
        <div className="grid gap-5" data-testid="test-results">
          {fixed.length > 0 && <TestChart kind="fixed" attempts={fixed} />}
          {timed.length > 0 && <TestChart kind="timed" attempts={timed} />}
        </div>
      )}
    </Card>
  )
}

const CHART_W = 600
const CHART_H = 180
const PAD = { left: 36, right: 12, top: 12, bottom: 26 }

/** Aantal goed per poging als lijn over de tijd. Zelf getekend, zonder extra pakket. */
function TestChart({ kind, attempts }: { kind: TestKind; attempts: TestAttempt[] }) {
  const t = useT()
  const locale = useLocale()
  const shortDay = (day: string) => formatDay(day, locale)
  const max = Math.max(...attempts.map((a) => (kind === 'fixed' ? a.answered : a.correct)), 1)
  const innerW = CHART_W - PAD.left - PAD.right
  const innerH = CHART_H - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (attempts.length === 1 ? innerW / 2 : (i / (attempts.length - 1)) * innerW)
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH
  const points = attempts.map((a, i) => `${x(i)},${y(a.correct)}`).join(' ')
  const ticks = [0, Math.round(max / 2), max]
  const title = kind === 'fixed' ? t.settings.fixed : t.settings.timed

  return (
    <figure data-testid={`chart-${kind}`}>
      <figcaption className="font-semibold">
        {title} <span className="font-normal text-soft">· {t.overview.perAttempt}</span>
      </figcaption>
      <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} className="mt-2 w-full" role="img" aria-label={`${title}: ${t.overview.perAttempt}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={CHART_W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--color-line)" />
            <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end" fontSize="12" fill="var(--color-soft)">
              {t}
            </text>
          </g>
        ))}
        {attempts.length > 1 && (
          <polyline points={points} fill="none" stroke="var(--color-sea)" strokeWidth="3" strokeLinejoin="round" />
        )}
        {attempts.map((a, i) => (
          <circle key={a.startedAt} cx={x(i)} cy={y(a.correct)} r="5" fill="var(--color-sea)">
            <title>{`${a.day}: ${t.result.lineTimed(a.correct, clockText(a.durationMs))}`}</title>
          </circle>
        ))}
        <text x={x(0)} y={CHART_H - 6} textAnchor={attempts.length === 1 ? 'middle' : 'start'} fontSize="12" fill="var(--color-soft)">
          {shortDay(attempts[0].day)}
        </text>
        {attempts.length > 1 && (
          <text x={x(attempts.length - 1)} y={CHART_H - 6} textAnchor="end" fontSize="12" fill="var(--color-soft)">
            {shortDay(attempts.at(-1)!.day)}
          </text>
        )}
      </svg>
      <ul className="mt-1 text-sm text-soft tabular-nums">
        {attempts.slice(-5).reverse().map((a) => (
          <li key={a.startedAt}>
            {shortDay(a.day)}:{' '}
            {kind === 'fixed'
              ? t.result.lineFixed(a.correct, a.answered, clockText(a.durationMs))
              : t.result.lineTimed(a.correct, clockText(a.durationMs))}
          </li>
        ))}
      </ul>
    </figure>
  )
}

/** `2026-03-02` wordt `2 mrt` (of `2 Mar` in het Engels). */
function formatDay(day: string, locale: Locale): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, d)),
  )
}

function Stat({ value, label, testId }: { value: string; label: string; testId: string }) {
  return (
    <div className="rounded-[18px] bg-tile p-3 text-center">
      <strong className="block text-2xl leading-tight tabular-nums" data-testid={testId}>
        {value}
      </strong>
      <span className="text-sm text-soft">{label}</span>
    </div>
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <i className={`inline-block size-3.5 rounded ${className}`} />
      {label}
    </span>
  )
}
