<script setup>
import { ref, computed, onMounted } from "vue";
import { useSettingsStore } from "@stores/settings";
import { theme } from "@stores/theme";
import { notify } from "@stores/notifications";
import fetchNui from "@utils/fetchNui";
import formatDate from "@utils/formatDate";
import validateFields from "@utils/validateFields";
import PageTitle from "@components/PageTitle.vue";
import Card from "@components/Card.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import Invoice from "@icons/Invoice.vue";
import NewInvoice from "@icons/NewInvoice.vue";

const settings = useSettingsStore();

const loading = ref(true);
const invoices = ref([]);
const selectedId = ref(null);

const selected = computed(
  () => invoices.value.find((i) => i.Id === selectedId.value) || null,
);

const showPay = ref(false);
const showCancel = ref(false);
const showCreate = ref(false);
const payLoading = ref(false);
const cancelLoading = ref(false);
const createLoading = ref(false);
const reasonInput = ref(null);

const reason = ref("");
const passport = ref("");
const value = ref("");

const sent = computed(() => invoices.value.filter((i) => i.Mode === "Sent"));
const received = computed(() =>
  invoices.value.filter((i) => i.Mode === "Received"),
);

const togglePay = (show, id) => {
  if (show) payLoading.value = false;
  selectedId.value = id || null;
  showPay.value = show;
};

const pay = () => {
  if (payLoading.value || !selectedId.value) return;
  payLoading.value = true;
  fetchNui("PayInvoice", { Id: selectedId.value })
    .then((response) => {
      if (!response)
        return notify({
          type: "vermelho",
          title: "Erro",
          text: "Ocorreu um erro desconhecido ao pagar a fatura.",
        });
      if (typeof response === "object" && "Error" in response)
        return notify({
          type: "vermelho",
          title: "Erro",
          text: response.Error || "Ocorreu um erro ao pagar a fatura.",
        });
      invoices.value = invoices.value.filter((i) => i.Id !== selectedId.value);
      selectedId.value = invoices.value[0]?.Id || null;
    })
    .finally(() => togglePay(false));
};

const toggleCancel = (show, id) => {
  if (show) cancelLoading.value = false;
  selectedId.value = id || null;
  showCancel.value = show;
};

const cancel = () => {
  if (cancelLoading.value || !selectedId.value) return;
  cancelLoading.value = true;
  fetchNui("CancelInvoice", { Id: selectedId.value })
    .then((response) => {
      if (!response)
        return notify({
          type: "vermelho",
          title: "Erro",
          text: "Ocorreu um erro desconhecido ao cancelar a fatura.",
        });
      if (typeof response === "object" && "Error" in response)
        return notify({
          type: "vermelho",
          title: "Erro",
          text: response.Error || "Ocorreu um erro ao cancelar a fatura.",
        });
      invoices.value = invoices.value.filter((i) => i.Id !== selectedId.value);
      selectedId.value = invoices.value[0]?.Id || null;
    })
    .finally(() => toggleCancel(false));
};

const toggleCreate = (show) => {
  if (show) {
    createLoading.value = false;
    reason.value = "";
    passport.value = "";
    value.value = "";
    setTimeout(() => {
      reasonInput.value?.focus?.();
    }, 100);
  }
  showCreate.value = show;
};

const create = () => {
  const valueParsed = parseInt(value.value.replace(/\D/g, ""));
  const passportParsed = parseInt(passport.value.replace(/\D/g, ""));
  if (
    !createLoading.value &&
    !validateFields([
      { label: "Motivo", value: reason.value },
      { label: "Passaporte", value: passportParsed },
      { label: "Valor", value: valueParsed },
    ])
  ) {
    if (passportParsed === settings.passport)
      return notify({
        type: "vermelho",
        title: "Erro",
        text: "Você não pode criar uma fatura para você mesmo.",
      });
    createLoading.value = true;
    fetchNui("CreateInvoice", {
      Reason: reason.value,
      Passport: passportParsed,
      Value: valueParsed,
    })
      .then((response) => {
        if (!response)
          return notify({
            type: "vermelho",
            title: "Erro",
            text: "Ocorreu um erro desconhecido ao criar a fatura.",
          });
        if (typeof response === "object" && "Error" in response)
          return notify({
            type: "vermelho",
            title: "Erro",
            text: response.Error || "Ocorreu um erro ao criar a fatura.",
          });
        invoices.value.push({
          Id: response.Id,
          Date: Date.now() / 1000,
          Reason: reason.value,
          Value: valueParsed,
          Holder: {
            Passport: response.Holder.Passport,
            Name: response.Holder.Name,
          },
          Mode: "Sent",
        });
      })
      .finally(() => toggleCreate(false));
  }
};

