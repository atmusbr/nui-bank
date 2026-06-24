<script setup>
import { ref, computed } from "vue";
import fetchNui from "@utils/fetchNui";
import formatDate from "@utils/formatDate";
import { theme } from "@stores/theme";
import { notify } from "@stores/notifications";
import vTooltip from "@directives/tooltip";
import Card from "@components/Card.vue";
import Dialog from "@components/Dialog.vue";
import ArrowReceive from "@icons/ArrowReceive.vue";
import ArrowSend from "@icons/ArrowSend.vue";
import TransferTo from "@icons/TransferTo.vue";
import TransferMe from "@icons/TransferMe.vue";
import Fine from "@icons/Fine.vue";
import Invoice from "@icons/Invoice.vue";
import Tax from "@icons/Tax.vue";
import Goals from "@icons/Goals.vue";
import Investment from "@icons/Investment.vue";
import CreditCard from "@icons/CreditCard.vue";
import Vehicle from "@icons/Vehicle.vue";
import Info from "@icons/Info.vue";

const props = defineProps({ transaction: {} });

const showDialog = ref(false);
const fineData = ref(null);

const toggleFine = (show, id) => {
  if (show && id) {
    fetchNui("GetFine", { Id: parseInt(id) }).then((data) => {
      if (!data)
        return notify({
          type: "error",
          title: "Erro",
          text: "Ocorreu um erro desconhecido ao carregar a multa.",
        });
      if (typeof data === "object" && "Error" in data)
        return notify({
          type: "error",
          title: "Erro",
          text: data.Error || "Ocorreu um erro ao carregar a multa.",
        });
      fineData.value = data;
    });
  }
  showDialog.value = show;
};

const info = computed(() => {
  const ref = props.transaction.Reference;
  switch (props.transaction.Type) {
    case "Deposit":
      return {
        icon: ArrowReceive,
        iconClass: "bg-green-500/20 text-green-400",
        text: "Efetuou um depósito",
      };
    case "Withdraw":
      return {
        icon: ArrowSend,
        iconClass: "bg-red-500/20 text-red-400",
        text: "Efetuou um saque",
      };
    case "TransferTo":
      return {
        icon: TransferTo,
        iconClass: "bg-orange-500/20 text-orange-400",
        text: `Efetuou uma transferência para <b>${ref || "outra conta"}</b>`,
      };
    case "TransferMe":
      return {
        icon: TransferMe,
        iconClass: "bg-yellow-500/20 text-yellow-400",
        text: `Recebeu uma transferência de <b>${ref || "outra conta"}</b>`,
      };
    case "Fine":
      return {
        icon: Fine,
        iconClass: "bg-violet-500/20 text-violet-400",
        text: `Pagou a multa de registro <b>#${ref || "desconhecido"}</b>`,
      };
    case "InvoiceMe":
      return {
        icon: Invoice,
        iconClass: "bg-blue-500/20 text-blue-400",
        text: `Recebeu a fatura <b>${ref && Array.isArray(ref) && ref[0] ? ref[0] : "desconhecida"}</b> de <b>${ref && Array.isArray(ref) && ref[1] ? ref[1] : "desconhecido"}</b>`,
      };
    case "InvoiceTo":
      return {
        icon: Invoice,
        iconClass: "bg-blue-500/20 text-blue-400",
        text: `Pagou a fatura <b>${ref && Array.isArray(ref) && ref[0] ? ref[0] : "desconhecida"}</b> para <b>${ref && Array.isArray(ref) && ref[1] ? ref[1] : "desconhecido"}</b>`,
      };
    case "Tax":
      return {
        icon: Tax,
        iconClass: "bg-pink-500/20 text-pink-400",
        text: `Pagou o imposto <b>${ref || "desconhecido"}</b>`,
      };
    case "Goals":
      return {
        icon: Goals,
        iconClass: "bg-lime-500/20 text-lime-400",
        text: `Resgatou a meta de <b>${theme.value.groups[ref]?.Name || ref || "desconhecida"}</b>`,
      };
    case "InvestmentApply":
      return {
        icon: Investment,
        iconClass: "bg-amber-500/20 text-amber-400",
        text: `Aplicou no plano <b>${ref || "de investimento"}</b>`,
      };
    case "InvestmentCollect":
      return {
        icon: Investment,
        iconClass: "bg-emerald-500/20 text-emerald-400",
        text: `Resgatou o investimento <b>${ref || "concluído"}</b>`,
      };
    case "Entry":
      return {
        icon: CreditCard,
        iconClass: "bg-green-500/20 text-green-400",
        text: ref || "Efetuou uma transação",
      };
    case "Exit":
      return {
        icon: CreditCard,
        iconClass: "bg-red-500/20 text-red-400",
        text: ref || "Efetuou uma transação",
      };
    case "Vehicle":
      return {
        icon: Vehicle,
        iconClass: "bg-cyan-500/20 text-cyan-400",
        text: ref || "Efetuou uma transação",
      };
    default:
      return {
        icon: CreditCard,
        iconClass: "bg-white/20",
        text: "Efetuou uma transação",
      };
  }
});
</script>

