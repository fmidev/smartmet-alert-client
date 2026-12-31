import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'

const fetchMock = vi.fn()
vi.mock('cross-fetch', () => ({
  default: (...args: unknown[]) => fetchMock(...args),
}))

import { FETCH_TIMEOUT_MS, useAlertClient } from '@/composables/useAlertClient'

const createClient = () =>
  useAlertClient({
    baseUrl: ref('https://example.com/wfs'),
    language: ref('fi'),
    theme: ref('light'),
  })

const jsonResponse = (body: unknown, status = 200) =>
  Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })

const typeNameOf = (url: string): string =>
  new URL(url).searchParams.get('typeName') ?? ''

const updateTimeResponse = (updateTime: string) =>
  jsonResponse({
    type: 'FeatureCollection',
    features: [{ type: 'Feature', properties: { update_time: updateTime } }],
  })

const HOUR = 60 * 60 * 1000

const validResponse = (url: string) =>
  jsonResponse({
    type: 'FeatureCollection',
    features: [],
    typeName: typeNameOf(url),
  })

describe('useAlertClient fetchWarnings', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('fetches all four queries and stores their responses', async () => {
    fetchMock.mockImplementation(validResponse)
    const client = createClient()

    await client.fetchWarnings()

    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(Object.keys(client.warningsData.value ?? {}).sort()).toEqual([
      'flood_finland_active_all',
      'flood_update_time',
      'weather_finland_active_all',
      'weather_update_time',
    ])
  })

  it('fetches once more after the fetch in progress if fetches were requested meanwhile', async () => {
    fetchMock.mockImplementation(validResponse)
    const client = createClient()

    const first = client.fetchWarnings()
    expect(client.fetchWarnings()).toBeUndefined()
    expect(client.fetchWarnings()).toBeUndefined()
    expect(fetchMock).toHaveBeenCalledTimes(4)
    await first

    expect(fetchMock).toHaveBeenCalledTimes(8)
  })

  it('does not fetch the requested warnings after the owner is disposed', async () => {
    fetchMock.mockImplementation(validResponse)
    const scope = effectScope()
    const client = scope.run(createClient)!

    const first = client.fetchWarnings()
    client.fetchWarnings()
    scope.stop()
    await first

    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('fetches the warnings requested during a stalled request after it times out', async () => {
    vi.useFakeTimers()
    let stalled = false
    fetchMock.mockImplementation((url: string) => {
      if (!stalled && typeNameOf(url) === 'weather_finland_active_all') {
        stalled = true
        return new Promise(() => {})
      }
      return validResponse(url)
    })
    const client = createClient()

    const first = client.fetchWarnings()
    // For example the page becomes visible again
    expect(client.fetchWarnings()).toBeUndefined()

    await vi.advanceTimersByTimeAsync(FETCH_TIMEOUT_MS)
    await first

    expect(fetchMock).toHaveBeenCalledTimes(8)
    expect(Object.keys(client.warningsData.value ?? {})).toHaveLength(4)
    expect(client.loading.value).not.toBe(-1)
  })

  it('lets a stalled request time out so that later fetches run', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation((url: string) =>
      typeNameOf(url) === 'weather_finland_active_all'
        ? new Promise(() => {})
        : validResponse(url)
    )
    const client = createClient()

    const first = client.fetchWarnings()

    await vi.advanceTimersByTimeAsync(FETCH_TIMEOUT_MS)
    await first

    expect(client.loading.value).toBe(-1)
    const signal = (fetchMock.mock.calls[0]?.[1] as RequestInit).signal
    expect(signal).toBeInstanceOf(AbortSignal)

    fetchMock.mockImplementation(validResponse)
    await client.fetchWarnings()

    expect(fetchMock).toHaveBeenCalledTimes(8)
  })

  it('times out a response whose body stalls', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => new Promise(() => {}),
      })
    )
    const client = createClient()

    const first = client.fetchWarnings()
    await vi.advanceTimersByTimeAsync(FETCH_TIMEOUT_MS)
    await first

    expect(client.loading.value).toBe(-1)
    fetchMock.mockImplementation(validResponse)
    await client.fetchWarnings()
    expect(fetchMock).toHaveBeenCalledTimes(8)
  })

  it('keeps the previous data when the network fails', async () => {
    fetchMock.mockImplementation(validResponse)
    const client = createClient()
    await client.fetchWarnings()
    const previousData = client.warningsData.value
    const previousUpdatedAt = client.updatedAt.value

    fetchMock.mockImplementation(() =>
      Promise.reject(new TypeError('Failed to fetch'))
    )
    await client.fetchWarnings()

    expect(client.warningsData.value).toEqual(previousData)
    expect(client.updatedAt.value).toBe(previousUpdatedAt)
    expect(client.loading.value).toBe(0)
  })

  it('keeps the previous data when only one request fails', async () => {
    fetchMock.mockImplementation(validResponse)
    const client = createClient()
    await client.fetchWarnings()
    const previousData = client.warningsData.value

    fetchMock.mockImplementation((url: string) =>
      typeNameOf(url) === 'flood_finland_active_all'
        ? Promise.reject(new TypeError('Failed to fetch'))
        : validResponse(url)
    )
    await client.fetchWarnings()

    expect(client.warningsData.value).toEqual(previousData)
    expect(client.loading.value).toBe(0)
  })

  it('processes the previous data again with the current time', async () => {
    vi.useFakeTimers()
    vi.setSystemTime('2026-01-10T21:00:00Z')
    fetchMock.mockImplementation(validResponse)
    const client = createClient()
    await client.fetchWarnings()
    const previousData = client.warningsData.value

    vi.setSystemTime('2026-01-10T23:00:00Z')
    fetchMock.mockImplementation(() =>
      Promise.reject(new TypeError('Failed to fetch'))
    )
    await client.fetchWarnings()

    expect(client.currentTime.value).toBe(Date.now())
    // A new object makes the component process the data
    expect(client.warningsData.value).not.toBe(previousData)
  })

  it.each([
    // The latest update time counts, because it is shown to the user
    ['update time', '2026-01-10T10:00:00Z', '2026-01-10T06:00:00Z', 10],
    ['time of the fetch', undefined, undefined, 12],
  ])(
    'shows the error when the previous data is outdated by its %s',
    async (_name, weatherTime, floodTime, hoursLeft) => {
      vi.useFakeTimers()
      vi.setSystemTime('2026-01-10T12:00:00Z')
      const fetchedAt = Date.now()
      fetchMock.mockImplementation((url: string) => {
        const type = typeNameOf(url)
        if (type === 'weather_update_time' && weatherTime) {
          return updateTimeResponse(weatherTime)
        }
        if (type === 'flood_update_time' && floodTime) {
          return updateTimeResponse(floodTime)
        }
        return validResponse(url)
      })
      const client = createClient()
      await client.fetchWarnings()
      client.onLoaded(1)

      fetchMock.mockImplementation(() =>
        Promise.reject(new TypeError('Failed to fetch'))
      )
      vi.setSystemTime(fetchedAt + hoursLeft * HOUR)
      await client.fetchWarnings()
      expect(client.loading.value).toBe(0)
      expect(client.warningsData.value).not.toBeNull()

      // The earlier failed fetch does not make the data newer
      vi.setSystemTime(fetchedAt + hoursLeft * HOUR + 1)
      await client.fetchWarnings()
      expect(client.loading.value).toBe(-1)
      expect(client.warningsData.value).toBeNull()

      fetchMock.mockImplementation(validResponse)
      await client.fetchWarnings()
      expect(client.loading.value).not.toBe(-1)
      expect(client.warningsData.value).not.toBeNull()
    }
  )

  it.each([
    [['flood_update_time']],
    [['weather_update_time', 'flood_update_time']],
  ])(
    'shows the warnings when only the requests %s fail',
    async (failingTypes) => {
      fetchMock.mockImplementation((url: string) =>
        failingTypes.includes(typeNameOf(url))
          ? Promise.reject(new TypeError('Failed to fetch'))
          : validResponse(url)
      )
      const client = createClient()

      await client.fetchWarnings()

      expect(client.loading.value).not.toBe(-1)
      const types = Object.keys(client.warningsData.value ?? {})
      expect(types).toContain('weather_finland_active_all')
      expect(types).toContain('flood_finland_active_all')
      failingTypes.forEach((type) => expect(types).not.toContain(type))
    }
  )

  it('shows the error when a fetch fails after invalid data', async () => {
    fetchMock.mockImplementation(validResponse)
    const client = createClient()
    await client.fetchWarnings()
    // The processing of the data failed
    client.onLoaded(-1)

    fetchMock.mockImplementation(() =>
      Promise.reject(new TypeError('Failed to fetch'))
    )
    await client.fetchWarnings()

    expect(client.loading.value).toBe(-1)
  })

  it('does not store the JSON body of an HTTP error as data', async () => {
    fetchMock.mockImplementation((url: string) =>
      typeNameOf(url) === 'weather_finland_active_all'
        ? jsonResponse({ error: 'Service Unavailable' }, 503)
        : validResponse(url)
    )
    const client = createClient()

    await client.fetchWarnings()

    expect(client.warningsData.value).toBeNull()
    expect(client.updatedAt.value).toBeNull()
    expect(client.loading.value).toBe(-1)
  })

  it('replaces the data after a failed fetch when the next one succeeds', async () => {
    fetchMock.mockImplementation(() =>
      jsonResponse({ error: 'Service Unavailable' }, 503)
    )
    const client = createClient()
    await client.fetchWarnings()

    fetchMock.mockImplementation(validResponse)
    await client.fetchWarnings()

    expect(Object.keys(client.warningsData.value ?? {})).toHaveLength(4)
    expect(client.updatedAt.value).not.toBeNull()
    expect(client.loading.value).toBe(1)
  })
})
