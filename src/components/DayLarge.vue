<template>
  <div>
    <div class="map-container">
      <div class="warning-map-status">
        <p>
          <span class="bold-text">{{ warningsTitle }}</span
          ><br />
          <span v-html="warningsDate"></span>
        </p>
        <p v-if="updatedDate" class="warning-map-updated">
          <span class="bold-text">{{ updatedTitle }}</span
          ><br />
          {{ updatedDate }}<br />
          {{ atTime }} {{ updatedTime }}
        </p>
      </div>
      <MapLarge
        :index="index"
        :input="regions"
        :visible-warnings="visibleWarnings"
        :warnings="warnings"
        :geometry-id="geometryId"
        :loading="loading"
        :failed="failed"
        :theme="theme"
        :language="language"
        :spinner-enabled="spinnerEnabled"
        @loaded="onLoaded" />
    </div>
    <div class="data-providers noselect">
      <span>{{ dataProviderFirst }}</span>
      <br />
      <span>{{ dataProviderSecond }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, toRef } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { twoDigits } from '@/composables/useUtils'
import MapLarge from './MapLarge.vue'
import type { Day, DayRegions, WarningsMap, Theme, Language } from '@/types'

// ============================================================================
// Props
// ============================================================================

const props = withDefaults(
  defineProps<{
    index: number
    input?: Day
    visibleWarnings?: string[]
    warnings?: WarningsMap | null
    regions?: DayRegions
    geometryId?: number
    staticDays?: boolean
    timeOffset?: number
    loading?: boolean
    failed?: boolean
    theme?: Theme | string
    language?: Language
    spinnerEnabled?: boolean
  }>(),
  {
    input: () => ({}) as Day,
    visibleWarnings: () => [],
    warnings: null,
    regions: undefined,
    geometryId: undefined,
    staticDays: true,
    timeOffset: 0,
    loading: true,
    failed: false,
    theme: undefined,
    language: undefined,
    spinnerEnabled: true,
  }
)

// ============================================================================
// Emits
// ============================================================================

const emit = defineEmits<{
  loaded: [value: boolean]
}>()

// ============================================================================
// Composables
// ============================================================================

const { t } = useI18n(toRef(() => props.language))

// ============================================================================
// Computed Properties
// ============================================================================

const warningsTitle = computed<string>(() => {
  return t('warnings') || ''
})

const updatedTitle = computed<string>(() => {
  return t('updated') || ''
})

const atTime = computed<string>(() => {
  return t('atTime') || ''
})

const warningsDate = computed<string>(() => {
  if (
    props.input?.day == null ||
    props.input?.month == null ||
    props.input?.year == null
  ) {
    return ''
  }

  if (props.staticDays) {
    return `${props.input.day}.${props.input.month}.${props.input.year}`
  }

  // The day and the time of day are already in the application's time zone,
  // so they are formatted with plain calendar arithmetic (UTC) instead of the
  // time zone of the browser.
  const nextDate = new Date(
    Date.UTC(props.input.year, props.input.month - 1, props.input.day + 1)
  )

  const totalMinutes = Math.floor(props.timeOffset / (60 * 1000))
  const hours = twoDigits(Math.floor(totalMinutes / 60) % 24)
  const minutes = twoDigits(totalMinutes % 60)

  return `${props.input.day}.${props.input.month}.${props.input.year} ${
    atTime.value
  } ${hours}:${minutes} –
      <br> ${nextDate.getUTCDate()}.${
        nextDate.getUTCMonth() + 1
      }.${nextDate.getUTCFullYear()} ${atTime.value} ${hours}:${minutes}`
})

const updatedDate = computed<string>(() => {
  return props.input?.updatedDate || ''
})

const updatedTime = computed<string>(() => {
  return props.input?.updatedTime || ''
})

const dataProviderFirst = computed<string>(() => {
  return t('dataProviderFirst')
})

const dataProviderSecond = computed<string>(() => {
  return t('dataProviderSecond')
})

// ============================================================================
// Methods
// ============================================================================

const onLoaded = (loaded: boolean): void => {
  if (loaded) {
    emit('loaded', true)
  }
}

// ============================================================================
// Expose for tests
// ============================================================================

defineExpose({
  warningsTitle,
  updatedTitle,
  atTime,
  warningsDate,
  updatedDate,
  updatedTime,
  dataProviderFirst,
  dataProviderSecond,
  onLoaded,
  // Props exposed for tests
  input: computed(() => props.input),
  spinnerEnabled: computed(() => props.spinnerEnabled),
})
</script>

<style scoped lang="scss">
@import '../scss/constants.scss';

div,
span {
  background-color: $transparent;
}

p {
  background: transparent;
  margin: 0 0 10px;
  padding: 0;
  white-space: normal !important;
}

br {
  white-space: normal;
}

div.map-container {
  text-align: center;
  margin-left: 0;
  margin-right: 0;
  position: relative;
  max-height: $map-large-height;
  background: transparent;
  top: 0;
}

div.warning-map-status {
  position: absolute;
  margin-left: 15px;
  text-align: left;
  z-index: 2;
  pointer-events: none;
}

div.data-providers {
  position: relative;
  text-align: right;
  z-index: 3;
  pointer-events: none;
  padding-left: 50%;
  margin-top: -50px;
  margin-right: 15px;
}

@media screen and (orientation: landscape) {
  div.map-container {
    height: $map-large-height;
  }
}

@media (width < 576px) {
  div.data-providers {
    margin-right: 2px;
  }
}
</style>
