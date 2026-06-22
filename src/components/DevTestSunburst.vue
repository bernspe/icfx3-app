<script setup lang="ts">
// ponytail: dev-only — replicates icfx3 App.vue layout exactly to compare rendering
import { ref, onMounted } from 'vue'
import IcfxSunburstV2 from '@icfx3/components/IcfxSunburstV2.vue'
import { resolveNodeIcons, fetchIconSuggestions } from '../composables/useIcon'
import type { IcfNode } from '@icfx3/types'

const sections = ref<IcfNode[]>([])
const activeSectionIdx = ref(0)
const loading = ref(true)
const error = ref('')
const mockNonce = ref(0)

const UPLOAD_SERVER = import.meta.env.VITE_UPLOAD_SERVER ?? ''

async function load() {
  try {
    const res = await fetch(`${UPLOAD_SERVER}/php/get_original.php`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    const variant = Object.values(data.variants)[0] as { nodes: IcfNode[] }
    const raw = variant.nodes.filter((n): n is IcfNode => n.type === 'section')
    await fetchIconSuggestions(raw)
    sections.value = raw.map(resolveNodeIcons)
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

function walkNodes(nodes: IcfNode[], fn: (n: IcfNode) => void) {
  for (const n of nodes) {
    fn(n)
    if (n.children?.length) walkNodes(n.children, fn)
  }
}

function mockRatings() {
  walkNodes(sections.value, (n) => {
    if (n.options && n.options.length > 1)
      n.selectedIdx = Math.floor(Math.random() * n.options.length)
  })
  mockNonce.value++
}

function clearRatings() {
  walkNodes(sections.value, (n) => { n.selectedIdx = null })
  mockNonce.value++
}

onMounted(load)
</script>

<template>
  <div class="min-h-dvh bg-gray-50 flex flex-col items-center p-4">
    <div style="font-size:13px;font-weight:700;color:#8a847a;margin-bottom:12px">
      DEV TEST — IcfxSunburstV2 (icfx3-Layout)
    </div>

    <div class="flex gap-2 justify-center mb-4">
      <button
        class="px-4 py-1.5 rounded-lg text-sm font-medium bg-indigo-600 text-white shadow-sm cursor-pointer"
        @click="mockRatings"
      >Mock Ratings</button>
      <button
        class="px-4 py-1.5 rounded-lg text-sm font-medium bg-white text-gray-600 border border-gray-300 cursor-pointer"
        @click="clearRatings"
      >Zurücksetzen</button>
    </div>

    <p v-if="error" style="color:#b91c1c;font-size:14px">{{ error }}</p>
    <p v-else-if="loading" style="color:#9a938a;font-size:14px">Lade Daten…</p>

    <IcfxSunburstV2
      v-if="sections.length"
      :key="'v2-' + mockNonce"
      :sections="sections"
      :active-section-idx="activeSectionIdx"
      @select-section="activeSectionIdx = $event"
    />
  </div>
</template>
