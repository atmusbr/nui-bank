<script setup>
import { ref } from "vue";
import { vMaska } from "maska/vue";
import { theme } from "@stores/theme";
import Card from "@components/Card.vue";

defineProps({
  modelValue: {},
  placeholder: {},
  disabled: { type: Boolean, default: false },
  isCurrency: { type: Boolean },
  max: { default: 255 },
});
const emit = defineEmits(["update:modelValue"]);

const inputRef = ref(null);

function onInput(e) {
  emit("update:modelValue", e.target.value);
}

defineExpose({
  focus() {
    inputRef.value?.focus?.();
  },
});
</script>

<template>
  <Card
    :class="[
      'transition',
      theme.grayscale ? 'focus-within:!ring-white' : 'focus-within:!ring-main',
    ]"
  >
    <input
      v-maska="isCurrency ? `${theme.currency}0` : '0'"
      type="text"
      class="bg-transparent w-full p-4 placeholder:text-white/50"
      :placeholder="placeholder"
      :value="modelValue"
      @input="onInput"
      :disabled="disabled"
      :maxlength="max"
      data-maska-tokens="0:\d:multiple"
    />
  </Card>
</template>
