<script setup lang="ts">
import { computed } from 'vue'
import StatusBar     from './StatusBar.vue'
import IllustrationBox from './IllustrationBox.vue'
import AnswerYesNo   from './AnswerYesNo.vue'
import AnswerScale5  from './AnswerScale5.vue'
import AnswerScale9  from './AnswerScale9.vue'
import AnswerCustomScale from './AnswerCustomScale.vue'
import SkipButton    from './SkipButton.vue'
import { useSurvey } from '../composables/useSurvey'
import type { Dir9 } from '../types'

const {
  currentNode, currentSection, sectionsAnnotated, currentSectionIdx,
  progress, questionVariant, dir9, selecting, idx,
  answer, skip, back,
} = useSurvey()

const canGoBack = computed(() => dir9.value !== null || idx.value > 0)

const speakText = computed(() => currentNode.value?.question || currentNode.value?.label || '')

const speakOptions = computed((): string[] => {
  const node = currentNode.value
  if (!node) return []
  const opts = Array.isArray(node.options) ? node.options : []
  if (opts.length) return opts
  if (questionVariant.value === 'yesno') return ['Es gibt Probleme', 'Keine Probleme']
  return []
})

const sectionAnnotated = computed(
  () => sectionsAnnotated.value[currentSectionIdx.value] ?? null
)

const sublabel = computed(() => {
  const node    = currentNode.value
  const section = currentSection.value
  if (!node || !section) return ''

  const parts: string[] = [section.label]

  const parent = section.children?.find(q => q.children?.some(c => c.id === node.id))
  if (parent) parts.push(parent.label)
  else        parts.push(node.label)   // top-level question is its own breadcrumb entry

  if (node.icfCode) parts.push(`ICF ${node.icfCode}`)

  return parts.join(' › ')
})

function handleAnswer(idx: number) { answer(currentNode.value!.id, idx) }
function handleSkip()               { skip(currentNode.value!.id)       }
function handleSetDir9(d: Dir9)     { dir9.value = d                    }
</script>

<template>
  <div v-if="currentNode" class="q-screen">
    <StatusBar
      :section="sectionAnnotated"
      :section-label="currentSection?.label ?? ''"
      :progress="progress"
      :can-go-back="canGoBack"
      :question-text="speakText"
      :options="speakOptions"
      @back="back"
    />

    <div class="q-body">
      <IllustrationBox :icon="currentNode.icon" :label="currentNode.label" />

      <div class="q-text-wrap">
        <div v-if="sublabel" class="q-sublabel">{{ sublabel }}</div>
        <div class="q-text">{{ currentNode.question || currentNode.label }}</div>
      </div>

      <div class="q-answers">
        <AnswerYesNo
          v-if="questionVariant === 'yesno'"
          :key="currentNode.id"
          :node="currentNode"
          :selecting="selecting"
          @answer="handleAnswer"
        />
        <AnswerScale5
          v-else-if="questionVariant === 'scale5'"
          :key="currentNode.id"
          :node="currentNode"
          :selecting="selecting"
          @answer="handleAnswer"
        />
        <AnswerScale9
          v-else-if="questionVariant === 'scale9'"
          :key="currentNode.id"
          :node="currentNode"
          :dir9="dir9"
          :selecting="selecting"
          @answer="handleAnswer"
          @set-dir9="handleSetDir9"
        />
        <AnswerCustomScale
          v-else
          :key="currentNode.id"
          :node="currentNode"
          :selecting="selecting"
          @answer="handleAnswer"
        />

        <SkipButton @skip="handleSkip" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.q-screen { display:flex; flex-direction:column; flex:1; }
.q-body   { flex:1; overflow-y:auto; padding:16px; display:flex; flex-direction:column; gap:16px; }
.q-text-wrap { display:flex; flex-direction:column; gap:4px; }
.q-sublabel  { font-size:14px; color:var(--color-ink4); }
.q-text      { font-size:24px; font-weight:700; line-height:1.25; text-wrap:pretty; }
.q-answers   { display:flex; flex-direction:column; gap:0; }
</style>
