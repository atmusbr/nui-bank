import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import router from "@router";
import "./style.css";
import "swiper/css";
import "swiper/css/free-mode";

createApp(App).use(createPinia()).use(router).mount("#app");
