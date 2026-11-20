import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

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

  it('skips a fetch while the previous one is in progress', async () => {
    fetchMock.mockImplementation(validResponse)
    const client = createClient()

    const first = client.fetchWarnings()
    expect(client.fetchWarnings()).toBeUndefined()
    await first

    expect(fetchMock).toHaveBeenCalledTimes(4)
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
    expect(client.fetchWarnings()).toBeUndefined()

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
})