<template>
  <div class="flex items-center justify-between gap-2">
    <div class="flex items-center gap-2 overflow-hidden">
      <div
        :class="[
          'flex items-center justify-center size-10 p-2 rounded',
          info.iconClass,
        ]"
      >
        <component :is="info.icon" />
      </div>
      <div class="overflow-hidden">
        <div class="flex items-center gap-2">
          <p
            class="text-sm text-white/75 text-description truncate"
            v-html="info.text"
          ></p>
          <button
            v-if="transaction.Type === 'Fine'"
            v-tooltip="'Mais informações'"
            class="text-white/50 hover:text-white"
            @click="toggleFine(true, transaction.Reference)"
          >
            <Info class="size-4 min-w-4" />
          </button>
        </div>
        <p class="text-xs text-white/40">{{ formatDate(transaction.Date) }}</p>
      </div>
    </div>
    <p class="whitespace-nowrap font-bold">
      {{ transaction.Value < 0 ? "-" : "" }}{{ theme.currency
      }}{{ new Intl.NumberFormat("pt-BR").format(Math.abs(transaction.Value)) }}
    </p>
    <Dialog
      v-if="transaction.Type === 'Fine'"
      :show="!!(showDialog && fineData)"
      :icon="Fine"
      title="Registro de multa"
      confirm-text="Fechar"
      @close="toggleFine(false)"
      @confirm="toggleFine(false)"
      :loading="false"
    >
      <Card class="max-h-96 overflow-hidden p-6 flex flex-col gap-2">
        <p
          class="text-white/50 text-sm border-b border-dashed border-white/20 pb-2"
        >
          Oficial responsável:
          <span class="text-white"
            >#{{ fineData?.Officer?.Passport || "" }} -
            {{ fineData?.Officer?.Name || "" }}</span
          >
        </p>
        <p
          class="text-white/50 text-sm border-b border-dashed border-white/20 pb-2"
        >
          Data: <span class="text-white">{{ formatDate(fineData?.Date) }}</span>
        </p>
        <p
          class="text-white/50 text-sm border-b border-dashed border-white/20 pb-2"
        >
          Infrações:
          <span class="text-white">{{ fineData?.Infractions || "-" }}</span>
        </p>
        <div class="flex-1 overflow-hidden flex flex-col gap-2">
          <p class="text-white/50 text-sm">Descrição</p>
          <p
            :class="[
              'flex-1 overflow-hidden overflow-y-auto scrollbar-hide text-description',
              theme.grayscale ? 'highlight-grayscale' : 'highlight-main',
            ]"
            v-html="fineData?.Description || ''"
          ></p>
        </div>
      </Card>
    </Dialog>
  </div>
</template>
