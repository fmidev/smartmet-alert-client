<template>
  <div
    class="row date-selector"
    :class="[theme, { 'date-labels-wrapped': wrapDates }]">
    <div id="fmi-warnings-date-selector" class="tabs">
      <div class="fmi-warnings-date-wrapper">
        <ul class="nav nav-tabs fmi-warnings-date-nav" role="tablist">
          <li
            v-for="(_n, i) in numberOfDays"
            :key="i"
            class="nav-item"
            role="presentation">
            <button
              :class="['nav-link', 'day', `day${i}`, { active: i === day }]"
              type="button"
              role="tab"
              :aria-selected="i === day"
              :aria-label="dayLabels[i]"
              @click="day = i">
              <DaySmall
                :index="i"
                :input="input[i]"
                :visible-warnings="visibleWarnings"
                :warnings="warnings"
                :regions="regions?.[i]"
                :geometry-id="geometryId"
                :active="i === day"
                :static-days="staticDays"
                :loading="loading"
                :theme="theme"
                :language="language" />
            </button>
          </li>
        </ul>
      </div>
      <div class="tab-content">
        <div
          v-for="(_n, i) in numberOfDays"
          :key="i"
          :class="['tab-pane', { active: i === day, show: i === day }]"
          role="tabpanel">
          <DayLarge
            v-if="i === day"
            :index="i"
            :input="input[i]"
            :visible-warnings="visibleWarnings"
            :warnings="warnings"
            :regions="regions?.[i]"
            :geometry-id="geometryId"
            :static-days="staticDays"
            :time-offset="timeOffset"
            :loading="loading"
            :failed="failed"
            :theme="theme"
            :language="language"
            :spinner-enabled="spinnerEnabled"
            @loaded="onLoaded" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ref,
  computed,
  toRef,
  watch,
  onMounted,
  onBeforeUnmount,
  onUpdated,
  getCurrentInstance,
} from 'vue'
import { dayAriaLabel } from '@/composables/useDayAriaLabel'
import { useConfig } from '@/composables/useConfig'
import { useI18n } from '@/composables/useI18n'
import { listedRegions } from '@/composables/useRegionList'
import {
  NARROW_SCREEN_BREAKPOINT,
  NUMBER_OF_DAYS,
  dayTimeRange,
} from '@/composables/useUtils'
import DayLarge from './DayLarge.vue'
import DaySmall from './DaySmall.vue'
import type { Day, RegionsData, WarningsMap, Theme, Language } from '@/types'

// ============================================================================
// Props
// ============================================================================

const props = withDefaults(
  defineProps<{
    input?: Day[]
    visibleWarnings?: string[]
    selectedDay?: 0 | 1 | 2 | 3 | 4
    staticDays?: boolean
    timeOffset?: number
    warnings?: WarningsMap | null
    regions?: RegionsData
    parents?: Record<string, boolean[]>
    geometryId?: number
    loading?: boolean
    failed?: boolean
    theme?: Theme | string
    language?: Language
    spinnerEnabled?: boolean
  }>(),
  {
    input: () => [],
    visibleWarnings: () => [],
    selectedDay: 0,
    staticDays: true,
    timeOffset: 0,
    warnings: null,
    regions: undefined,
    parents: () => ({}),
    geometryId: undefined,
    loading: true,
    failed: false,
    theme: 'light-theme',
    language: undefined,
    spinnerEnabled: true,
  }
)

// ============================================================================
// Emits
// ============================================================================

const emit = defineEmits<{
  daySelected: [day: number]
  loaded: [value: boolean]
}>()

// ============================================================================
// Composables
// ============================================================================

const { t } = useI18n(toRef(() => props.language))
const { geometries, defaultGeometryId, coverageCriterion } = useConfig()

// ============================================================================
// State
// ============================================================================

const day = ref<number>(props.selectedDay)
const instance = getCurrentInstance()
// The dates do not fit in the row: all of them are shown on two lines
const wrapDates = ref<boolean>(false)

// ============================================================================
// Computed
// ============================================================================

const numberOfDays = computed<number>(() => NUMBER_OF_DAYS)

// The areas are counted as they are listed below the map
const dayLabels = computed<string[]>(() =>
  Array.from({ length: numberOfDays.value }, (_, i) =>
    dayAriaLabel(
      props.input[i],
      listedRegions(
        props.regions?.[i],
        i,
        props.parents,
        geometries[props.geometryId ?? defaultGeometryId],
        coverageCriterion
      ),
      t,
      {
        failed: props.failed,
        timeRange: props.staticDays ? undefined : dayTimeRange(i),
      }
    )
  )
)

