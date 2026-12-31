import { describe, it, expect } from 'vitest'

import { dayAriaLabel } from '@/composables/useDayAriaLabel'
import en from '@/locales/en.json'
import fi from '@/locales/fi.json'
import sv from '@/locales/sv.json'
import type { Day, DayRegions } from '@/types'

const translator =
  (translations: Record<string, string>) =>
  (key: string | null | undefined): string =>
    translations[key ?? ''] ?? ''
const t = translator(en)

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

  it.each([
    [
      'fi',
      fi,
      'Maanantai 16. marraskuuta: varoituksia voimassa yhdellä maa-alueella ja nollalla merialueella.',
    ],
    [
      'sv',
      sv,
      'Måndag 16. november: varningar i kraft i ett landområde och i noll havsområden.',
    ],
    [
      'en',
      en,
      'Monday 16. November: warnings in effect in one land area and in zero sea areas.',
    ],
  ])('reads as a sentence in %s', (_language, translations, sentence) => {
    expect(dayAriaLabel(day, regions(1, 0), translator(translations))).toBe(
      sentence
    )
  })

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

  it('tells that the warnings are being loaded before the day is known', () => {
    expect(dayAriaLabel(undefined, undefined, t)).toBe('Loading warnings')
    expect(dayAriaLabel(undefined, regions(0, 0), translator(fi))).toBe(
      'Ladataan varoituksia'
    )
  })

  it('tells that loading the warnings failed', () => {
    expect(dayAriaLabel(undefined, undefined, t, { failed: true })).toBe(
      en.failed
    )
    // A known day is told also after a failure
    expect(dayAriaLabel(day, undefined, t, { failed: true })).toMatch(/^Monday/)
  })
})