onMounted(async () => {
  loading.value = true;
  fetchNui("Invoices")
    .then((response) => {
      if (response) invoices.value = response;
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageTitle title="Faturas" :icon="Invoice">
      <template v-if="!loading" #append>
        <button
          :class="[
            'rounded-md text-sm transition-colors py-1.5 px-4 flex items-center gap-2',
            theme.grayscale
              ? 'bg-white text-from hover:bg-neutral-300'
              : 'bg-main text-mainText hover:bg-mainHover',
          ]"
          @click="toggleCreate(true)"
        >
          <NewInvoice class="size-4 min-w-4" />
          Nova Fatura
        </button>
      </template>
    </PageTitle>
    <Card v-if="loading" class="flex-1">
      <Loading text="Buscando faturas..." />
    </Card>
    <div v-else class="flex-1 overflow-hidden grid grid-cols-2 gap-6">
      <Card class="flex flex-col p-6 space-y-4">
        <p class="font-bold text-lg">Faturas Recebidas</p>
        <div
          class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-2"
        >
          <Empty v-if="received.length <= 0" text="Nenhuma fatura recebida." />
          <div
            v-for="invoice in received"
            class="border-b border-dashed border-white/20 pb-2 last:border-0 last:pb-0"
            :key="`invoice-${invoice.Id}`"
          >
            <div
              class="size-full py-2 px-4 rounded-md transition-colors hover:bg-white/10 flex items-center justify-between gap-4"
            >
              <div class="flex flex-col items-start">
                <p class="font-semibold">
                  <span class="opacity-50 font-light">#{{ invoice.Id }}</span>
                  {{ invoice.Reason }}
                </p>
                <p class="bg-white/20 py-0.5 px-1 rounded opacity-50 text-xs">
                  #{{ invoice.Holder.Passport }} - {{ invoice.Holder.Name }}
                </p>
                <p class="opacity-50 text-xs">{{ formatDate(invoice.Date) }}</p>
              </div>
              <div class="flex items-center gap-2">
                <p>
                  {{ theme.currency
                  }}{{
                    new Intl.NumberFormat("pt-BR").format(invoice.Value || 0)
                  }}
                </p>
                <button
                  :class="[
                    'rounded-md text-sm transition-colors py-1.5 px-4 flex items-center gap-2',
                    theme.grayscale
                      ? 'bg-white text-from hover:bg-neutral-300'
                      : 'bg-main text-mainText hover:bg-mainHover',
                  ]"
                  @click="togglePay(true, invoice.Id)"
                >
                  Pagar
                </button>
              </div>
            </div>
          </div>
        </div>
      </Card>
      <Card class="flex flex-col p-6 space-y-4">
        <p class="font-bold text-lg">Faturas Enviadas</p>
        <div
          class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-2"
        >
          <Empty v-if="sent.length <= 0" text="Nenhuma fatura enviada." />
          <template v-else>
            <div
              v-for="invoice in sent"
              class="border-b border-dashed border-white/20 pb-2 last:border-0 last:pb-0"
              :key="`invoice-${invoice.Id}`"
            >
              <div
                class="size-full py-2 px-4 rounded-md transition-colors hover:bg-white/10 flex items-center justify-between gap-4"
              >
                <div class="flex flex-col items-start">
                  <p class="font-semibold">
                    <span class="opacity-50 font-light">#{{ invoice.Id }}</span>
                    {{ invoice.Reason }}
                  </p>
                  <p class="bg-white/20 py-0.5 px-1 rounded opacity-50 text-xs">
                    #{{ invoice.Holder.Passport }} - {{ invoice.Holder.Name }}
                  </p>
                  <p class="opacity-50 text-xs">{{
                    formatDate(invoice.Date)
                  }}</p>
                </div>
                <div class="flex items-center gap-2">
                  <p>
                    {{ theme.currency
                    }}{{
                      new Intl.NumberFormat("pt-BR").format(invoice.Value || 0)
                    }}
                  </p>
                  <button
                    class="rounded-md text-sm transition-colors py-1.5 px-4 flex items-center gap-2 bg-red-500 hover:bg-red-600"
                    @click="toggleCancel(true, invoice.Id)"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          </template>
        </div>
      </Card>
    </div>
    <Dialog
      :show="!!(showPay && selected)"
      :icon="Invoice"
      title="Pagar fatura"
      confirm-text="Confirmar"
      @close="togglePay(false)"
      @confirm="pay"
      :loading="payLoading"
    >
      <p class="text-white/50 text-center">
        Deseja realmente pagar a fatura de
        <span class="font-bold text-white"
          >#{{ selected?.Holder?.Passport || "" }} -
          {{ selected?.Holder?.Name || "" }}</span
        >
        referente à
        <span class="font-bold text-white">{{ selected?.Reason || "" }}</span>
        no valor de
        <span class="font-bold text-white"
          >{{ theme.currency
          }}{{
            new Intl.NumberFormat("pt-BR").format(selected?.Value || 0)
          }}</span
        >?
      </p>
    </Dialog>
    <Dialog
      :show="!!(showCancel && selected)"
      :icon="Invoice"
      title="Cancelar fatura"
      confirm-text="Confirmar"
      @close="toggleCancel(false)"
      @confirm="cancel"
      :loading="cancelLoading"
    >
      <p class="text-white/50 text-center">
        Deseja realmente cancelar a fatura para
        <span class="font-bold text-white"
          >#{{ selected?.Holder?.Passport || "" }} -
          {{ selected?.Holder?.Name || "" }}</span
        >
        referente à
        <span class="font-bold text-white">{{ selected?.Reason || "" }}</span>
        no valor de
        <span class="font-bold text-white"
          >{{ theme.currency
          }}{{
            new Intl.NumberFormat("pt-BR").format(selected?.Value || 0)
          }}</span
        >?
      </p>
    </Dialog>
    <Dialog
      :show="showCreate"
      :icon="NewInvoice"
      title="Nova fatura"
      confirm-text="Confirmar"
      @close="toggleCreate(false)"
      @confirm="create"
      :loading="createLoading"
    >
      <div class="space-y-4">
        <Input
          ref="reasonInput"
          v-model="reason"
          label="Motivo"
          placeholder="Motivo da fatura"
        />
        <Input
          v-model="passport"
          label="Passaporte"
          placeholder="Passaporte para quem vai enviar fatura"
          number
        />
        <Input
          v-model="value"
          label="Valor"
          placeholder="Valor da fatura"
          number
        />
      </div>
    </Dialog>
  </div>
</template>
