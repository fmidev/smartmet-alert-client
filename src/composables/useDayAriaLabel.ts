/**
 * Accessible name of a day in the date selector
 *
 * The name tells the date of the day and the numbers of the land and sea
 * areas that have warnings in effect on that day. It is used as the aria-label
 * of the tab button of the day, because a label on a plain element inside the
 * button would not be part of the accessible name of the button.
 */

import type { Day, DayRegions } from '@/types'

export function dayAriaLabel(
  input: Day | undefined,
  regions: DayRegions | undefined,
  t: (key: string | null | undefined) => string
): string {
  const landCount = regions?.land?.length || 0
  const seaCount = regions?.sea?.length || 0
  const weekdayKey = `${input?.weekdayName}Full`
  const monthName = t(`month${input?.month}`)
  const inLandCount = `in${landCount}`
  const inSeaCount = `in${seaCount}`
  // One area is in the singular, and zero areas in the plural as the others
  const pluralLand = landCount === 1 ? '' : 's'
  const pluralSea = seaCount === 1 ? '' : 's'
  const landAreas = `landArea${pluralLand}`
  const seaAreas = `seaArea${pluralSea}`

  return (
    `${t(weekdayKey)} ${input?.day}. ${monthName}${t('monthPartitive')}: ` +
    `${t('warningsInEffect')} ${t(inLandCount)} ${t(landAreas)} ` +
    `${t('and')} ${t(inSeaCount)} ${t(seaAreas)}.`
  )
}
