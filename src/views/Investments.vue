<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { Swiper, SwiperSlide } from "swiper/vue";
import { FreeMode, Mousewheel } from "swiper/modules";
import fetchNui from "@utils/fetchNui";
import formatDate from "@utils/formatDate";
import { theme } from "@stores/theme";
import { notify } from "@stores/notifications";
import PageTitle from "@components/PageTitle.vue";
import Card from "@components/Card.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Dialog from "@components/Dialog.vue";
import HomeItemInput from "@components/HomeItemInput.vue";
import Spinner from "@icons/Spinner.vue";
import Goals from "@icons/Goals.vue";
import Wallet from "@icons/Wallet.vue";
import ChartIncrease from "@icons/ChartIncrease.vue";
import AnalyticsUp from "@icons/AnalyticsUp.vue";
import Investment from "@icons/Investment.vue";
import Clock from "@icons/Clock.vue";
import Check from "@icons/Check.vue";

const loading = ref(true);
const balance = ref(0);
const plans = ref([]);
const investments = ref([]);

const selectedPlanId = ref(null);
const investValue = ref("");
const investLoading = ref(false);

const now = ref(Math.floor(Date.now() / 1000));
let timer = null;

const swiperModules = [FreeMode, Mousewheel];

const selectedPlan = computed(
  () => plans.value.find((p) => p.Id === selectedPlanId.value) || null,
);

const totalInvested = computed(() =>
  investments.value.reduce((acc, i) => acc + i.Value, 0),
);

const expectedReturn = computed(() =>
  investments.value.reduce(
    (acc, i) => acc + Math.floor(i.Value * (1 + i.Rate / 100)),
    0,
  ),
);

const progress = (inv) => {
  const span = inv.Maturity - inv.Date;
  if (span <= 0) return 100;
  const pct = ((now.value - inv.Date) / span) * 100;
  return Math.min(100, Math.max(0, pct));
};

const matured = (inv) => now.value >= inv.Maturity;

const readyList = computed(() => investments.value.filter((i) => matured(i)));
const pendingList = computed(() =>
  investments.value.filter((i) => !matured(i)),
);

const timeLeft = (inv) => {
  const s = inv.Maturity - now.value;
  if (s <= 0) return "Disponível";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  const sec = s % 60;
  return `${m}m ${sec}s`;
};

const fmt = (value) => new Intl.NumberFormat("pt-BR").format(value || 0);

const grossReturn = (inv) => Math.floor(inv.Value * (1 + inv.Rate / 100));
const profit = (inv) => grossReturn(inv) - inv.Value;

const invest = () => {
  if (investLoading.value) return;
  const value = parseInt(investValue.value.replace(/\D/g, ""));
  if (!selectedPlanId.value)
    return notify({
      type: "vermelho",
      title: "Erro",
      text: 'Selecione um <b class="text-white">plano</b> antes de investir.',
    });
  if (value <= 0 || isNaN(value))
    return notify({
      type: "vermelho",
      title: "Erro",
      text: 'Digite um <b class="text-white">valor válido</b> para investir.',
    });
  if (selectedPlan.value?.Min && value < selectedPlan.value.Min)
    return notify({
      type: "vermelho",
      title: "Erro",
      text: `O valor mínimo do plano <b class="text-white">${selectedPlan.value.Name}</b> é <b class="text-white">${theme.value.currency}${fmt(selectedPlan.value.Min)}</b>.`,
    });
  if (selectedPlan.value?.Max && value > selectedPlan.value.Max)
    return notify({
      type: "vermelho",
      title: "Erro",
      text: `O valor máximo do plano <b class="text-white">${selectedPlan.value.Name}</b> é <b class="text-white">${theme.value.currency}${fmt(selectedPlan.value.Max)}</b>.`,
    });
  if (value > balance.value)
    return notify({
      type: "vermelho",
      title: "Erro",
      text: `Saldo <b class="text-white">insuficiente</b>. Você tem <b class="text-white">${theme.value.currency}${fmt(balance.value)}</b> disponível.`,
    });
  investLoading.value = true;
  fetchNui("CreateInvestment", { Value: value, PlanId: selectedPlanId.value })
    .then((response) => {
      if (!response)
        return notify({
          type: "vermelho",
          title: "Erro",
          text: "Ocorreu um erro desconhecido ao criar o investimento.",
        });
      if (typeof response === "object" && "Error" in response)
        return notify({
          type: "vermelho",
          title: "Erro",
          text: response.Error || "Ocorreu um erro ao criar o investimento.",
        });
      const { Balance, Investments } = response;
      balance.value = Balance;
      investments.value = Investments;
      investValue.value = "";
    })
    .finally(() => (investLoading.value = false));
};

