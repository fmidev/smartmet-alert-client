/**
 * Accessible name of a day in the date selector
 *
 * The name tells the date of the day and the numbers of the land and sea
 * areas that have warnings in effect on that day. It is used as the aria-label
 * of the tab button of the day, because a label on a plain element inside the
 * button would not be part of the accessible name of the button.
 *
 * When the days do not start at midnight, a day is told by its time range, such
 * as "0...24 h", which is also the visible text of the tab.
 *
 * Without the day, before the warnings have been loaded, the name tells that
 * the warnings are being loaded, because nothing is known of the day yet, or
 * that loading them failed.
 */

import type { Day, DayRegions } from '@/types'

export function dayAriaLabel(
  input: Day | undefined,
  regions: DayRegions | undefined,
  t: (key: string | null | undefined) => string,
  { failed = false, timeRange }: { failed?: boolean; timeRange?: string } = {}
): string {
  if (input == null) {
    return t(failed ? 'failed' : 'loading')
  }
  const landCount = regions?.land?.length || 0
  const seaCount = regions?.sea?.length || 0
  const weekday = t(`${input.weekdayName}Full`)
  const monthName = t(`month${input.month}`)
  const time =
    timeRange ?? `${weekday} ${input.day}. ${monthName}${t('monthPartitive')}`
  const inLandCount = `in${landCount}`
  const inSeaCount = `in${seaCount}`
  // One area is in the singular, and zero areas in the plural as the others
  const pluralLand = landCount === 1 ? '' : 's'
  const pluralSea = seaCount === 1 ? '' : 's'
  const landAreas = `landArea${pluralLand}`
  const seaAreas = `seaArea${pluralSea}`

  return (
    `${time}: ${t('warningsInEffect')} ${t(inLandCount)} ${t(landAreas)} ` +
    `${t('and')} ${t(inSeaCount)} ${t(seaAreas)}.`
  )
}
