<script setup lang="ts">
import { ref } from 'vue'
import ResultChart     from './ResultChart.vue'
import ResultList      from './ResultList.vue'
import DetailEditCard  from './DetailEditCard.vue'
import { useSurvey }  from '../composables/useSurvey'
import type { SurveyNode } from '../types'

const {
  sectionsAnnotated, resultView, resultSection, restart,
} = useSurvey()

const selectedNode   = ref<SurveyNode | null>(null)
const startEditing   = ref(false)

function openEdit(node: SurveyNode, editing = false) {
  selectedNode.value = node
  startEditing.value = editing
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

      <div class="view-toggle">
        <button class="toggle-btn" :class="{ 'toggle-btn--active': resultView === 'chart' }" @click="resultView = 'chart'">◍ Diagramm</button>
        <button class="toggle-btn" :class="{ 'toggle-btn--active': resultView === 'list' }"  @click="resultView = 'list'">☰ Liste</button>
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
      <button class="restart-btn" @click="restart">Nochmal starten</button>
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
.view-toggle  { display:flex; gap:0; border:2px solid var(--color-border); border-radius:var(--radius-pill); width:fit-content; overflow:hidden; }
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
