<script setup lang="ts">
import { computed } from 'vue'
import SunburstMini from '@icfx3/components/SunburstMini.vue'
import { useSpeech } from '../composables/useSpeech'
import { useSurvey } from '../composables/useSurvey'
import type { SurveyNode } from '../types'

const props = defineProps<{
  section: SurveyNode | null
  sectionLabel: string
  progress: { done: number; total: number }
  canGoBack: boolean
  questionText?: string
  options?: string[]
}>()

const emit = defineEmits<{ back: [] }>()

const { speak } = useSpeech()
const { peekResult } = useSurvey()

const miniSection = computed(() => props.section ?? { id: '', type: 'section', label: '', children: [] } as SurveyNode)

function vorlesen() {
  const parts: string[] = []
  if (props.questionText) parts.push(props.questionText)
  if (props.options?.length) parts.push(...props.options)
  parts.push('Oder: Möchte ich nicht beantworten.')
  speak(...parts)
}
</script>

<template>
  <div class="status-bar">
    <button v-if="canGoBack" class="back-btn" aria-label="Zurück" @click="emit('back')">‹</button>
    <div v-else style="width:38px" />

    <button class="mini-wrap" aria-label="Ergebnisse anzeigen" @click="peekResult">
      <SunburstMini :section="miniSection as any" />
    </button>

    <div class="section-info">
      <div class="section-label">{{ sectionLabel }}</div>
      <div class="section-progress">{{ progress.done }} von {{ progress.total }} beantwortet</div>
    </div>

    <button class="speak-btn" title="Vorlesen" @click="vorlesen">▶ Vorlesen</button>
  </div>
</template>

<style scoped>
.status-bar {
  display:flex; align-items:center; gap:10px;
  flex-shrink:0;
  padding:8px 16px; background:var(--color-card);
  border-bottom:1px solid var(--color-border);
}
.back-btn {
  width:38px; height:38px; border-radius:50%;
  border:2px solid var(--color-ink); background:var(--color-card);
  font-size:20px; cursor:pointer; flex-shrink:0;
  display:flex; align-items:center; justify-content:center;
}
.mini-wrap { width:42px; height:42px; flex-shrink:0; overflow:hidden; padding:0; border:none; background:none; cursor:pointer; border-radius:50%; }
.mini-wrap :deep(svg) { width:42px; height:42px; }
.section-info { flex:1; min-width:0; }
.section-label   { font-size:14px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.section-progress { font-size:13px; color:var(--color-ink4); }
.speak-btn {
  flex-shrink:0; padding:6px 12px; border-radius:var(--radius-pill);
  border:1.5px solid var(--color-border); background:var(--color-card);
  font-family:inherit; font-size:13px; cursor:pointer; color:var(--color-ink3);
}
</style>
