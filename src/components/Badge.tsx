/** Een medaille voor een gekende tafel. */
export function Badge({ table, size = 'md' }: { table: number; size?: 'md' | 'lg' }) {
  const dims = size === 'lg' ? 'h-24 w-24 text-4xl' : 'h-14 w-14 text-xl'
  return (
    <span
      role="img"
      aria-label={`Badge tafel van ${table}`}
      className={`grid shrink-0 place-items-center rounded-full border-4 border-sun-dark bg-sun font-bold text-navy shadow-[0_4px_0_rgba(0,0,0,.15)] ${dims}`}
    >
      {table}
    </span>
  )
}

/** Feliciteer met nieuw verdiende badges. */
export function NewBadges({ tables }: { tables: number[] }) {
  if (tables.length === 0) return null
  const text =
    tables.length === 1
      ? `Je kent de hele tafel van ${tables[0]}!`
      : `Je kent de tafels van ${tables.slice(0, -1).join(', ')} en ${tables.at(-1)}!`
  return (
    <div className="rounded-[22px] bg-card p-5 text-center text-ink" data-testid="new-badges">
      <h2 className="text-[26px] font-bold">{tables.length === 1 ? 'Nieuwe badge!' : 'Nieuwe badges!'}</h2>
      <div className="my-3 flex flex-wrap justify-center gap-3">
        {tables.map((t) => (
          <Badge key={t} table={t} size="lg" />
        ))}
      </div>
      <p className="text-lg">{text}</p>
    </div>
  )
}
