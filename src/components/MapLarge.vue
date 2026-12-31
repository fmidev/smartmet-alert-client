<template>
  <div
    class="map-large focus-ring"
    :class="theme"
    tabindex="0"
    role="group"
    :aria-label="mapText"
    aria-describedby="finland-large-instructions"
    @mousedown="onMapMousedown"
    @keydown="onMapKeydown">
    <span id="finland-large-instructions" class="visually-hidden">
      {{ mapInstructionsText }}
    </span>
    <!-- After a failure only the status text for screen readers is left -->
    <div
      v-if="spinnerEnabled && loading"
      :class="{ 'spinner-container text-center': !failed }">
      <div :class="{ 'spinner-border': !failed }" role="status">
        <span class="visually-hidden">{{ loadingText }}</span>
      </div>
    </div>
    <div ref="dayMapLarge" class="day-map-large">
      <svg
        id="finland-large"
        xmlns="http://www.w3.org/2000/svg"
        version="1.2"
        baseProfile="tiny"
        viewBox="0 0 440 550"
        stroke-linecap="round"
        stroke-linejoin="round"
        style="max-height: 550px"
        role="presentation">
        <g v-if="!loading">
          <path
            v-for="path in bluePaths"
            :id="path.key"
            :key="path.key"
            :stroke="strokeColor"
            :stroke-width="path.strokeWidth"
            :stroke-opacity="strokeOpacity"
            :fill="path.fill"
            :d="path.d"
            :opacity="path.opacity"
            pointer-events="fill"
            :data-region="path.dataRegion"
            :data-severity="path.dataSeverity"
            class="region-path"
            v-bind="regionButton(path)"
            @click="regionClicked" />
          <path
            v-for="path in seaBorders"
            :id="path.key"
            :key="path.key"
            class="border-path"
            :stroke="strokeColor"
            :stroke-width="path.strokeWidth"
            :stroke-opacity="strokeOpacity"
            :d="path.d"
            fill-opacity="0"
            style="cursor: pointer; pointer-events: none" />
          <path
            v-for="path in greenPaths"
            :id="path.key"
            :key="path.key"
            :stroke-width="path.strokeWidth"
            :fill="path.fill"
            :d="path.d"
            :opacity="path.opacity"
            pointer-events="fill"
            :data-region="path.dataRegion"
            :data-severity="path.dataSeverity"
            class="region-path"
            v-bind="regionButton(path)"
            @click="regionClicked" />
          <path
            v-for="path in yellowPaths"
            :id="path.key"
            :key="path.key"
            :stroke-width="path.strokeWidth"
            :fill="path.fill"
            :d="path.d"
            :opacity="path.opacity"
            pointer-events="fill"
            :data-region="path.dataRegion"
            :data-severity="path.dataSeverity"
            class="region-path"
            v-bind="regionButton(path)"
            @click="regionClicked" />
          <path
            v-for="coverage in yellowCoverages"
            :id="coverage.key"
            :key="coverage.key"
            :stroke-width="coverage.strokeWidth"
            :fill="coverage.fill"
            :d="coverage.d"
            :fill-opacity="coverage.fillOpacity"
            style="cursor: pointer; pointer-events: none" />
          <path
            v-for="path in orangePaths"
            :id="path.key"
            :key="path.key"
            :stroke-width="path.strokeWidth"
            :fill="path.fill"
            :d="path.d"
            :opacity="path.opacity"
            pointer-events="fill"
            :data-region="path.dataRegion"
            :data-severity="path.dataSeverity"
            class="region-path"
            v-bind="regionButton(path)"
            @click="regionClicked" />
          <path
            v-for="coverage in orangeCoverages"
            :id="coverage.key"
            :key="coverage.key"
            :stroke-width="coverage.strokeWidth"
            :fill="coverage.fill"
            :d="coverage.d"
            :fill-opacity="coverage.fillOpacity"
            style="cursor: pointer; pointer-events: none" />
          <path
            v-for="path in redPaths"
            :id="path.key"
            :key="path.key"
            :stroke-width="path.strokeWidth"
            :fill="path.fill"
            :d="path.d"
            :opacity="path.opacity"
            pointer-events="fill"
            :data-region="path.dataRegion"
            :data-severity="path.dataSeverity"
            class="region-path"
            v-bind="regionButton(path)"
            @click="regionClicked" />
          <path
            v-for="coverage in redCoverages"
            :id="coverage.key"
            :key="coverage.key"
            :stroke-width="coverage.strokeWidth"
            :fill="coverage.fill"
            :d="coverage.d"
            :fill-opacity="coverage.fillOpacity"
            style="cursor: pointer; pointer-events: none" />
        </g>
        <g>
          <path
            v-for="path in overlayPaths"
            :id="path.key"
            :key="path.key"
            :stroke="strokeColor"
            :stroke-width="path.strokeWidth"
            :stroke-opacity="strokeOpacity"
            :d="path.d"
            fill-opacity="0"
            style="cursor: pointer; pointer-events: none" />
          <path
            v-for="path in landBorders"
            :id="path.key"
            :key="path.key"
            class="border-path"
            :stroke="strokeColor"
            :stroke-width="2 * Number(path.strokeWidth)"
            :stroke-opacity="strokeOpacity"
            :d="path.d"
            fill-opacity="0"
            style="cursor: pointer; pointer-events: none" />
        </g>
        <g v-if="!loading">
          <path
            v-for="coverage in overlayCoverages"
            :id="coverage.key"
            :key="coverage.key"
            :stroke="strokeColor"
            :stroke-width="coverage.strokeWidth"
            :stroke-opacity="strokeOpacity"
            :fill="coverage.fill"
            :d="coverage.d"
            :fill-opacity="coverage.fillOpacity"
            style="cursor: pointer; pointer-events: none" />
        </g>
        <svg
          v-for="icon in icons"
          :key="icon.key"
          version="1.2"
          :x="icon.x"
          :y="icon.y"
          :width="icon.width"
          :height="icon.height"
          :viewBox="icon.viewBox"
          pointer-events="none"
          aria-hidden="true"
          v-html="icon.geom" />
        <svg
          v-for="icon in coverageIcons"
          :key="icon.key"
          version="1.2"
          :x="icon.x"
          :y="icon.y"
          :width="icon.width"
          :height="icon.height"
          :viewBox="icon.viewBox"
          pointer-events="none"
          aria-hidden="true"
          v-html="icon.geom" />
      </svg>
      <button
        id="fmi-warnings-zoom-in"
        ref="zoomButton"
        class="btn btn-md btn-secondary fmi-warnings-map-tool"
        type="button"
        :disabled="scale > 2"
        :aria-label="zoomInText"
        @click="zoomIn" />
      <button
        id="fmi-warnings-zoom-out"
        class="btn btn-md btn-secondary fmi-warnings-map-tool"
        type="button"
        :disabled="scale < 2"
        :aria-label="zoomOutText"
        @click="zoomOut" />
      <button
        id="fmi-warnings-move"
        :class="[
          'btn',
          'btn-md',
          'fmi-warnings-map-tool',
          scale < 2 ? 'hidden' : 'btn-secondary',
        ]"
        type="button"
        :tabindex="scale < 2 ? -1 : 0"
        :aria-label="moveText"
        @keydown.left="moveWest"
        @keydown.right="moveEast"
        @keydown.up="moveNorth"
        @keydown.down="moveSouth" />
      <div id="fmi-warnings-region-tooltip-reference" :style="tooltipStyle">
        <div
          v-if="showTooltip"
          id="fmi-warnings-region-tooltip"
          class="tooltip b-tooltip bs-tooltip-top"
          :class="theme">
          <div class="arrow" style="left: 0" />
          <div
            id="day-map-large-base-popup"
            class="fmi-warnings-popup"
            role="dialog"
            :aria-label="regionTitle">
            <button
              id="day-map-large-base-popup-closer"
              ref="popupCloser"
              type="button"
              :class="[
                'fmi-warnings-popup-closer',
                'focus-ring',
                `shadow-${popupLevel}`,
              ]"
              :aria-label="closeText"
              @click="closeTooltip"></button>
            <div id="day-map-large-base-popup-content">
              <div class="region-popup">
                <div :class="['region-popup-header', `${popupLevel}`]">
                  <span class="region-popup-header-text bold-text">
                    {{ regionTitle }}
                  </span>
                </div>
                <div class="region-popup-wrapper">
                  <div class="region-popup-body">
                    <div class="popup-table">
                      <div class="popup-table-body">
                        <PopupRow
                          v-for="popupWarning in popupWarnings"
                          :key="popupWarning.id"
                          :input="popupWarning"
                          :language="language"></PopupRow>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div :class="{ 'prevent-tooltip': dragging }"></div>
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  onMounted,
  onUnmounted,
  ref,
  computed,
  toRef,
  type PropType,
} from 'vue'
import Panzoom from '@panzoom/panzoom'
import type { PanzoomObject } from '@panzoom/panzoom'

