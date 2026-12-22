import { describe, expect, it } from 'vitest'
import { factsFor } from '../engine'
import { mapOf, record } from '../engine/testHelpers'
import type { Achievement } from '../storage/types'
import { BADGE_TABLES, badgeCode, earnedTables, newBadges, tableKnown, tableOfBadge } from './badges'

const knownTable = (t: number, box = 4) => factsFor({ tables: [t] }).map((f) => record(f.a, f.b, { box }))
const achievement = (t: number): Achievement => ({ id: `a${t}`, learnerId: 'l', code: badgeCode(t), earnedOn: '2026-03-01' })

describe('badges per tafel', () => {
  it('heeft een badge voor de tafels 1 tot en met 20, 25 en 50', () => {
    expect(BADGE_TABLES).toHaveLength(22)
    expect(tableOfBadge('tafel:7')).toBe(7)
    expect(tableOfBadge('iets-anders')).toBeNull()
  })

  it('geeft een badge als elke som van de tafel gekend is, in beide volgordes', () => {
    expect(tableKnown(mapOf(...knownTable(7)), 7)).toBe(true)
    const almost = knownTable(7).filter((r) => r.factKey !== 'mul:7x3')
    expect(tableKnown(mapOf(...almost), 7)).toBe(false)
    expect(tableKnown(mapOf(...knownTable(7, 3)), 7)).toBe(false)
  })

  it('geeft alleen nieuwe badges', () => {
    const progress = mapOf(...knownTable(2), ...knownTable(5))
    expect(newBadges(progress, [])).toEqual([2, 5])
    expect(newBadges(progress, [achievement(2)])).toEqual([5])
  })

  it('kijkt niet naar deelsommen of vleksommen', () => {
    const div = factsFor({ tables: [3] }).map((f) => record(f.a, f.b, { box: 5 }, 'div'))
    expect(newBadges(mapOf(...div), [])).toEqual([])
  })

  it('laat een verdiende badge staan, ook als een som terugvalt', () => {
    expect(earnedTables([achievement(9), achievement(3)])).toEqual([3, 9])
  })
})
