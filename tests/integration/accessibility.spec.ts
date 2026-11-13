/**
 * Automated accessibility checks with axe-core.
 *
 * The whole client is rendered with real warning data and checked against
 * the WCAG 2.1 A and AA rules of axe. The checks that need a layout or
 * computed colours (contrast) cannot run in jsdom; the contrasts of the
 * warning level colours are covered by tests/unit/scss/contrast.spec.ts.
 *
 * These checks find the structural problems: missing names, wrong ARIA
 * attributes, broken references, duplicate ids and the like. A manual round
 * with a screen reader is still needed for the reading experience.
 */

import {
  describe,
  it,
  expect,
  afterEach,
  beforeAll,
  afterAll,
  vi,
} from 'vitest'
import { mount, VueWrapper, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import axe from 'axe-core'
import { JSDOM } from 'jsdom'

import AlertClient from '@/components/AlertClient.vue'
import type { Language, Theme } from '@/types'

import { loadScenario } from '../fixtures/mapScenarios'

// The client is attached to the document, and then the large map sets up
// Panzoom, which needs a real layout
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

const scenario = loadScenario(1)

const AXE_OPTIONS: axe.RunOptions = {
  runOnly: {
    type: 'tag',
    values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
  },
  rules: {
    // Needs computed styles and a layout, see the contrast unit test
    'color-contrast': { enabled: false },
    // The client is embedded in a host page that provides the landmarks
    region: { enabled: false },
  },
}

function describeViolations(violations: axe.Result[]): string {
  return violations
    .map((violation) => {
      const nodes = violation.nodes
        .slice(0, 5)
        .map(
          (node) => `    ${node.target.join(' ')}\n      ${node.failureSummary}`
        )
        .join('\n')
      return `${violation.id} (${violation.impact}): ${violation.help}\n  ${violation.helpUrl}\n${nodes}`
    })
    .join('\n\n')
}

async function expectNoViolations(element: Element): Promise<void> {
  const results = await axe.run(element, AXE_OPTIONS)
  expect(
    results.violations,
    `axe found violations:\n\n${describeViolations(results.violations)}`
  ).toEqual([])
}

function mountClient(
  options: { language?: Language; theme?: Theme; withData?: boolean } = {}
): VueWrapper {
  const { language = 'fi', theme = 'light-theme', withData = true } = options
  return mount(AlertClient, {
    attachTo: document.body,
    props: {
      warningsData: withData ? scenario.data : null,
      currentTime: scenario.currentTime,
      language,
      theme,
      loading: withData ? 0 : 1,
      refreshInterval: 0,
      sleep: false,
      spinnerEnabled: false,
      grayScaleSelector: true,
    },
    global: {
      // The global test setup stubs these; here the real ones are checked
      stubs: {
        GrayScaleToggle: false,
        CollapsiblePanel: false,
      },
    },
  })
}

describe('Accessibility of the alert client (axe-core)', () => {
  let wrapper: VueWrapper | null = null

  // The global test setup replaces getComputedStyle with a stub that knows
  // only the font size. axe needs the real one to see what is visible, or
  // it leaves every check incomplete and finds nothing. The real one of a
  // fresh jsdom window works on the elements of the test document.
  const stubbedGetComputedStyle = window.getComputedStyle
  beforeAll(() => {
    window.getComputedStyle = new JSDOM('').window.getComputedStyle
  })
  afterAll(() => {
    window.getComputedStyle = stubbedGetComputedStyle
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
  })

  for (const language of ['fi', 'sv', 'en'] as const) {
    it(`has no violations with warnings in effect (${language})`, async () => {
      wrapper = mountClient({ language })
      await flushPromises()
      await nextTick()
      expect(wrapper.findAll('path.region-path').length).toBeGreaterThan(0)
      await expectNoViolations(wrapper.element)
    }, 60000)
  }

  it('has no violations in the dark theme', async () => {
    wrapper = mountClient({ theme: 'dark-theme' })
    await flushPromises()
    await nextTick()
    await expectNoViolations(wrapper.element)
  }, 60000)

  it('has no violations while the warnings are being loaded', async () => {
    wrapper = mountClient({ withData: false })
    await nextTick()
    await expectNoViolations(wrapper.element)
  }, 60000)

  it('has no violations with a region opened and the map popup shown', async () => {
    wrapper = mountClient()
    await flushPromises()
    await nextTick()

    const regionButton = wrapper.find('button.accordion-trigger')
    expect(regionButton.exists()).toBe(true)
    await regionButton.trigger('click')
    await nextTick()
    expect(regionButton.attributes('aria-expanded')).toBe('true')

    const mapRegion = wrapper.find('path.region-path')
    await mapRegion.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(wrapper.find('#fmi-warnings-region-tooltip').exists()).toBe(true)

    await expectNoViolations(wrapper.element)
  }, 60000)
})
