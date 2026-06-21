<script setup>
import { useRoute } from "vue-router";
import { theme } from "@stores/theme";
import vTooltip from "@directives/tooltip";

defineProps({
  name: {},
  title: {},
  icon: {},
});

const route = useRoute();
</script>

<template>
  <router-link
    v-tooltip="title"
    :to="{ name: name }"
    :class="[
      'rounded p-1.5 transition-colors',
      route.name === name || route.meta?.route === name
        ? theme.grayscale
          ? 'text-white'
          : 'text-main'
        : 'text-white/50 hover:text-white',
    ]"
  >
    <component :is="icon" class="w-5 h-5 min-w-max" />
  </router-link>
</template>
