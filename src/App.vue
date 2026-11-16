<script setup>
import { onMounted } from "vue";
import { useRouter } from "vue-router";
import registerTheme from "@utils/registerTheme";
import fetchNui from "@utils/fetchNui";
import { useSettingsStore } from "@stores/settings";
import { notify } from "@stores/notifications";
import { theme } from "@stores/theme";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyboard } from "@composables/useKeyboard";
import Toasts from "@components/Toasts.vue";
import MenuLink from "@components/MenuLink.vue";
import Card from "@components/Card.vue";
import Brand from "@icons/Brand.vue";
import Scribble from "@icons/Scribble.vue";
import Grid from "@icons/Grid.vue";
import Invoice from "@icons/Invoice.vue";
import Fine from "@icons/Fine.vue";
import Tax from "@icons/Tax.vue";
import Goals from "@icons/Goals.vue";
import Transactions from "@icons/Transactions.vue";

const router = useRouter();
const settings = useSettingsStore();

const onAvatarError = (e) => {
  e.target.src = "./images/user.svg";
};

useNuiEvent("Open", (payload) => {
  router.push({ name: "Home" });
  const { Passport, Name } = payload;
  settings.passport = Passport;
  settings.name = Name;
  settings.display = true;
  fetchNui("Avatar", undefined, "mugshot").then((response) => {
    if (response) settings.avatar = response;
  });
});

useNuiEvent("Close", () => {
  settings.display = false;
});

useNuiEvent("Notify", (payload) => {
  const { Title, Message, Type } = payload ?? {};
  if (Message) notify({ type: Type, title: Title, text: Message });
});

useKeyboard("Escape", () => {
  if (settings.display) {
    fetchNui("Close");
    settings.display = false;
  }
});

onMounted(() => {
  registerTheme({
    main: {
      rgb: true,
      fromTo: true,
      hover: true,
      grayscaleCheck: true,
      default: "#5865f2",
    },
    mainText: { rgb: true, default: "#ffffff" },
    currency: { variable: "currency", default: "$" },
    groups: { variable: "groups", default: {} },
  });
});
</script>

<template>
  <div class="size-full flex items-center justify-center">
    <Transition name="fade">
      <div
        v-if="settings.display"
        class="absolute z-0 top-0 left-0 size-full bg-default pointer-events-none"
      >
        <div class="opacity-50">
          <Scribble
            :class="[
              'absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          ></div>
          <Scribble
            :class="[
              'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          ></div>
          <Scribble
            :class="[
              'absolute -bottom-[14.5rem] -right-[12rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          ></div>
          <Scribble
            :class="[
              'absolute -bottom-[12.5rem] -right-[5.75rem] w-[36rem] h-[35rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[20.5rem] -right-[17.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          ></div>
        </div>
      </div>
    </Transition>
    <Transition name="zoom">
      <div
        v-if="settings.display"
        class="relative w-[87rem] h-[51rem] rounded-2xl p-10 flex flex-col gap-10 bg-from/90 ring-1 ring-white/10"
      >
        <div class="flex items-center justify-between gap-4">
          <Brand
            :class="['w-28', theme.grayscale ? 'text-white/30' : 'text-main']"
          />
          <Card class="py-2 px-3 flex items-center justify-center gap-6">
            <MenuLink name="Home" title="Página inicial" :icon="Grid" />
            <MenuLink name="Invoices" title="Faturas" :icon="Invoice" />
            <MenuLink name="Fines" title="Multas" :icon="Fine" />
            <MenuLink name="Taxes" title="Impostos" :icon="Tax" />
            <MenuLink name="Investments" title="Investimentos" :icon="Goals" />
            <MenuLink
              name="Transactions"
              title="Transações"
              :icon="Transactions"
            />
          </Card>
          <div class="flex items-center gap-4 overflow-hidden">
            <div class="flex flex-col items-end text-right overflow-hidden">
              <p class="text-sm text-white/50">Olá, seja bem-vindo(a)</p>
              <p class="font-semibold truncate">{{ settings.name }}</p>
            </div>
            <div class="size-12 min-w-12">
              <img
                :src="settings.avatar ?? './images/user.svg'"
                class="w-full h-full rounded-full object-cover object-center"
                @error="onAvatarError"
              />
            </div>
          </div>
        </div>
        <div class="relative flex-1 overflow-hidden">
          <router-view v-slot="{ Component }">
            <Transition name="fade">
              <component
                :is="Component"
                class="absolute top-0 left-0 size-full"
              />
            </Transition>
          </router-view>
        </div>
      </div>
    </Transition>
    <Toasts />
  </div>
</template>
