import { describe, it, expect } from 'vitest'

import { dayAriaLabel } from '@/composables/useDayAriaLabel'
import en from '@/locales/en.json'
import type { Day, DayRegions } from '@/types'

const translations = en as Record<string, string>
const t = (key: string | null | undefined): string =>
  translations[key ?? ''] ?? ''

const day = {
  weekdayName: 'ma',
  day: 16,
  month: 11,
  year: 2026,
} as Day

function regions(landCount: number, seaCount: number): DayRegions {
  return {
    land: Array.from({ length: landCount }, (_, i) => ({ key: `land${i}` })),
    sea: Array.from({ length: seaCount }, (_, i) => ({ key: `sea${i}` })),
  } as unknown as DayRegions
}

describe('dayAriaLabel', () => {
  it('tells the date of the day', () => {
    expect(dayAriaLabel(day, regions(2, 2), t)).toMatch(
      /^Monday 16\. November: /
    )
  })

  it.each([
    [0, 'zero land areas', 'zero sea areas'],
    [1, 'one land area', 'one sea area'],
    [2, 'two land areas', 'two sea areas'],
  ])(
    'uses the singular only for one area (%i)',
    (count, landAreas, seaAreas) => {
      const label = dayAriaLabel(day, regions(count, count), t)
      expect(label).toContain(`${landAreas} and`)
      expect(label.endsWith(`${seaAreas}.`)).toBe(true)
    }
  )

  it('chooses the number of the land and sea areas separately', () => {
    const label = dayAriaLabel(day, regions(1, 3), t)
    expect(label).toContain('one land area and')
    expect(label.endsWith('three sea areas.')).toBe(true)
  })

  it('counts no areas when the regions are missing', () => {
    const label = dayAriaLabel(day, undefined, t)
    expect(label).toContain('zero land areas and')
    expect(label.endsWith('zero sea areas.')).toBe(true)
  })
})