import PopupRow from './PopupRow.vue'
import { useMapPaths, type PathData } from '@/composables/useMapPaths'
import { useI18n } from '@/composables/useI18n'
import { useConfig, MULTIPLE } from '@/composables/useConfig'
import { isClientSide } from '@/composables/useUtils'
import type {
  DayRegions,
  WarningsMap,
  Theme,
  RegionGeometry,
  Language,
  Severity,
} from '@/types'

interface IconData {
  key: string
  x: string
  y: string
  width: string | number
  height: string | number
  version: string
  viewBox: string
  geom: string
  regionId?: string
}

interface PopupWarning {
  id: string
  type: string
  severity: Severity
  direction: number
  text: string
  interval: string
  intervalAriaLabel?: string
}

interface PanCoords {
  x: number
  y: number
}

export default defineComponent({
  name: 'MapLarge',
  components: { PopupRow },
  props: {
    index: {
      type: Number as PropType<number>,
      default: 0,
    },
    input: {
      type: Object as PropType<DayRegions>,
      default: () => ({}),
    },
    visibleWarnings: {
      type: Array as PropType<string[]>,
      default: () => [],
    },
    warnings: {
      type: Object as PropType<WarningsMap | null>,
      default: null,
    },
    geometryId: {
      type: Number as PropType<number>,
      default: 2021,
    },
    loading: {
      type: Boolean,
      default: true,
    },
    failed: {
      type: Boolean,
      default: false,
    },
    theme: {
      type: String as PropType<Theme | string>,
      default: 'light-theme',
    },
    language: {
      type: String as PropType<Language | string>,
      default: 'fi',
    },
    spinnerEnabled: {
      type: Boolean,
      default: true,
    },
  },
  emits: ['loaded'],
  setup(props) {
    // Window width tracking
    const windowWidth = ref<number>(
      typeof window !== 'undefined' ? window.innerWidth : 0
    )
    const updateWidth = (): void => {
      windowWidth.value = window.innerWidth
    }
    onMounted(() => {
      window.addEventListener('resize', updateWidth)
    })
    onUnmounted(() => {
      window.removeEventListener('resize', updateWidth)
    })

    // Get config
    const config = useConfig()
    const {
      geometries,
      colors,
      regionIds,
      warningIcon,
      panLimits,
      maxMergedWeight,
      coverageCriterion,
    } = config

    // Setup i18n
    const languageRef = toRef(props, 'language')
    const { t } = useI18n(languageRef)

    // Setup refs for useMapPaths
    const size = computed<'Large' | 'Small'>(() => 'Large')
    const scale = ref<number>(1)
    const strokeWidthComputed = computed<number>(
      () => 1 - (scale.value - 1) / scale.value
    )

    const indexRef = toRef(props, 'index')
    const inputRef = toRef(props, 'input')
    const warningsRef = toRef(props, 'warnings')
    const visibleWarningsRef = toRef(props, 'visibleWarnings')
    const geometryIdRef = toRef(props, 'geometryId')
    const themeRef = toRef(props, 'theme')
    const loadingRef = toRef(props, 'loading')

    // Setup map paths composable
    const {
      strokeColor,
      bluePaths,
      greenPaths,
      yellowPaths,
      orangePaths,
      redPaths,
      overlayPaths,
      landBorders,
      seaBorders,
      yellowCoverages,
      orangeCoverages,
      redCoverages,
      overlayCoverages,
      coverageRegions,
      coverageWarnings,
      regionData,
      regionVisualization,
    } = useMapPaths({
      size,
      index: indexRef,
      input: inputRef,
      warnings: warningsRef,
      visibleWarnings: visibleWarningsRef,
      geometryId: geometryIdRef,
      theme: themeRef,
      loading: loadingRef,
      strokeWidth: strokeWidthComputed,
    })

    return {
      windowWidth,
      t,
      config,
      geometries,
      colors,
      regionIds,
      warningIcon,
      panLimits,
      maxMergedWeight,
      coverageCriterion,
      size,
      scale,
      strokeColor,
      bluePaths,
      greenPaths,
      yellowPaths,
      orangePaths,
      redPaths,
      overlayPaths,
      landBorders,
      seaBorders,
      yellowCoverages,
      orangeCoverages,
      redCoverages,
      overlayCoverages,
      coverageRegions,
      coverageWarnings,
      regionData,
      regionVisualization,
    }
  },
  data() {
    return {
      warningsDate: '' as string,
      updated: '' as string,
      updatedDate: '' as string,
      atTime: '' as string,
      updatedTime: '' as string,
      dataProviderFirst: '' as string,
      dataProviderSecond: '' as string,
      actionStarted: false as boolean,
      dragging: false as boolean,
      showTooltip: false as boolean,
      tooltipX: 0 as number,
      tooltipY: 0 as number,
      pan: {
        x: 0,
        y: 0,
      } as PanCoords,
      popupRegion: {} as Partial<RegionGeometry>,
      popupLevel: '' as string,
      popupWarnings: [] as PopupWarning[],
      // Identifier of the region whose popup is open
      popupOpener: null as string | null,
      // Identifier of the region that had the focus before the map was
      // drawn again
      focusedRegion: null as string | null,
      strokeOpacity: '0.5' as string,
      panzoom: null as PanzoomObject | null,
    }
  },
  computed: {
    /**
     * Places of the regions in the order of the arrow keys, which is the
     * order of the region identifiers and does not depend on the colors in
     * which the regions are drawn
     */
    regionOrder(): Map<string, number> {
      return new Map(
        (this.regionIds as string[]).map((regionId, index) => [regionId, index])
      )
    },
    moveStep(): number {
      return 25
    },
    minIconDistSqr(): number {
      return 500
    },
    iconDistStep(): number {
      return 10
    },
    iconMaxIter(): number {
      return 40
    },
    zoomInText(): string {
      return this.t('zoomIn')
    },
    zoomOutText(): string {
      return this.t('zoomOut')
    },
    moveText(): string {
      return this.t('moveMap')
    },
    loadingText(): string {
      return this.t(this.failed ? 'failed' : 'loading')
    },
    closeText(): string {
      return this.t('close')
    },
    mapText(): string {
      return this.t('mapAriaLabel')
    },
    mapInstructionsText(): string {
      return this.t('mapInstructions')
    },
    tooltipStyle(): string {
      return `left: ${this.tooltipX}px; top: ${this.tooltipY}px`
    },
    strokeWidth(): string {
      return String(1 - (this.scale - 1) / this.scale)
    },
    iconSize(): number {
      return 28 - 4 * this.scale
    },
    maxWarningIcons(): number {
      return this.scale + 1
    },
    icons(): IconData[] {
      const data: IconData[] = []
      const warnings = this.warnings
      const maxWarningIcons = this.maxWarningIcons
      const geometriesData = this.geometries as Record<
        string,
        Record<string, RegionGeometry>
      >
      const maxMergedWeightVal = this.maxMergedWeight as number

      this.regionIds.forEach((regionId: string) => {
        const region = this.regionData(regionId)
        const geometry = geometriesData?.[this.geometryId]?.[regionId]
        if (
          geometry &&
          region != null &&
          geometry.children.length === 0 &&
          (!this.mergedRegions.has(regionId) ||
            (geometry.weight > maxMergedWeightVal &&
              region?.warnings?.filter((warning: { type: string }) =>
                this.visibleWarnings.includes(warning.type)
              ).length === 1 &&
              !(
                geometry?.parent?.length &&
                this.regionData(geometry.parent)?.warnings?.some(
                  (warning: { type: string }) =>
                    this.visibleWarnings.includes(warning.type)
                )
              )))
        ) {
          const iconSizes: [number, number][] = []
          const aspectRatios: [number, number][] = []
          const keys: string[] = []
          const geoms: string[] = []
          region.warnings
            .filter(
              (warning: { type: string; coverage: number }) =>
                this.visibleWarnings.includes(warning.type) &&
                warning.coverage === 100
            )
            .forEach(
              (
                regionWarning: { identifiers: string[] },
                _index: number,
                regionWarnings: { identifiers: string[] }[]
              ) => {
                const identifier = regionWarning.identifiers.find(
                  (id: string) =>
                    warnings?.[id] && warnings[id].covRegions.size === 0
                )
                if (identifier && iconSizes.length < maxWarningIcons) {
                  const warningData = warnings![identifier]
                  // instanceKey is region+identifier(+m for the aggregated
                  // "multiple" icon) so that sea-water-height icons which
                  // reuse <mask>/<use>-bound ids still get globally unique
                  // ids when several of them land on the same map.
                  const icon =
                    iconSizes.length === maxWarningIcons - 1 &&
                    regionWarnings.length > maxWarningIcons
                      ? this.warningIcon(
                          { type: MULTIPLE, severity: 0 },
                          `${regionId}-${identifier}-m`
                        )
                      : warningData
                        ? this.warningIcon(
                            warningData,
                            `${regionId}-${identifier}`
                          )
                        : null
                  if (!icon) return
                  const iconScale = icon.scale ? icon.scale : 1
                  const width =
                    (iconScale * icon.aspectRatio[0] * this.iconSize) /
                    icon.aspectRatio[1]
                  const height = iconScale * this.iconSize + 6
                  iconSizes.push([width, height])
                  aspectRatios.push(icon.aspectRatio)
                  geoms.push(icon.geom || '')
                  keys.push(`${regionId}-${identifier}`)
                }
              }
            )
          const regionGeom = geometriesData[this.geometryId]?.[regionId] as
            RegionGeometry | undefined
          if (!regionGeom) return
          const lastIconWidth = iconSizes[iconSizes.length - 1]?.[0] ?? 0
          let offsetX =
            iconSizes.length > 0 && regionGeom.align === 'right'
              ? -iconSizes.reduce(
                  (acc, iconSize) => acc + iconSize[0],
                  -lastIconWidth / 2
                )
              : -iconSizes.reduce((acc, iconSize) => acc + iconSize[0], 0) / 2
          const coords = regionGeom.center
          if (!coords) return
          iconSizes.forEach((iconSize, idx) => {
            const aspectRatio = aspectRatios[idx]
            const geom = geoms[idx]
            const key = keys[idx]
            if (!aspectRatio || geom == null || !key) return
            data.push({
              key,
              x: `${coords[0] + offsetX}px`,
              y: `${coords[1] - iconSize[1] / 2}px`,
              width: `${iconSize[0]}px`,
              height: `${iconSize[1]}px`,
              version: '1.1',
              viewBox: `0 0 ${aspectRatio[0]} ${aspectRatio[1]}`,
              geom,
              regionId,
            })
            offsetX += iconSize[0]
          })
        }
      })
      return data
    },
    coverageIcons(): IconData[] {
      const warnings = this.warnings

      return this.coverageWarnings.reduce(
        (iconData: IconData[], warningId: string, covIndex: number) => {
          const warning = warnings?.[warningId]
          const coverageLarge = warning?.coveragesLarge[0]
          const baseReference = coverageLarge?.reference
          if (
            warning &&
            this.visibleWarnings.includes(warning.type) &&
            warning.coveragesLarge.length > 0 &&
            baseReference &&
            baseReference.length === 2
          ) {
            let reference: [number, number] = [
              baseReference[0],
              baseReference[1],
            ]
            let iterIndex = 0
            let radius: number
            let angle: number
            // Prevent too close warning symbols
            while (
              !this.validIconLocation(reference, warningId) &&
              iterIndex < this.iconMaxIter
            ) {
              angle = 0.25 * Math.PI * iterIndex
              iterIndex++
              radius = Math.ceil(iterIndex / 8) * this.iconDistStep
              reference = [
                baseReference[0] + radius * Math.cos(angle),
                baseReference[1] + radius * Math.sin(angle),
              ]
            }
            if (iterIndex >= this.iconMaxIter) {
              reference = [baseReference[0], baseReference[1]]
            }
            // instanceKey here mirrors the deterministic icon key below
            // so coverage icons also get globally unique ids.
            const icon = this.warningIcon(
              warning,
              `${warningId}-cov-${covIndex}`
            )
            const iconScale = icon.scale ? icon.scale : 1
            const width =
              (iconScale * icon.aspectRatio[0] * this.iconSize) /
              icon.aspectRatio[1]
            const height = iconScale * this.iconSize
            iconData.push({
              // Deterministic key: warningId is unique per warning, covIndex
              // disambiguates the (rare) case where the same warning yields
              // multiple coverage icons. Kept stable across renders so the
              // element is not unnecessarily recreated.
              key: `${warningId}-cov-${covIndex}`,
              x: `${reference[0] - width / 2}px`,
              y: `${reference[1] - height / 2}px`,
              width,
              height,
              version: '1.1',
              viewBox: `0 0 ${icon.aspectRatio[0]} ${icon.aspectRatio[1]}`,
              geom: icon.geom || '',
            })
          }
          return iconData
        },
        []
      )
    },
    /**
     * Highest level of the visible warnings that cover a part of a region,
     * for the regions where the coverage is large enough to be told
     */
    coverageLevels(): Record<string, number> {
      const levels: Record<string, number> = {}
      const coverageCriterionVal = this.coverageCriterion as number
      Object.values(this.warnings ?? {}).forEach((warning) => {
        if (
          !warning.effectiveDays[this.index] ||
          !this.visibleWarnings.includes(warning.type) ||
          warning.coveragesLarge.length === 0
        ) {
          return
        }
        warning.covRegions.forEach((coverage, regionId) => {
          if (
            coverage >= coverageCriterionVal &&
            (levels[regionId] ?? 0) < warning.severity
          ) {
            levels[regionId] = warning.severity
          }
        })
      })
      return levels
    },
    /**
     * Attributes that make the regions of the map buttons, by the identifier
     * of the region. They are computed here once when the regions, their
     * warnings or the language change, and not for every region each time
     * the map is drawn, as when the popup opens or moves.
     *
     * A region that is not drawn, such as a lake without warnings, has an
     * empty path: it is neither announced nor reachable with the keyboard.
     */
    regionButtons(): Record<string, Record<string, string>> {
      const buttons: Record<string, Record<string, string>> = {}
      ;[
        this.bluePaths,
        this.greenPaths,
        this.yellowPaths,
        this.orangePaths,
        this.redPaths,
      ].forEach((paths) => {
        paths.forEach((path) => {
          if (!path.d || path.dataRegion == null) return
          buttons[path.dataRegion] = {
            role: 'button',
            tabindex: '-1',
            'aria-label': this.regionLabel(path.dataRegion, path.dataSeverity),
          }
        })
      })
      return buttons
    },
    regionTitle(): string {
      return this.t(this.popupRegion.name || '')
    },
    regionSets(): Map<string, Set<string>> {
      const map = new Map<string, Set<string>>()
      const warnings = this.warnings
      const geometriesData = this.geometries as Record<
        string,
        Record<string, RegionGeometry>
      >

      if (!this.input?.land) return map

      const geomYear = geometriesData[this.geometryId]
      this.input.land
        .filter(
          (regionItem: { key: string }) =>
            (geomYear?.[regionItem.key]?.neighbours?.length ?? 0) > 0
        )
        .forEach(
          (regionItem: {
            key: string
            warnings: Array<{ type: string; identifiers: string[] }>
          }) => {
            const serialized = regionItem.warnings.reduce(
              (reduced: string, warning) => {
                if (!this.visibleWarnings.includes(warning.type)) {
                  return reduced
                }
                const warningIdentifier = warning.identifiers.find(
                  (identifier) => {
                    const warningById = warnings?.[identifier]
                    return (
                      warningById &&
                      Object.keys(warningById.regions).length >
                        warningById.covRegions.size
                    )
                  }
                )
                if (warningIdentifier == null) {
                  return reduced
                }
                const w = warnings?.[warningIdentifier]
                if (!w) return reduced
                return `${reduced}:${w.type}:${w.severity}:${w.value}:${w.direction}`
              },
              ''
            )
            if (serialized) {
              const set = map.has(serialized)
                ? map.get(serialized)!
                : new Set<string>()
              set.add(regionItem.key)
              map.set(serialized, set)
            }
          }
        )
      return map
    },
    networks(): string[][] {
      let allNetworks: Set<string>[] = []
      this.regionSets.forEach((regionSet) => {
        const networks: Set<string>[] = []
        regionSet.forEach((region) => {
          networks.push(new Set([region]))
        })
        // eslint-disable-next-line no-empty
        while (this.mergeNetworks(networks)) {}
        allNetworks = allNetworks.concat(networks)
      })
      const arrayNetworks: string[][] = []
      allNetworks.forEach((network) => {
        if (network.size > 1) {
          arrayNetworks.push(Array.from(network.keys()))
        }
      })
      return arrayNetworks
    },
    networkCenters(): [number, number][] {
      const geometriesData = this.geometries as Record<
        string,
        Record<string, RegionGeometry>
      >
      const geomYear = geometriesData[this.geometryId]

      return this.networks.map((network) => {
        const arrayNetwork = Array.from(network)
        const weightSum = arrayNetwork.reduce((sum, region) => {
          const geom = geomYear?.[region]
          return sum + (geom?.weight ?? 0)
        }, 0)
        return arrayNetwork
          .reduce(
            (sum, region) => {
              const geom = geomYear?.[region]
              if (!geom?.center) return sum
              return [
                sum[0] + geom.weight * geom.center[0],
                sum[1] + geom.weight * geom.center[1],
              ] as [number, number]
            },
            [0, 0] as [number, number]
          )
          .map((weightedSumByIndex) => weightedSumByIndex / weightSum) as [
          number,
          number,
        ]
      })
    },
    networkReps(): string[] {
      const geometriesData = this.geometries as Record<
        string,
        Record<string, RegionGeometry>
      >
      const geomYear = geometriesData[this.geometryId]

      return this.networks
        .map((network, networkIndex) => {
          const distances = network.map((region) => {
            const geom = geomYear?.[region]
            if (!geom?.center) return Infinity
            const networkCenter = this.networkCenters[networkIndex]
            if (!networkCenter) return Infinity
            return (
              ((geom.center[0] - networkCenter[0]) ** 2 +
                (geom.center[1] - networkCenter[1]) ** 2) /
              geom.weight
            )
          })
          return network[this.indexOfSmallest(distances)]
        })
        .filter((rep): rep is string => rep !== undefined)
    },
    mergedRegions(): Set<string> {
      const merged = new Set<string>()
      this.networks.forEach((network, index) => {
        network.forEach((region) => {
          if (region !== this.networkReps[index]) {
            merged.add(region)
          }
        })
      })
      return merged
    },
  },
  watch: {
    showTooltip(shown: boolean): void {
      // A popup opened with a mouse does not take the focus into the map,
      // so its Escape is heard from the whole page
      if (shown) {
        document.addEventListener('keydown', this.onDocumentKeydown)
        return
      }
      document.removeEventListener('keydown', this.onDocumentKeydown)
      const regionId = this.popupOpener
      this.popupOpener = null
      const closer = this.$refs.popupCloser as HTMLButtonElement | undefined
      if (regionId == null || !closer || document.activeElement !== closer) {
        return
      }
      // The focus returns from the popup to its region. New warnings or a
      // choice in the legend close the popup too, and then the region may
      // be drawn as a new element or not at all, so the region is looked up
      // after the map is drawn again. The map itself is the fallback.
      this.$nextTick(() => {
        const active = document.activeElement
        if (active != null && active !== document.body) return
        const region = this.findRegion(regionId)
        if (!region) {
          // The region gets the focus when it is drawn again
          this.focusedRegion = regionId
        }
        ;(region ?? (this.$el as HTMLElement)).focus({ preventScroll: true })
      })
    },
    scale(): void {
      if (this.panzoom != null) {
        if (this.scale === 1) {
          this.panzoom.setOptions({
            touchAction: '',
          })
          this.panzoom.reset({
            animate: false,
          })
        } else {
          this.panzoom.setOptions({
            touchAction: 'none',
          })
        }
      }
    },
    input(): void {
      this.coverageRegions = {}
      this.coverageWarnings = []
    },
    warnings(): void {
      this.showTooltip = false
    },
    visibleWarnings(): void {
      this.showTooltip = false
    },
    windowWidth(): void {
      this.showTooltip = false
      const zoomButton = this.$refs.zoomButton as HTMLButtonElement | undefined
      if (zoomButton?.clientHeight === 0 && this.scale > 1) {
        this.scale = 1
      }
    },
  },
  mounted() {
    if (isClientSide()) {
      const finlandLarge = this.$el.querySelector(
        'svg#finland-large'
      ) as SVGSVGElement | null
      if (finlandLarge && this.isAttached(finlandLarge)) {
        this.panzoom = Panzoom(finlandLarge, {
          disableZoom: true,
          panOnlyWhenZoomed: true,
          animate: false,
          origin: '50% 50%',
          minScale: 1,
          maxScale: 3,
          touchAction: '',
        })
        finlandLarge.addEventListener('panzoomzoom', () => {
          this.scale = this.panzoom!.getScale()
          this.showTooltip = false
        })
        finlandLarge.addEventListener('panzoompan', (event) => {
          // Skip programmatical pan
          if (!this.actionStarted) {
            return
          }
          const eventDetail = (event as CustomEvent).detail as PanCoords | null
          if (eventDetail == null) {
            return
          }
          let panned = false
          ;(['x', 'y'] as const).forEach((axis) => {
            if (eventDetail[axis] !== this.pan[axis]) {
              this.pan[axis] = eventDetail[axis]
              panned = true
            }
          })
          if (panned) {
            this.showTooltip = false
            this.dragging = true
          }
        })
        finlandLarge.addEventListener('panzoomstart', () => {
          this.actionStarted = true
        })
        finlandLarge.addEventListener('panzoomend', () => {
          this.actionStarted = false
          this.dragging = false
          this.limitPan()
        })
      }
      if (this.warnings != null) {
        this.$emit('loaded', true)
      }
    }
  },
  beforeUpdate() {
    // The regions are not drawn while new warnings load, and a region whose
    // warning level changes is drawn as a new element in another group.
    // Either removes the focused region, and the focus would be lost.
    const root = this.$el as HTMLElement
    const active = document.activeElement
    if (
      active instanceof SVGElement &&
      active.classList.contains('region-path') &&
      root.contains(active)
    ) {
      this.focusedRegion = active.getAttribute('data-region')
    } else if (active !== root) {
      this.focusedRegion = null
    }
  },
  updated() {
    if (this.warnings != null) {
      this.$emit('loaded', true)
    }
    this.restoreRegionFocus()
  },
  beforeUnmount() {
    document.removeEventListener('keydown', this.onDocumentKeydown)
  },
  methods: {
    regionClicked(event: MouseEvent): void {
      const target = event.target as SVGPathElement
      // A screen reader activates a region with a click that has no click
      // count and no position. It is handled as the Enter key.
      if (event.detail === 0) {
        this.openRegionPopup(target)
      } else {
        this.openRegionPopup(target, event.clientX, event.clientY)
      }
    },
    /**
     * Warnings of a region that are shown in its popup
     */
    regionPopupWarnings(regionId: string): PopupWarning[] {
      const geometriesData = this.geometries as Record<
        string,
        Record<string, RegionGeometry>
      >
      const coverageCriterionVal = this.coverageCriterion as number
      const regionType = geometriesData[this.geometryId]?.[regionId]?.type as
        'land' | 'sea' | undefined
      const region =
        regionType == null
          ? undefined
          : this.input?.[regionType]?.find(
              (regionWarning: { key: string }) => regionWarning.key === regionId
            )
      const popupWarningsData: PopupWarning[] = []
      if (region != null) {
        region.warnings
          .filter(
            (warning: { type: string; coverage: number }) =>
              this.visibleWarnings.includes(warning.type) &&
              warning.coverage >= coverageCriterionVal
          )
          .forEach((warningByType: { type: string; identifiers: string[] }) => {
            warningByType.identifiers.forEach((identifier) => {
              const warning = this.warnings?.[identifier]
              if (warning) {
                popupWarningsData.push({
                  id: identifier,
                  type: warningByType.type,
                  severity: warning.severity,
                  direction: warning.direction,
                  text: warning.text != null ? warning.text : '',
                  interval: warning.validInterval,
                  intervalAriaLabel: warning.validIntervalAriaLabel,
                })
              }
            })
          })
      }
      return popupWarningsData
    },
    /**
     * Warning level of a region as its popup and its accessible name tell
     * it. The level of the region in the map is raised by a warning that
     * covers only a part of the region, when the region has warnings to show.
     */
    regionLevel(
      regionId: string,
      severity: number,
      hasWarnings: boolean
    ): number {
      if (!hasWarnings) return severity
      return Math.max(severity, this.coverageLevels[regionId] ?? 0)
    },
    /**
     * Accessible name of a region of the map
     */
    regionLabel(regionId?: string, severity?: number | string): string {
      const geometriesData = this.geometries as Record<
        string,
        Record<string, RegionGeometry>
      >
      const name = this.t(
        geometriesData[this.geometryId]?.[regionId ?? '']?.name
      )
      const level =
        regionId == null
          ? 0
          : this.regionLevel(
              regionId,
              Number(severity),
              this.regionPopupWarnings(regionId).length > 0
            )
      const levelText =
        level > 0 ? this.t(`warningLevel${level}`) : this.t('popupNoWarnings')
      return `${name}: ${levelText}`
    },
    /**
     * Attributes that make a region of the map a button, or nothing for a
     * region that is not drawn
     */
    regionButton(path: PathData): Record<string, string> | undefined {
      return this.regionButtons[path.dataRegion ?? '']
    },
    /**
     * Returns the focus to the region that had it before the map was drawn
     * again. While the region is not drawn, the focus is kept in the map.
     */
    restoreRegionFocus(): void {
      const regionId = this.focusedRegion
      if (regionId == null) return
      const root = this.$el as HTMLElement
      const active = document.activeElement
      if (active != null && active !== document.body && active !== root) {
        // The region is still focused, or the focus has moved elsewhere
        this.focusedRegion = null
        return
      }
      const region = this.findRegion(regionId)
      if (region) {
        this.focusedRegion = null
        region.focus({ preventScroll: true })
      } else if (active !== root) {
        root.focus({ preventScroll: true })
      }
    },
    /**
     * The drawn region that can be reached with the keyboard
     */
    findRegion(regionId: string): SVGPathElement | undefined {
      return (
        Array.from(
          (this.$el as HTMLElement).querySelectorAll(
            'path.region-path[role="button"]'
          )
        ) as SVGPathElement[]
      ).find((path) => path.getAttribute('data-region') === regionId)
    },
    /**
     * Keeps a mouse press from moving the focus to the map or to a region.
     * The arrow keys and Space belong to the map while the focus is in it,
     * and a click of a region must not take them from the scrolling of the
     * page. The buttons and the popup of the map take the focus as usual.
     */
    onMapMousedown(event: MouseEvent): void {
      const target = event.target as Element | null
      if (!target?.closest('button, #fmi-warnings-region-tooltip')) {
        event.preventDefault()
      }
    },
    /**
     * Closes the popup with Escape when the focus is outside the map. Inside
     * the map the key is handled by onMapKeydown.
     */
    onDocumentKeydown(event: KeyboardEvent): void {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const target = event.target as Node | null
      if (target != null && (this.$el as HTMLElement).contains(target)) return
      this.showTooltip = false
      event.preventDefault()
    },
    /**
     * Keyboard use of the map: the up and down arrows move between the
     * regions, Enter and Space open the warnings of the focused region,
     * and Escape closes them
     */
    onMapKeydown(event: KeyboardEvent): void {
      // The key combinations belong to the browser, as Alt and the left
      // arrow for the previous page
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'Escape') {
        if (this.showTooltip) {
          this.showTooltip = false
          event.preventDefault()
        }
        return
      }
      const target = event.target as HTMLElement | SVGElement
      const isMap = target === this.$el
      const isRegion =
        target instanceof SVGElement &&
        target.classList.contains('region-path') &&
        target.getAttribute('role') === 'button'
      if (!isMap && !isRegion) return
      const order = this.regionOrder
      const place = (path: SVGPathElement): number =>
        order.get(path.getAttribute('data-region') ?? '') ?? order.size
      const regions = (
        Array.from(
          this.$el.querySelectorAll('path.region-path[role="button"]')
        ) as SVGPathElement[]
      ).sort((a, b) => place(a) - place(b))
      if (regions.length === 0) return
      const current = isRegion ? regions.indexOf(target as SVGPathElement) : -1
      switch (event.key) {
        case 'ArrowDown':
        case 'ArrowRight':
          this.focusRegion(regions[(current + 1) % regions.length])
          event.preventDefault()
          break
        case 'ArrowUp':
        case 'ArrowLeft':
          // From the map itself the previous region is the last one
          this.focusRegion(
            regions[
              current < 0
                ? regions.length - 1
                : (current - 1 + regions.length) % regions.length
            ]
          )
          event.preventDefault()
          break
        case 'Enter':
        case ' ':
          if (isRegion) {
            this.openRegionPopup(target as SVGPathElement)
            event.preventDefault()
          }
          break
      }
    },
    /**
     * Moves the focus to a region. The map is clipped by its container when
     * it is zoomed, and the browser would scroll the container to show a
     * focused region that is outside it. That would move the map out of sync
     * with its zoom and pan, so the scrolling is prevented and the map is
     * panned instead.
     */
    focusRegion(region: SVGPathElement | undefined): void {
      if (!region) return
      region.focus({ preventScroll: true })
      const dayMapLarge = this.$refs.dayMapLarge as HTMLDivElement | undefined
      if (dayMapLarge) {
        dayMapLarge.scrollLeft = 0
        dayMapLarge.scrollTop = 0
      }
      this.panRegionIntoView(region)
    },
    /**
     * Pans a zoomed map so that a region that is not entirely visible comes
     * to the middle of the visible part of the map, as far as the limits of
     * panning allow. Returns how much the map moves on the screen: Panzoom
     * moves it only in the next animation frame, so the place of the region
     * measured before that is the old one.
     */
    panRegionIntoView(region: SVGPathElement): PanCoords {
      const dayMapLarge = this.$refs.dayMapLarge as HTMLDivElement | undefined
      if (!this.panzoom || !dayMapLarge || this.scale <= 1) {
        return { x: 0, y: 0 }
      }
      const view = dayMapLarge.getBoundingClientRect()
      const rect = region.getBoundingClientRect()
      if (
        rect.left >= view.left &&
        rect.right <= view.right &&
        rect.top >= view.top &&
        rect.bottom <= view.bottom
      ) {
        return { x: 0, y: 0 }
      }
      // Panzoom translates the map before scaling it, so a move on the
      // screen is the pan multiplied by the scale
      const dx = view.left + view.width / 2 - (rect.left + rect.width / 2)
      const dy = view.top + view.height / 2 - (rect.top + rect.height / 2)
      this.showTooltip = false
      const before = this.panzoom.getPan()
      this.panzoom.pan(dx / this.scale, dy / this.scale, { relative: true })
      this.limitPan()
      const after = this.panzoom.getPan()
      return {
        x: (after.x - before.x) * this.scale,
        y: (after.y - before.y) * this.scale,
      }
    },
    /**
     * Shows the warnings of a region in a popup. The popup is positioned at
     * the given viewport coordinates, or at the center of the region when
     * opened with the keyboard, and then the focus moves into the popup.
     */
    openRegionPopup(
      target: SVGPathElement,
      clientX?: number,
      clientY?: number
    ): void {
      const regionId = target.getAttribute('data-region')
      if (!regionId) return
      const dayMapLarge = this.$refs.dayMapLarge as HTMLDivElement | undefined
      const fromKeyboard = clientX == null || clientY == null
      if (fromKeyboard) {
        // The popup and its close button, which gets the focus, have to be
        // in the visible part of a zoomed map
        const moved = this.panRegionIntoView(target)
        const rect = target.getBoundingClientRect()
        const view = dayMapLarge?.getBoundingClientRect()
        clientX = rect.x + rect.width / 2 + moved.x
        clientY = rect.y + rect.height / 2 + moved.y
        if (view) {
          clientX = Math.min(Math.max(clientX, view.left), view.right)
          clientY = Math.min(Math.max(clientY, view.top), view.bottom)
        }
      }

      const geometriesData = this.geometries as Record<
        string,
        Record<string, RegionGeometry>
      >
      const regionGeom = geometriesData[this.geometryId]?.[regionId]
      if (!regionGeom) return
      this.popupRegion = regionGeom
      let popupWarningsData = this.regionPopupWarnings(regionId)
      const severity = this.regionLevel(
        regionId,
        Number(target.getAttribute('data-severity')),
        popupWarningsData.length > 0
      )
      if (popupWarningsData.length === 0) {
        popupWarningsData = [
          {
            id: 'no-warnings',
            type: '',
            severity: 0,
            direction: 0,
            text: '',
            interval: this.t('popupNoWarnings'),
          },
        ]
      }
      this.popupLevel = `level-${severity}`
      this.popupWarnings = popupWarningsData
      const mapRect = dayMapLarge?.getBoundingClientRect()
      if (mapRect && clientX != null && clientY != null) {
        this.tooltipX = clientX - mapRect.x
        this.tooltipY = clientY - mapRect.y
        this.popupOpener = regionId
        this.showTooltip = true
        if (fromKeyboard) {
          this.$nextTick(() => {
            ;(this.$refs.popupCloser as HTMLButtonElement | undefined)?.focus()
          })
        }
      }
    },
    validIconLocation(coord: [number, number], warningId: string): boolean {
      const warnings = this.warnings
      const warning = warnings?.[warningId]
      if (!warning) return true

      const geometriesData = this.geometries as Record<
        string,
        Record<string, RegionGeometry>
      >

      const activeIconRegions: Record<string, boolean> = {}
      this.icons.forEach((icon) => {
        if (icon.regionId) {
          activeIconRegions[icon.regionId] = true
        }
      })
      const geomYear = geometriesData[this.geometryId]
      return ![...warning.covRegions.keys()].some((covRegion) => {
        if (!activeIconRegions[covRegion]) {
          return false
        }
        const center = geomYear?.[covRegion]?.center
        if (!center) return false
        return (
          (center[0] - coord[0]) ** 2 + (center[1] - coord[1]) ** 2 <
          this.minIconDistSqr
        )
      })
    },
    mergeNetworks(networks: Set<string>[]): boolean {
      const geometriesData = this.geometries as Record<
        string,
        Record<string, RegionGeometry>
      >
      const geomYear = geometriesData[this.geometryId]

      return networks.some((network1, index1) => {
        const neighbours = Array.from(network1.keys()).reduce(
          (reduced: Set<string>, region: string) => {
            const regionGeom = geomYear?.[region]
            regionGeom?.neighbours?.forEach((neighbour: string) => {
              reduced.add(neighbour)
            })
            return reduced
          },
          new Set<string>()
        )
        return networks.some((network2, index2) => {
          if (index2 <= index1) {
            return false
          }
          const ngbrIndex = Array.from(neighbours.keys()).findIndex(
            (neighbour) => network2.has(neighbour)
          )
          if (ngbrIndex >= 0) {
            const targetNetwork = networks[index1]
            if (targetNetwork) {
              network2.forEach(targetNetwork.add, targetNetwork)
            }
            networks.splice(index2, 1)
            return true
          }
          return false
        })
      })
    },
    indexOfSmallest(array: number[]): number {
      let lowest = 0
      for (let i = 1; i < array.length; i++) {
        const current = array[i]
        const lowestVal = array[lowest]
        if (
          current !== undefined &&
          lowestVal !== undefined &&
          current < lowestVal
        ) {
          lowest = i
        }
      }
      return lowest
    },
    zoomIn(): void {
      if (this.panzoom != null) {
        this.panzoom.zoom(this.panzoom.getScale() + 1, {
          force: true,
        })
      }
    },
    zoomOut(): void {
      if (this.panzoom != null) {
        this.panzoom.zoom(this.panzoom.getScale() - 1, {
          force: true,
        })
      }
    },
    closeTooltip(event: Event): void {
      event.preventDefault()
      // A mouse click focuses the close button too, but the focus must not
      // move to the region and take the arrow keys from the scrolling of the
      // page. A click from the keyboard or a screen reader has no click count.
      if ((event as MouseEvent).detail > 0) {
        this.popupOpener = null
      }
      this.showTooltip = false
    },
    moveWest(event: KeyboardEvent): void {
      event.preventDefault()
      this.panzoom?.pan(this.moveStep, 0, {
        relative: true,
      })
      this.limitPan()
    },
    moveEast(event: KeyboardEvent): void {
      event.preventDefault()
      this.panzoom?.pan(-this.moveStep, 0, {
        relative: true,
      })
      this.limitPan()
    },
    moveNorth(event: KeyboardEvent): void {
      event.preventDefault()
      this.panzoom?.pan(0, this.moveStep, {
        relative: true,
      })
      this.limitPan()
    },
    moveSouth(event: KeyboardEvent): void {
      event.preventDefault()
      this.panzoom?.pan(0, -this.moveStep, {
        relative: true,
      })
      this.limitPan()
    },
    limitPan(): void {
      if (!this.panzoom) return

      const pan = this.panzoom.getPan()
      const panLimitsVal = this.panLimits as { x: number; y: number }
      let panChanged = false
      ;(['x', 'y'] as const).forEach((coord) => {
        if (pan[coord] > panLimitsVal[coord]) {
          pan[coord] = panLimitsVal[coord]
          panChanged = true
        } else if (pan[coord] < -panLimitsVal[coord]) {
          pan[coord] = -panLimitsVal[coord]
          panChanged = true
        }
      })
      if (panChanged) {
        this.panzoom.pan(pan.x, pan.y)
      }
    },
    isAttached(node: Node | null): boolean {
      let currentNode: Node | null = node
      while (currentNode != null && currentNode.parentNode != null) {
        if (currentNode.parentNode === document) {
          return true
        }
        currentNode =
          currentNode.parentNode instanceof ShadowRoot
            ? currentNode.parentNode.host
            : currentNode.parentNode
      }
      return false
    },
  },
})
</script>

