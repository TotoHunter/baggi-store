/* ============================================================
   BAGGI STORE — visitor currency display
   ------------------------------------------------------------
   Every product price is stored, priced and CHARGED in NGN.
   This file only changes how a price is DISPLAYED. It never
   changes the amount sent to Paystack or to the BAGGI API.

   Default mode is AUTO: the header shows "Auto" and prices are
   displayed in the currency suggested by the visitor's location.
   Choosing a currency in the header switches to MANUAL and is
   remembered; choosing "Auto" returns to location detection.
   ============================================================ */
(function () {
  "use strict";

  var PREF_KEY = "baggi_currency";
  var MANUAL_KEY = "baggi_currency_manual";
  var RATES_KEY = "baggi_fx_rates";
  var GEO_KEY = "baggi_geo_country";
  var AUTO_KEY = "baggi_currency_auto_v22";
  var RATE_TTL = 12 * 60 * 60 * 1000; // refresh rates twice a day
  var GEO_TTL = 7 * 24 * 60 * 60 * 1000; // remember the location hint for 7 days
  var BASE = "NGN";
  var AUTO = "auto";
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
    XOF: { label: "West African CFA franc", flag: "🌍", locale: "fr-FR", decimals: 0, fallback: 0.36 },
    XAF: { label: "Central African CFA franc", flag: "🌍", locale: "fr-FR", decimals: 0, fallback: 0.36 },
    INR: { label: "Indian Rupee", flag: "🇮🇳", locale: "en-IN", decimals: 0, fallback: 0.054 },
    PKR: { label: "Pakistani Rupee", flag: "🇵🇰", locale: "ur-PK", decimals: 0, fallback: 0.17 },
    PHP: { label: "Philippine Peso", flag: "🇵🇭", locale: "en-PH", decimals: 2, fallback: 0.035 },
    EGP: { label: "Egyptian Pound", flag: "🇪🇬", locale: "ar-EG", decimals: 2, fallback: 0.03 },
    CNY: { label: "Chinese Yuan", flag: "🇨🇳", locale: "zh-CN", decimals: 2, fallback: 0.0045 },
    JPY: { label: "Japanese Yen", flag: "🇯🇵", locale: "ja-JP", decimals: 0, fallback: 0.093 },
    BRL: { label: "Brazilian Real", flag: "🇧🇷", locale: "pt-BR", decimals: 2, fallback: 0.0033 },
    MXN: { label: "Mexican Peso", flag: "🇲🇽", locale: "es-MX", decimals: 2, fallback: 0.011 },
    AED: { label: "UAE Dirham", flag: "🇦🇪", locale: "ar-AE", decimals: 2, fallback: 0.0023 },
    MAD: { label: "Moroccan Dirham", flag: "🇲🇦", locale: "ar-MA", decimals: 2, fallback: 0.0062 },
    TZS: { label: "Tanzanian Shilling", flag: "🇹🇿", locale: "sw-TZ", decimals: 0, fallback: 1.6 },
    UGX: { label: "Ugandan Shilling", flag: "🇺🇬", locale: "en-UG", decimals: 0, fallback: 2.3 }
  };

  var EU = {
    AT: 1, BE: 1, BG: 1, HR: 1, CY: 1, CZ: 1, DK: 1, EE: 1, FI: 1, FR: 1,
    DE: 1, GR: 1, HU: 1, IE: 1, IT: 1, LV: 1, LT: 1, LU: 1, MT: 1, NL: 1,
    PL: 1, PT: 1, RO: 1, SK: 1, SI: 1, ES: 1, SE: 1
  };

  var BY_COUNTRY = {
    NG: "NGN", US: "USD", EC: "USD", SV: "USD", PA: "USD",
    GB: "GBP", FK: "GBP", CA: "CAD",
    AU: "AUD", NZ: "AUD", KI: "AUD", NR: "AUD", TV: "AUD",
    GH: "GHS", KE: "KES",
    ZA: "ZAR", LS: "ZAR", NA: "ZAR", SZ: "ZAR",
    BJ: "XOF", BF: "XOF", CI: "XOF", ML: "XOF", NE: "XOF", SN: "XOF",
    TG: "XOF", GN: "XOF", GW: "XOF",
    CM: "XAF", CF: "XAF", TD: "XAF", CG: "XAF", GA: "XAF", GQ: "XAF",
    IN: "INR", BT: "INR", PK: "PKR", PH: "PHP", EG: "EGP",
    CN: "CNY", JP: "JPY", BR: "BRL", MX: "MXN", AE: "AED",
    MA: "MAD", EH: "MAD", TZ: "TZS", UG: "UGX"
  };
  Object.keys(EU).forEach(function (cc) { BY_COUNTRY[cc] = "EUR"; });
  // Microstates and territories that use the euro without being in the EU.
  ["AD", "MC", "SM", "VA", "ME", "XK"].forEach(function (cc) { BY_COUNTRY[cc] = "EUR"; });

  function store(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }

  function read(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  // One-time migration: v21 remembered a manual choice forever, which meant
  // location detection never ran again. Auto is now the default.
  if (!read(AUTO_KEY)) {
    try { localStorage.removeItem(MANUAL_KEY); } catch (e) { /* private mode */ }
    store(AUTO_KEY, "1");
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
      detail: { currency: current, auto: !manual }
    }));
  }

  function set(code, isManual) {
    if (code === AUTO) {
      manual = false;
      try {
        localStorage.removeItem(PREF_KEY);
        localStorage.removeItem(MANUAL_KEY);
      } catch (e) { /* private mode */ }
      current = BASE;
      emit();
      detect();
      return;
    }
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

  function currencyFor(geo) {
    if (!geo) return null;
    if (geo.eu) return "EUR";
    var cc = String(geo.cc || "").toUpperCase();
    // A known country we have no currency entry for still gets a familiar
    // international display instead of silently falling back to NGN.
    return BY_COUNTRY[cc] || "USD";
  }

  function cachedGeo() {
    try {
      var c = JSON.parse(read(GEO_KEY) || "null");
      if (c && c.geo && c.time && Date.now() - c.time < GEO_TTL) return c.geo;
    } catch (e) { /* ignore corrupt cache */ }
    return null;
  }

  // Several free public IP lookups are tried in order. A provider can be
  // rate-limited or blocked, so a single failure must not leave the visitor
  // on the wrong currency. The first good answer is cached for 7 days.
  var GEO_SOURCES = [
    { url: "https://ipwho.is/", cc: "country_code", eu: "is_eu" },
    { url: "https://ipapi.co/json/", cc: "country_code", eu: "in_eu" },
    { url: "https://ipinfo.io/json", cc: "country" },
    { url: "https://api.country.is/", cc: "country" }
  ];

  function probeGeo(source) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () {
        if (!done) { done = true; reject(new Error("geo timeout")); }
      }, 2000);
      fetch(source.url, { cache: "no-store" })
        .then(function (r) {
          if (!r.ok) throw new Error("geo status " + r.status);
          return r.json();
        })
        .then(function (data) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          if (!data || data.success === false) return reject(new Error("geo data"));
          var cc = String(data[source.cc] || "").toUpperCase();
          if (!/^[A-Z]{2}$/.test(cc)) return reject(new Error("geo country"));
          resolve({ cc: cc, eu: !!(source.eu && data[source.eu]) });
        })
        .catch(function (e) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          reject(e);
        });
    });
  }

  // IP-based detection is a best-effort hint only. It is skipped entirely
  // once the visitor has chosen a currency with the header selector; the
  // cached result avoids a network call on every page.
  function fromGeo() {
    var cached = cachedGeo();
    if (cached) return Promise.resolve(currencyFor(cached));
    var index = 0;
    function next() {
      if (index >= GEO_SOURCES.length) return Promise.resolve(null);
      return probeGeo(GEO_SOURCES[index++]).catch(function () { return next(); });
    }
    return next().then(function (geo) {
      if (!geo) return null;
      store(GEO_KEY, JSON.stringify({ time: Date.now(), geo: geo }));
      return currencyFor(geo);
    });
  }

  function detect() {
    if (manual) return;
    var localeGuess = fromLocale();
    fromGeo().then(function (geoCode) {
      if (manual) return; // visitor chose a currency while the lookup was running
      var lastGood = saved && CURRENCIES[saved] ? saved : null;
      var next = geoCode || localeGuess || lastGood || BASE;
      if (next && CURRENCIES[next]) set(next, false);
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
    detect();
  }

  window.BAGGI_CURRENCY = {
    note: NOTE,
    codes: Object.keys(CURRENCIES),
    meta: function (code) { return CURRENCIES[code]; },
    get: function () { return current; },
    isAuto: function () { return !manual; },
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
