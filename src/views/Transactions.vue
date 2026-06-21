<script setup>
import { ref, onMounted } from "vue";
import fetchNui from "@utils/fetchNui";
import PageTitle from "@components/PageTitle.vue";
import Card from "@components/Card.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import TransactionItem from "@components/TransactionItem.vue";
import Spinner from "@icons/Spinner.vue";
import Transactions from "@icons/Transactions.vue";

const loading = ref(true);
const transactions = ref([]);
const loadingMore = ref(false);
const hasMore = ref(true);
const scrollEl = ref(null);

const loadMore = async () => {
  if (loadingMore.value || !hasMore.value) return;
  loadingMore.value = true;
  try {
    const before = Math.min(...transactions.value.map((t) => t.Date));
    if (!before || !isFinite(before)) {
      loadingMore.value = false;
      return;
    }
    await fetchNui("LoadTransactions", { Before: before }).then((data) => {
      if (data && data.length > 0) {
        const seen = new Set(transactions.value.map((t) => t.Id));
        const fresh = data.filter((t) => !seen.has(t.Id));
        transactions.value = [...transactions.value, ...fresh];
        hasMore.value = true;
      } else {
        hasMore.value = false;
      }
    });
  } catch (e) {
    hasMore.value = false;
  } finally {
    loading.value = false;
    loadingMore.value = false;
  }
};

const onScroll = (e) => {
  const el = e.target;
  scrollEl.value = el;
  const { scrollTop, scrollHeight, clientHeight } = el;
  if (
    scrollTop + clientHeight >= scrollHeight - 100 &&
    hasMore.value &&
    !loadingMore.value
  )
    loadMore();
};

onMounted(() => {
  loading.value = true;
  fetchNui("Transactions")
    .then((response) => {
      if (response) transactions.value = response;
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageTitle title="Transações" :icon="Transactions" />
    <Card
      class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-2 p-4"
      @scroll="onScroll"
    >
      <Loading v-if="loading" text="Buscando transações..." />
      <Empty
        v-else-if="transactions.length <= 0"
        text="Não existem transações até o momento."
      />
      <template v-else>
        <TransactionItem
          v-for="tx in transactions"
          class="border-b border-dashed border-white/20 pb-2 last:border-0 last:pb-0"
          :key="tx.Id"
          :transaction="tx"
        />
        <div v-if="loadingMore" class="flex items-center justify-center py-4">
          <Spinner class="size-6" />
          <p class="ml-2 text-white/50 text-sm">Carregando mais registros...</p>
        </div>
        <div
          v-else-if="!hasMore && transactions.length > 0"
          class="flex items-center justify-center py-4 text-white/30 text-sm"
        >
          <p>Não há mais registros para carregar.</p>
        </div>
      </template>
    </Card>
  </div>
</template>