<style lang="scss">
@import '../scss/backgrounds.scss';
@import '../scss/constants.scss';
@import '../scss/warningImages.scss';

div.map-large {
  display: inline-block;
  width: $map-large-width;
  height: 100%;
  max-height: $map-large-height;
  background-color: transparent;

  div.spinner-container {
    height: 0;
  }

  &.light-theme div.day-map-large button#fmi-warnings-move:focus {
    background-color: $light-button-focus-color;
  }

  &.dark-theme div.day-map-large button#fmi-warnings-move:focus {
    background-color: $dark-button-focus-color;
  }

  &.light-gray-theme div.day-map-large button#fmi-warnings-move:focus {
    background-color: $light-gray-button-focus-color;
  }

  &.dark-gray-theme div.day-map-large button#fmi-warnings-move:focus {
    background-color: $dark-gray-button-focus-color;
  }
}

div.day-map-large {
  height: 100%;
}

button.fmi-warnings-map-tool {
  position: absolute;
  z-index: 3;
  right: 10px;
  height: 35px;
  width: 35px;
  background-repeat: no-repeat;
  background-position: center;
  cursor: pointer;
  border: none;
  padding: 0;
}

div.map-large div.day-map-large button {
  &#fmi-warnings-zoom-in {
    top: 10px;
    border-radius: 2px 2px 0 0;

    &:disabled {
      border-color: $variant-gray;
      cursor: default;
    }
  }

  &#fmi-warnings-zoom-out {
    top: 46px;
    border-radius: 0 0 2px 2px;

    &:disabled {
      border-color: $variant-gray;
      cursor: default;
    }
  }

  &#fmi-warnings-move {
    top: 90px;
    border: none;
    background-color: transparent;
    pointer-events: none;

    &:focus {
      border-radius: 2px;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' fill='%23ffffff' viewBox='0 0 16 16'%3E%3Cpath fill-rule='evenodd' d='M7.646.146a.5.5 0 0 1 .708 0l2 2a.5.5 0 0 1-.708.708L8.5 1.707V5.5a.5.5 0 0 1-1 0V1.707L6.354 2.854a.5.5 0 1 1-.708-.708l2-2zM8 10a.5.5 0 0 1 .5.5v3.793l1.146-1.147a.5.5 0 0 1 .708.708l-2 2a.5.5 0 0 1-.708 0l-2-2a.5.5 0 0 1 .708-.708L7.5 14.293V10.5A.5.5 0 0 1 8 10zM.146 8.354a.5.5 0 0 1 0-.708l2-2a.5.5 0 1 1 .708.708L1.707 7.5H5.5a.5.5 0 0 1 0 1H1.707l1.147 1.146a.5.5 0 0 1-.708.708l-2-2zM10 8a.5.5 0 0 1 .5-.5h3.793l-1.147-1.146a.5.5 0 0 1 .708-.708l2 2a.5.5 0 0 1 0 .708l-2 2a.5.5 0 0 1-.708-.708L14.293 8.5H10.5A.5.5 0 0 1 10 8z'/%3E%3C/svg%3E");

      &.hidden {
        display: none;
      }
    }
  }
}