const showCollect = ref(false);
const collectId = ref(null);
const collectLoading = ref(false);

const collectTarget = computed(
  () => investments.value.find((i) => i.Id === collectId.value) || null,
);

const toggleCollect = (id) => {
  if (id) {
    collectLoading.value = false;
    collectId.value = id;
    showCollect.value = true;
  } else {
    showCollect.value = false;
  }
};

const collect = () => {
  if (collectLoading.value || !collectId.value) return;
  collectLoading.value = true;
  fetchNui("CollectInvestment", { Id: collectId.value })
    .then((response) => {
      if (!response)
        return notify({
          type: "vermelho",
          title: "Erro",
          text: "Ocorreu um erro desconhecido ao coletar o investimento.",
        });
      if (typeof response === "object" && "Error" in response)
        return notify({
          type: "vermelho",
          title: "Erro",
          text: response.Error || "Ocorreu um erro ao coletar o investimento.",
        });
      const { Balance, Investments } = response;
      balance.value = Balance;
      investments.value = Investments;
    })
    .finally(() => toggleCollect(null));
};

onMounted(() => {
  loading.value = true;
  fetchNui("Investments")
    .then((response) => {
      if (response) {
        balance.value = response.Balance || 0;
        plans.value = response.Plans || [];
        investments.value = response.Investments || [];
        if (plans.value.length > 0) selectedPlanId.value = plans.value[0].Id;
      }
    })
    .finally(() => (loading.value = false));
  timer = setInterval(() => {
    now.value = Math.floor(Date.now() / 1000);
  }, 1000);
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageTitle title="Investimentos" :icon="Goals" />
    <Card v-if="loading" class="flex-1">
      <Loading text="Buscando investimentos..." />
    </Card>
    <div v-else class="flex-1 overflow-hidden grid grid-cols-2 gap-6">
      <div class="overflow-hidden flex flex-col gap-6">
        <Card class="flex-1 p-6 flex flex-col gap-6 overflow-hidden">
          <div class="flex items-center gap-4">
            <Goals
              :class="[
                'size-8 min-w-8',
                theme.grayscale ? 'text-white' : 'text-main',
              ]"
            />
            <div class="text-left">
              <p class="text-lg font-bold">Novo investimento</p>
              <p class="text-sm opacity-50">
                Escolha um plano e invista seu dinheiro
              </p>
            </div>
          </div>
          <div class="flex-1 overflow-hidden p-0.5">
            <Swiper
              v-if="plans.length > 0"
              class="size-full"
              :modules="swiperModules"
              slides-per-view="auto"
              :space-between="12"
              :free-mode="true"
              :mousewheel="true"
            >
              <SwiperSlide
                v-for="plan in plans"
                :key="`plan-${plan.Id}`"
                class="!w-56 !h-auto"
              >
                <div
                  :class="[
                    'relative size-full p-4 rounded-xl transition-colors cursor-pointer flex flex-col',
                    selectedPlanId === plan.Id
                      ? theme.grayscale
                        ? 'bg-white/[0.06] ring-1 ring-white/70'
                        : 'bg-main/[0.07] ring-1 ring-main/70'
                      : 'bg-white/[0.025] ring-1 ring-white/5 hover:bg-white/[0.05]',
                  ]"
                  @click="selectedPlanId = plan.Id"
                >
                  <div class="flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                      <div
                        :class="[
                          'size-10 min-w-10 rounded-lg flex items-center justify-center transition-colors',
                          selectedPlanId === plan.Id
                            ? theme.grayscale
                              ? 'bg-white text-from'
                              : 'bg-main text-mainText'
                            : theme.grayscale
                              ? 'bg-white/10 text-white'
                              : 'bg-main/10 text-main',
                        ]"
                      >
                        <AnalyticsUp class="size-5" />
                      </div>
                      <div class="min-w-0">
                        <p class="font-semibold text-sm truncate">
                          {{ plan.Name }}
                        </p>
                        <div
                          class="flex items-center gap-1.5 text-xs text-white/50"
                        >
                          <Clock class="size-3.5 min-w-3.5" />
                          {{ Math.floor((plan.Duration || 0) / 3600) }}h
                        </div>
                      </div>
                    </div>
                    <div
                      v-if="selectedPlanId === plan.Id"
                      :class="[
                        'size-5 min-w-5 rounded-full flex items-center justify-center',
                        theme.grayscale
                          ? 'bg-white text-from'
                          : 'bg-main text-mainText',
                      ]"
                    >
                      <Check class="size-3" />
                    </div>
                  </div>
                  <div class="mt-4">
                    <p
                      :class="[
                        'text-3xl font-bold leading-none',
                        selectedPlanId === plan.Id && !theme.grayscale
                          ? 'text-main'
                          : 'text-white',
                      ]"
                    >
                      +{{ plan.Rate }}%
                    </p>
                    <p class="text-xs mt-1 text-white/40">de rendimento</p>
                  </div>
                  <div class="flex-1"></div>
                  <div
                    class="mt-3 pt-3 border-t border-dashed border-white/10 flex items-center justify-between text-xs"
                  >
                    <span class="text-white/40">Faixa</span>
                    <span class="font-semibold text-white/80">
                      {{ theme.currency }}{{ fmt(plan.Min) }} –
                      {{ theme.currency }}{{ fmt(plan.Max) }}
                    </span>
                  </div>
                </div>
              </SwiperSlide>
            </Swiper>
            <Empty v-else text="Nenhum plano disponível." />
          </div>
          <HomeItemInput
            :disabled="investLoading"
            v-model="investValue"
            placeholder="Digite o valor do investimento"
            is-currency
          />
          <button
            :class="[
              'w-full rounded-md p-2 transition-colors flex items-center justify-center gap-4 disabled:pointer-events-none',
              theme.grayscale
                ? 'bg-white text-form hover:bg-neutral-300'
                : 'bg-main text-mainText hover:bg-mainHover disabled:bg-main/50',
            ]"
            @click="invest"
            :disabled="investLoading"
          >
            <Spinner v-if="investLoading" class="size-4 min-w-4" />
            <p>Investir</p>
          </button>
        </Card>
        <div class="grid grid-cols-2 gap-6">
          <Card class="py-3 px-4 flex items-center gap-3 overflow-hidden">
            <div
              :class="[
                'size-10 min-w-10 rounded-lg flex items-center justify-center',
                theme.grayscale
                  ? 'bg-white/10 text-white'
                  : 'bg-main/10 text-main',
              ]"
            >
              <Wallet class="size-5" />
            </div>
            <div class="flex-1 overflow-hidden">
              <p class="text-white/50 text-sm">Total investido</p>
              <p class="text-xl font-semibold truncate">
                {{ theme.currency }}{{ fmt(totalInvested) }}
              </p>
            </div>
          </Card>
          <Card class="py-3 px-4 flex items-center gap-3 overflow-hidden">
            <div
              :class="[
                'size-10 min-w-10 rounded-lg flex items-center justify-center',
                theme.grayscale
                  ? 'bg-white/10 text-white'
                  : 'bg-main/10 text-main',
              ]"
            >
              <ChartIncrease class="size-5" />
            </div>
            <div class="flex-1 overflow-hidden">
              <p class="text-white/50 text-sm">Retorno previsto</p>
              <p class="text-xl font-semibold truncate">
                {{ theme.currency }}{{ fmt(expectedReturn) }}
              </p>
            </div>
          </Card>
        </div>
      </div>
      <Card
        class="h-full p-4 overflow-hidden overflow-y-auto scrollbar-hide space-y-6"
      >
        <Empty
          v-if="investments.length <= 0"
          text="Você não possui investimentos ativos."
        />

        <!-- Prontos para coletar -->
        <div v-if="readyList.length > 0" class="space-y-3">
          <div class="flex items-center gap-2 px-1">
            <span class="size-1.5 rounded-full bg-emerald-400"></span>
            <p
              class="text-xs font-semibold uppercase tracking-wide text-white/50"
            >
              Prontos para coletar
            </p>
            <span class="text-xs text-white/30">{{ readyList.length }}</span>
          </div>
          <div
            v-for="inv in readyList"
            :key="`ready-${inv.Id}`"
            class="p-4 rounded-xl ring-1 ring-emerald-500/30 bg-emerald-500/[0.06] space-y-4"
          >
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <div
                  :class="[
                    'size-12 min-w-12 rounded-md ring-1 ring-white/[0.08] bg-white/[0.02] flex items-center justify-center',
                    theme.grayscale ? 'text-white' : 'text-emerald-400',
                  ]"
                >
                  <Investment class="size-6" />
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <span
                      :class="[
                        'shrink-0 rounded py-0.5 px-2 text-xs',
                        theme.grayscale
                          ? 'bg-white text-from'
                          : 'bg-emerald-500 text-white',
                      ]"
                      >#{{ inv.Id }}</span
                    >
                    <p class="font-semibold truncate leading-tight">
                      {{ inv.Plan }}
                    </p>
                  </div>
                  <p class="text-xs text-white/40 mt-0.5">
                    Investido
                    <span class="text-white/70 font-medium"
                      >{{ theme.currency }}{{ fmt(inv.Value) }}</span
                    >
                  </p>
                </div>
              </div>
              <div class="text-right">
                <p class="text-white/40 text-xs">Você recebe</p>
                <p class="text-lg font-bold text-emerald-400">
                  {{ theme.currency }}{{ fmt(grossReturn(inv)) }}
                </p>
              </div>
            </div>
            <button
              class="w-full rounded-md py-1.5 px-4 text-sm font-medium transition-colors bg-emerald-500 text-white hover:bg-emerald-600 flex items-center justify-center gap-2"
              @click="toggleCollect(inv.Id)"
            >
              Coletar
              <span class="opacity-80"
                >(+{{ theme.currency }}{{ fmt(profit(inv)) }})</span
              >
            </button>
          </div>
        </div>

        <!-- Em andamento -->
        <div v-if="pendingList.length > 0" class="space-y-3">
          <div class="flex items-center gap-2 px-1">
            <span
              :class="[
                'size-1.5 rounded-full',
                theme.grayscale ? 'bg-white/50' : 'bg-main',
              ]"
            ></span>
            <p
              class="text-xs font-semibold uppercase tracking-wide text-white/50"
            >
              Em andamento
            </p>
            <span class="text-xs text-white/30">{{ pendingList.length }}</span>
          </div>
          <div
            v-for="inv in pendingList"
            :key="`pending-${inv.Id}`"
            class="px-4 py-3 rounded-xl ring-1 ring-white/5 bg-white/[0.025] space-y-2.5"
          >
            <div class="flex items-center justify-between gap-3 text-sm">
              <div class="flex items-center gap-1.5 min-w-0">
                <span
                  :class="[
                    'shrink-0 rounded py-0.5 px-2 text-xs',
                    theme.grayscale
                      ? 'bg-white text-from'
                      : 'bg-main text-mainText',
                  ]"
                  >#{{ inv.Id }}</span
                >
                <p class="font-medium truncate">{{ inv.Plan }}</p>
              </div>
              <span
                :class="[
                  'text-xs font-medium whitespace-nowrap',
                  theme.grayscale ? 'text-white/70' : 'text-main',
                ]"
                >+{{ inv.Rate }}%</span
              >
            </div>
            <div class="flex items-center gap-3">
              <span class="whitespace-nowrap text-xs font-bold"
                >{{ Math.round(progress(inv)) }}%</span
              >
              <div
                class="w-full h-1 bg-white/[0.08] rounded-full overflow-hidden"
              >
                <div
                  :class="[
                    'max-w-full h-full rounded-full transition-all',
                    theme.grayscale ? 'bg-white' : 'bg-main',
                  ]"
                  :style="{ width: `${progress(inv)}%` }"
                ></div>
              </div>
            </div>
            <div class="flex items-center justify-between gap-3 text-xs">
              <span class="text-white/50">
                {{ theme.currency }}{{ fmt(inv.Value) }}
                <span class="text-white/30">→</span>
                <span
                  :class="theme.grayscale ? 'text-white/70' : 'text-main'"
                  >{{ theme.currency }}{{ fmt(grossReturn(inv)) }}</span
                >
              </span>
              <span class="flex items-center gap-1.5 text-white/40">
                <Clock class="size-3.5 min-w-3.5" />
                {{ timeLeft(inv) }}
              </span>
            </div>
          </div>
        </div>
      </Card>
    </div>
    <Dialog
      :show="showCollect"
      :icon="Goals"
      title="Coletar investimento"
      confirm-text="Confirmar"
      @close="toggleCollect(null)"
      @confirm="collect"
      :loading="collectLoading"
    >
      <p class="text-white/50 text-center">
        Deseja coletar este investimento e receber
        <span class="font-bold text-white"
          >{{ theme.currency
          }}{{
            fmt(
              Math.floor(
                (collectTarget?.Value || 0) *
                  (1 + (collectTarget?.Rate || 0) / 100),
              ),
            )
          }}</span
        >?
      </p>
    </Dialog>
  </div>
</template>
