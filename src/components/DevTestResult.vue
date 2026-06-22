<script setup lang="ts">
import { onMounted } from 'vue'
import ResultScreen from './ResultScreen.vue'
import { useSurvey } from '../composables/useSurvey'
import { severityColor } from '@icfx3/utils/colors'

const { loadQuestionnaire, queue, answers, screen } = useSurvey()

onMounted(async () => {
  await loadQuestionnaire()
  queue.value.forEach((node, i) => {
    const len = node.options?.length || 2
    const selectedIdx = i % len
    const label = Array.isArray(node.options)
      ? (node.options[selectedIdx] ?? String(selectedIdx))
      : (selectedIdx === 0 ? 'Keine Probleme' : 'Es gibt Probleme')
    answers.value[node.id] = {
      selectedIdx,
      label,
      color: severityColor(selectedIdx, len),
    }
  })
  screen.value = 'done'
})
</script>

<template>
  <div v-if="screen !== 'done'" style="padding:32px;text-align:center;color:var(--color-ink4)">Lädt…</div>
  <ResultScreen v-else />
</template>