div.map-large div.day-map-large button:disabled {
  opacity: 1;
}

div.map-large.light-theme div.day-map-large button {
  &#fmi-warnings-zoom-in {
    background-image: url(data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiIHN0YW5kYWxvbmU9Im5vIj8+Cjxzdmcgd2lkdGg9IjM0cHgiIGhlaWdodD0iMzRweCIgdmlld0JveD0iMCAwIDM0IDM0IiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPnBsdXMtc3ltYm9sPC90aXRsZT4KICAgIDxkZWZzPjwvZGVmcz4KICAgIDxnIGlkPSJpY29ucyIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiIGZpbGw9Im5vbmUiIGZpbGwtcnVsZT0iZXZlbm9kZCI+CiAgICAgICAgPGcgaWQ9IlN5bWJvbHMiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC04MzcuMDAwMDAwLCAtNzI0LjAwMDAwMCkiPgogICAgICAgICAgICA8ZyBpZD0icGx1cy1zeW1ib2wiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDgzNy4wMDAwMDAsIDcyNC4wMDAwMDApIj4KICAgICAgICAgICAgICAgIDxyZWN0IGlkPSJmaWxsLTMiIGZpbGw9IiMzQTY2RTMiIHg9IjAiIHk9IjAiIHdpZHRoPSIzNCIgaGVpZ2h0PSIzNCI+PC9yZWN0PgogICAgICAgICAgICAgICAgPHBhdGggZD0iTTE3LDI0IEwxNywxMCIgaWQ9ImZpbGwtMiIgc3Ryb2tlPSIjRkZGRkZGIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PC9wYXRoPgogICAgICAgICAgICAgICAgPHBhdGggZD0iTTEwLDE3IEwyNCwxNyIgaWQ9ImZpbGwtMSIgc3Ryb2tlPSIjRkZGRkZGIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PC9wYXRoPgogICAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgPC9nPgo8L3N2Zz4=);
    &:disabled {
      background-image: $disabled-zoom-in;
    }
  }
  &#fmi-warnings-zoom-out {
    background-image: url(data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiIHN0YW5kYWxvbmU9Im5vIj8+Cjxzdmcgd2lkdGg9IjM0cHgiIGhlaWdodD0iMzRweCIgdmlld0JveD0iMCAwIDM0IDM0IiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPm1pbnVzLXN5bWJvbDwvdGl0bGU+CiAgICA8ZGVmcz48L2RlZnM+CiAgICA8ZyBpZD0iaWNvbnMiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIiBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPgogICAgICAgIDxnIGlkPSJTeW1ib2xzIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtODgxLjAwMDAwMCwgLTcyNC4wMDAwMDApIj4KICAgICAgICAgICAgPGcgaWQ9Im1pbnVzLXN5bWJvbCIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoODgxLjAwMDAwMCwgNzI0LjAwMDAwMCkiPgogICAgICAgICAgICAgICAgPHJlY3QgaWQ9ImZpbGwtMiIgZmlsbD0iIzNBNjZFMyIgeD0iMCIgeT0iMCIgd2lkdGg9IjM0IiBoZWlnaHQ9IjM0Ij48L3JlY3Q+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNMTAsMTcgTDI0LDE3IiBpZD0iZmlsbC0xIiBzdHJva2U9IiNGRkZGRkYiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48L3BhdGg+CiAgICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICA8L2c+Cjwvc3ZnPg==);
    &:disabled {
      background-image: $disabled-zoom-out;
    }
  }
}

