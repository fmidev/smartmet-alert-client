/**
 * Keyboard use of the large map: the regions can be reached with the arrow
 * keys, their warnings opened with Enter and closed with Escape, so that the
 * popup is not available only with a mouse.
 */

import { describe, it, expect, afterEach, vi } from 'vitest'
import { DOMWrapper, mount, VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'

// The map is attached to the document so that the focus can be followed, and
// then the component sets up Panzoom, which needs a real layout
const panzoomPan = vi.hoisted(() => vi.fn())
const panState = vi.hoisted(() => ({ x: 0, y: 0 }))
vi.mock('@panzoom/panzoom', () => ({
  default: () => ({
    zoom: () => {},
    pan: panzoomPan,
    reset: () => {},
    setOptions: () => {},
    getScale: () => 1,
    getPan: () => ({ ...panState }),
    destroy: () => {},
  }),
}))

import MapLarge from '@/components/MapLarge.vue'
import { useConfig } from '@/composables/useConfig'
import { processWarnings } from '@/composables/useWarningsProcessor'
import type { DayRegions } from '@/types'

import fi from '@/locales/fi.json'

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

// The regions that can be reached with the keyboard in the order of the
// arrow keys, which is the order of the region identifiers
function regionsInOrder(wrapper: VueWrapper): DOMWrapper<Element>[] {
  const { regionIds } = useConfig()
  return wrapper
    .findAll('path.region-path[role="button"]')
    .sort(
      (a, b) =>
        regionIds.indexOf(a.attributes('data-region')!) -
        regionIds.indexOf(b.attributes('data-region')!)
    )
}

describe('MapLarge keyboard use', () => {
  let wrapper: VueWrapper | null = null

  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
    panzoomPan.mockReset()
    Object.assign(panState, { x: 0, y: 0 })
    vi.restoreAllMocks()
  })

  // A click with a click count, which the trigger of the test utilities
  // can not set: a mouse gives one, a screen reader does not
  async function click(element: Element, init: MouseEventInit): Promise<void> {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }))
    await nextTick()
  }

  // jsdom has no layout: the visible part of the map and a region are given
  // their places on the screen
  function placeMap(
    map: VueWrapper,
    region: Element,
    regionRect: { x: number; y: number; width: number; height: number }
  ): void {
    const view = map.find('div.day-map-large').element
    vi.spyOn(view, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(100, 50, 440, 550)
    )
    vi.spyOn(region, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(
        regionRect.x,
        regionRect.y,
        regionRect.width,
        regionRect.height
      )
    )
  }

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

  // Scenario 16 has warnings that cover only a part of a region, and they
  // raise the level of the popup of a region that is green in the map
  it('names a region with the warning level that its popup shows', async () => {
    wrapper = mountMap(16)
    await nextTick()
    const translations = fi as Record<string, string>
    const regions = wrapper.findAll('path.region-path[role="button"]')
    let raised = 0
    for (const region of regions) {
      await region.trigger('keydown', { key: 'Enter' })
      const header = wrapper.find('.region-popup-header')
      const level = Number(/level-(\d)/.exec(header.classes().join(' '))?.[1])
      const levelText =
        level > 0
          ? translations[`warningLevel${level}`]
          : translations.popupNoWarnings
      expect(region.attributes('aria-label')).toBe(
        `${header.text()}: ${levelText}`
      )
      if (level > Number(region.attributes('data-severity'))) {
        raised++
      }
      await region.trigger('keydown', { key: 'Escape' })
    }
    expect(raised).toBeGreaterThan(0)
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
    const drawn = regionsInOrder(wrapper)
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
    const regions = regionsInOrder(wrapper)

    await map.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(regions[0]!.element)

    await regions[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(regions[1]!.element)

    await regions[1]!.trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(regions[0]!.element)

    await regions[0]!.trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(regions[regions.length - 1]!.element)
  })

  it('moves from the map itself to the last region with the up and left arrows', async () => {
    wrapper = mountMap()
    await nextTick()
    const map = wrapper.find('div.map-large')
    const regions = regionsInOrder(wrapper)
    const last = regions[regions.length - 1]!.element

    for (const key of ['ArrowUp', 'ArrowLeft']) {
      ;(map.element as HTMLElement).focus()
      await map.trigger('keydown', { key })
      expect(document.activeElement).toBe(last)
    }
  })

  // The regions are drawn in groups by their colors, and that order would
  // jump across the map and change with the warnings
  it('moves between the regions in the order of their identifiers', async () => {
    wrapper = mountMap()
    await nextTick()
    const drawnOrder = wrapper
      .findAll('path.region-path[role="button"]')
      .map((region) => region.attributes('data-region'))
    const keyOrder = regionsInOrder(wrapper).map((region) =>
      region.attributes('data-region')
    )
    expect(keyOrder).not.toEqual(drawnOrder)

    const visited: (string | null)[] = []
    await wrapper.find('div.map-large').trigger('keydown', { key: 'ArrowDown' })
    for (let i = 0; i < keyOrder.length; i++) {
      const focused = document.activeElement as SVGPathElement
      visited.push(focused.getAttribute('data-region'))
      focused.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      )
    }
    expect(visited).toEqual(keyOrder)
  })

  it('does not let the browser scroll the map to the focused region', async () => {
    wrapper = mountMap()
    await nextTick()
    const focus = vi.spyOn(SVGElement.prototype, 'focus')
    const view = wrapper.find('div.day-map-large').element
    view.scrollTop = 40

    await wrapper.find('div.map-large').trigger('keydown', { key: 'ArrowDown' })
    expect(focus).toHaveBeenCalledWith({ preventScroll: true })
    expect(view.scrollTop).toBe(0)
    // The map is not zoomed, so every region is visible
    expect(panzoomPan).not.toHaveBeenCalled()
  })

  it('pans a zoomed map to show the focused region', async () => {
    wrapper = mountMap()
    await nextTick()
    const regions = wrapper.findAll('path.region-path[role="button"]')
    // The second region is below the visible part of the map
    placeMap(wrapper, regions[1]!.element, {
      x: 300,
      y: 700,
      width: 40,
      height: 60,
    })
    ;(wrapper.vm as unknown as { scale: number }).scale = 2
    await nextTick()

    await regions[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(regions[1]!.element)
    // From the centre of the region (320, 730) to the centre of the visible
    // map (320, 325), divided by the scale
    expect(panzoomPan).toHaveBeenCalledWith(0, -202.5, { relative: true })
  })

  it('leaves a zoomed map in place when the focused region is visible', async () => {
    wrapper = mountMap()
    await nextTick()
    const regions = wrapper.findAll('path.region-path[role="button"]')
    placeMap(wrapper, regions[1]!.element, {
      x: 300,
      y: 300,
      width: 40,
      height: 60,
    })
    ;(wrapper.vm as unknown as { scale: number }).scale = 2
    await nextTick()

    await regions[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(panzoomPan).not.toHaveBeenCalled()
  })

  it('opens the popup of a region inside the visible part of a zoomed map', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = wrapper.findAll('path.region-path[role="button"]')[0]!
    // The panning is limited, and the region stays partly below the map
    placeMap(wrapper, region.element, {
      x: 300,
      y: 580,
      width: 40,
      height: 200,
    })
    ;(wrapper.vm as unknown as { scale: number }).scale = 2
    await nextTick()

    await region.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(panzoomPan).toHaveBeenCalled()
    const reference = wrapper.find('#fmi-warnings-region-tooltip-reference')
    // The centre of the region is at 680, the lower edge of the map at 600
    expect(reference.attributes('style')).toContain('left: 220px')
    expect(reference.attributes('style')).toContain('top: 550px')
    expect(document.activeElement).toBe(
      wrapper.find('#day-map-large-base-popup-closer').element
    )
  })

  it.each([
    // The region comes to the middle of the visible map
    [730, 220, 275],
    // The limit of panning, 275, stops the region 50 px below the middle
    [925, 220, 325],
  ])(
    'opens the popup at the place where the region is panned to (from %i)',
    async (centreY, left, top) => {
      wrapper = mountMap()
      await nextTick()
      const region = wrapper.findAll('path.region-path[role="button"]')[0]!
      // Panzoom draws the new place later: the measured one stays the same
      placeMap(wrapper, region.element, {
        x: 300,
        y: centreY - 30,
        width: 40,
        height: 60,
      })
      panzoomPan.mockImplementation(
        (x: number, y: number, options?: { relative?: boolean }) => {
          panState.x = (options?.relative ? panState.x : 0) + x
          panState.y = (options?.relative ? panState.y : 0) + y
        }
      )
      ;(wrapper.vm as unknown as { scale: number }).scale = 2
      await nextTick()

      await region.trigger('keydown', { key: 'Enter' })
      const style = wrapper
        .find('#fmi-warnings-region-tooltip-reference')
        .attributes('style')
      expect(style).toContain(`left: ${left}px`)
      expect(style).toContain(`top: ${top}px`)
    }
  )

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

  it('returns the focus to the region when it is drawn again as the popup closes', async () => {
    wrapper = mountMap()
    await nextTick()
    // A land region with a warning: it is drawn in another group of the map
    // when its warnings are hidden in the legend
    const region = wrapper
      .findAll('path.region-path[role="button"]')
      .find(
        (r) =>
          r.attributes('data-region')!.startsWith('county.') &&
          Number(r.attributes('data-severity')) > 0
      )!
    const regionId = region.attributes('data-region')
    await region.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(document.activeElement).toBe(
      wrapper.find('#day-map-large-base-popup-closer').element
    )

    await wrapper.setProps({ visibleWarnings: [] })
    await nextTick()
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(false)
    const redrawn = wrapper
      .findAll('path.region-path[role="button"]')
      .find((r) => r.attributes('data-region') === regionId)!
    expect(redrawn.element).not.toBe(region.element)
    expect(redrawn.attributes('data-severity')).toBe('0')
    expect(document.activeElement).toBe(redrawn.element)
  })

  it('returns the focus to the map when the region is gone as the popup closes', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = wrapper.findAll('path.region-path[role="button"]')[0]!
    await region.trigger('keydown', { key: 'Enter' })
    await nextTick()

    // The regions are not drawn while new warnings are loading
    await wrapper.setProps({ loading: true, warnings: null })
    await nextTick()
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(false)
    expect(wrapper.findAll('path.region-path')).toHaveLength(0)
    expect(document.activeElement).toBe(wrapper.find('div.map-large').element)
  })

  it('keeps the focus in the map while new warnings load and returns it to the region', async () => {
    wrapper = mountMap()
    await nextTick()
    const map = wrapper.find('div.map-large').element
    const region = regionsInOrder(wrapper)[3]!
    const regionId = region.attributes('data-region')
    ;(region.element as SVGPathElement).focus()

    await wrapper.setProps({ loading: true })
    await nextTick()
    expect(wrapper.findAll('path.region-path')).toHaveLength(0)
    expect(document.activeElement).toBe(map)

    await wrapper.setProps({ loading: false })
    await nextTick()
    const redrawn = wrapper.find(`path.region-path[data-region="${regionId}"]`)
    expect(redrawn.element).not.toBe(region.element)
    expect(document.activeElement).toBe(redrawn.element)

    // The arrow keys go on from the region
    await redrawn.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(regionsInOrder(wrapper)[4]!.element)
  })

  it('keeps the focus on a region that is drawn again as a new element', async () => {
    wrapper = mountMap()
    await nextTick()
    // A land region with a warning is drawn in another group of the map when
    // its warning level changes, as when new warnings arrive
    const region = wrapper
      .findAll('path.region-path[role="button"]')
      .find(
        (r) =>
          r.attributes('data-region')!.startsWith('county.') &&
          Number(r.attributes('data-severity')) > 0
      )!
    const regionId = region.attributes('data-region')
    ;(region.element as SVGPathElement).focus()

    await wrapper.setProps({ visibleWarnings: [] })
    await nextTick()
    const redrawn = wrapper.find(`path.region-path[data-region="${regionId}"]`)
    expect(redrawn.element).not.toBe(region.element)
    expect(redrawn.attributes('data-severity')).toBe('0')
    expect(document.activeElement).toBe(redrawn.element)
  })

  it('returns the focus to the region of a popup that closed for new warnings', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = regionsInOrder(wrapper)[0]!
    const regionId = region.attributes('data-region')
    await region.trigger('keydown', { key: 'Enter' })
    await nextTick()
    const { warnings } = wrapper.props() as { warnings: unknown }

    await wrapper.setProps({ loading: true, warnings: null })
    await nextTick()
    expect(document.activeElement).toBe(wrapper.find('div.map-large').element)

    await wrapper.setProps({ loading: false, warnings })
    await nextTick()
    expect(document.activeElement).toBe(
      wrapper.find(`path.region-path[data-region="${regionId}"]`).element
    )
  })

  it('leaves the focus alone after loading when it has left the map', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = regionsInOrder(wrapper)[0]!
    ;(region.element as SVGPathElement).focus()
    await wrapper.setProps({ loading: true })
    await nextTick()
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    outside.focus()

    await wrapper.setProps({ loading: false })
    await nextTick()
    expect(document.activeElement).toBe(outside)
    outside.remove()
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

  it('does not move the focus to the region when the popup is closed with a mouse', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = wrapper.findAll('path.region-path[role="button"]')[0]!
    await click(region.element, { clientX: 100, clientY: 100, detail: 1 })
    const closer = wrapper.find('#day-map-large-base-popup-closer')
    // A mouse press focuses the button in Chromium and Firefox
    ;(closer.element as HTMLButtonElement).focus()

    await click(closer.element, { clientX: 120, clientY: 90, detail: 1 })
    await nextTick()
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(false)
    expect(document.activeElement).not.toBe(region.element)
    expect(document.activeElement).toBe(document.body)
  })

  it('closes a popup opened with a mouse with Escape', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = wrapper.findAll('path.region-path[role="button"]')[0]!
    await click(region.element, { clientX: 100, clientY: 100, detail: 1 })
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(true)
    expect(document.activeElement).toBe(document.body)

    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    })
    document.body.dispatchEvent(escape)
    await nextTick()
    expect(escape.defaultPrevented).toBe(true)
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(false)
    // The focus stays where the mouse left it
    expect(document.activeElement).toBe(document.body)

    // Without a popup Escape belongs to the page
    const another = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    })
    document.body.dispatchEvent(another)
    expect(another.defaultPrevented).toBe(false)
  })

  it('stops listening to the page when the map is removed with a popup open', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = wrapper.findAll('path.region-path[role="button"]')[0]!
    await click(region.element, { clientX: 100, clientY: 100, detail: 1 })
    const removed = vi.spyOn(document, 'removeEventListener')
    wrapper.unmount()
    wrapper = null
    expect(removed).toHaveBeenCalledWith('keydown', expect.any(Function))
  })

  it('returns the focus to the region when the popup is closed by a screen reader', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = wrapper.findAll('path.region-path[role="button"]')[0]!
    await region.trigger('keydown', { key: 'Enter' })
    await nextTick()
    const closer = wrapper.find('#day-map-large-base-popup-closer')
    expect(document.activeElement).toBe(closer.element)

    await click(closer.element, { detail: 0 })
    await nextTick()
    expect(document.activeElement).toBe(region.element)
  })

  it('leaves the focus and the arrow keys alone when a region is clicked', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = wrapper.findAll('path.region-path[role="button"]')[0]!

    // The default action of a mouse press would move the focus to the region
    const press = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
    })
    region.element.dispatchEvent(press)
    expect(press.defaultPrevented).toBe(true)
    const pressMap = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
    })
    wrapper.find('svg#finland-large').element.dispatchEvent(pressMap)
    expect(pressMap.defaultPrevented).toBe(true)

    await click(region.element, { clientX: 100, clientY: 100, detail: 1 })
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(true)
    expect(document.activeElement).toBe(document.body)

    // The popup and the buttons of the map take the focus as usual
    for (const selector of [
      '#day-map-large-base-popup-closer',
      '.region-popup-header-text',
      '#fmi-warnings-zoom-in',
    ]) {
      const pressOther = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
      })
      wrapper.find(selector).element.dispatchEvent(pressOther)
      expect(pressOther.defaultPrevented).toBe(false)
    }
  })

  it('leaves the key combinations of the browser alone', async () => {
    wrapper = mountMap()
    await nextTick()
    const map = wrapper.find('div.map-large')
    ;(map.element as HTMLElement).focus()

    for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
      const event = new KeyboardEvent('keydown', {
        key: 'ArrowLeft',
        bubbles: true,
        cancelable: true,
        [modifier]: true,
      })
      map.element.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(map.element)
    }
  })

  it('computes the names of the regions once and not when the popup opens', async () => {
    wrapper = mountMap()
    await nextTick()
    const vm = wrapper.vm as unknown as {
      regionButtons: Record<string, Record<string, string>>
    }
    const buttons = vm.regionButtons
    const region = wrapper
      .findAll('path.region-path[role="button"]')
      .find((r) => r.attributes('data-region') === 'county.1')!
    expect(buttons['county.1']!['aria-label']).toBe(
      region.attributes('aria-label')
    )

    await region.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(true)
    expect(vm.regionButtons).toBe(buttons)
    await region.trigger('keydown', { key: 'Escape' })
    await nextTick()
    expect(vm.regionButtons).toBe(buttons)

    // The names follow the language and the warnings that are shown
    await wrapper.setProps({ language: 'sv' })
    expect(vm.regionButtons).not.toBe(buttons)
    expect(region.attributes('aria-label')).toMatch(/^Nyland: /)
    await wrapper.setProps({ visibleWarnings: [] })
    const quiet = wrapper
      .findAll('path.region-path[role="button"]')
      .find((r) => r.attributes('data-region') === 'county.1')!
    expect(quiet.attributes('aria-label')).toBe('Nyland: Inga varningar')
  })

  it('names the map and tells its keys', async () => {
    wrapper = mountMap()
    await nextTick()
    const map = wrapper.find('div.map-large')
    expect(map.attributes('role')).toBe('group')
    expect(map.attributes('aria-label')).toBe('Zoomattava kartta')
    const instructions = wrapper.find(`#${map.attributes('aria-describedby')}`)
    expect(instructions.text()).toContain('nuolinäppäimillä')
    expect(instructions.text()).toContain('Enter')
    expect(instructions.text()).toContain('Esc')
    // The name is told once: the drawing inside the group has none
    const svg = wrapper.find('svg#finland-large')
    expect(svg.attributes('role')).toBe('presentation')
    expect(svg.attributes('aria-labelledby')).toBeUndefined()
    expect(svg.element.querySelector(':scope > title')).toBeNull()
  })

  it('opens the popup at the region when a screen reader clicks it', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = wrapper.findAll('path.region-path[role="button"]')[0]!
    placeMap(wrapper, region.element, {
      x: 300,
      y: 300,
      width: 40,
      height: 60,
    })

    // The click of a screen reader has no click count and no position
    await click(region.element, { clientX: 0, clientY: 0, detail: 0 })
    await nextTick()
    const reference = wrapper.find('#fmi-warnings-region-tooltip-reference')
    expect(reference.attributes('style')).toContain('left: 220px')
    expect(reference.attributes('style')).toContain('top: 280px')
    expect(document.activeElement).toBe(
      wrapper.find('#day-map-large-base-popup-closer').element
    )
  })

  it('still opens the popup with a mouse click', async () => {
    wrapper = mountMap()
    await nextTick()
    const region = wrapper.findAll('path.region-path')[0]!
    await click(region.element, { clientX: 100, clientY: 100, detail: 1 })
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(true)
  })
})
