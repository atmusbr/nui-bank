<script setup>
import { theme } from "@stores/theme";
import Card from "@components/Card.vue";
import Spinner from "@icons/Spinner.vue";

const props = defineProps({
  disabled: { type: Boolean },
  loading: { type: Boolean },
  icon: {},
  title: {},
  description: {},
  buttonText: {},
});
const emit = defineEmits(["confirm"]);

const confirm = () => {
  if (props.loading || props.disabled) return;
  emit("confirm");
};
</script>

<template>
  <Card class="p-6 flex flex-col justify-center gap-6">
    <div class="flex items-center gap-4">
      <component
        :is="icon"
        :class="[
          'size-8 min-w-8',
          theme.grayscale ? 'text-white' : 'text-main',
        ]"
      />
      <div class="text-left">
        <p class="text-lg font-bold">{{ title }}</p>
        <p class="text-sm opacity-50">{{ description }}</p>
      </div>
    </div>
    <slot />
    <button
      :class="[
        'w-full rounded-md p-2 transition-colors flex items-center justify-center gap-4 disabled:pointer-events-none',
        theme.grayscale
          ? 'bg-white text-form hover:bg-neutral-300'
          : 'bg-main text-mainText hover:bg-mainHover disabled:bg-main/50',
      ]"
      @click="confirm"
      :disabled="loading || disabled"
    >
      <Spinner v-if="loading" class="size-4 min-w-4" />
      <p>{{ buttonText }}</p>
    </button>
  </Card>
</template>
