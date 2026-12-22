import type { ReactNode } from 'react'
import { Card } from '../../components/ui'
import { PACKAGES, addDays, localDate, packageFor } from '../../engine'
import type { TafelDb } from '../../storage/db'
import { updateLearner } from '../../storage/repo'
import type { AppSettings, Learner } from '../../storage/types'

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
}: {
  db: TafelDb
  learner: Learner
  onChange: (learner: Learner) => void
}) {
  const save = (next: Learner) => {
    onChange(next)
    void updateLearner(db, next)
  }
  const set = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) =>
    save({ ...learner, settings: { ...learner.settings, [key]: value } })
  const s = learner.settings
  const bonusMs = packageFor(s.packageId).speedBonusMs ?? 0
  const today = localDate()
  const restDays = s.restDays ?? []

  return (
    <Card>
      <h2 className="mb-1 text-[22px] font-bold">Instellingen</h2>
      <div className="border-t border-line py-3 first:border-t-0">
        <span className="font-semibold">Oefenpakket</span>
        <div className="mt-2">
          <Chips
            label="Oefenpakket"
            options={PACKAGES.map((p) => ({ value: p.id, label: p.title }))}
            value={s.packageId}
            onPick={(id) => set('packageId', id)}
          />
        </div>
        <p className="mt-2 text-sm text-soft">
          {packageFor(s.packageId).description} De voortgang van elk pakket blijft bewaard als je wisselt.
        </p>
      </div>
      <Row label="Naam" htmlFor="name">
        <input
          id="name"
          type="text"
          value={learner.name}
          maxLength={20}
          autoComplete="off"
          placeholder="Naam"
          onChange={(e) => save({ ...learner, name: e.target.value })}
          className="min-h-12 rounded-xl border-2 border-line bg-tile px-3"
        />
      </Row>
      {packageFor(s.packageId).tablesChoosable && (
        <div className="border-t border-line py-3">
          <span className="font-semibold">Welke tafels oefenen</span>
          <div className="mt-2">
            <Chips
              label="Tafels"
              options={TABLES.map((t) => ({ value: t, label: String(t) }))}
              value={(t: number) => s.tables.includes(t)}
              onPick={(t) =>
                set('tables', s.tables.includes(t) ? s.tables.filter((x) => x !== t) : [...s.tables, t].sort((a, b) => a - b))
              }
            />
          </div>
        </div>
      )}
      <Row label="Sommen per les">
        <Chips label="Sommen per les" options={[10, 15, 20].map((n) => ({ value: n, label: String(n) }))} value={s.lessonSize} onPick={(n) => set('lessonSize', n)} />
      </Row>
      <Row label="Lessen per dag">
        <Chips label="Lessen per dag" options={[1, 3, 5, 10].map((n) => ({ value: n, label: String(n) }))} value={s.maxLessonsPerDay} onPick={(n) => set('maxLessonsPerDay', n)} />
      </Row>
      <Row label="Tempogrens">
        <Chips
          label="Tempogrens"
          options={[3000, 4000, 5000, 6000].map((ms) => ({ value: ms, label: `${ms / 1000} s` }))}
          value={s.speedLimitMs}
          onPick={(ms) => set('speedLimitMs', ms)}
        />
      </Row>
      <p className="-mt-2 pb-2 text-sm text-soft">
        In de laatste twee weken voor de toets is de grens automatisch 3 seconden.
        {bonusMs > 0 && ` Bij ${packageFor(s.packageId).title} komt daar ${bonusMs / 1000} seconden bij.`}
      </p>
      <Row label="Datum van de toets" htmlFor="testDate">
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
              Wissen
            </button>
          )}
        </div>
      </Row>
      <div className="border-t border-line py-3">
        <span className="font-semibold">Toetsformaat</span>
        <div className="mt-2 flex flex-wrap gap-2">
          <Chips
            label="Soort toets"
            options={[
              { value: 'fixed' as const, label: 'Vast aantal sommen' },
              { value: 'timed' as const, label: 'Tempotoets' },
            ]}
            value={s.testKind}
            onPick={(v) => set('testKind', v)}
          />
        </div>
        <div className="mt-3">
          {s.testKind === 'fixed' ? (
            <Chips
              label="Aantal sommen in de toets"
              options={[20, 30, 40, 50].map((n) => ({ value: n, label: `${n} sommen` }))}
              value={s.testCount}
              onPick={(n) => set('testCount', n)}
            />
          ) : (
            <Chips
              label="Duur van de tempotoets"
              options={[60, 120, 180].map((sec) => ({ value: sec, label: `${sec / 60} min` }))}
              value={s.testSeconds}
              onPick={(sec) => set('testSeconds', sec)}
            />
          )}
        </div>
        <p className="mt-2 text-sm text-soft">Stel het in zoals de toets op school. Toetsen tellen mee voor de leerdozen.</p>
      </div>
      {s.packageId === 'tafels-1-10' && (
        <Row label="Af en toe een deelsom">
          <Chips
            label="Af en toe een deelsom"
            options={[{ value: true, label: 'Aan' }, { value: false, label: 'Uit' }]}
            value={s.divisionEnabled}
            onPick={(v) => set('divisionEnabled', v)}
          />
        </Row>
      )}
      <div className="border-t border-line py-3">
        <span className="font-semibold">Vlammetje bevriezen</span>
        <div className="mt-2">
          <Chips
            label="Rustdag"
            options={[
              { value: addDays(today, -1), label: 'Gisteren' },
              { value: today, label: 'Vandaag' },
            ]}
            value={(d: string) => restDays.includes(d)}
            onPick={(d) =>
              set('restDays', restDays.includes(d) ? restDays.filter((x) => x !== d) : [...restDays, d].sort())
            }
          />
        </div>
        <p className="mt-2 text-sm text-soft">
          Ziek of een vrije dag? Kies de dag als rustdag. Het vlammetje gaat dan niet uit, maar telt de dag ook niet mee.
        </p>
      </div>
      <Row label="Som voorlezen">
        <Chips
          label="Som voorlezen"
          options={[{ value: true, label: 'Aan' }, { value: false, label: 'Uit' }]}
          value={s.readAloud ?? false}
          onPick={(v) => set('readAloud', v)}
        />
      </Row>
      <p className="-mt-2 pb-2 text-sm text-soft">
        Leest elke som voor in de les, met een knop om hem nog eens te horen. Dat gebeurt met een Nederlandse stem
        op de iPad zelf. Is die er niet, dan blijft het stil.
      </p>
      <Row label="Geluid">
        <Chips label="Geluid" options={[{ value: true, label: 'Aan' }, { value: false, label: 'Uit' }]} value={s.sound} onPick={(v) => set('sound', v)} />
      </Row>
    </Card>
  )
}
