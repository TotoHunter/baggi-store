/* ============================================================
   BAGGI STORE — visitor currency display
   ------------------------------------------------------------
   Every product price is stored, priced and CHARGED in NGN.
   This file only changes how a price is DISPLAYED. It never
   changes the amount sent to Paystack or to the BAGGI API.
   ============================================================ */
(function () {
  "use strict";

  var PREF_KEY = "baggi_currency";
  var MANUAL_KEY = "baggi_currency_manual";
  var RATES_KEY = "baggi_fx_rates";
  var RATE_TTL = 12 * 60 * 60 * 1000; // refresh rates twice a day
  var BASE = "NGN";
  var NOTE = "Indicative conversion. You will be charged in NGN at checkout.";

  // Fallback rates are approximate (units of currency per 1 NGN). They are
  // replaced by daily live rates as soon as the public API responds.
  var CURRENCIES = {
    NGN: { label: "Nigerian Naira", flag: "🇳🇬", locale: "en-NG", decimals: 0, fallback: 1 },
    USD: { label: "US Dollar", flag: "🇺🇸", locale: "en-US", decimals: 2, fallback: 0.00062 },
    GBP: { label: "British Pound", flag: "🇬🇧", locale: "en-GB", decimals: 2, fallback: 0.00047 },
    EUR: { label: "Euro", flag: "🇪🇺", locale: "en-IE", decimals: 2, fallback: 0.00055 },
    CAD: { label: "Canadian Dollar", flag: "🇨🇦", locale: "en-CA", decimals: 2, fallback: 0.00085 },
    AUD: { label: "Australian Dollar", flag: "🇦🇺", locale: "en-AU", decimals: 2, fallback: 0.00094 },
    GHS: { label: "Ghanaian Cedi", flag: "🇬🇭", locale: "en-GH", decimals: 2, fallback: 0.0095 },
    KES: { label: "Kenyan Shilling", flag: "🇰🇪", locale: "en-KE", decimals: 0, fallback: 0.08 },
    ZAR: { label: "South African Rand", flag: "🇿🇦", locale: "en-ZA", decimals: 2, fallback: 0.011 },
    XOF: { label: "West African CFA franc", flag: "🌍", locale: "fr-FR", decimals: 0, fallback: 0.36 }
  };

  var EU = {
    AT: 1, BE: 1, BG: 1, HR: 1, CY: 1, CZ: 1, DK: 1, EE: 1, FI: 1, FR: 1,
    DE: 1, GR: 1, HU: 1, IE: 1, IT: 1, LV: 1, LT: 1, LU: 1, MT: 1, NL: 1,
    PL: 1, PT: 1, RO: 1, SK: 1, SI: 1, ES: 1, SE: 1
  };

  var BY_COUNTRY = {
    NG: "NGN", US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", NZ: "AUD",
    GH: "GHS", KE: "KES", ZA: "ZAR",
    BJ: "XOF", BF: "XOF", CI: "XOF", ML: "XOF", NE: "XOF", SN: "XOF",
    TG: "XOF", GN: "XOF", GW: "XOF"
  };
  Object.keys(EU).forEach(function (cc) { BY_COUNTRY[cc] = "EUR"; });

  function store(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }

  function read(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  var current = BASE;
  var manual = read(MANUAL_KEY) === "1";
  var saved = read(PREF_KEY);
  if (saved && CURRENCIES[saved]) current = saved;

  var rates = null;
  try {
    var cached = JSON.parse(read(RATES_KEY) || "null");
    if (cached && cached.time && Date.now() - cached.time < RATE_TTL && cached.rates) {
      rates = cached.rates;
    }
  } catch (e) { /* ignore corrupt cache */ }

  function rateFor(code) {
    if (code === BASE) return 1;
    var live = rates ? Number(rates[code]) : 0;
    if (live > 0 && isFinite(live)) return live;
    return CURRENCIES[code].fallback;
  }

  function format(ngn) {
    var value = Number(ngn);
    if (!isFinite(value)) return "";
    var meta = CURRENCIES[current];
    var amount = value * rateFor(current);
    try {
      return new Intl.NumberFormat(meta.locale, {
        style: "currency",
        currency: current,
        minimumFractionDigits: meta.decimals,
        maximumFractionDigits: meta.decimals
      }).format(amount);
    } catch (e) {
      return meta.flag + " " + amount.toFixed(meta.decimals);
    }
  }

  function emit() {
    document.dispatchEvent(new CustomEvent("baggi:currencychange", {
      detail: { currency: current }
    }));
  }

  function set(code, isManual) {
    if (!CURRENCIES[code]) return;
    current = code;
    store(PREF_KEY, code);
    if (isManual) {
      manual = true;
      store(MANUAL_KEY, "1");
    }
    emit();
  }

  function fromLocale() {
    var langs = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < langs.length; i++) {
      var parts = String(langs[i]).replace("_", "-").split("-");
      var region = (parts[1] || "").toUpperCase();
      if (region && region !== BASE && BY_COUNTRY[region]) return BY_COUNTRY[region];
    }
    return null;
  }

  // IP-based detection is a best-effort hint only. It is skipped entirely
  // once the visitor has chosen a currency with the header selector.
  function fromGeo() {
    return new Promise(function (resolve) {
      var settled = false;
      function finish(code) {
        if (settled) return;
        settled = true;
        resolve(code || null);
      }
      var timer = setTimeout(function () { finish(null); }, 2500);
      fetch("https://ipwho.is/", { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          clearTimeout(timer);
          if (!data || data.success === false) return finish(null);
          var cc = String(data.country_code || "").toUpperCase();
          if (data.is_eu) return finish("EUR");
          if (cc === BASE) return finish(BASE);
          return finish(BY_COUNTRY[cc] || null);
        })
        .catch(function () { clearTimeout(timer); finish(null); });
    });
  }

  function loadRates() {
    fetch("https://open.er-api.com/v6/latest/" + BASE, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || data.result !== "success" || !data.rates) return;
        var picked = {};
        Object.keys(CURRENCIES).forEach(function (code) {
          var rate = Number(data.rates[code]);
          if (rate > 0 && isFinite(rate)) picked[code] = rate;
        });
        if (!picked.USD) return; // reject an unusable response
        rates = picked;
        store(RATES_KEY, JSON.stringify({
          time: data.time_last_update_unix
            ? data.time_last_update_unix * 1000
            : Date.now(),
          rates: picked
        }));
        emit();
      })
      .catch(function () { /* live rates unavailable: keep last known rates */ });
  }

  function init() {
    loadRates();
    if (manual) return; // honour the visitor's own choice
    var localeGuess = fromLocale();
    fromGeo().then(function (geo) {
      var next = geo || localeGuess;
      if (next && CURRENCIES[next]) set(next, false);
    });
  }

  window.BAGGI_CURRENCY = {
    note: NOTE,
    codes: Object.keys(CURRENCIES),
    meta: function (code) { return CURRENCIES[code]; },
    get: function () { return current; },
    set: function (code) { set(code, true); },
    format: format,
    isForeign: function () { return current !== BASE; }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
