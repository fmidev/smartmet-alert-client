/**
 * Keyboard use of the large map: the regions can be reached with the arrow
 * keys, their warnings opened with Enter and closed with Escape, so that the
 * popup is not available only with a mouse.
 */

import { describe, it, expect, afterEach, vi } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'

// The map is attached to the document so that the focus can be followed, and
// then the component sets up Panzoom, which needs a real layout
vi.mock('@panzoom/panzoom', () => ({
  default: () => ({
    zoom: () => {},
    pan: () => {},
    reset: () => {},
    setOptions: () => {},
    getScale: () => 1,
    getPan: () => ({ x: 0, y: 0 }),
    destroy: () => {},
  }),
}))

import MapLarge from '@/components/MapLarge.vue'
import { processWarnings } from '@/composables/useWarningsProcessor'
import type { DayRegions } from '@/types'

import { loadScenario } from '../../fixtures/mapScenarios'
import { buildCtx } from '../../integration/mapSnapshotHelpers'

// Lake Saimaa has warnings in scenario 1 and none in scenario 2, where its
// regions are not drawn
function mountMap(scenarioNumber = 1): VueWrapper {
  const scenario = loadScenario(scenarioNumber)
  const processed = processWarnings(
    scenario.data,
    buildCtx(scenario.currentTime)
  )
  const wrapper = mount(MapLarge, {
    attachTo: document.body,
    props: {
      index: 0,
      input: processed.regions[0] as DayRegions,
      warnings: processed.warnings,
      visibleWarnings: processed.legend.map((l) => l.type),
      geometryId: 2021,
      theme: 'light-theme',
      language: 'fi',
      loading: false,
      spinnerEnabled: false,
    },
  })
  return wrapper
}

describe('MapLarge keyboard use', () => {
  let wrapper: VueWrapper | null = null

  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
  })

  it('names every region and keeps it out of the tab order', async () => {
    wrapper = mountMap()
    await nextTick()
    const regions = wrapper.findAll('path.region-path[role="button"]')
    expect(regions.length).toBeGreaterThan(10)
    for (const region of regions) {
      expect(region.attributes('role')).toBe('button')
      expect(region.attributes('tabindex')).toBe('-1')
      expect(region.attributes('aria-label')).toContain(': ')
    }
    const uusimaa = regions.find(
      (r) => r.attributes('data-region') === 'county.1'
    )
    expect(uusimaa?.attributes('aria-label')).toMatch(/^Uusimaa: /)
  })

  it('leaves the regions that are not drawn out of the keyboard use', async () => {
    wrapper = mountMap(2)
    await nextTick()
    const hidden = wrapper
      .findAll('path.region-path')
      .filter((r) => !r.attributes('d'))
    expect(hidden.length).toBeGreaterThan(0)
    for (const region of hidden) {
      expect(region.attributes('role')).toBeUndefined()
      expect(region.attributes('tabindex')).toBeUndefined()
      expect(region.attributes('aria-label')).toBeUndefined()
    }

    // Walking through the whole map never stops at one of them
    const map = wrapper.find('div.map-large')
    const drawn = wrapper.findAll('path.region-path[role="button"]')
    await map.trigger('keydown', { key: 'ArrowDown' })
    for (let i = 0; i < drawn.length; i++) {
      const focused = document.activeElement as SVGPathElement
      expect(focused.getAttribute('d')).toBeTruthy()
      focused.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      )
    }
    expect(document.activeElement).toBe(drawn[0]!.element)

    // Enter on a region that is not drawn opens nothing
    await hidden[0]!.trigger('keydown', { key: 'Enter' })
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(false)
  })

  it('moves between the regions with the arrow keys', async () => {
    wrapper = mountMap()
    await nextTick()
    const map = wrapper.find('div.map-large')
    const regions = wrapper.findAll('path.region-path[role="button"]')

    await map.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(regions[0]!.element)

    await regions[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(regions[1]!.element)

    await regions[1]!.trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(regions[0]!.element)

    await regions[0]!.trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(regions[regions.length - 1]!.element)
  })

  it('opens the warnings of the focused region with Enter and closes them with Escape', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = wrapper
      .findAll('path.region-path')
      .find((r) => r.attributes('data-region') === 'county.1')!
    ;(region.element as SVGPathElement).focus()

    await region.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(true)
    const dialog = wrapper.find('[role="dialog"]')
    expect(dialog.attributes('aria-label')).toBe('Uusimaa')
    const closer = wrapper.find('#day-map-large-base-popup-closer')
    expect(closer.attributes('aria-label')).toBe('Sulje')
    expect(document.activeElement).toBe(closer.element)

    await closer.trigger('keydown', { key: 'Escape' })
    await nextTick()
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(false)
    expect(document.activeElement).toBe(region.element)
  })

  it('closes the popup from its button with the keyboard', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = wrapper.findAll('path.region-path')[0]!
    await region.trigger('keydown', { key: ' ' })
    await nextTick()
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(true)

    await wrapper.find('#day-map-large-base-popup-closer').trigger('click')
    await nextTick()
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(false)
  })

  it('still opens the popup with a mouse click', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = wrapper.findAll('path.region-path')[0]!
    await region.trigger('click', { clientX: 100, clientY: 100 })
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(true)
  })
})
