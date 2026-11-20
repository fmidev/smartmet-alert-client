import { describe, expect, it, vi } from 'vitest'

import {
  processWarnings,
  type WarningsProcessorContext,
} from '@/composables/useWarningsProcessor'
import { useConfig } from '@/composables/useConfig'
import { useI18n } from '@/composables/useI18n'
import geojsonsvg from '@/mixins/geojsonsvg'
import type { GeoJSONFeature, WarningsData } from '@/types'

const geoJSONToSVG = geojsonsvg.methods.geoJSONToSVG.bind(geojsonsvg.methods)

const UPDATE_TIME = '2025-10-31T12:00:00Z'

const buildCtx = (): WarningsProcessorContext => {
  const config = useConfig()
  const { t } = useI18n('fi')
  return {
    geometryId: '2021',
    geometries: config.geometries,
    regionIds: config.regionIds,
    warningTypes: config.warningTypes,
    timeZone: config.timeZone,
    locale: config.dateTimeFormatLocale,
    currentTime: new Date(UPDATE_TIME).getTime(),
    startFrom: '',
    staticDays: true,
    dailyWarningTypes: [],
    maxUpdateDelay:
      config.maxUpdateDelay as WarningsProcessorContext['maxUpdateDelay'],
    bbox: config.bbox as unknown as GeoJSONFeature,
    geoJSONToSVG,
    t,
    handleError: vi.fn(),
    onDataError: vi.fn(),
  }
}

const updateTime = {
  type: 'FeatureCollection',
  features: [{ type: 'Feature', properties: { update_time: UPDATE_TIME } }],
}

const dataWith = (weatherWarnings: unknown): WarningsData =>
  ({
    weather_update_time: updateTime,
    flood_update_time: updateTime,
    weather_finland_active_all: weatherWarnings,
    flood_finland_active_all: { type: 'FeatureCollection', features: [] },
  }) as unknown as WarningsData

describe('processWarnings with invalid warnings data', () => {
  it('accepts an empty list of warnings', () => {
    const ctx = buildCtx()

    const result = processWarnings(
      dataWith({ type: 'FeatureCollection', features: [] }),
      ctx
    )

    expect(ctx.onDataError).not.toHaveBeenCalled()
    expect(Object.keys(result.warnings)).toHaveLength(0)
  })

  it.each([
    ['an error response', { error: 'Service Unavailable' }],
    ['features that are not a list', { features: 'none' }],
    ['a missing response', undefined],
  ])('reports %s as missing data', (_description, weatherWarnings) => {
    const ctx = buildCtx()

    processWarnings(dataWith(weatherWarnings), ctx)

    expect(ctx.handleError).toHaveBeenCalledWith(
      'Missing data: weather_finland_active_all'
    )
    expect(ctx.onDataError).toHaveBeenCalled()
  })
})
