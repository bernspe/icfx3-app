<script setup lang="ts">
defineEmits<{ skip: [] }>()
</script>

<template>
  <div style="text-align:center; margin-top:12px">
    <button
      style="background:none;border:none;cursor:pointer;font-size:16px;color:var(--color-ink4);text-decoration:underline;font-family:inherit;padding:8px 16px"
      @click="$emit('skip')"
    >
      Möchte ich nicht beantworten
    </button>
  </div>
</template>