// ============================================================================
// Methods
// ============================================================================

const onDaySelected = (newSelectedDay: number): void => {
  emit('daySelected', newSelectedDay)
}

const onLoaded = (loaded: boolean): void => {
  if (loaded) {
    emit('loaded', true)
  }
}

// Width taken by the borders of a tab: 2 px at both sides of the selected one.
// The same width is used for all tabs, so that the result does not depend on
// the selected day.
const TAB_BORDER_WIDTH = 4

/**
 * The text of a date is on one line, and a tab cannot be narrower than its
 * text. If the dates are wider than the row (a wide font, a long weekday name),
 * the row would grow out of the date selector and the last tab would be cut off.
 * In that case all the dates are shown on two lines, the weekday above the date,
 * as on a narrow screen. Nothing changes when the dates fit in the row.
 *
 * The width of the text on one line is measured from a hidden copy of it, so
 * that it is known also when the dates are on two lines.
 */
const fitDateLabels = (): void => {
  const el = instance?.proxy?.$el as HTMLElement | undefined
  const row = el?.querySelector<HTMLElement>('ul.fmi-warnings-date-nav')
  // On a narrow screen the dates are always on two lines, and without weekdays
  // there is nothing to put on the upper line
  if (
    !el ||
    !row ||
    !props.staticDays ||
    window.innerWidth < NARROW_SCREEN_BREAKPOINT
  ) {
    wrapDates.value = false
    return
  }
  let neededWidth = 0
  row
    .querySelectorAll<HTMLElement>('.date-selector-probe-text')
    .forEach((probe) => {
      neededWidth += probe.getBoundingClientRect().width + TAB_BORDER_WIDTH
    })
  wrapDates.value = neededWidth > row.getBoundingClientRect().width
}

const switchDay = (event: KeyboardEvent): void => {
  switch (event.key) {
    case 'ArrowLeft':
      day.value = Math.max(day.value - 1, 0)
      event.preventDefault()
      break
    case 'ArrowRight':
      day.value = Math.min(day.value + 1, 4)
      event.preventDefault()
      break
    case 'Home':
      day.value = 0
      event.preventDefault()
      break
    case 'End':
      day.value = 4
      event.preventDefault()
      break
  }
  const el = instance?.proxy?.$el as HTMLElement | undefined
  el?.querySelector<HTMLButtonElement>(`button.day.day${day.value}`)?.focus()
}

// ============================================================================
// Watchers
// ============================================================================

watch(day, (newSelectedDay) => {
  onDaySelected(newSelectedDay)
})

// The texts of the dates change
watch(() => [props.input, props.language, props.staticDays], fitDateLabels, {
  flush: 'post',
})

// ============================================================================
// Lifecycle Hooks
// ============================================================================

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  const el = instance?.proxy?.$el as HTMLElement | undefined
  fitDateLabels()
  // The size of the row changes, or it becomes visible
  if (el && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(fitDateLabels)
    const row = el.querySelector('ul.fmi-warnings-date-nav')
    if (row) {
      resizeObserver.observe(row)
    }
  }
  // The widths of the texts change when the web font has been loaded
  document.fonts?.ready.then(fitDateLabels)
  document.fonts?.addEventListener?.('loadingdone', fitDateLabels)
  if (el) {
    Array.from(el.querySelectorAll<HTMLButtonElement>('button.day')).forEach(
      (button) => {
        button.addEventListener('keydown', switchDay, true)
      }
    )
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  document.fonts?.removeEventListener?.('loadingdone', fitDateLabels)
  const el = instance?.proxy?.$el as HTMLElement | undefined
  if (el) {
    Array.from(el.querySelectorAll<HTMLButtonElement>('button.day')).forEach(
      (button) => {
        button.removeEventListener('keydown', switchDay, true)
      }
    )
  }
})

onUpdated(() => {
  const el = instance?.proxy?.$el as HTMLElement | undefined
  if (el) {
    Array.from(el.querySelectorAll<HTMLButtonElement>('button.day')).forEach(
      (button) => {
        if (button.classList.contains('active')) {
          button.removeAttribute('tabindex')
        } else {
          button.setAttribute('tabindex', '-1')
        }
      }
    )
  }
})

// ============================================================================
// Expose for tests
// ============================================================================

