<script setup>
import { ref, computed, onMounted } from "vue";
import fetchNui from "@utils/fetchNui";
import formatDate from "@utils/formatDate";
import { theme } from "@stores/theme";
import { notify } from "@stores/notifications";
import PageTitle from "@components/PageTitle.vue";
import Card from "@components/Card.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Dialog from "@components/Dialog.vue";
import Fine from "@icons/Fine.vue";

const loading = ref(true);
const fines = ref([]);
const selectedId = ref(null);

const selected = computed(
  () => fines.value.find((f) => f.Id === selectedId.value) || null,
);
const total = computed(() => fines.value.reduce((acc, f) => acc + f.Value, 0));

const showPayAll = ref(false);
const showPay = ref(false);
const payAllLoading = ref(false);
const payLoading = ref(false);

const togglePayAll = (show) => {
  if (show) payAllLoading.value = false;
  showPayAll.value = show;
};

const payAll = () => {
  if (payAllLoading.value) return;
  payAllLoading.value = true;
  fetchNui("PayAllFines")
    .then((response) => {
      if (!response)
        return notify({
          type: "vermelho",
          title: "Erro",
          text: "Ocorreu um erro desconhecido ao pagar as multas.",
        });
      if (typeof response === "object" && "Error" in response)
        return notify({
          type: "vermelho",
          title: "Erro",
          text: response.Error || "Ocorreu um erro ao pagar as multas.",
        });
      fines.value = [];
      selectedId.value = null;
    })
    .finally(() => togglePayAll(false));
};

const togglePay = (show) => {
  if (show) payLoading.value = false;
  showPay.value = show;
};

const pay = () => {
  if (payLoading.value || !selectedId.value) return;
  payLoading.value = true;
  fetchNui("PayFine", { Id: selectedId.value })
    .then((response) => {
      if (!response)
        return notify({
          type: "vermelho",
          title: "Erro",
          text: "Ocorreu um erro desconhecido ao pagar a multa.",
        });
      if (typeof response === "object" && "Error" in response)
        return notify({
          type: "vermelho",
          title: "Erro",
          text: response.Error || "Ocorreu um erro ao pagar a multa.",
        });
      fines.value = fines.value.filter((f) => f.Id !== selectedId.value);
      selectedId.value = fines.value[0]?.Id || null;
    })
    .finally(() => togglePay(false));
};

onMounted(async () => {
  loading.value = true;
  fetchNui("Fines")
    .then((response) => {
      if (response) {
        fines.value = response;
        if (fines.value.length > 0)
          selectedId.value = fines.value[0]?.Id || null;
      }
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageTitle title="Multas" :icon="Fine" />
    <Card v-if="loading" class="flex-1">
      <Loading text="Buscando multas..." />
    </Card>
    <Card v-else-if="fines.length <= 0" class="flex-1">
      <Empty text="Nenhuma multa para pagar." />
    </Card>
    <div v-else class="flex-1 overflow-hidden grid grid-cols-2 gap-6">
      <div class="overflow-hidden flex flex-col gap-6">
        <Card
          class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-2 p-2"
        >
          <div
            v-for="fine in fines"
            class="border-b border-dashed border-white/20 pb-2 last:border-0 last:pb-0"
            :key="`fine-${fine.Id}`"
          >
            <div
              :class="[
                'size-full py-2 px-4 rounded-md transition-colors',
                selectedId === fine.Id
                  ? 'bg-main text-mainText'
                  : 'hover:bg-white/10 cursor-pointer',
              ]"
              @click="selectedId = fine.Id"
            >
              <p class="font-semibold">
                <span class="opacity-50 font-light">#{{ fine.Id }}</span>
                Registro de multa
              </p>
              <p class="opacity-50 text-xs">{{ formatDate(fine.Date) }}</p>
            </div>
          </div>
        </Card>
        <div class="flex items-stretch gap-4">
          <Card class="flex-1 py-3 px-4 flex items-center gap-4">
            <div class="flex-1 overflow-hidden">
              <p class="text-white/50 text-sm">Total</p>
              <p class="text-xl font-semibold truncate">
                {{ theme.currency
                }}{{ new Intl.NumberFormat("pt-BR").format(total || 0) }}
              </p>
            </div>
            <button
              :class="[
                'rounded-md transition-colors py-2 px-4',
                theme.grayscale
                  ? 'bg-white text-from hover:bg-neutral-300'
                  : 'bg-main text-mainText hover:bg-mainHover',
              ]"
              @click="togglePayAll(true)"
            >
              Pagar Todas
            </button>
          </Card>
        </div>
      </div>
      <Card class="h-full p-6 flex flex-col gap-2">
        <p
          class="text-white/50 text-sm border-b border-dashed border-white/20 pb-2"
        >
          Oficial responsável:
          <span class="text-white"
            >#{{ selected?.Officer?.Passport || "" }} -
            {{ selected?.Officer?.Name || "" }}</span
          >
        </p>
        <p
          class="text-white/50 text-sm border-b border-dashed border-white/20 pb-2"
        >
          Data: <span class="text-white">{{ formatDate(selected?.Date) }}</span>
        </p>
        <p
          class="text-white/50 text-sm border-b border-dashed border-white/20 pb-2"
        >
          Infrações:
          <span class="text-white">{{ selected?.Infractions || "-" }}</span>
        </p>
        <div
          class="flex-1 overflow-hidden flex flex-col gap-2 border-b border-dashed border-white/20 pb-2"
        >
          <p class="text-white/50 text-sm">Descrição</p>
          <p
            :class="[
              'flex-1 overflow-hidden overflow-y-auto scrollbar-hide text-description',
              theme.grayscale ? 'highlight-grayscale' : 'highlight-main',
            ]"
            v-html="selected?.Description || ''"
          ></p>
        </div>
        <p class="text-white/50 text-sm">
          Valor:
          <span class="text-white"
            >{{ theme.currency
            }}{{
              new Intl.NumberFormat("pt-BR").format(selected?.Value || 0)
            }}</span
          >
        </p>
        <button
          :class="[
            'w-full rounded-md transition-colors py-2 px-4',
            theme.grayscale
              ? 'bg-white text-from hover:bg-neutral-300'
              : 'bg-main text-mainText hover:bg-mainHover',
          ]"
          @click="togglePay(true)"
        >
          Pagar
        </button>
      </Card>
    </div>
    <Dialog
      :show="showPayAll"
      :icon="Fine"
      title="Pagar todas"
      confirm-text="Confirmar"
      @close="togglePayAll(false)"
      @confirm="payAll"
      :loading="payAllLoading"
    >
      <p class="text-white/50 text-center">
        Deseja realmente pagar todas as multas no valor de
        <span class="font-bold text-white"
          >{{ theme.currency
          }}{{ new Intl.NumberFormat("pt-BR").format(total || 0) }}</span
        >?
      </p>
    </Dialog>
    <Dialog
      :show="showPay"
      :icon="Fine"
      title="Pagar multa"
      confirm-text="Confirmar"
      @close="togglePay(false)"
      @confirm="pay"
      :loading="payLoading"
    >
      <p class="text-white/50 text-center">
        Deseja realmente pagar esta multa no valor de
        <span class="font-bold text-white"
          >{{ theme.currency
          }}{{
            new Intl.NumberFormat("pt-BR").format(selected?.Value || 0)
          }}</span
        >?
      </p>
    </Dialog>
  </div>
</template>
