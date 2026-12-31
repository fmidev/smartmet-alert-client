/**
 * Areas of a day that are listed below the map
 *
 * An area is left out if its warnings cover too little of it. A county and
 * its municipalities are not listed together: the municipalities replace the
 * county on the days when any of them has a warning of its own.
 */

import type { DayRegions, GeometryData, RegionListItem } from '@/types'

export function listedRegions(
  dayRegions: DayRegions | undefined,
  day: number,
  parents: Record<string, boolean[]>,
  geometryData: GeometryData | undefined,
  coverageCriterion: number
): DayRegions {
  const isOverridden = (regionId: string): boolean =>
    Boolean(parents[regionId]?.[day])

  const isListed = (region: RegionListItem): boolean => {
    const regionGeometry = geometryData?.[region.key]
    const parentId =
      regionGeometry && 'parent' in regionGeometry ? regionGeometry.parent : ''
    return (
      !isOverridden(region.key) &&
      (!parentId || isOverridden(parentId)) &&
      region.warnings.some((warning) => warning.coverage >= coverageCriterion)
    )
  }

  const compareRegions = (region1: RegionListItem, region2: RegionListItem) =>
    region1.regionIndex - region2.regionIndex

  return {
    land: (dayRegions?.land ?? []).filter(isListed).sort(compareRegions),
    sea: (dayRegions?.sea ?? []).filter(isListed).sort(compareRegions),
  }
}
