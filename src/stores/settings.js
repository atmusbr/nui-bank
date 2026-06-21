import { defineStore } from "pinia";
import { ref } from "vue";

/**
 * Estado da interface do banco — dados do player exibidos no cabeçalho.
 *   - `display`  → controla a montagem da UI (toggle via evento NUI).
 *   - `passport` → passaporte do player (usado p/ validar transferências).
 *   - `name`     → nome exibido no canto superior direito.
 *   - `avatar`   → mugshot do player (carregado via fetchNui "Avatar").
 */
export const useSettingsStore = defineStore("settings", () => ({
  display: ref(false),
  passport: ref(0),
  name: ref(""),
  avatar: ref(""),
}));
