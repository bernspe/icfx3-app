<script setup lang="ts">
import IcfxSunburstV2 from '@icfx3/components/IcfxSunburstV2.vue'
import { resolveNodeIcons } from '../composables/useIcon'
import type { SurveyNode } from '../types'
import type { IcfNode } from '@icfx3/types'

const props = defineProps<{
  sections: SurveyNode[]
  activeSectionIdx: number
}>()

const emit = defineEmits<{
  'update:activeSectionIdx': [number]
  'edit-node': [SurveyNode]
}>()

const activeSection = () =>
  [resolveNodeIcons(props.sections[props.activeSectionIdx])] as unknown as IcfNode[]
</script>

<template>
  <div class="result-chart">
    <IcfxSunburstV2
      :sections="activeSection()"
      :active-section-idx="0"
      @edit-question="emit('edit-node', $event as unknown as SurveyNode)"
    />
  </div>
</template>

<style scoped>
.result-chart { flex:1; display:flex; flex-direction:column; min-height:0; }
</style>
