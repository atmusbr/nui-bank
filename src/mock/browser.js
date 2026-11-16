/**
 * Mock de ambiente NUI (FiveM) para rodar no navegador durante o dev.
 * Tudo atrás de `import.meta.env.DEV && isBrowser()` → some no `vite build`.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {
  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background-blur.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";

  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => "bank";
  }

  const realFetch = window.fetch.bind(window);

  // Tema: busca o JSON real do CDN; fallback com `main` válido (loadTheme deriva
  // de hexToRgb(main), então o fallback precisa ter cor — `{}` quebraria).
  let themeCache = null;
  const getTheme = async () => {
    if (themeCache) return themeCache;
    try {
      const res = await realFetch(THEME_URL);
      themeCache = await res.json();
    } catch (err) {
      console.warn("[mock] falha ao buscar theme.json, usando defaults", err);
      themeCache = {
        main: "#7826ff",
        mainText: "#ffffff",
        shadow: true,
        currency: "$",
      };
    }
    return themeCache;
  };

  const investmentPlans = [
    { Id: 1, Name: "Conservador", Rate: 5, Duration: 3600, Min: 1000, Max: 50000 },
    { Id: 2, Name: "Moderado", Rate: 12, Duration: 21600, Min: 5000, Max: 150000 },
    { Id: 3, Name: "Agressivo", Rate: 25, Duration: 86400, Min: 10000, Max: 500000 },
    { Id: 4, Name: "Premium", Rate: 40, Duration: 172800, Min: 50000, Max: 1000000 },
    { Id: 5, Name: "Diamante", Rate: 75, Duration: 259200, Min: 100000, Max: 2000000 }
  ];

  const investments = []


  const callbacks = {
    Theme: () => getTheme(),
    Transactions: () => ({}),
    LoadTransactions: () => ({}),
    Home: () => ({
      Balance: 1000000,
      Transactions: {},
      CardNumber: "0000 0000 0000 0001"
    }),
    Deposit: ({ Value } = {}) => {
      if (!(Number(Value) > 0)) {
        send("Notify", { Title: "Atenção", Message: "Valor inválido.", Type: "amarelo" });
        return false;
      }

      return { Balance: 1000000 + Number(Value), Transactions: [] };
    },
    Withdraw: () => ({
      Balance: 1000000,
      Transactions: {}
    }),
    Transfer: () => ({
      Balance: 1000000,
      Transactions: {}
    }),
    Invoices: () => ({}),
    CreateInvoice: () => true,
    PayInvoice: () => true,
    CancelInvoice: () => true,
    Fines: () => ({}),
    GetFine: () => true,
    PayFine: () => true,
    PayAllFines: () => true,
    Taxes: () => ({}),
    PayTax: () => true,
    PayAllTaxes: () => true,
    Investments: () => ({
      Balance: 1000000,
      Plans: investmentPlans,
      Investments: null
    }),
    CreateInvestment: () => true,
    CollectInvestment: () => true,
    Close: () => ({}),
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match = /^https?:\/\/(?:bank|vrp|nui-fallback)\/(.+)$/.exec(url);
    if (!match) return realFetch(input, init);

    const method = match[1];
    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      /* corpo não-JSON, ignora */
    }
    const handler = callbacks[method];
    const data = handler ? await handler(body) : {};
    return new Response(JSON.stringify(data ?? {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  // Favicon + fundo (simula a cena do jogo atrás da NUI transparente).
  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;

    const s = document.body.style;
    s.backgroundImage = `url("${BACKGROUND_URL}")`;
    s.backgroundSize = "cover";
    s.backgroundPosition = "center";
    s.backgroundRepeat = "no-repeat";
  };
  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  const send = (Action, Payload) =>
    window.postMessage({ Action, Payload }, "*");

  window.nui = {
    send,
    // Payload de Open = [experience, levels]
    open: () =>
      send("Open",{ Name: "Felipe Medeiros", Passport: 1 }),
    close: () => send("Close"),
  };

  setTimeout(() => {
    window.nui.open();
    console.log(
      [
        "%c[mock] Helpers (window.nui):",
        "  nui.open({ Name: \"Felipe Medeiros\", Passport: 1 })   // abre a NUI",
        "  nui.close()                    // fecha",
      ].join("\n"),
      "font-weight:bold",
    );
  }, 50);
}
