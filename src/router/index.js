import { createRouter, createWebHashHistory } from "vue-router";

import Home from "@views/Home.vue";
import Invoices from "@views/Invoices.vue";
import Fines from "@views/Fines.vue";
import Taxes from "@views/Taxes.vue";
import Transactions from "@views/Transactions.vue";
import Investments from "@views/Investments.vue";

const routes = [
  { path: "/", name: "Home", component: Home },
  { path: "/Invoices", name: "Invoices", component: Invoices },
  { path: "/Fines", name: "Fines", component: Fines },
  { path: "/Taxes", name: "Taxes", component: Taxes },
  { path: "/Investments", name: "Investments", component: Investments },
  { path: "/Transactions", name: "Transactions", component: Transactions },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

export default router;
