<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useSurvey } from '../composables/useSurvey'

const props = defineProps<{ loading?: boolean }>()
const emit = defineEmits<{ start: [] }>()
const { clearSavedState } = useSurvey()

function clearAndStart() {
  clearSavedState()
  emit('start')
}

const N      = 12
const CYCLE  = 8400   // ms per full rotation
const SIZE   = 220    // container size px
const RADIUS = 82     // image center distance from container center
const ISIZE  = 44     // image width/height

const currentIdx = ref(0)
let startTime = 0, rafId = 0

function tick() {
  const angle = ((Date.now() - startTime) % CYCLE) / CYCLE * 360
  currentIdx.value = Math.round(angle / 30) % N
  rafId = requestAnimationFrame(tick)
}

// ── Phasiertes Lade-Feedback ────────────────────────────────────────────────
const loadPhase = ref(0)  // 0 = bereit, 1 = kurz laden, 2 = lange laden
let phaseTimer: ReturnType<typeof setTimeout> | undefined

watch(() => props.loading, (val) => {
  clearTimeout(phaseTimer)
  if (val) {
    loadPhase.value = 1
    phaseTimer = setTimeout(() => { loadPhase.value = 2 }, 2500)
  } else {
    loadPhase.value = 0
  }
}, { immediate: true })

const loadHint = [
  '',
  'Fragebogen wird geladen …',
  'Das dauert etwas länger – bitte warten …',
]

onMounted(()  => { startTime = Date.now(); rafId = requestAnimationFrame(tick) })
onUnmounted(() => { cancelAnimationFrame(rafId); clearTimeout(phaseTimer) })

const positions = Array.from({ length: N }, (_, i) => {
  const a = (i * 30 - 90) * Math.PI / 180
  const c = SIZE / 2
  return { left: c + RADIUS * Math.cos(a) - ISIZE / 2, top: c + RADIUS * Math.sin(a) - ISIZE / 2 }
})
</script>

<template>
  <div class="intro">

    <div class="radar-wrap" :style="{ width: SIZE + 'px', height: SIZE + 'px' }">
      <div class="radar-sweep" :style="{ animationDuration: CYCLE + 'ms' }" />
      <div class="radar-center" />
      <img
        v-for="(pos, i) in positions"
        :key="i"
        :src="`/intro-pics/intro${i + 1}.jpg`"
        :alt="`Bild ${i + 1}`"
        class="radar-img"
        :class="{ active: currentIdx === i }"
        :style="{ left: pos.left + 'px', top: pos.top + 'px', width: ISIZE + 'px', height: ISIZE + 'px' }"
      />
    </div>

    <h1 class="intro-title">Wie geht es Ihnen im Alltag?</h1>
    <p class="intro-text">
      Dieser Fragebogen hilft uns zu verstehen, was Ihnen im Alltag schwerfällt
      und was Sie unterstützt. Es gibt keine richtigen oder falschen Antworten.
    </p>

    <button class="start-btn" :disabled="loading || undefined" @click="$emit('start')">
      Los geht's →
    </button>

    <p v-if="loadPhase > 0" class="load-hint" aria-live="polite">
      {{ loadHint[loadPhase] }}
    </p>
    <button v-else class="clear-btn" @click="clearAndStart">Neu starten (Antworten löschen)</button>
  </div>
</template>

<style scoped>
.intro {
  flex:1; display:flex; flex-direction:column;
  align-items:center; padding:24px 20px 32px;
  max-width:480px; margin:0 auto; gap:20px;
}

.radar-wrap {
  position: relative;
  border-radius: 50%;
  background: var(--color-card);
  border: 1.5px solid var(--color-border);
  flex-shrink: 0;
}

.radar-sweep {
  position: absolute; inset: 0; border-radius: 50%;
  background: conic-gradient(
    transparent 0deg 290deg,
    rgba(224,135,95,.06) 290deg,
    rgba(224,135,95,.20) 350deg,
    rgba(224,135,95,.45) 360deg
  );
  animation: sweep linear infinite;
}
@keyframes sweep {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}

.radar-center {
  position: absolute; left: 50%; top: 50%;
  transform: translate(-50%,-50%);
  width: 7px; height: 7px; border-radius: 50%;
  background: var(--color-accent);
  box-shadow: 0 0 6px var(--color-accent);
}

.radar-img {
  position: absolute;
  border-radius: 8px;
  object-fit: cover;
  filter: blur(1.5px) brightness(.75);
  opacity: 0.4;
  transition: filter .25s, opacity .25s, box-shadow .25s;
}
.radar-img.active {
  filter: none;
  opacity: 1;
  box-shadow: 0 2px 10px rgba(0,0,0,.25);
  z-index: 1;
}

.intro-title { font-size:28px; font-weight:700; text-align:center; margin:0; }
.intro-text  { font-size:18px; text-align:center; color:var(--color-ink2); margin:0; }
.start-btn {
  width:100%; min-height:66px; margin-top:auto;
  background:var(--color-accent); color:var(--color-ink);
  border:3px solid var(--color-ink); border-radius:18px;
  font-family:inherit; font-size:23px; font-weight:700; cursor:pointer;
  box-shadow:0 4px 0 rgba(0,0,0,.18);
  transition: opacity .2s;
}
.start-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: none;
}
.load-hint {
  font-size:14px; color:var(--color-ink4); text-align:center; margin:0;
  animation: pulse 1.8s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { opacity: .45; }
  50%       { opacity: 1; }
}
.clear-btn {
  background:none; border:none; cursor:pointer;
  font-family:inherit; font-size:14px; color:var(--color-ink4);
  text-decoration:underline; padding:4px;
}
</style>
