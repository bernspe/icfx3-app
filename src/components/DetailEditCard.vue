<script setup lang="ts">
import { ref, computed } from 'vue'
import { severityColor } from '@icfx3/utils/colors'
import type { SurveyNode } from '../types'
import { useSurvey } from '../composables/useSurvey'

const props = defineProps<{ node: SurveyNode; startEditing?: boolean }>()
const emit = defineEmits<{ close: [] }>()

const { answers, updateAnswer } = useSurvey()
const editing = ref(props.startEditing ?? false)

const ans = computed(() => answers.value[props.node.id])

function select(idx: number) {
  updateAnswer(props.node.id, idx)
  editing.value = false
  emit('close')
}
</script>

<template>
  <div class="detail-card">
    <div class="card-header">
      <span class="dot" :style="{ background: ans?.color ?? 'var(--color-skip)' }" />
      <div class="card-info">
        <div class="card-label">{{ node.label }}</div>
        <div class="card-answer">{{ ans?.label ?? '–' }}</div>
      </div>
      <button class="pencil-btn" :class="{ active: editing }" title="Antwort ändern" @click="editing = !editing">✏</button>
      <button class="close-btn" title="Schließen" @click="emit('close')">✕</button>
    </div>

    <div v-if="editing" class="card-options">
      <button
        v-for="(opt, i) in node.options"
        :key="i"
        class="opt-btn"
        :class="{ 'opt-btn--active': ans?.selectedIdx === i }"
        @click="select(i)"
      >
        <span class="opt-dot" :style="{ background: severityColor(i, node.options!.length) }" />
        {{ opt }}
      </button>
      <button class="opt-btn opt-btn--skip" @click="select(-1)">
        Möchte ich nicht beantworten
      </button>
    </div>
  </div>
</template>

<style scoped>
.detail-card {
  border-top: 2px solid var(--color-border);
  background: var(--color-card);
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dot { flex-shrink:0; width:14px; height:14px; border-radius:50%; }

.card-info { flex:1; min-width:0; }
.card-label { font-size:15px; font-weight:700; }
.card-answer { font-size:13px; color:var(--color-ink4); }

.pencil-btn, .close-btn {
  flex-shrink:0; width:36px; height:36px; border-radius:50%;
  border:1.5px solid var(--color-border); background:var(--color-card);
  font-size:16px; cursor:pointer; display:flex; align-items:center; justify-content:center;
}
.pencil-btn.active { background:var(--color-select); border-color:var(--color-accent); }
.pencil-btn:hover, .close-btn:hover { border-color:var(--color-ink4); }

.card-options {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.opt-btn {
  display:flex; align-items:center; gap:10px;
  padding:8px 12px; border-radius:10px; min-height:40px;
  background:var(--color-bg); border:1.5px solid var(--color-border);
  font-family:inherit; font-size:14px; cursor:pointer; text-align:left; color:var(--color-ink);
}
.opt-btn:hover { border-color:var(--color-ink4); }
.opt-btn--active { border-color:var(--color-ink); font-weight:700; background:var(--color-select); }
.opt-btn--skip { color:var(--color-ink4); font-style:italic; border-style:dashed; }
.opt-dot { flex-shrink:0; width:10px; height:10px; border-radius:50%; }
</style>
