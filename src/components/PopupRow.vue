<template>
  <div class="popup-table-row">
    <div
      :class="[
        'popup-table-cell',
        'popup-table-symbol-cell',
        'symbol-image',
        `transform-rotate-${rotation}`,
        `level-${severity}`,
        typeClass,
        'warning-image',
      ]"
      :role="symbolLabel ? 'img' : undefined"
      :aria-label="symbolLabel">
      <span
        :aria-hidden="symbolLabel ? true : undefined"
        :class="[
          'symbol-text',
          `transform-rotate-${invertedRotation}`,
          'warning-symbol-text',
        ]">
        {{ input.text }}
      </span>
    </div>
    <div
      class="popup-table-cell popup-table-text-cell"
      :class="[`text-level-${severity}`]">
      <span
        :aria-hidden="input.intervalAriaLabel ? true : undefined"
        v-html="input.interval"></span>
      <span v-if="input.intervalAriaLabel" class="visually-hidden">{{
        input.intervalAriaLabel
      }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, toRef } from 'vue'
import { useFields } from '@/composables/useFields'
import { useI18n } from '@/composables/useI18n'
import type { Language, PopupRowInput } from '@/types'

// Props
const props = withDefaults(
  defineProps<{
    input?: PopupRowInput
    language?: Language | string
  }>(),
  {
    input: () => ({
      type: '',
      severity: 0,
      direction: 0,
      text: '',
      interval: '',
    }),
    language: undefined,
  }
)

// Composables
const { typeClass, rotation, invertedRotation, severity } = useFields(
  toRef(props, 'input')
)
const { t } = useI18n(toRef(() => props.language))

// The type and the level of the warning are visible only as an image and a
// colour. The row that tells that there are no warnings has no symbol.
const symbolLabel = computed<string | undefined>(() => {
  if (severity.value === 0) {
    return undefined
  }
  const { type, text, direction } = props.input
  const level = t(`warningLevel${severity.value}`)
  // The &shy; hyphenation hints would be read aloud
  const title = t(type).replace(/&shy;/g, '').toLowerCase()
  const details =
    text && direction != null
      ? ` (${text} m/s ${t('fromDirection')} ${direction + 180}°)`
      : ''
  return `${level} ${title}${details}`
})
</script>

<style scoped lang="scss">
@import '../scss/constants.scss';
@import '../scss/warningImages.scss';

.popup-table-row {
  display: table-row;
}

.popup-table-cell {
  display: table-cell;
  vertical-align: middle;
  text-align: left;

  &.level-0.warning-image {
    display: none;
  }
}

.popup-table-symbol-cell {
  height: $current-warning-image-height;
  width: $current-warning-image-height;
  min-width: $current-warning-image-height;
  margin-top: calc(
    ($current-warning-height - $current-warning-image-height) / 2
  );
  margin-left: 2px;
  margin-right: 0;
}

span.symbol-text {
  display: table-cell;
  vertical-align: middle;
  line-height: normal;
  width: 100%;
  text-align: center;
  margin: 0 auto;
  font-family: $symbol-font-family !important;
  color: $white;
  text-anchor: middle;
  font-weight: 700;
}

span.warning-symbol-text {
  font-size: $warning-symbol-font-size;
}

.popup-table-text-cell {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 5px 0 0 2px;
  &.text-level-0 {
    padding-left: 12px;
  }
}

.warning-image {
  border-radius: 50%;
  background-repeat: no-repeat;
  background-position: center;
}
</style>
