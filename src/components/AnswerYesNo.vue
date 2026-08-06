<script setup lang="ts">
import type { SurveyNode, Answer } from '../types'

const props = defineProps<{
  node: SurveyNode
  selecting: { id: string; val: number } | null
  answer?: Answer | null
}>()

const emit = defineEmits<{ answer: [idx: number] }>()

// "schlecht-gut" (default): bad first, good second
// "gut-schlecht": good first, bad second
const goodIdx = props.node.defaultIdx ?? 0
const badIdx  = goodIdx === 0
  ? (props.node.options?.length || 2) - 1  // gut=erste Option → schlecht=letzte
  : 0                                        // gut=letzte Option → schlecht=erste

const hasQuestion = (props.node.question?.length ?? 0) > 2

const schlecht = props.node.answerOrder === 'gut-schlecht'
  ? { label: hasQuestion ? 'Nein, da gibt es Probleme' : 'Es gibt Probleme', color: '#ef4444', val: badIdx }
  : { label: hasQuestion ? 'Ja, da gibt es Probleme'  : 'Es gibt Probleme', color: '#ef4444', val: badIdx }

const gut = props.node.answerOrder === 'gut-schlecht'
  ? { label: hasQuestion ? 'Ja, kein Problem'   : 'Keine Probleme', color: '#22c55e', val: goodIdx }
  : { label: hasQuestion ? 'Nein, kein Problem' : 'Keine Probleme', color: '#22c55e', val: goodIdx }

const buttons = props.node.answerOrder === 'gut-schlecht'
  ? [gut, schlecht]
  : [schlecht, gut]

function isSelected(val: number) {
  if (props.selecting?.id === props.node.id) return props.selecting.val === val
  return !props.answer?.skipped && props.answer?.selectedIdx === val
}
</script>

<template>
  <div class="answer-list">
    <button
      v-for="btn in buttons"
      :key="btn.val"
      class="answer-btn"
      :class="{ 'answer-btn--selected': isSelected(btn.val) }"
      style="min-height:66px; font-size:21px"
      @click="emit('answer', btn.val)"
    >
      <span class="answer-dot" :style="{ background: btn.color }" />
      {{ btn.label }}
    </button>
  </div>
</template>

<style scoped>
.answer-list { display:flex; flex-direction:column; gap:10px; }
.answer-btn {
  display:flex; align-items:center; gap:14px;
  width:100%; text-align:left; cursor:pointer;
  border:2px solid var(--color-ink); border-radius:var(--radius-btn);
  background:var(--color-card); padding:0 18px;
  font-family:inherit; font-weight:700; color:var(--color-ink);
  transition:box-shadow .15s;
}
.answer-btn--selected {
  border-width:3px; background:var(--color-select);
  box-shadow:0 0 0 4px var(--color-glow);
}
.answer-dot {
  flex-shrink:0; width:18px; height:18px; border-radius:50%;
}
</style>
