<script setup lang="ts">
import { ref } from 'vue'
import { severityColor } from '@icfx3/utils/colors'
import type { SurveyNode } from '../types'
import { useSurvey } from '../composables/useSurvey'

defineProps<{
  sections: SurveyNode[]
  activeSectionIdx: number
}>()

const { answers, updateAnswer } = useSurvey()

const editId = ref<string | null>(null)

function toggleEdit(node: SurveyNode, e: Event) {
  e.stopPropagation()
  editId.value = editId.value === node.id ? null : node.id
}

function select(node: SurveyNode, idx: number) {
  updateAnswer(node.id, idx)
  editId.value = null
}

function answerFor(id: string) { return answers.value[id] }
</script>

<template>
  <div class="result-list">
    <div v-for="q in (sections[activeSectionIdx]?.children ?? [])" :key="q.id" class="topic">

      <div class="topic-row" :class="{ 'topic-row--editing': editId === q.id }">
        <span class="dot" :style="{ background: answerFor(q.id)?.color ?? 'var(--color-skip)' }" />
        <span class="topic-label">{{ q.label }}</span>
        <span class="topic-answer">{{ answerFor(q.id)?.label ?? '–' }}</span>
        <button class="pencil-btn" :class="{ active: editId === q.id }" title="Antwort ändern" @click="toggleEdit(q, $event)">✏</button>
      </div>

      <div v-if="editId === q.id" class="inline-options">
        <button
          v-for="(opt, i) in q.options"
          :key="i"
          class="opt-btn"
          :class="{ 'opt-btn--active': answerFor(q.id)?.selectedIdx === i }"
          @click="select(q, i)"
        >
          <span class="opt-dot" :style="{ background: severityColor(i, q.options!.length) }" />
          {{ opt }}
        </button>
        <button class="opt-btn opt-btn--skip" @click="select(q, -1)">Möchte ich nicht beantworten</button>
      </div>

      <template v-for="child in (q.children ?? []).filter(c => answerFor(c.id))" :key="child.id">
        <div class="child-row" :class="{ 'child-row--editing': editId === child.id }">
          <span class="dot" :style="{ background: answerFor(child.id)?.color ?? 'var(--color-skip)' }" />
          <span class="child-label">{{ child.label }}</span>
          <span class="child-answer">{{ answerFor(child.id)?.label ?? '–' }}</span>
          <button class="pencil-btn" :class="{ active: editId === child.id }" title="Antwort ändern" @click="toggleEdit(child, $event)">✏</button>
        </div>
        <div v-if="editId === child.id" class="inline-options inline-options--child">
          <button
            v-for="(opt, i) in child.options"
            :key="i"
            class="opt-btn"
            :class="{ 'opt-btn--active': answerFor(child.id)?.selectedIdx === i }"
            @click="select(child, i)"
          >
            <span class="opt-dot" :style="{ background: severityColor(i, child.options!.length) }" />
            {{ opt }}
          </button>
          <button class="opt-btn opt-btn--skip" @click="select(child, -1)">Möchte ich nicht beantworten</button>
        </div>
      </template>

    </div>
  </div>
</template>

<style scoped>
.result-list { padding:12px 16px; display:flex; flex-direction:column; gap:6px; }
.topic { display:flex; flex-direction:column; gap:3px; }

.topic-row {
  display:flex; align-items:center; gap:10px;
  padding:8px 10px; border-radius:var(--radius-icon);
  background:var(--color-card);
}
.topic-row--editing { background:var(--color-select); }

.child-row {
  display:flex; align-items:center; gap:10px;
  padding:8px 12px; border-radius:0 var(--radius-icon) var(--radius-icon) 0;
  background:var(--color-card);
  margin-left:19px; border-left:3px solid var(--color-line);
}
.child-row--editing { background:var(--color-select); }

.dot          { flex-shrink:0; width:12px; height:12px; border-radius:50%; }
.topic-label  { flex:1; font-weight:700; font-size:15px; color:var(--color-ink); }
.child-label  { flex:1; font-size:14px; color:var(--color-ink2); }
.topic-answer, .child-answer { font-size:13px; color:var(--color-ink4); }

.pencil-btn {
  flex-shrink:0; width:30px; height:30px; border-radius:50%;
  border:1.5px solid var(--color-border); background:var(--color-card);
  font-size:13px; cursor:pointer; display:flex; align-items:center; justify-content:center;
  color:var(--color-ink4);
}
.pencil-btn:hover, .pencil-btn.active { border-color:var(--color-accent); color:var(--color-accent); background:var(--color-select); }

.inline-options {
  display:flex; flex-direction:column; gap:4px;
  padding:6px 10px 8px;
  background:var(--color-bg);
  border-radius:0 0 var(--radius-icon) var(--radius-icon);
}
.inline-options--child {
  margin-left:19px; border-left:3px solid var(--color-line);
  padding-left:12px; border-radius:0 0 var(--radius-icon) 0;
}

.opt-btn {
  display:flex; align-items:center; gap:10px;
  padding:7px 12px; border-radius:8px; min-height:38px;
  background:var(--color-card); border:1.5px solid var(--color-border);
  font-family:inherit; font-size:14px; cursor:pointer; text-align:left; color:var(--color-ink);
}
.opt-btn:hover { border-color:var(--color-ink4); }
.opt-btn--active { border-color:var(--color-ink); font-weight:700; background:var(--color-select); }
.opt-btn--skip { color:var(--color-ink4); font-style:italic; border-style:dashed; }
.opt-dot { flex-shrink:0; width:10px; height:10px; border-radius:50%; }
</style>