div.map-large.dark-theme div.day-map-large button {
  &#fmi-warnings-zoom-in {
    background-image: url(data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzQiIGhlaWdodD0iMzQiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGcgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIj48cGF0aCBmaWxsPSIjNDM0NzUyIiBkPSJNMCAwaDM0djM0SDB6Ii8+PHBhdGggZD0iTTE3IDI0VjEwTTEwIDE3aDE0IiBzdHJva2U9IiNGRkYiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjwvc3ZnPg==);
    &:disabled {
      background-image: $disabled-zoom-in;
    }
  }
  &#fmi-warnings-zoom-out {
    background-image: url(data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzQiIGhlaWdodD0iMzQiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGcgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIj48cGF0aCBmaWxsPSIjNDM0NzUyIiBkPSJNMCAwaDM0djM0SDB6Ii8+PHBhdGggZD0iTTEwIDE3aDE0IiBzdHJva2U9IiNGRkYiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjwvc3ZnPg==);
    &:disabled {
      background-image: $disabled-zoom-out;
    }
  }
}

div.map-large.light-gray-theme div.day-map-large button {
  &#fmi-warnings-zoom-in {
    background-image: url(data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiIHN0YW5kYWxvbmU9Im5vIj8+Cjxzdmcgd2lkdGg9IjM0cHgiIGhlaWdodD0iMzRweCIgdmlld0JveD0iMCAwIDM0IDM0IiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPnBsdXMtc3ltYm9sPC90aXRsZT4KICAgIDxkZWZzPjwvZGVmcz4KICAgIDxnIGlkPSJpY29ucyIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiIGZpbGw9Im5vbmUiIGZpbGwtcnVsZT0iZXZlbm9kZCI+CiAgICAgICAgPGcgaWQ9IlN5bWJvbHMiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC04MzcuMDAwMDAwLCAtNzI0LjAwMDAwMCkiPgogICAgICAgICAgICA8ZyBpZD0icGx1cy1zeW1ib2wiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDgzNy4wMDAwMDAsIDcyNC4wMDAwMDApIj4KICAgICAgICAgICAgICAgIDxyZWN0IGlkPSJmaWxsLTMiIGZpbGw9IiM0MzQ3NTIiIHg9IjAiIHk9IjAiIHdpZHRoPSIzNCIgaGVpZ2h0PSIzNCI+PC9yZWN0PgogICAgICAgICAgICAgICAgPHBhdGggZD0iTTE3LDI0IEwxNywxMCIgaWQ9ImZpbGwtMiIgc3Ryb2tlPSIjRkZGRkZGIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PC9wYXRoPgogICAgICAgICAgICAgICAgPHBhdGggZD0iTTEwLDE3IEwyNCwxNyIgaWQ9ImZpbGwtMSIgc3Ryb2tlPSIjRkZGRkZGIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PC9wYXRoPgogICAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgPC9nPgo8L3N2Zz4=);
    &:disabled {
      background-image: $disabled-zoom-in;
    }
  }
  &#fmi-warnings-zoom-out {
    background-image: url(data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiIHN0YW5kYWxvbmU9Im5vIj8+Cjxzdmcgd2lkdGg9IjM0cHgiIGhlaWdodD0iMzRweCIgdmlld0JveD0iMCAwIDM0IDM0IiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPm1pbnVzLXN5bWJvbDwvdGl0bGU+CiAgICA8ZGVmcz48L2RlZnM+CiAgICA8ZyBpZD0iaWNvbnMiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIiBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPgogICAgICAgIDxnIGlkPSJTeW1ib2xzIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtODgxLjAwMDAwMCwgLTcyNC4wMDAwMDApIj4KICAgICAgICAgICAgPGcgaWQ9Im1pbnVzLXN5bWJvbCIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoODgxLjAwMDAwMCwgNzI0LjAwMDAwMCkiPgogICAgICAgICAgICAgICAgPHJlY3QgaWQ9ImZpbGwtMiIgZmlsbD0iIzQzNDc1MiIgeD0iMCIgeT0iMCIgd2lkdGg9IjM0IiBoZWlnaHQ9IjM0Ij48L3JlY3Q+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNMTAsMTcgTDI0LDE3IiBpZD0iZmlsbC0xIiBzdHJva2U9IiNGRkZGRkYiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48L3BhdGg+CiAgICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICA8L2c+Cjwvc3ZnPg==);
    &:disabled {
      background-image: $disabled-zoom-out;
    }
  }
}

