<script setup>
import { ref, onMounted } from "vue";
import { useSettingsStore } from "@stores/settings";
import { theme } from "@stores/theme";
import { notify } from "@stores/notifications";
import fetchNui from "@utils/fetchNui";
import validateFields from "@utils/validateFields";
import Card from "@components/Card.vue";
import HomeItem from "@components/HomeItem.vue";
import HomeItemInput from "@components/HomeItemInput.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import TransactionItem from "@components/TransactionItem.vue";
import Brand from "@icons/Brand.vue";
import ArrowReceive from "@icons/ArrowReceive.vue";
import ArrowSend from "@icons/ArrowSend.vue";
import Transfer from "@icons/Transfer.vue";

const settings = useSettingsStore();

const loading = ref(true);
const balance = ref(0);
const card = ref([]);
const transactions = ref([]);

const depositValue = ref("");
const withdrawValue = ref("");
const transferValue = ref("");
const transferPassport = ref("");

const depositLoading = ref(false);
const withdrawLoading = ref(false);
const transferLoading = ref(false);

const deposit = () => {
  if (depositLoading.value) return;
  const value = parseInt(depositValue.value.replace(/\D/g, ""));
  if (value <= 0 || isNaN(value)) return;
  depositLoading.value = true;
  fetchNui("Deposit", { Value: value })
    .then((response) => {
      if (!response) {
        notify({
          type: "vermelho",
          title: "Erro",
          text: "Ocorreu um erro desconhecido ao realizar o depósito.",
        });
        depositLoading.value = false;
        return;
      }
      if (typeof response === "object" && "Error" in response) {
        notify({
          type: "vermelho",
          title: "Erro",
          text: response.Error || "Ocorreu um erro ao realizar o depósito.",
        });
        depositLoading.value = false;
        return;
      }
      const { Balance, Transactions } = response;
      balance.value = Balance;
      transactions.value = Transactions;
      depositValue.value = "";
      depositLoading.value = false;
    })
    .catch(() => {
      depositValue.value = "";
      depositLoading.value = false;
    });
};

const withdraw = () => {
  if (withdrawLoading.value) return;
  const value = parseInt(withdrawValue.value.replace(/\D/g, ""));
  if (value <= 0 || isNaN(value)) return;
  withdrawLoading.value = true;
  fetchNui("Withdraw", { Value: value })
    .then((response) => {
      if (!response) {
        notify({
          type: "vermelho",
          title: "Erro",
          text: "Ocorreu um erro desconhecido ao realizar o saque.",
        });
        withdrawLoading.value = false;
        return;
      }
      if (typeof response === "object" && "Error" in response) {
        notify({
          type: "vermelho",
          title: "Erro",
          text: response.Error || "Ocorreu um erro ao realizar o saque.",
        });
        withdrawLoading.value = false;
        return;
      }
      const { Balance, Transactions } = response;
      balance.value = Balance;
      transactions.value = Transactions;
      withdrawValue.value = "";
      withdrawLoading.value = false;
    })
    .catch(() => {
      withdrawValue.value = "";
      withdrawLoading.value = false;
    });
};

const transfer = () => {
  if (transferLoading.value) return;
  const value = parseInt(transferValue.value.replace(/\D/g, ""));
  const passport = parseInt(transferPassport.value.replace(/\D/g, ""));
  if (
    !validateFields([
      { label: "Valor da transferência", value: value },
      { label: "Número do passaporte", value: passport },
    ])
  ) {
    if (passport === settings.passport)
      return notify({
        type: "vermelho",
        title: "Erro",
        text: "Você não pode transferir para você mesmo.",
      });
    transferLoading.value = true;
    fetchNui("Transfer", { Value: value, Passport: passport })
      .then((response) => {
        if (!response) {
          notify({
            type: "vermelho",
            title: "Erro",
            text: "Ocorreu um erro desconhecido ao realizar a transferência.",
          });
          transferLoading.value = false;
          return;
        }
        if (typeof response === "object" && "Error" in response) {
          notify({
            type: "vermelho",
            title: "Erro",
            text:
              response.Error || "Ocorreu um erro ao realizar a transferência.",
          });
          transferLoading.value = false;
          return;
        }
        const { Balance, Transactions } = response;
        balance.value = Balance;
        transactions.value = Transactions;
        transferValue.value = "";
        transferPassport.value = "";
        transferLoading.value = false;
      })
      .catch(() => {
        transferValue.value = "";
        transferPassport.value = "";
        transferLoading.value = false;
      });
  }
};

