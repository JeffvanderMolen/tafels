import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, localDate } from './dates'

describe('lokale datums', () => {
  it('gebruikt de datum in Amsterdam, niet UTC (wintertijd)', () => {
    // 23:30 UTC is 00:30 de volgende dag in Amsterdam.
    expect(localDate(new Date('2026-12-21T23:30:00Z'))).toBe('2026-12-22')
  })

  it('gebruikt de datum in Amsterdam, niet UTC (zomertijd)', () => {
    // 22:30 UTC is 00:30 de volgende dag in Amsterdam.
    expect(localDate(new Date('2026-06-14T22:30:00Z'))).toBe('2026-06-15')
    expect(localDate(new Date('2026-06-14T21:30:00Z'))).toBe('2026-06-14')
  })

  it('rekent met kalenderdagen over de overgang naar zomertijd', () => {
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29')
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(daysBetween('2026-03-28', '2026-04-11')).toBe(14)
    expect(daysBetween('2026-04-11', '2026-03-28')).toBe(-14)
  })
})