div.map-large.dark-gray-theme div.day-map-large button {
  &#fmi-warnings-zoom-in {
    background-image: url(data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiIHN0YW5kYWxvbmU9Im5vIj8+Cjxzdmcgd2lkdGg9IjM0cHgiIGhlaWdodD0iMzRweCIgdmlld0JveD0iMCAwIDM0IDM0IiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPnBsdXMtc3ltYm9sPC90aXRsZT4KICAgIDxkZWZzPjwvZGVmcz4KICAgIDxnIGlkPSJpY29ucyIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiIGZpbGw9Im5vbmUiIGZpbGwtcnVsZT0iZXZlbm9kZCI+CiAgICAgICAgPGcgaWQ9IlN5bWJvbHMiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC04MzcuMDAwMDAwLCAtNzI0LjAwMDAwMCkiPgogICAgICAgICAgICA8ZyBpZD0icGx1cy1zeW1ib2wiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDgzNy4wMDAwMDAsIDcyNC4wMDAwMDApIj4KICAgICAgICAgICAgICAgIDxyZWN0IGlkPSJmaWxsLTMiIGZpbGw9IiM0MzQ3NTIiIHg9IjAiIHk9IjAiIHdpZHRoPSIzNCIgaGVpZ2h0PSIzNCI+PC9yZWN0PgogICAgICAgICAgICAgICAgPHBhdGggZD0iTTE3LDI0IEwxNywxMCIgaWQ9ImZpbGwtMiIgc3Ryb2tlPSIjRkZGRkZGIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PC9wYXRoPgogICAgICAgICAgICAgICAgPHBhdGggZD0iTTEwLDE3IEwyNCwxNyIgaWQ9ImZpbGwtMSIgc3Ryb2tlPSIjRkZGRkZGIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PC9wYXRoPgogICAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgPC9nPgo8L3N2Zz4=);
    &:disabled {
      background-image: $disabled-zoom-in;
    }
  }
  &#fmi-warnings-zoom-out {
    background-image: url(data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiIHN0YW5kYWxvbmU9Im5vIj8+Cjxzdmcgd2lkdGg9IjM0cHgiIGhlaWdodD0iMzRweCIgdmlld0JveD0iMCAwIDM0IDM0IiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPm1pbnVzLXN5bWJvbDwvdGl0bGU+CiAgICA8ZGVmcz48L2RlZnM+CiAgICA8ZyBpZD0iaWNvbnMiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIiBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPgogICAgICAgIDxnIGlkPSJTeW1ib2xzIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtODgxLjAwMDAwMCwgLTcyNC4wMDAwMDApIj4KICAgICAgICAgICAgPGcgaWQ9Im1pbnVzLXN5bWJvbCIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoODgxLjAwMDAwMCwgNzI0LjAwMDAwMCkiPgogICAgICAgICAgICAgICAgPHJlY3QgaWQ9ImZpbGwtMiIgZmlsbD0iIzQzNDc1MiIgeD0iMCIgeT0iMCIgd2lkdGg9IjM0IiBoZWlnaHQ9IjM0Ij48L3JlY3Q+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNMTAsMTcgTDI0LDE3IiBpZD0iZmlsbC0xIiBzdHJva2U9IiNGRkZGRkYiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48L3BhdGg+CiAgICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICA8L2c+Cjwvc3ZnPg==);
    &:disabled {
      background-image: $disabled-zoom-out;
    }
  }
}

