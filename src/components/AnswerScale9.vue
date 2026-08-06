<script setup lang="ts">
import type { SurveyNode, Dir9, Answer } from '../types'

const props = defineProps<{
  node: SurveyNode
  dir9: Dir9
  selecting: { id: string; val: number } | null
  answer?: Answer | null
}>()

const emit = defineEmits<{
  answer:  [idx: number]
  setDir9: [dir: Dir9]
}>()

// Step 1 buttons
const DIR_BUTTONS = [
  { label: 'Es unterstützt mich', color: '#16a34a', dir: 'support' as Dir9 },
  { label: 'Weder noch',          color: '#cbb8a0', dir: null,         idx: 4 },
  { label: 'Es behindert mich',   color: '#ef4444', dir: 'hinder' as Dir9 },
]

// Step 2 strength options per direction
const STRENGTH: Record<NonNullable<Dir9>, { idx: number; color: string; label: string }[]> = {
  hinder: [
    { idx: 3, color: '#eab308', label: 'Leicht beeinträchtigt'      },
    { idx: 2, color: '#e08a3a', label: 'Mäßig beeinträchtigt'       },
    { idx: 1, color: '#e26b4e', label: 'Stark beeinträchtigt'       },
    { idx: 0, color: '#ef4444', label: 'Vollständig beeinträchtigt' },
  ],
  support: [
    { idx: 5, color: '#b6cf76', label: 'Ein wenig unterstützt' },
    { idx: 6, color: '#86c66a', label: 'Mäßig unterstützt'     },
    { idx: 7, color: '#4fb85a', label: 'Substantiell unterstützt' },
    { idx: 8, color: '#16a34a', label: 'Sehr stark unterstützt' },
  ],
}

const dirLabel = { support: 'Es unterstützt mich', hinder: 'Es behindert mich' }
const dirColor = { support: '#16a34a', hinder: '#ef4444' }

function isSelected(i: number) {
  if (props.selecting?.id === props.node.id) return props.selecting.val === i
  return !props.answer?.skipped && props.answer?.selectedIdx === i
}
</script>

<template>
  <!-- Step 1: Direction -->
  <template v-if="!dir9">
    <div class="answer-list">
      <button
        v-for="btn in DIR_BUTTONS"
        :key="btn.label"
        class="answer-btn"
        :class="{ 'answer-btn--selected': btn.idx != null && isSelected(btn.idx) }"
        @click="btn.idx != null ? emit('answer', btn.idx) : emit('setDir9', btn.dir)"
      >
        <span class="answer-dot" :style="{ background: btn.color }" />
        {{ btn.label }}
      </button>
    </div>
  </template>

  <!-- Step 2: Strength -->
  <template v-else>
    <!-- Breadcrumb chip -->
    <div class="crumb">
      <span class="crumb-dot" :style="{ background: dirColor[dir9] }" />
      <span style="font-weight:700">{{ dirLabel[dir9] }}</span>
      <button class="crumb-change" @click="emit('setDir9', null)">ändern ✎</button>
    </div>

    <!-- Strength buttons indented with direction color bar -->
    <div class="strength-wrap" :style="{ borderLeftColor: dirColor[dir9] }">
      <div style="font-size:14px;font-weight:700;color:var(--color-ink3);margin-bottom:10px">
        Wie stark? · Schritt 2 von 2
      </div>
      <div class="answer-list">
        <button
          v-for="opt in STRENGTH[dir9]"
          :key="opt.idx"
          class="answer-btn"
          :class="{ 'answer-btn--selected': isSelected(opt.idx) }"
          @click="emit('answer', opt.idx)"
        >
          <span class="answer-dot" :style="{ background: opt.color }" />
          {{ opt.label }}
        </button>
      </div>
    </div>
  </template>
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
.answer-btn--selected {
  border-width:3px; background:var(--color-select);
  box-shadow:0 0 0 4px var(--color-glow);
}
.answer-dot { flex-shrink:0; width:18px; height:18px; border-radius:50%; }

.crumb {
  display:flex; align-items:center; gap:8px;
  border:3px solid var(--color-ink); border-radius:var(--radius-pill);
  background:#eef1e8; padding:8px 14px; margin-bottom:12px;
}
.crumb-dot { width:14px; height:14px; border-radius:50%; flex-shrink:0; }
.crumb-change {
  margin-left:auto; background:none; border:none; cursor:pointer;
  font-family:inherit; font-size:13px; color:var(--color-ink3); text-decoration:underline;
}

.strength-wrap {
  border-left:4px solid; padding-left:18px;
}
</style>
