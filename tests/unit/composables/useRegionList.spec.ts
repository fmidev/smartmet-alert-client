import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import Days from '@/components/Days.vue'
import Regions from '@/components/Regions.vue'
import { useConfig } from '@/composables/useConfig'
import { listedRegions } from '@/composables/useRegionList'
import { processWarnings } from '@/composables/useWarningsProcessor'
import type { DayRegions, RegionGeometry, RegionListItem } from '@/types'

import en from '@/locales/en.json'

import { loadScenario } from '../../fixtures/mapScenarios'
import { buildCtx } from '../../integration/mapSnapshotHelpers'

const { geometries, coverageCriterion } = useConfig()
const geometryData = geometries[2021]!

// A county that is divided into municipalities
const [county, { children }] = Object.entries(
  geometryData as Record<string, RegionGeometry>
).find(([, geometry]) => geometry.children?.length > 1)!

const item = (
  key: string,
  regionIndex: number,
  coverage = 1
): RegionListItem => ({
  key,
  regionIndex,
  name: key,
  warnings: [{ type: 'wind', identifiers: ['a'], coverage }],
})

const list = (land: RegionListItem[], parents = {}): string[] =>
  listedRegions(
    { land, sea: [] },
    0,
    parents,
    geometryData,
    coverageCriterion
  ).land.map(({ key }) => key)

describe('listedRegions', () => {
  const all = [item(children[0]!, 2), item(children[1]!, 3), item(county, 1)]

  it('lists a county without its municipalities', () => {
    expect(list(all)).toEqual([county])
  })

  it('lists the municipalities when they replace the county on the day', () => {
    expect(list(all, { [county]: [true, false, false, false, false] })).toEqual(
      [children[0], children[1]]
    )
    expect(list(all, { [county]: [false, true, true, true, true] })).toEqual([
      county,
    ])
  })

  it('leaves out areas with too little coverage', () => {
    expect(list([item(county, 1, coverageCriterion - 0.01)])).toEqual([])
    expect(list([item(county, 1, coverageCriterion)])).toEqual([county])
  })

  it('lists nothing for a missing day', () => {
    expect(
      listedRegions(undefined, 0, {}, geometryData, coverageCriterion)
    ).toEqual({ land: [], sea: [] })
  })
})

describe('Numbers of areas in the day tabs', () => {
  it.each([1, 2, 3])('match the region list in scenario %i', (scenarioId) => {
    const scenario = loadScenario(scenarioId)
    const { days, regions, parents, warnings } = processWarnings(
      scenario.data,
      buildCtx(scenario.currentTime)
    )
    const common = { warnings, parents, geometryId: 2021, language: 'en' }
    const tabs = mount(Days, {
      props: { ...common, input: days, regions } as never,
    })
    const labels = tabs
      .findAll('button[role="tab"]')
      .map((tab) => tab.attributes('aria-label'))

    labels.forEach((label, selectedDay) => {
      const regionList = mount(Regions, {
        props: { ...common, input: regions, selectedDay } as never,
      })
      const listed = (regionList.vm as unknown as { regions: DayRegions })
        .regions
      const translations: Record<string, string> = en
      expect(label).toContain(
        `${translations[`in${listed.land.length}`]} land area`
      )
      expect(label).toContain(
        `${translations[`in${listed.sea.length}`]} sea area`
      )
      regionList.unmount()
    })
    tabs.unmount()
  })
})
