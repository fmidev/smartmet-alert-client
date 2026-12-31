import { describe, it, expect, afterEach } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import PopupRow from '@/components/PopupRow.vue'
import type { PopupRowInput } from '@/types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ComponentInstance = any

const mockWarning: PopupRowInput = {
  type: 'wind',
  severity: 3,
  direction: 270,
  text: '15',
  interval: '14:00 – 18:00',
}

describe('PopupRow.vue', () => {
  let wrapper: VueWrapper | null = null

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount()
      wrapper = null
    }
  })

  describe('Component mounting', () => {
    it('should mount with required props', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      expect(wrapper.exists()).toBe(true)
    })

    it('should use default empty object for input prop', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: {
            type: 'rain',
            severity: 2,
            interval: '',
          },
        },
      })

      expect(wrapper.exists()).toBe(true)
      expect((wrapper.vm as ComponentInstance).input).toBeDefined()
    })
  })

  describe('Fields mixin integration', () => {
    it('should compute typeClass from warning type', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      expect((wrapper.vm as ComponentInstance).typeClass).toBe('wind')
    })

    it('should compute typeClass for thunderStorm', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: {
            type: 'thunderStorm',
            severity: 4,
            interval: '',
          },
        },
      })

      expect((wrapper.vm as ComponentInstance).typeClass).toBe('thunder-storm')
    })

    it('should compute rotation from direction', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      expect((wrapper.vm as ComponentInstance).rotation).toBe(270)
    })

    it('should compute invertedRotation', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      expect((wrapper.vm as ComponentInstance).invertedRotation).toBe(90)
    })

    it('should compute severity', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      expect((wrapper.vm as ComponentInstance).severity).toBe(3)
    })

    it('should return 0 for invalid severity', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: {
            type: 'wind',
            severity: 1,
            interval: '',
          },
        },
      })

      expect((wrapper.vm as ComponentInstance).severity).toBe(0)
    })
  })

  describe('Content rendering', () => {
    it('should render interval text', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      expect(wrapper.text()).toContain('14:00 – 18:00')
    })

    it('should render warning text in symbol', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      expect(wrapper.find('.symbol-text').text()).toBe('15')
    })

    it('should render empty text when not provided', () => {
      const warningNoText: PopupRowInput = {
        type: 'rain',
        severity: 2,
        interval: '10:00 – 12:00',
      }

      wrapper = mount(PopupRow, {
        props: {
          input: warningNoText,
        },
      })

      expect(wrapper.find('.symbol-text').text()).toBe('')
    })
  })

  describe('Accessibility', () => {
    it('should tell the level, type and wind of the warning', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: { ...mockWarning, type: 'seaWind', direction: 90 },
          language: 'en',
        },
      })

      const symbol = wrapper.find('.popup-table-symbol-cell')
      expect(symbol.attributes('role')).toBe('img')
      expect(symbol.attributes('aria-label')).toBe(
        'Dangerous wind warning for sea areas (15 m/s from 270°)'
      )
    })

    it('should leave out the hyphenation hints and the missing wind', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: { ...mockWarning, type: 'rain', text: '', severity: 2 },
          language: 'fi',
        },
      })

      expect(
        wrapper.find('.popup-table-symbol-cell').attributes('aria-label')
      ).toBe('Mahdollisesti vaarallinen sadevaroitus')
    })

    it('should give the interval in its spoken form', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: {
            ...mockWarning,
            intervalAriaLabel: '31. lokakuuta 14:00 – 31. lokakuuta 18:00',
          },
          language: 'fi',
        },
      })

      const cell = wrapper.find('.popup-table-text-cell')
      expect(cell.find('[aria-hidden="true"]').text()).toBe('14:00 – 18:00')
      expect(cell.find('.visually-hidden').text()).toBe(
        '31. lokakuuta 14:00 – 31. lokakuuta 18:00'
      )
    })

    it('should tell only the text when there are no warnings', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: {
            type: '',
            severity: 0,
            text: '',
            interval: 'Ei varoituksia',
          },
          language: 'fi',
        },
      })

      const symbol = wrapper.find('.popup-table-symbol-cell')
      expect(symbol.attributes('role')).toBeUndefined()
      expect(symbol.attributes('aria-label')).toBeUndefined()
      expect(wrapper.find('.popup-table-text-cell').text()).toBe(
        'Ei varoituksia'
      )
      expect(
        wrapper.find('.popup-table-text-cell [aria-hidden]').exists()
      ).toBe(false)
    })
  })

  describe('CSS classes', () => {
    it('should apply severity level class to symbol', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      const symbol = wrapper.find('.popup-table-symbol-cell')
      expect(symbol.classes()).toContain('level-3')
    })

    it('should apply type class to symbol', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      const symbol = wrapper.find('.popup-table-symbol-cell')
      expect(symbol.classes()).toContain('wind')
    })

    it('should apply rotation class', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      const symbol = wrapper.find('.popup-table-symbol-cell')
      expect(symbol.classes()).toContain('transform-rotate-270')
    })

    it('should apply inverted rotation to text', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      const text = wrapper.find('.symbol-text')
      expect(text.classes()).toContain('transform-rotate-90')
    })

    it('should apply text level class to interval cell', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      const textCell = wrapper.find('.popup-table-text-cell')
      expect(textCell.classes()).toContain('text-level-3')
    })

    it('should hide level-0 warnings', () => {
      const warningLevel0: PopupRowInput = {
        type: 'wind',
        severity: 0,
        interval: '',
      }

      wrapper = mount(PopupRow, {
        props: {
          input: warningLevel0,
        },
      })

      // Level-0 warning images should have display: none via CSS
      const symbol = wrapper.find('.popup-table-symbol-cell')
      expect(symbol.classes()).toContain('level-0')
    })
  })

  describe('Table structure', () => {
    it('should render as table row', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      expect(wrapper.find('.popup-table-row').exists()).toBe(true)
    })

    it('should have two table cells', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      const cells = wrapper.findAll('.popup-table-cell')
      expect(cells).toHaveLength(2)
    })

    it('should have symbol cell and text cell', () => {
      wrapper = mount(PopupRow, {
        props: {
          input: mockWarning,
        },
      })

      expect(wrapper.find('.popup-table-symbol-cell').exists()).toBe(true)
      expect(wrapper.find('.popup-table-text-cell').exists()).toBe(true)
    })
  })
})