onMounted(() => {
  loading.value = true;
  fetchNui("Home")
    .then((response) => {
      const { Balance, CardNumber, Transactions } = response;
      balance.value = Balance;
      const parts = CardNumber.split(" ");
      card.value =
        parts.length !== 4 ? ["0000", "0000", "0000", "0000"] : parts;
      transactions.value = Transactions;
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div class="flex items-stretch gap-6">
    <Loading v-if="loading" text="Carregando..." />
    <template v-else>
      <div class="flex-1 flex flex-col items-stretch gap-6">
        <Card class="p-6 flex items-center justify-between gap-4">
          <div class="space-y-1">
            <p class="text-white/50 text-sm">Saldo disponível</p>
            <p class="text-3xl font-bold">
              {{ theme.currency
              }}{{ new Intl.NumberFormat("pt-BR").format(balance || 0) }}
            </p>
          </div>
        </Card>
        <div class="flex-1 grid grid-cols-2 auto-rows-fr gap-6">
          <HomeItem
            :loading="depositLoading"
            :disabled="withdrawLoading || transferLoading"
            :icon="ArrowReceive"
            title="Depositar"
            description="Adicione dinheiro à sua conta"
            buttonText="Depositar"
            @confirm="deposit"
          >
            <HomeItemInput
              :disabled="depositLoading || withdrawLoading || transferLoading"
              v-model="depositValue"
              placeholder="Digite o valor do depósito"
              is-currency
            />
          </HomeItem>
          <HomeItem
            :loading="withdrawLoading"
            :disabled="depositLoading || transferLoading"
            :icon="ArrowSend"
            title="Sacar"
            description="Retire seu dinheiro da conta"
            buttonText="Sacar"
            @confirm="withdraw"
          >
            <HomeItemInput
              :disabled="withdrawLoading || depositLoading || transferLoading"
              v-model="withdrawValue"
              placeholder="Digite o valor do saque"
              is-currency
            />
          </HomeItem>
          <HomeItem
            class="col-span-2"
            :loading="transferLoading"
            :disabled="depositLoading || withdrawLoading"
            :icon="Transfer"
            title="Transferir"
            description="Transfira dinheiro para outra conta"
            buttonText="Transferir"
            @confirm="transfer"
          >
            <div class="grid grid-cols-2 gap-6">
              <HomeItemInput
                :disabled="transferLoading || depositLoading || withdrawLoading"
                v-model="transferValue"
                placeholder="Digite o valor da transferência"
                is-currency
              />
              <HomeItemInput
                :disabled="transferLoading || depositLoading || withdrawLoading"
                v-model="transferPassport"
                placeholder="Digite o número do passaporte"
              />
            </div>
          </HomeItem>
        </div>
      </div>
      <div class="w-96 h-full flex flex-col items-stretch gap-6">
        <div
          :class="[
            'relative w-full aspect-video rounded-lg flex flex-col justify-between p-6',
            theme.grayscale ? 'bg-white text-from' : 'bg-main text-mainText',
          ]"
        >
          <Brand
            class="absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 size-full opacity-10"
            full
          />
          <Brand class="relative w-20 h-auto" full />
          <div
            class="relative flex items-center justify-between text-2xl font-bold"
          >
            <p v-for="digit in card" :key="digit">{{ digit }}</p>
          </div>
          <div class="relative flex items-center justify-between gap-4">
            <p>12/{{ new Date().getFullYear() + 5 }}</p>
            <p>CCV ***</p>
          </div>
        </div>
        <Card class="flex-1 p-4 flex flex-col items-stretch gap-4">
          <p>Últimas transações</p>
          <div
            class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-2"
          >
            <Empty
              v-if="transactions.length <= 0"
              text="Não existem transações até o momento."
            />
            <TransactionItem
              v-else
              v-for="tx in transactions"
              class="border-b border-dashed border-white/20 pb-2 last:border-0 last:pb-0"
              :key="tx.Id"
              :transaction="tx"
            />
          </div>
        </Card>
      </div>
    </template>
  </div>
</template>
