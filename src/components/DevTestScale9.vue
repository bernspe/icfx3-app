<script setup lang="ts">
// ponytail: dev-only component, loaded only via ?test=scale9
import { ref } from 'vue'
import AnswerScale9 from './AnswerScale9.vue'
import type { SurveyNode, Dir9 } from '../types'

const dir9 = ref<Dir9>(null)
const lastAnswer = ref<number | null>(null)
const selecting = ref<{ id: string; val: number } | null>(null)

const mockNode: SurveyNode = {
  id: 'test-e155',
  type: 'icf',
  icfCode: 'e155',
  label: 'Konstruktion sowie Bauprodukte und Technologien von privaten Gebäuden',
  question: 'Wie gut ist Ihre Wohnung oder Ihr Haus an Ihre Bedürfnisse angepasst – zum Beispiel in Bezug auf Türbreiten, Badezimmerausstattung oder Treppen?',
  questionType: 'single',
  options: [
    'Dadurch vollständig beeinträchtigt',
    'Dadurch stark beeinträchtigt',
    'Dadurch mäßig beeinträchtigt',
    'Dadurch leicht beeinträchtigt',
    'Dadurch gar nicht beeinträchtigt',
    'Unterstützt ein wenig',
    'Unterstützt mäßig',
    'Unterstützt substantiell',
    'Beeinflussen mein Leben sehr stark positiv',
  ],
  defaultIdx: 4,
}

function onAnswer(idx: number) {
  selecting.value = { id: mockNode.id, val: idx }
  lastAnswer.value = idx
  setTimeout(() => {
    selecting.value = null
    dir9.value = null
  }, 470)
}
</script>

<template>
  <div style="max-width:480px; margin:0 auto; padding:24px 16px; font-family:'Atkinson Hyperlegible', Verdana, sans-serif">
    <div style="font-size:13px; color:var(--color-ink4); margin-bottom:8px; font-weight:700">
      DEV TEST — AnswerScale9 (Kapitel e, 9-stufig bipolar)
    </div>

    <div style="font-size:14px; color:var(--color-ink3); margin-bottom:4px">ICF · e155</div>
    <div style="font-size:22px; font-weight:700; line-height:1.25; margin-bottom:20px; text-wrap:pretty">
      {{ mockNode.question }}
    </div>

    <AnswerScale9
      :node="mockNode"
      :dir9="dir9"
      :selecting="selecting"
      @answer="onAnswer"
      @set-dir9="dir9 = $event"
    />

    <div
      v-if="lastAnswer !== null"
      style="margin-top:24px; padding:12px 16px; background:var(--color-card);
             border-radius:var(--radius-card); font-size:14px; color:var(--color-ink3)"
    >
      Gespeicherter Index: <strong>{{ lastAnswer }}</strong>
      — „{{ mockNode.options?.[lastAnswer] }}"
    </div>

    <button
      style="margin-top:16px; background:none; border:1.5px solid var(--color-border);
             border-radius:var(--radius-pill); padding:6px 16px; cursor:pointer;
             font-family:inherit; font-size:13px; color:var(--color-ink4)"
      @click="dir9 = null; lastAnswer = null; selecting = null"
    >
      Reset
    </button>
  </div>
</template>