div.day-map-large
  div#fmi-warnings-region-tooltip-reference
  > div#fmi-warnings-region-tooltip.tooltip.b-tooltip {
  opacity: 1;
}

svg#finland-large path.region-path {
  outline: none;

  &:focus-visible {
    outline: 2px solid #0d6efd;
    outline-offset: 2px;
  }
}

#fmi-warnings-region-tooltip-reference {
  position: absolute;
  width: 1px;
  height: 1px;
  background-color: transparent;
  pointer-events: none;
  z-index: 8;
}

.fmi-warnings-popup {
  position: absolute;
  padding: 0;
  border-radius: 1px;
  bottom: 12px;
  left: -50px;
  min-width: $popup-width;
  z-index: 2;
  cursor: default;
  pointer-events: auto;
}

.light-theme .fmi-warnings-popup {
  background-color: $light-popup-background-color;
  box-shadow: 0 0 0 1px $light-gray;
}

.dark-theme .fmi-warnings-popup {
  background-color: $dark-popup-background-color;
  box-shadow: 0 0 0 1px $dark-gray;
}

.light-gray-theme .fmi-warnings-popup {
  background-color: $light-popup-background-color;
  box-shadow: 0 0 0 1px $light-gray;
}

.dark-gray-theme .fmi-warnings-popup {
  background-color: $dark-popup-background-color;
  box-shadow: 0 0 0 1px $dark-gray;
}

