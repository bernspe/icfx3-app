<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { version } from '../package.json'
import IntroScreen    from './components/IntroScreen.vue'
import QuestionScreen from './components/QuestionScreen.vue'
import ResultScreen   from './components/ResultScreen.vue'
import DevTestScale9    from './components/DevTestScale9.vue'
import DevTestSunburst  from './components/DevTestSunburst.vue'
import DevTestResult    from './components/DevTestResult.vue'
import { useSurvey }  from './composables/useSurvey'

const params  = new URLSearchParams(location.search)
const devTest = params.get('test')

const { screen, loadQuestionnaire, start } = useSurvey()
const loadError = ref('')

onMounted(async () => {
  console.log(`Alltagsradar v${version}`)
  if (devTest) return
  try {
    await loadQuestionnaire(params.get('name') ?? undefined)
  } catch (e: any) {
    loadError.value = e?.message ?? 'Fragebogen konnte nicht geladen werden.'
  }
})
</script>

<template>
  <!-- Dev tests render full-width outside app-frame -->
  <DevTestSunburst v-if="devTest === 'sunburst'" />
  <div v-else class="app-frame">
    <DevTestScale9  v-if="devTest === 'scale9'" />
    <DevTestResult  v-else-if="devTest === 'result'" />
    <template v-else>
      <div v-if="loadError" class="load-error">
        <p>{{ loadError }}</p>
        <button @click="loadError = ''; loadQuestionnaire()">Nochmal versuchen</button>
      </div>
      <IntroScreen    v-else-if="screen === 'intro'" @start="start" />
      <QuestionScreen v-else-if="screen === 'q'" />
      <ResultScreen   v-else />
    </template>
  </div>
</template>

<style scoped>
.app-frame {
  width:100%; max-width:480px;
  min-height:100dvh;
  display:flex; flex-direction:column;
  background:var(--color-bg);
}
.load-error {
  flex:1; display:flex; flex-direction:column;
  align-items:center; justify-content:center; gap:16px; padding:24px;
  text-align:center; color:var(--color-ink2);
}
.load-error button {
  padding:10px 24px; border-radius:var(--radius-btn);
  border:2px solid var(--color-ink); background:var(--color-card);
  font-family:inherit; font-size:16px; font-weight:700; cursor:pointer;
}
</style>