defineExpose({
  day,
  wrapDates,
  fitDateLabels,
  numberOfDays,
  switchDay,
  onDaySelected,
  onLoaded,
  // Props exposed for tests
  input: computed(() => props.input),
})
</script>

<style scoped lang="scss">
@import '../scss/constants.scss';

div#fmi-warnings-date-selector.tabs {
  padding: 0;
}

.date-selector {
  margin: 0;
  &.light-theme {
    background-color: $light-date-selector-background-color;
  }
  &.dark-theme {
    background-color: $dark-date-selector-background-color;
  }
  &.light-gray-theme {
    background-color: $light-gray-date-selector-background-color;
  }
  &.dark-gray-theme {
    background-color: $dark-gray-date-selector-background-color;
  }
}

.row {
  display: block;
  margin-left: 0;
  margin-right: 0;
}

:deep(.fmi-warnings-date-nav) {
  border-bottom: none;
  flex-wrap: nowrap;
}

:deep(
  div.fmi-warnings-date-wrapper
    > ul.nav.nav-tabs.fmi-warnings-date-nav
    > li.nav-item
) {
  flex: 1;
  margin: 0;
}

:deep(div.fmi-warnings-date-wrapper li.nav-item button.day) {
  width: 100%;
  height: $day-small-height;
  border-radius: 0;
  border: 0;
  padding: 0;
  margin: 0;
  text-align: center;
  color: transparent;
}

:deep(button.day div.date-selector-cell) {
  min-height: $day-small-height;
  overflow: visible;
}

:deep(button.day) {
  border: none !important;
  div.date-selector-cell {
    > div {
      border-top: none !important;
      border-bottom: none !important;
      border-left: none !important;
      border-right: none !important;
    }
    &.light-theme > div {
      border-left: 1px solid $light-border-color !important;
      border-right: 1px solid $light-border-color !important;
    }
    &.dark-theme > div {
      border-left: 1px solid $dark-border-color !important;
      border-right: 1px solid $dark-border-color !important;
    }
    &.light-gray-theme > div {
      border-left: 1px solid $light-gray-border-color !important;
      border-right: 1px solid $light-gray-border-color !important;
    }
    &.dark-gray-theme > div {
      border-left: 1px solid $dark-gray-border-color !important;
      border-right: 1px solid $dark-gray-border-color !important;
    }
  }
}

:deep(button.day.active div.date-selector-cell.active) {
  &.light-theme {
    div.date-selector-cell-header {
      border-top: 2px solid $dark-blue !important;
    }
    > div {
      border-left: 2px solid $dark-blue !important;
      border-right: 2px solid $dark-blue !important;
    }
  }
  &.dark-theme {
    div.date-selector-cell-header {
      border-top: 2px solid $white !important;
    }
    > div {
      border-left: 2px solid $white !important;
      border-right: 2px solid $white !important;
    }
  }
  &.light-gray-theme {
    div.date-selector-cell-header {
      border-top: 2px solid $black !important;
    }
    > div {
      border-left: 2px solid $black !important;
      border-right: 2px solid $black !important;
    }
  }
  &.dark-gray-theme {
    div.date-selector-cell-header {
      border-top: 2px solid $white !important;
    }
    > div {
      border-left: 2px solid $white !important;
      border-right: 2px solid $white !important;
    }
  }
}

:deep(.nav-tabs button.day.nav-link.active) {
  background: transparent !important;
}

:deep(div.tab-content) {
  margin-top: 20px;
}

// The dates do not fit in the row, so they are on two lines (see
// fitDateLabels). The date is as high as on a narrow screen.
.date-labels-wrapped {
  :deep(div.fmi-warnings-date-wrapper li.nav-item button.day) {
    height: $day-small-height + 30px;
  }

  :deep(button.day div.date-selector-cell) {
    min-height: $day-small-height + 30px;
  }

  :deep(button.day div.date-selector-cell-date) {
    height: 60px;
  }

  :deep(button.day .date-selector-text br) {
    display: inline !important;
  }
}

@media (max-width: 767px) {
  :deep(div.fmi-warnings-date-wrapper li.nav-item button.day) {
    width: 100%;
  }
}

@media (width < 576px) {
  :deep(div.fmi-warnings-date-wrapper li.nav-item button.day) {
    border-bottom: 0;
    border-radius: 0;
    margin-bottom: 0;
    height: $day-small-mobile-height;
  }

  :deep(button.day div.date-selector-cell) {
    height: $day-small-mobile-height;
    min-height: $day-small-mobile-height;
    max-height: $day-small-mobile-height;
  }
}
</style>