.tooltip.bs-tooltip-top {
  .arrow,
  .arrow::before {
    content: ' ';
    height: 0;
    width: 0;
    position: absolute;
    pointer-events: none;
  }

  .arrow {
    padding: 0;
    border-radius: 1px;
    border: 11px solid transparent;
    left: 60px;
    margin-left: -11px;
    top: -11px;
    z-index: 3;
  }

  .arrow::before {
    border: 10px solid transparent;
    left: -10px;
    top: -11px;
    z-index: 2;
  }

  &.light-theme {
    .arrow {
      border-top-color: $light-popup-border-color;
    }

    .arrow::before {
      border-top-color: $light-popup-background-color;
    }
  }

  &.dark-theme {
    .arrow {
      border-top-color: $dark-popup-border-color;
    }

    .arrow::before {
      border-top-color: $dark-popup-background-color;
    }
  }

  &.light-gray-theme {
    .arrow {
      border-top-color: $light-gray-popup-border-color;
    }

    .arrow::before {
      border-top-color: $light-gray-popup-background-color;
    }
  }

  &.dark-gray-theme {
    .arrow {
      border-top-color: $dark-gray-popup-border-color;
    }

    .arrow::before {
      border-top-color: $dark-gray-popup-background-color;
    }
  }
}

@media (forced-colors: active) {
  .arrow {
    forced-color-adjust: none;
  }
}

button.fmi-warnings-popup-closer {
  cursor: pointer;
  border: none;
  position: absolute;
  top: 0;
  right: 0;
  height: 35px;
  width: 35px;
  background: url($ui-image-path + 'close' + $image-extension) no-repeat center;

  &#day-map-large-base-popup-closer {
    border-bottom: 0 none transparent;
    z-index: 1;
    pointer-events: auto;
  }
}

.region-popup {
  width: 100%;
  cursor: default;
}

.light-theme .region-popup {
  background-color: $light-popup-background-color;
}

.dark-theme .region-popup {
  background-color: $dark-popup-background-color;
}

.light-gray-theme .region-popup {
  background-color: $light-gray-popup-background-color;
}

.dark-gray-theme .region-popup {
  background-color: $dark-gray-popup-background-color;
}

div.region-popup-header {
  display: flex;
  align-items: center;
  width: 100%;
  height: 35px;
  line-height: 35px;
  padding-left: 15px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

span.region-popup-header-text {
  display: table-cell;
  vertical-align: middle;
  margin-right: 45px;
  margin-top: 3px;
}

.light-theme span.region-popup-header-text {
  color: $black;
}

.dark-theme span.region-popup-header-text {
  color: $black;
}

// Black text on the red of the map would have a contrast of 4.3:1 only, so
// the header is white on the slightly darker red of the shadows (4.6:1)
.light-theme div.region-popup-header.level-4,
.dark-theme div.region-popup-header.level-4 {
  background-color: $light-red-shadow;

  > span.region-popup-header-text {
    color: $white;
  }
}

.light-gray-theme div.region-popup-header {
  &.level-0 > span.region-popup-header-text {
    color: $black;
  }
  &.level-1 > span.region-popup-header-text {
    color: $black;
  }
  &.level-2 > span.region-popup-header-text {
    color: $black;
  }
  &.level-3 > span.region-popup-header-text {
    color: $white;
  }
  &.level-4 > span.region-popup-header-text {
    color: $white;
  }
}

.dark-gray-theme div.region-popup-header {
  &.level-0 > span.region-popup-header-text {
    color: $black;
  }
  &.level-1 > span.region-popup-header-text {
    color: $black;
  }
  &.level-2 > span.region-popup-header-text {
    color: $black;
  }
  &.level-3 > span.region-popup-header-text {
    color: $white;
  }
  &.level-4 > span.region-popup-header-text {
    color: $white;
  }
}

.region-popup-wrapper {
  width: 100%;
  max-height: 300px;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 0 0 0 0;
}

.region-popup-body {
  top: 40px;
  width: 100%;
  padding: 0 0 0 0;
}

.light-theme .region-popup-body {
  background-color: $light-popup-background-color;
}

.dark-theme .region-popup-body {
  background-color: $dark-popup-background-color;
}

.light-gray-theme .region-popup-body {
  background-color: $light-gray-popup-background-color;
}

.dark-gray-theme .region-popup-body {
  background-color: $dark-gray-popup-background-color;
}

.light-theme {
  .shadow-level-0 {
    background-color: $light-green-shadow !important;
  }

  .shadow-level-1 {
    background-color: $light-green-shadow !important;
  }

  .shadow-level-2 {
    background-color: $light-yellow-shadow !important;
  }

  .shadow-level-3 {
    background-color: $light-orange-shadow !important;
  }

  .shadow-level-4 {
    background-color: $light-red-shadow !important;
  }
}

.dark-theme {
  .shadow-level-0 {
    background-color: $dark-green-shadow !important;
  }

  .shadow-level-1 {
    background-color: $dark-green-shadow !important;
  }

  .shadow-level-2 {
    background-color: $dark-yellow-shadow !important;
  }

  .shadow-level-3 {
    background-color: $dark-orange-shadow !important;
  }

  .shadow-level-4 {
    background-color: $dark-red-shadow !important;
  }
}

.light-gray-theme {
  .shadow-level-0 {
    background-color: $light-gray-green-shadow !important;
  }

  .shadow-level-1 {
    background-color: $light-gray-green-shadow !important;
  }

  .shadow-level-2 {
    background-color: $light-gray-yellow-shadow !important;
  }

  .shadow-level-3 {
    background-color: $light-gray-orange-shadow !important;
  }

  .shadow-level-4 {
    background-color: $light-gray-red-shadow !important;
  }
}

.dark-gray-theme {
  .shadow-level-0 {
    background-color: $dark-gray-green-shadow !important;
  }

  .shadow-level-1 {
    background-color: $dark-gray-green-shadow !important;
  }

  .shadow-level-2 {
    background-color: $dark-gray-yellow-shadow !important;
  }

  .shadow-level-3 {
    background-color: $dark-gray-orange-shadow !important;
  }

  .shadow-level-4 {
    background-color: $dark-gray-red-shadow !important;
  }
}

@media (forced-colors: active) {
  .shadow-level-0,
  .shadow-level-1,
  .shadow-level-2,
  .shadow-level-3,
  .shadow-level-4 {
    forced-color-adjust: none;
  }
  path.border-path {
    stroke: $gray;
  }
}

.popup-table {
  border-spacing: 4px;
  display: table;
  width: 100%;
  padding-bottom: 10px;
}

.popup-table-heading {
  display: table-header-group;
}

.light-theme .popup-table-heading {
  background-color: $light-popup-table-background-color;
}

.dark-theme .popup-table-heading {
  background-color: $dark-popup-table-background-color;
}

.light-gray-theme {
  .popup-table-heading {
    background-color: $light-gray-popup-table-background-color;
  }
  .popup-table {
    border-top: solid 1px $light-gray;
  }
}

.dark-gray-theme {
  .popup-table-heading {
    background-color: $dark-gray-popup-table-background-color;
  }
  .popup-table {
    border-top: solid 1px $dark-gray;
  }
}

.popup-table-head {
  display: table-cell;
  vertical-align: middle;
  text-align: left;
}

.popup-table-heading {
  display: table-header-group;
  font-weight: bold;
}

.light-theme .popup-table-heading {
  background-color: $light-popup-table-background-color;
}

.dark-theme .popup-table-heading {
  background-color: $dark-popup-table-background-color;
}

.light-gray-theme .popup-table-heading {
  background-color: $light-gray-popup-table-background-color;
}

.dark-gray-theme .popup-table-heading {
  background-color: $dark-gray-popup-table-background-color;
}

.popup-table-foot {
  display: table-footer-group;
  font-weight: bold;
}

.light-theme .popup-table-foot {
  background-color: $light-popup-table-background-color;
}

.dark-theme .popup-table-foot {
  background-color: $dark-popup-table-background-color;
}

.light-gray-theme .popup-table-foot {
  background-color: $light-gray-popup-table-background-color;
}

.dark-gray-theme .popup-table-foot {
  background-color: $dark-gray-popup-table-background-color;
}

.popup-table-body {
  display: table-row-group;
}

div.symbol-image {
  display: table;
}

div.prevent-tooltip {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  z-index: 9;
}

path.region-path {
  cursor: pointer;
}

svg#finland-large {
  cursor: default !important;
}

@media (max-width: 767px) {
  div.map-large {
    min-width: 100%;
    width: 100%;
    max-width: 100%;
  }

  div#fmi-warnings-region-tooltip.tooltip.b-tooltip {
    display: none;
  }

  path.region-path {
    cursor: default;
  }
}

@media (width < 576px) {
  button.fmi-warnings-map-tool {
    display: none;
  }
}
</style>
