<script setup lang="ts">
import { ref, computed } from 'vue'
import ResultChart     from './ResultChart.vue'
import ResultList      from './ResultList.vue'
import DetailEditCard  from './DetailEditCard.vue'
import { useSurvey }  from '../composables/useSurvey'
import type { SurveyNode } from '../types'

const {
  sectionsAnnotated, resultView, resultSection, restart, queue, idx, screen,
} = useSurvey()

const hasRemaining = computed(() => idx.value < queue.value.length)

const selectedNode   = ref<SurveyNode | null>(null)
const startEditing   = ref(false)

function openEdit(node: SurveyNode, editing = false) {
  selectedNode.value = node
  startEditing.value = editing
}

function mapNode(node: SurveyNode): object {
  const out: Record<string, unknown> = { label: node.label, type: node.type }
  if (node.question)     out.question     = node.question
  if (node.icfCode)      out.icfCode      = node.icfCode
  if (node.subheading)   out.subheading   = node.subheading
  if (node.reference)    out.reference    = node.reference
  if (node.questionType) out.questionType = node.questionType

  if (node.options?.length) {
    if (node.questionType === 'yesno') {
      // AnswerYesNo ignores node.options for display; direction comes from defaultIdx, not answerOrder
      const goodIdx = node.defaultIdx ?? 0
      const badIdx  = goodIdx === 0 ? node.options.length - 1 : 0
      out.answerOrder = 'gut-schlecht'  // good=index 0 in reconstructed 2-option scale
      out.scale       = [node.options[goodIdx] ?? 'Keine Probleme', node.options[badIdx] ?? 'Es gibt Probleme']
      out.answer      = node.selectedIdx != null ? (node.options[node.selectedIdx] ?? null) : null
      // ponytail: normalize to 0/1 so selectedIdx matches the 2-item scale
      out.selectedIdx = node.selectedIdx == null ? null : (node.selectedIdx === goodIdx ? 0 : 1)
    } else {
      // Mirror PreviewPanel.resolveAnswerOrder: e-codes are always schlecht-gut regardless of stored field
      const answerOrder = node.type === 'icf'
        ? (node.icfCode?.toLowerCase().startsWith('e') ? 'schlecht-gut' : 'gut-schlecht')
        : (node.answerOrder ?? 'schlecht-gut')
      out.answerOrder = answerOrder
      out.scale       = node.options
      out.answer      = node.selectedIdx != null ? node.options[node.selectedIdx] : null
      out.selectedIdx = node.selectedIdx ?? null
    }
  }
  if (node.children?.length) out.children = node.children.map(mapNode)
  return out
}

function exportJSON() {
  const payload = { exportedAt: new Date().toISOString(), sections: sectionsAnnotated.value.map(mapNode) }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `icfx-ergebnis-${Date.now()}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}
</script>

<template>
  <div class="result-screen">
    <div class="result-header">
      <h2 class="result-title">Ihre Ergebnisse</h2>

      <div class="section-pills">
        <button
          v-for="(sec, i) in sectionsAnnotated"
          :key="sec.id"
          class="pill"
          :class="{ 'pill--active': resultSection === i }"
          @click="resultSection = i"
        >{{ sec.label }}</button>
      </div>

      <div class="header-row">
        <div class="view-toggle">
          <button class="toggle-btn" :class="{ 'toggle-btn--active': resultView === 'chart' }" @click="resultView = 'chart'">◍ Diagramm</button>
          <button class="toggle-btn" :class="{ 'toggle-btn--active': resultView === 'list' }"  @click="resultView = 'list'">☰ Liste</button>
        </div>
        <button class="export-btn" @click="exportJSON">⬇ JSON Export</button>
      </div>
    </div>

    <div class="result-body">
      <ResultChart
        v-if="resultView === 'chart'"
        :sections="sectionsAnnotated as any"
        :active-section-idx="resultSection"
        @update:active-section-idx="resultSection = $event"
        @edit-node="openEdit($event, true)"
      />
      <ResultList
        v-else
        :sections="sectionsAnnotated as any"
        :active-section-idx="resultSection"
      />
    </div>

    <DetailEditCard
      v-if="selectedNode"
      :node="selectedNode as any"
      :start-editing="startEditing"
      @close="selectedNode = null"
    />

    <div class="result-footer">
      <button v-if="hasRemaining" class="restart-btn" @click="screen = 'q'">Weiter</button>
      <button v-else class="restart-btn" @click="restart">Nochmal starten</button>
    </div>
  </div>
</template>

<style scoped>
.result-screen { display:flex; flex-direction:column; flex:1; min-height:0; }
.result-header { padding:16px; display:flex; flex-direction:column; gap:10px; background:var(--color-card); border-bottom:1px solid var(--color-border); }
.result-title  { margin:0; font-size:26px; font-weight:700; }
.section-pills { display:flex; gap:8px; flex-wrap:wrap; }
.pill {
  padding:6px 16px; border-radius:var(--radius-pill);
  border:2px solid var(--color-border); background:var(--color-card);
  font-family:inherit; font-size:14px; cursor:pointer; color:var(--color-ink3);
}
.pill--active { border-color:var(--color-ink); color:var(--color-ink); font-weight:700; }
.header-row   { display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
.view-toggle  { display:flex; gap:0; border:2px solid var(--color-border); border-radius:var(--radius-pill); width:fit-content; overflow:hidden; }
.export-btn   { padding:6px 16px; border-radius:var(--radius-pill); border:2px solid var(--color-border); background:var(--color-card); font-family:inherit; font-size:14px; cursor:pointer; color:var(--color-ink3); }
.toggle-btn   { padding:6px 18px; border:none; background:none; font-family:inherit; font-size:14px; cursor:pointer; color:var(--color-ink3); }
.toggle-btn--active { background:var(--color-ink); color:var(--color-card); font-weight:700; }
.result-body  { flex:1; overflow:auto; min-height:0; }
.result-footer { padding:16px; }
.restart-btn {
  width:100%; min-height:56px; background:var(--color-card);
  border:2.5px solid var(--color-ink); border-radius:var(--radius-btn);
  font-family:inherit; font-size:18px; font-weight:700; cursor:pointer;
}
</style>
