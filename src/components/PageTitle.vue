<script setup>
import { theme } from "@stores/theme";
import Card from "@components/Card.vue";

defineProps({
  title: {},
  icon: {},
});
</script>

<template>
  <Card class="flex items-center justify-between gap-4 px-6 h-16 min-h-16">
    <div class="flex items-center gap-4">
      <component
        :is="icon"
        :class="[
          'size-6 min-w-6',
          theme.grayscale ? 'text-white/50' : 'text-main',
        ]"
      />
      <h1 class="font-bold text-xl">{{ title }}</h1>
    </div>
    <slot name="append" />
  </Card>
</template>
