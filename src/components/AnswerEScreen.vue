<script setup lang="ts">
import type { SurveyNode, Answer } from '../types'

const props = defineProps<{
  node: SurveyNode
  selecting: { id: string; val: number } | null
  answer?: Answer | null
}>()

const emit = defineEmits<{ answer: [idx: number] }>()

// Options: ['Erschwert meinen Alltag', 'Kein Einfluss', 'Erleichtert meinen Alltag']
// defaultIdx = 1 (Kein Einfluss = unauffällig)
const BUTTONS = [
  { label: 'Erschwert meinen Alltag',    color: '#ef4444', val: 2, symbol: '↓' },
  { label: 'Kein Einfluss',              color: 'var(--color-ink3)', val: 1, symbol: '○' },
  { label: 'Erleichtert meinen Alltag',  color: '#22c55e', val: 0, symbol: '↑' },
]

function isSelected(val: number) {
  if (props.selecting?.id === props.node.id) return props.selecting.val === val
  return !props.answer?.skipped && props.answer?.selectedIdx === val
}
</script>

<template>
  <div class="answer-list">
    <button
      v-for="btn in BUTTONS"
      :key="btn.val"
      class="answer-btn"
      :class="{ 'answer-btn--selected': isSelected(btn.val) }"
      @click="emit('answer', btn.val)"
    >
      <span class="answer-symbol" :style="{ color: btn.color }">{{ btn.symbol }}</span>
      <span class="answer-dot" :style="{ background: btn.color }" />
      {{ btn.label }}
    </button>
  </div>
</template>

<style scoped>
.answer-list { display:flex; flex-direction:column; gap:10px; }
.answer-btn {
  display:flex; align-items:center; gap:14px; min-height:60px;
  width:100%; text-align:left; cursor:pointer;
  border:2px solid var(--color-ink); border-radius:var(--radius-btn);
  background:var(--color-card); padding:0 18px;
  font-family:inherit; font-size:19px; font-weight:700; color:var(--color-ink);
  transition:box-shadow .15s;
}
.answer-btn--selected {
  border-width:3px; background:var(--color-select);
  box-shadow:0 0 0 4px var(--color-glow);
}
.answer-symbol { flex-shrink:0; font-size:20px; width:20px; text-align:center; }
.answer-dot    { flex-shrink:0; width:16px; height:16px; border-radius:50%; }
</style>
