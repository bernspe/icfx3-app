<script setup lang="ts">
import { computed } from 'vue'
import { severityColor } from '@icfx3/utils/colors'
import type { SurveyNode } from '../types'

const props = defineProps<{
  node: SurveyNode
  selecting: { id: string; val: number } | null
}>()

const emit = defineEmits<{ answer: [idx: number] }>()

const options = computed(() => props.node.options ?? [])

// Flip color scale if first option is "good" (gut-schlecht order)
function dotColor(i: number): string {
  const n = options.value.length
  const flip = props.node.answerOrder === 'gut-schlecht'
  return severityColor(flip ?  i : n - 1 - i, n)
}

function isDefault(i: number) { return i === (props.node.defaultIdx ?? 0) }
function isSelected(i: number) {
  return props.selecting?.id === props.node.id && props.selecting.val === i
}
</script>

<template>
  <div class="answer-list">
    <button
      v-for="(opt, i) in options"
      :key="i"
      class="answer-btn"
      :class="{
        'answer-btn--default':  isDefault(i) && !isSelected(i),
        'answer-btn--selected': isSelected(i),
      }"
      @click="emit('answer', i)"
    >
      <span class="answer-dot" :style="{ background: dotColor(i) }" />
      {{ opt }}
    </button>
  </div>
</template>

<style scoped>
.answer-list { display:flex; flex-direction:column; gap:8px; }
.answer-btn {
  display:flex; align-items:center; gap:14px;
  width:100%; min-height:60px; text-align:left; cursor:pointer;
  border:2px solid var(--color-ink); border-radius:var(--radius-btn);
  background:var(--color-card); padding:0 18px;
  font-family:inherit; font-size:18px; color:var(--color-ink);
}
.answer-btn--default {
  border-width:3px; background:var(--color-select);
  box-shadow:0 0 0 4px var(--color-glow);
}
.answer-btn--selected {
  border-width:3px; background:var(--color-select);
  box-shadow:0 0 0 4px var(--color-glow);
}
.answer-dot { flex-shrink:0; width:18px; height:18px; border-radius:50%; }
</style>
