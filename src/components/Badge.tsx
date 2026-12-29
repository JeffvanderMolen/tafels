import { useT } from '../i18n'

/** Een medaille voor een gekende tafel. */
export function Badge({ table, size = 'md' }: { table: number; size?: 'md' | 'lg' }) {
  const t = useT()
  const dims = size === 'lg' ? 'h-24 w-24 text-4xl' : 'h-14 w-14 text-xl'
  return (
    <span
      role="img"
      aria-label={t.badges.badge(table)}
      className={`grid shrink-0 place-items-center rounded-full border-4 border-sun-dark bg-sun font-bold text-navy shadow-[0_4px_0_rgba(0,0,0,.15)] ${dims}`}
    >
      {table}
    </span>
  )
}

/** Feliciteer met nieuw verdiende badges. */
export function NewBadges({ tables }: { tables: number[] }) {
  const t = useT()
  if (tables.length === 0) return null
  const text = tables.length === 1 ? t.badges.knowOne(tables[0]) : t.badges.knowMany(tables)
  return (
    <div className="rounded-[22px] bg-card p-5 text-center text-ink" data-testid="new-badges">
      <h2 className="text-[26px] font-bold">{tables.length === 1 ? t.badges.newOne : t.badges.newMany}</h2>
      <div className="my-3 flex flex-wrap justify-center gap-3">
        {tables.map((t) => (
          <Badge key={t} table={t} size="lg" />
        ))}
      </div>
      <p className="text-lg">{text}</p>
    </div>
  )
}
