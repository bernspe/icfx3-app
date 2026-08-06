<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { resolveIcon } from '../composables/useIcon'

const props = defineProps<{ icon?: string | null; label?: string }>()

const resolved = computed(() => resolveIcon(props.icon))
</script>

<template>
  <div class="illus-box">
    <!-- ICF photo or external URL -->
    <img
      v-if="resolved?.type === 'icf' || resolved?.type === 'url'"
      :src="(resolved as any).url"
      :alt="label ?? ''"
    />
    <!-- Iconify icon -->
    <Icon
      v-else-if="resolved?.type === 'iconify'"
      :icon="(resolved as any).name"
      style="font-size:clamp(40px, 10dvh, 80px); color:var(--color-ink3)"
    />
    <!-- Inline SVG -->
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div v-else-if="resolved?.type === 'svg'" v-html="(resolved as any).content" />
    <!-- Placeholder -->
    <div v-else class="illus-placeholder">
      <span>{{ label ?? '?' }}</span>
    </div>
  </div>
</template>

<style scoped>
.illus-box {
  height: clamp(72px, 18dvh, 172px);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: var(--radius-card);
  background: var(--color-card);
}
.illus-box img {
  max-height: 100%;
  max-width: 100%;
  object-fit: contain;
}
.illus-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px dashed var(--color-border);
  border-radius: var(--radius-card);
  color: var(--color-ink4);
  font-size: 14px;
}
</style>
