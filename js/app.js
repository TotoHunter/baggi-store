/* BAGGI STORE — shared rendering, cart and checkout */
(function () {
  "use strict";

  var cfg = window.BAGGI_CONFIG;
  if (!cfg) return;

  var brand = cfg.brand;
  var contact = cfg.contact;
  var copy = cfg.copy || {};
  var CART_KEY = "baggi_cart";
  var removedCartCount = 0;

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function money(value) {
    if (value === "on-request") return "Price on request";
    var fx = window.BAGGI_CURRENCY;
    var amount = Number(value);
    if (!fx) return "₦" + amount.toLocaleString("en-NG");
    // Keep the NGN value on the element so a late rate update can redraw it.
    return (
      '<span class="baggi-price" data-ngn="' + amount + '">' +
      fx.format(amount) +
      "</span>"
    );
  }

  function fxNote() {
    var fx = window.BAGGI_CURRENCY;
    if (!fx) return "";
    return (
      '<p class="fx-note" data-fx-note' + (fx.isForeign() ? "" : " hidden") + ">" +
      esc(fx.note) +
      "</p>"
    );
  }

  function currencyControl() {
    var fx = window.BAGGI_CURRENCY;
    if (!fx) return "";
    var options =
      '<option value="auto" title="Follow your location"' +
      (fx.isAuto() ? " selected" : "") +
      ">🌍 Auto</option>" +
      fx.codes
        .map(function (code) {
          var meta = fx.meta(code);
          return (
            '<option value="' + code + '" title="' + esc(meta.label) + '"' +
            (!fx.isAuto() && code === fx.get() ? " selected" : "") +
            ">" + meta.flag + " " + code + "</option>"
          );
        })
        .join("");
    return (
      '<label class="currency-picker" title="' + esc(fx.note) + '">' +
      '<span class="currency-sr">Display currency</span>' +
      '<select data-currency-select aria-label="Display currency">' +
      options +
      "</select></label>"
    );
  }

  // Called whenever the visitor changes currency or fresh rates arrive.
  // It only updates display text — totals and payment amounts stay in NGN.
  function refreshPrices() {
    var fx = window.BAGGI_CURRENCY;
    if (!fx) return;
    document.querySelectorAll("[data-ngn]").forEach(function (el) {
      el.textContent = fx.format(Number(el.getAttribute("data-ngn")));
    });
    document.querySelectorAll("[data-fx-note]").forEach(function (el) {
      el.hidden = !fx.isForeign();
    });
    document.querySelectorAll("[data-currency-select]").forEach(function (el) {
      el.value = fx.isAuto() ? "auto" : fx.get();
    });
  }

  function waUrl(message) {
    return (
      "https://wa.me/" +
      contact.whatsapp +
      "?text=" +
      encodeURIComponent(message)
    );
  }

  function wordmark() {
    return esc(brand.name) + '<span class="accent">' + esc(brand.dot) + "</span>";
  }

  function findProduct(id) {
    return cfg.products.filter(function (p) {
      return p.id === id;
    })[0];
  }

  // Use a product's own CJ variant map when it has one, so the size a shopper
  // picks on a product card is the same size the PDP and CJ order will use.
  function sizesFor(product) {
    if (product && product.supplier && product.supplier.sizes) {
      var mapped = Object.keys(product.supplier.sizes);
      if (mapped.length) return mapped;
    }
    var categoryId = product && product.category ? product.category : product;
    var cat = cfg.categories.filter(function (c) {
      return c.id === categoryId;
    })[0];
    return cat ? cat.sizes : ["One size"];
  }

  function isPreviewOnly(product) {
    return Boolean(product && product.podPending);
  }

  function customProvider() {
    return cfg.customProvider || null;
  }

  function isAfrPrintPreview(product) {
    var provider = customProvider();
    return Boolean(
      provider &&
      provider.enabled &&
      product &&
      product.podPending &&
      (product.category === "custom" || product.id === "gods-plan-tee")
    );
  }

  function validSize(product, size) {
    if (!product) return false;
    var mapped = product.supplier && product.supplier.sizes
      ? Object.keys(product.supplier.sizes)
      : [];
    if (!mapped.length) return size === "One size" || !size;
    return mapped.indexOf(size) !== -1;
  }

  function isOrderableItem(item) {
    var product = findProduct(item && item.id);
    if (!product || isPreviewOnly(product)) return false;
    return validSize(product, item.size);
  }

  function checkoutBlocked(items) {
    return (items || []).some(function (item) {
      return !isOrderableItem(item);
    });
  }

  function supplierNote(product, context) {
    if (isAfrPrintPreview(product)) {
      var provider = customProvider();
      return (
        '<p class="supplier-note is-preview" data-note-context="' +
        esc(context || "product") + '"><strong>Preview only — </strong>' +
        esc(provider.note) + "</p>"
      );
    }
    var note = product && product.supplier && product.supplier.note;
    if (!note) return "";
    var cls = "supplier-note" + (isPreviewOnly(product) ? " is-preview" : "");
    var prefix = isPreviewOnly(product) ? "Preview only — " : "Supplier note — ";
    return (
      '<p class="' + cls + '" data-note-context="' + esc(context || "product") + '">' +
      "<strong>" + prefix + "</strong>" + esc(note) + "</p>"
    );
  }

  var arrowUpRight =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10M7 17 17 7"/></svg>';
  var arrowRight =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"/></svg>';

  function afrPrintLink(product, className) {
    if (!isAfrPrintPreview(product)) return "";
    var provider = customProvider();
    return (
      '<a class="' + esc(className || "order-btn provider-btn") + '" href="' +
      esc(provider.designStudio) + '" target="_blank" rel="noreferrer">' +
      "<span>" + esc(provider.ctaLabel || "Design on AfrPrint") + "</span>" +
      arrowUpRight + "</a>"
    );
  }

  function toast(message) {
    var el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    el.textContent = message;
    document.body.appendChild(el);
    window.setTimeout(function () {
      el.remove();
    }, 2800);
  }

  /* ---------------- Accounts (server-side sessions) ---------------- */
  // Passwords and sessions are handled by the API. The browser keeps only the
  // HttpOnly session cookie set by the server, never a password or user list.
  var account = null;

  function currentUser() {
    return account;
  }

  function authRequest(path, method, payload) {
    return fetch(apiBase() + path, {
      method: method || "GET",
      credentials: "same-origin",
      headers: payload ? { "Content-Type": "application/json" } : {},
      body: payload ? JSON.stringify(payload) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        return { ok: r.ok, status: r.status, data: data };
      });
    });
  }

  function restoreSession() {
    return authRequest("/api/auth/me")
      .then(function (res) {
        account = res.ok && res.data && res.data.ok ? res.data.user : null;
      })
      .catch(function () { account = null; })
      .then(function () {
        updateAuthButton();
        return account;
      });
  }

  function authButtonMarkup() {
    var user = currentUser();
    if (user) {
      return (
        '<button class="auth-link is-signed-in" type="button" data-auth-open="account" aria-label="Account">' +
        esc(user.name.split(" ")[0]) +
        "</button>"
      );
    }
    return (
      '<button class="auth-link" type="button" data-auth-open="login">Sign in / Log in</button>'
    );
  }

  function updateAuthButton() {
    document.querySelectorAll("[data-auth-slot]").forEach(function (host) {
      host.innerHTML = authButtonMarkup();
    });
  }

  function renderAuthModal() {
    if (document.querySelector("[data-auth-modal]")) return;
    var modal = document.createElement("div");
    modal.className = "auth-modal";
    modal.setAttribute("data-auth-modal", "");
    modal.hidden = true;
    modal.innerHTML =
      '<div class="auth-backdrop" data-auth-close></div>' +
      '<div class="auth-card" role="dialog" aria-modal="true" aria-labelledby="auth-title">' +
      '<button class="auth-close" type="button" data-auth-close aria-label="Close">&times;</button>' +
      '<p class="eyebrow">BAGGI account</p>' +
      '<div class="auth-tabs" role="tablist">' +
      '<button class="auth-tab is-active" type="button" data-auth-tab="login" role="tab" aria-selected="true">Log in</button>' +
      '<button class="auth-tab" type="button" data-auth-tab="signup" role="tab" aria-selected="false">Sign up</button>' +
      "</div>" +
      '<h2 class="auth-title display" id="auth-title">Welcome back.</h2>' +
      '<p class="auth-verify-banner" data-auth-unverified hidden>' +
      "Your email is not verified yet. " +
      '<button type="button" class="link-button" data-auth-resend>Resend verification</button>' +
      "</p>" +
      '<form class="auth-form" data-auth-form="login">' +
      '<label>Email<input type="email" name="email" required autocomplete="email"></label>' +
      '<label>Password<input type="password" name="password" required autocomplete="current-password"></label>' +
      '<button class="btn btn-primary auth-submit" type="submit">Log in</button>' +
      '<button type="button" class="link-button" data-auth-forgot>Forgot password?</button>' +
      "</form>" +
      '<form class="auth-form" data-auth-form="signup" hidden>' +
      '<label>Name<input type="text" name="name" required autocomplete="name"></label>' +
      '<label>Email<input type="email" name="email" required autocomplete="email"></label>' +
      '<label>Password<input type="password" name="password" required minlength="8" autocomplete="new-password"></label>' +
      '<button class="btn btn-primary auth-submit" type="submit">Create account</button>' +
      "</form>" +
      '<form class="auth-form" data-auth-form="reset" hidden>' +
      "<p>Enter your email and we’ll send a one-time reset link.</p>" +
      '<label>Email<input type="email" name="email" required autocomplete="email"></label>' +
      '<button class="btn btn-primary auth-submit" type="submit">Send reset link</button>' +
      '<button type="button" class="link-button" data-auth-back>Back to log in</button>' +
      "</form>" +
      '<div class="auth-account" data-auth-view="account" hidden>' +
      '<p>Signed in as <strong data-auth-name></strong>.</p>' +
      '<p data-auth-verified-note>Your email is verified.</p>' +
      '<div class="auth-account-actions">' +
      '<button class="btn btn-outline" type="button" data-auth-export>Export my data</button>' +
      '<button class="btn btn-outline" type="button" data-auth-delete-toggle>Delete account</button>' +
      "</div>" +
      '<form class="auth-form auth-delete-form" data-auth-form="delete" hidden>' +
      "<p>Enter your password to confirm permanent deletion.</p>" +
      '<label>Password<input type="password" name="password" required autocomplete="current-password"></label>' +
      '<button class="btn btn-primary auth-submit" type="submit">Permanently delete</button>' +
      '<button type="button" class="link-button" data-auth-delete-cancel>Cancel</button>' +
      "</form>" +
      '<button class="btn btn-outline" type="button" data-auth-logout>Log out</button>' +
      "</div>" +
      '<p class="auth-note">Your password is stored as a one-way hash on our server. Sessions expire after 30 days. After deletion, order records are kept for accounting with personal details removed.</p>' +
      "</div>";
    document.body.appendChild(modal);
  }

  function setAuthView(view) {
    var modal = document.querySelector("[data-auth-modal]");
    if (!modal) return;
    var user = currentUser();
    modal.querySelectorAll("[data-auth-form]").forEach(function (form) {
      form.hidden = form.getAttribute("data-auth-form") !== view;
    });
    var account = modal.querySelector('[data-auth-view="account"]');
    if (account) account.hidden = view !== "account";
    var tabs = modal.querySelector(".auth-tabs");
    if (tabs) tabs.hidden = view === "account" || view === "reset";
    modal.querySelectorAll("[data-auth-tab]").forEach(function (tab) {
      var active = tab.getAttribute("data-auth-tab") === view;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    var title = modal.querySelector(".auth-title");
    if (title) {
      title.textContent =
        view === "signup"
          ? "Join BAGGI."
          : view === "account"
            ? "Your account."
            : view === "reset"
              ? "Reset password."
              : "Welcome back.";
    }
    var banner = modal.querySelector("[data-auth-unverified]");
    if (banner) {
      banner.hidden = !(view === "account" && user && user.emailVerified === false);
    }
    var verifiedNote = modal.querySelector("[data-auth-verified-note]");
    if (verifiedNote && user) {
      verifiedNote.textContent = user.emailVerified === false
        ? "Your email is not verified yet."
        : "Your email is verified.";
    }
  }

  function openAuth(view) {
    renderAuthModal();
    var modal = document.querySelector("[data-auth-modal]");
    if (!modal) return;
    var user = currentUser();
    if (view === "account" && !user) view = "login";
    if (view !== "account" && user) view = "account";
    setAuthView(view);
    var name = modal.querySelector("[data-auth-name]");
    if (name && user) name.textContent = user.name;
    modal.hidden = false;
    document.body.classList.add("auth-open");
    var input = modal.querySelector("form:not([hidden]) input");
    if (input) input.focus();
  }

  function closeAuth() {
    var modal = document.querySelector("[data-auth-modal]");
    if (modal) modal.hidden = true;
    document.body.classList.remove("auth-open");
  }

  /* ---------------- Cart ---------------- */
  function readRawCart() {
    try {
      var raw = JSON.parse(localStorage.getItem(CART_KEY));
      return Array.isArray(raw) ? raw : [];
    } catch (e) {
      return [];
    }
  }

  function sanitizedCart(raw) {
    return raw
      .filter(isOrderableItem)
      .map(function (item) {
        return {
          id: item.id,
          size: item.size || "One size",
          qty: Math.max(1, Math.floor(Number(item.qty) || 1)),
          notes: typeof item.notes === "string" ? item.notes : ""
        };
      });
  }

  function sanitizeStoredCart() {
    var raw = readRawCart();
    var clean = sanitizedCart(raw);
    removedCartCount = raw.length - clean.length;
    if (removedCartCount) {
      localStorage.setItem(CART_KEY, JSON.stringify(clean));
    }
    return clean;
  }

  function getCart() {
    return sanitizeStoredCart();
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(sanitizedCart(cart)));
    renderCartCount();
  }

  function renderCartCount() {
    var count = getCart().reduce(function (sum, item) {
      return sum + (Number(item.qty) || 1);
    }, 0);
    document.querySelectorAll("[data-cart-count]").forEach(function (el) {
      el.textContent = count;
    });
  }

  function addToCart(id, size, notes) {
    var product = findProduct(id);
    if (!product) return false;
    if (isPreviewOnly(product)) {
      toast(
        isAfrPrintPreview(product)
          ? "Design previews stay out of the bag. Open AfrPrint or ask us on WhatsApp to confirm this one-off piece."
          : "Design previews are WhatsApp-only. Ask us to confirm this one-off piece."
      );
      return false;
    }
    if (!validSize(product, size)) {
      toast("That size is not mapped to this CJ variant. Refresh and choose another size.");
      return false;
    }
    var cart = getCart();
    var existing = cart.filter(function (item) {
      return (
        item.id === id &&
        item.size === size &&
        (item.notes || "") === (notes || "")
      );
    })[0];

    if (existing) existing.qty = (Number(existing.qty) || 1) + 1;
    else cart.push({ id: id, size: size, qty: 1, notes: notes || "" });

    saveCart(cart);
    toast(product.name + " added to your bag.");
  }

  function cartTotals() {
    var delivery = 0;
    var subtotal = getCart().reduce(function (sum, item) {
      var product = findProduct(item.id);
      if (!product) return sum;
      var qty = Number(item.qty) || 1;
      // Each product carries its real CJ freight cost for Nigeria.
      delivery += (Number(product.supplier && product.supplier.deliveryNgn) || 0) * qty;
      return sum + product.price * qty;
    }, 0);
    var shippingRules = cfg.shipping || {};
    var shipping = delivery +
      (subtotal >= (shippingRules.freeAbove || Infinity)
        ? 0
        : Number(shippingRules.flatFee) || 0);
    return { subtotal: subtotal, shipping: shipping, total: subtotal + shipping };
  }

  /* ---------------- Header / footer ---------------- */
  function renderChrome() {
    var navItems = [
      ["collection", "Collection", "collection.html"],
      ["design", "Design Yours", "fit-advisor.html"],
      ["about", "About", "about.html"],
      ["contact", "Contact", "contact.html"]
    ];
    var page = document.body.getAttribute("data-page") || "";

    var announcement =
      '<div class="announcement">Worldwide delivery &nbsp;·&nbsp; Made to order &nbsp;·&nbsp; Secure checkout</div>';

    document.querySelectorAll("[data-header]").forEach(function (host) {
      host.innerHTML =
        announcement +
        '<header class="site-header"><div class="container header-inner">' +
        '<a class="wordmark" href="index.html">' +
        wordmark() +
        "</a>" +
        '<nav class="main-nav" id="main-nav" aria-label="Main navigation">' +
        navItems
          .map(function (item) {
            var active = item[0] === page ? ' aria-current="page"' : "";
            return (
              '<a href="' + item[2] + '"' + active + ">" + item[1] + "</a>"
            );
          })
          .join("") +
        "</nav>" +
        '<div class="header-tools">' +
        currencyControl() +
        '<span class="auth-slot" data-auth-slot></span>' +
        '<a class="cart-link" href="cart.html">Bag <span class="cart-count" data-cart-count>0</span></a>' +
        '<button class="menu-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="main-nav">' +
        '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 5h16M4 12h16M4 19h16"/></svg>' +
        "</button>" +
        "</div>" +
        "</div></header>";
    });

    document.querySelectorAll("[data-footer]").forEach(function (host) {
      host.innerHTML =
        '<footer class="site-footer">' +
        '<div class="container footer-main">' +
        '<div class="footer-brand">' +
        '<p class="footer-wordmark">' + wordmark() + "</p>" +
        '<p class="footer-tagline">' + esc(brand.tagline).toUpperCase() + "</p>" +
        '<p class="footer-note">Heavy pieces, cut extra wide, made for the street. No logos — the fit does the talking.</p>' +
        "</div>" +
        '<div class="footer-col"><h4>Shop</h4>' +
        '<a href="collection.html">All products</a>' +
        '<a href="jeans.html">Jeans</a>' +
        '<a href="hoodies.html">Hoodies</a>' +
        '<a href="custom.html">Custom pieces</a>' +
        "</div>" +
        '<div class="footer-col"><h4>Help</h4>' +
        '<a href="contact.html">Contact us</a>' +
        '<a href="fit-advisor.html">Design yours</a>' +
        '<a href="about.html">Our story</a>' +
        '<a href="cart.html">Your bag</a>' +
        "</div>" +
        '<div class="footer-col"><h4>Legal</h4>' +
        '<a href="privacy.html">Privacy policy</a>' +
        '<a href="terms.html">Terms of service</a>' +
        '<a href="refunds.html">Refunds &amp; returns</a>' +
        '<a href="accessibility.html">Accessibility</a>' +
        "</div>" +
        '<div class="footer-col"><h4>Get in touch</h4>' +
        '<a target="_blank" rel="noreferrer" href="' + esc(waUrl("Hi " + brand.name + "! I have a question.")) + '">WhatsApp us</a>' +
        '<a target="_blank" rel="noreferrer" href="' + esc(contact.instagramUrl) + '">' + esc(contact.instagramHandle) + "</a>" +
        '<a href="mailto:' + esc(contact.email) + '">' + esc(contact.email) + "</a>" +
        "</div>" +
        "</div>" +
        '<div class="container footer-bottom">' +
        "<span>© " + esc(brand.copyrightYear) + " " + esc(brand.name) + ". All rights reserved.</span>" +
        "<span>Secure payments · Tracked delivery · Made to order</span>" +
        "</div>" +
        "</footer>";
    });

    var currencySelect = document.querySelector("[data-currency-select]");
    if (currencySelect) {
      currencySelect.addEventListener("change", function () {
        if (window.BAGGI_CURRENCY) window.BAGGI_CURRENCY.set(currencySelect.value);
      });
    }

    var toggle = document.querySelector(".menu-toggle");
    var nav = document.getElementById("main-nav");
    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var open = nav.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      });
    }

    renderCartCount();
    updateAuthButton();
  }

  /* ---------------- Copy bindings ---------------- */
  function renderCopy() {
    document.querySelectorAll("[data-bind]").forEach(function (el) {
      var key = el.getAttribute("data-bind");
      if (copy[key] != null) el.textContent = copy[key];
    });

    var paraHost = document.querySelector("[data-about-paragraphs]");
    if (paraHost && copy.aboutParagraphs) {
      paraHost.innerHTML = copy.aboutParagraphs
        .map(function (p) {
          return "<p>" + esc(p) + "</p>";
        })
        .join("");
    }

    var heroPoints = document.querySelector("[data-hero-points]");
    if (heroPoints && cfg.heroPoints) {
      heroPoints.innerHTML = cfg.heroPoints
        .map(function (p) {
          return "<span>" + esc(p) + "</span>";
        })
        .join("");
    }

    var trustHost = document.querySelector("[data-trust]");
    if (trustHost && cfg.trust) {
      trustHost.innerHTML = cfg.trust
        .map(function (t) {
          return (
            '<div class="trust-item">' +
            '<span class="trust-check">✓</span>' +
            "<div><strong>" + esc(t.title) + "</strong>" +
            "<small>" + esc(t.text) + "</small></div>" +
            "</div>"
          );
        })
        .join("");
    }

    var stepsHost = document.querySelector("[data-steps]");
    if (stepsHost && cfg.steps) {
      stepsHost.innerHTML = cfg.steps
        .map(function (s) {
          return (
            '<div class="step">' +
            '<span class="step-num display">' + esc(s.num) + "</span>" +
            '<h3 class="display step-title">' + esc(s.title) + "</h3>" +
            "<p>" + esc(s.text) + "</p>" +
            "</div>"
          );
        })
        .join("");
    }

    var featureHost = document.querySelector("[data-features]");
    if (featureHost && cfg.features) {
      featureHost.innerHTML = cfg.features
        .map(function (f) {
          return (
            '<div class="feature">' +
            '<span class="feature-num">' + esc(f.num || "") + "</span>" +
            '<h3 class="display">' + esc(f.title) + "</h3><p>" +
            esc(f.text) +
            "</p></div>"
          );
        })
        .join("");
    }

    document.querySelectorAll("[data-marquee]").forEach(function (host) {
      var items = cfg.marquees && cfg.marquees[host.getAttribute("data-marquee")];
      if (!items) return;
      var strip =
        '<div class="marquee-track">' +
        items
          .map(function (t) {
            return (
              '<span class="display">' + esc(t) +
              '<span class="marquee-star">✦</span></span>'
            );
          })
          .join("") +
        "</div>";
      host.innerHTML = strip + strip;
      var copies = host.querySelectorAll(".marquee-track");
      if (copies[1]) copies[1].setAttribute("aria-hidden", "true");
    });
  }

  /* ---------------- Products ---------------- */
  function orderMessage(product) {
    return (
      "Hi " +
      brand.name +
      "! I want to order the " +
      product.name +
      " (" +
      product.variant +
      "). My size is:"
    );
  }

  function productCard(product) {
    var options = sizesFor(product)
      .map(function (s) {
        return '<option value="' + esc(s) + '">' + esc(s) + "</option>";
      })
      .join("");
    var preview = isPreviewOnly(product);
    var addControl = preview
      ? '<span class="add-btn add-disabled" aria-disabled="true">Preview only</span>'
      : '<button class="add-btn" type="button" data-add="' + esc(product.id) +
        '">Add to bag</button>';
    var waText = preview ? "Ask on WhatsApp" : "Order on WhatsApp";

    return (
      '<article class="product-card">' +
      '<div class="grain product-media" data-index="' + esc(product.index) + '">' +
      '<a class="product-image-link" href="product-' + esc(product.id) +
      '.html" aria-label="View ' + esc(product.name) + '">' +
      '<img src="assets/' + esc(product.image) + '" alt="' +
      esc(product.imageAlt || product.name) +
      '" width="896" height="1152" loading="lazy"></a>' +
      (product.customizable ? '<span class="custom-tag">Custom</span>' : "") +
      "</div>" +
      '<div class="product-body">' +
      '<div class="product-head">' +
      "<div>" +
      '<p class="product-index">' + esc(product.index) + " / " +
      esc(product.variant) + "</p>" +
      '<h3 class="product-title display"><a href="product-' + esc(product.id) +
      '.html">' + esc(product.name) + "</a></h3>" +
      "</div>" +
      '<p class="product-price">' + money(product.price) + "</p>" +
      "</div>" +
      '<p class="product-desc">' + esc(product.description) + "</p>" +
      supplierNote(product, "card") +
      '<div class="card-actions">' +
      '<select class="size-select" data-size-for="' + esc(product.id) +
      '" aria-label="Select size for ' + esc(product.name) + '">' + options + "</select>" +
      addControl +
      "</div>" +
      afrPrintLink(product) +
      '<a class="order-btn' + (isAfrPrintPreview(product) ? " order-btn-secondary" : "") +
      '" href="' + esc(waUrl(orderMessage(product))) +
      '" target="_blank" rel="noreferrer"><span>' + waText + "</span>" +
      arrowUpRight +
      "</a>" +
      "</div>" +
      "</article>"
    );
  }

  function renderProducts() {
    var featuredHost = document.querySelector("[data-featured]");
    if (featuredHost) {
      featuredHost.innerHTML = cfg.products
        .filter(function (p) {
          return p.featured;
        })
        .slice(0, 3)
        .map(productCard)
        .join("");
    }

    var collectionHost = document.querySelector("[data-collection]");
    if (!collectionHost) return;

    var activeCategory = document.body.getAttribute("data-category") || "";
    var cats = activeCategory
      ? cfg.categories.filter(function (c) {
          return c.id === activeCategory;
        })
      : cfg.categories;

    if (activeCategory && cats.length) {
      var active = cats[0];
      var intro =
        (cfg.categoryIntros && cfg.categoryIntros[active.id]) || active.sizeNote;
      var titleEl = document.querySelector("[data-category-title]");
      var eyebrowEl = document.querySelector("[data-category-eyebrow]");
      var textEl = document.querySelector("[data-category-text]");
      if (titleEl) titleEl.textContent = active.label;
      if (eyebrowEl) eyebrowEl.textContent = "Drop 01 · " + active.label;
      if (textEl) textEl.textContent = intro;
      document.title = active.label + " — " + brand.name;
    }

    collectionHost.innerHTML = cats
      .map(function (cat, catIndex) {
        var items = cfg.products.filter(function (p) {
          return p.category === cat.id;
        });
        return (
          '<section class="collection-group" id="' + esc(cat.id) + '">' +
          '<h2 class="section-title display" data-index="' +
          String(catIndex + 1).padStart(2, "0") + '">' + esc(cat.label) +
          '<span class="section-count">' + items.length + " pieces</span></h2>" +
          '<div class="product-grid">' + items.map(productCard).join("") + "</div>" +
          '<div class="size-panel">' +
          '<p class="size-label">' + esc(cat.label) + " sizes</p>" +
          '<div class="size-pills">' +
          cat.sizes
            .map(function (s) {
              return '<span class="size-pill">' + esc(s) + "</span>";
            })
            .join("") +
          "</div>" +
          '<p class="size-note">' + esc(cat.sizeNote) + "</p>" +
          "</div>" +
          "</section>"
        );
      })
      .join("");

    document.querySelectorAll("[data-category-links]").forEach(function (host) {
      host.innerHTML =
        '<a class="category-link" href="collection.html">All</a>' +
        cfg.categories
          .map(function (cat) {
            var current = cat.id === activeCategory ? ' aria-current="page"' : "";
            return (
              '<a class="category-link" href="' + esc(cat.id) + '.html"' + current + ">" +
              esc(cat.label) + "</a>"
            );
          })
          .join("");
    });
  }

  /* ---------------- Contact page ---------------- */
  function renderContact() {
    var host = document.querySelector("[data-contact-grid]");
    if (!host) return;

    var whatsappMessage = "Hi " + brand.name + "! I want to order some pieces.";
    var designMessage =
      "Hi " + brand.name +
      "! I'm sending pictures of my design. Can you make this for me? Size:";

    var messageIcon =
      '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.7 9.7 0 0 1-3.3-.6L3 21l1.7-5.2A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z"/></svg>';
    var imageIcon =
      '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 5h6M19 2v6M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5m6.5 12-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/><circle cx="9" cy="9" r="2"/></svg>';
    var instagramIcon =
      '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.4A4 4 0 1 1 12.6 8a4 4 0 0 1 3.4 3.4Z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>';
    var mailIcon =
      '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-9 5.7a2 2 0 0 1-2 0L2 7"/></svg>';

    var cards = [
      { icon: messageIcon, title: "WhatsApp", sub: "Order in minutes", href: waUrl(whatsappMessage) },
      { icon: imageIcon, title: "Your Design", sub: "Send us pictures on WhatsApp", href: waUrl(designMessage) },
      { icon: instagramIcon, title: "Instagram", sub: contact.instagramHandle, href: contact.instagramUrl },
      { icon: mailIcon, title: "Email", sub: contact.email, href: "mailto:" + contact.email }
    ];

    host.innerHTML = cards
      .map(function (c) {
        return (
          '<a class="contact-card" href="' + esc(c.href) +
          '" target="_blank" rel="noreferrer">' +
          '<span class="contact-card-top">' + c.icon + arrowUpRight + "</span>" +
          '<span><span class="contact-card-title display">' + esc(c.title) +
          "</span><span class=\"contact-card-sub\">" + esc(c.sub) + "</span></span>" +
          "</a>"
        );
      })
      .join("");
  }

  /* ---------------- Design your own ---------------- */
  function renderDesign() {
    var formHost = document.querySelector("[data-design-form]");
    if (!formHost) return;

    var opts = cfg.designOptions || {};
    var provider = customProvider();
    var productMap = opts.productMap || {};
    var waists =
      (cfg.categories.filter(function (c) {
        return c.id === "jeans";
      })[0] || {}).sizes || [];

    formHost.innerHTML =
      (opts.notice ? '<p class="design-notice">' + esc(opts.notice) + "</p>" : "") +
      (provider && provider.enabled
        ? '<p class="design-provider"><a class="btn btn-outline btn-lg" href="' +
          esc(provider.designStudio) + '" target="_blank" rel="noreferrer">' +
          esc(provider.ctaLabel || "Design on AfrPrint") + " ↗</a></p>"
        : "") +
      '<form class="design-form" id="design-form">' +
      '<fieldset class="field"><legend>What are you designing?</legend>' +
      '<div class="segmented" data-segment="category">' +
      (opts.categories || [])
        .map(function (v, i) {
          return (
            '<button type="button" class="segment' +
            (i === 0 ? " is-selected" : "") + '">' + esc(v) + "</button>"
          );
        })
        .join("") +
      "</div></fieldset>" +
      '<label class="field"><span>Your design</span><textarea rows="4" maxlength="600" id="design-text" placeholder="e.g. Black jeans with cracked paint lines and \'LIFE\' down one leg"></textarea></label>' +
      '<fieldset class="field"><legend>Fit</legend><div class="chip-row" data-segment="fit">' +
      (opts.fits || [])
        .map(function (v, i) {
          return (
            '<button type="button" class="chip' +
            (i === 0 ? " is-selected" : "") + '">' + esc(v) + "</button>"
          );
        })
        .join("") +
      "</div></fieldset>" +
      '<fieldset class="field"><legend>Waist / size</legend><div class="chip-row" data-segment="waist">' +
      waists
        .map(function (v, i) {
          return (
            '<button type="button" class="chip chip-sm' +
            (i === 2 ? " is-selected" : "") + '">' + esc(v) + "</button>"
          );
        })
        .join("") +
      "</div></fieldset>" +
      '<label class="field"><span>Height (optional)</span><input type="text" id="design-height" maxlength="40" placeholder="e.g. 5\'11 / 180cm"></label>' +
      '<label class="field"><span>Anything else (optional)</span><input type="text" id="design-extra" maxlength="400" placeholder="e.g. wearing it with chunky sneakers"></label>' +
      '<button type="submit" class="btn btn-primary btn-lg">Send design on WhatsApp</button>' +
      '<a class="btn btn-outline btn-lg" href="' +
      esc(waUrl("Hi " + brand.name + "! I'm sending pictures of my design. Can you make this for me? Size:")) +
      '" target="_blank" rel="noreferrer">Send pictures of my design</a>' +
      '<p class="form-hint">Opens WhatsApp — attach your sketch or photo there.</p>' +
      "</form>";

    var form = document.getElementById("design-form");
    var preview = document.querySelector("[data-design-preview]");
    var selected = { category: "", fit: "", waist: "" };

    form.querySelectorAll("[data-segment]").forEach(function (group) {
      group.addEventListener("click", function (e) {
        var btn = e.target.closest("button");
        if (!btn) return;
        group.querySelectorAll("button").forEach(function (b) {
          b.classList.remove("is-selected");
        });
        btn.classList.add("is-selected");
        selected[group.getAttribute("data-segment")] = btn.textContent.trim();
        updatePreview();
      });
    });

    ["design-text", "design-height", "design-extra"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("input", updatePreview);
    });

    function summary() {
      var design = document.getElementById("design-text").value.trim();
      var height = document.getElementById("design-height").value.trim();
      var extra = document.getElementById("design-extra").value.trim();
      var category = selected.category || (opts.categories || [])[0];
      var fit = selected.fit || (opts.fits || [])[0];
      var waist = selected.waist || waists[2] || waists[0];
      var message =
        "Hi " + brand.name + "! I'd like a custom " + category + ".\n\n" +
        "Design: " + (design || "(to be discussed)") +
        "\nFit: " + fit +
        "\nWaist/Size: " + waist +
        (height ? "\nHeight: " + height : "") +
        (extra ? "\nExtra: " + extra : "");
      return { message: message, design: design, category: category, waist: waist };
    }

    function updatePreview() {
      if (!preview) return;
      var s = summary();
      var productId = productMap[s.category] || "custom-tee";
      preview.innerHTML =
        '<p class="preview-label">Design preview — AfrPrint + WhatsApp</p>' +
        '<p class="preview-main">' + esc(s.design || "Describe your design on the left") + "</p>" +
        '<p class="preview-meta">' + esc([s.category, selected.fit, s.waist].filter(Boolean).join(" · ")) + "</p>" +
        '<p class="design-notice">' +
        "No paid BAGGI order is created for a design preview. Build the artwork in AfrPrint, then confirm size and price in chat." +
        "</p>" +
        '<div class="preview-actions">' +
        (provider && provider.enabled
          ? '<a class="preview-link" target="_blank" rel="noreferrer" href="' +
            esc(provider.designStudio) + '">Open AfrPrint studio ' + arrowRight + "</a>"
          : "") +
        '<a class="preview-link" target="_blank" rel="noreferrer" href="' + esc(waUrl(s.message)) +
        '">Send design on WhatsApp ' + arrowRight + "</a>" +
        "</div>";
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      window.open(waUrl(summary().message), "_blank", "noopener,noreferrer");
    });

    updatePreview();
  }

  /* ---------------- Cart page ---------------- */
  function renderCartPage() {
    var host = document.querySelector("[data-cart-items]");
    if (!host) return;
    var cart = getCart();
    var sanitizedNotice = removedCartCount
      ? '<p class="supplier-note is-preview"><strong>Items removed — </strong>' +
        removedCartCount + " preview-only or invalid-size item(s) were removed from your bag. " +
        "Open AfrPrint or ask on WhatsApp to confirm a design preview.</p>"
      : "";

    if (!cart.length) {
      host.innerHTML =
        sanitizedNotice +
        '<div class="empty-state"><p class="display empty-title">Your bag is empty.</p>' +
        '<a class="btn btn-primary" href="collection.html">Browse the collection</a></div>';
      return;
    }

    host.innerHTML =
      sanitizedNotice +
      cart
        .map(function (item, i) {
          var p = findProduct(item.id);
          if (!p) return "";
          return (
            '<div class="cart-item">' +
            '<img src="assets/' + esc(p.image) + '" alt="' + esc(p.imageAlt || p.name) + '">' +
            '<div class="cart-item-info">' +
            '<p class="product-index">' + esc(p.variant) + "</p>" +
            '<h3 class="display cart-item-title">' + esc(p.name) + "</h3>" +
            '<p class="cart-item-meta">Size: ' + esc(item.size || "One size") + "</p>" +
            (item.notes ? '<p class="cart-item-notes">' + esc(item.notes.split("\n")[0]) + "</p>" : "") +
            supplierNote(p, "cart") +
            '<div class="qty-control">' +
            '<button type="button" data-qty="dec" data-index="' + i + '" aria-label="Decrease quantity">−</button>' +
            "<span>" + (Number(item.qty) || 1) + "</span>" +
            '<button type="button" data-qty="inc" data-index="' + i + '" aria-label="Increase quantity">+</button>' +
            "</div>" +
            "</div>" +
            '<div class="cart-item-end">' +
            '<p class="product-price">' + money(p.price * (Number(item.qty) || 1)) + "</p>" +
            '<button class="cart-remove" type="button" data-remove="' + i + '">Remove</button>' +
            "</div>" +
            "</div>"
          );
        })
        .join("");

    var totals = cartTotals();
    var summaryHost = document.querySelector("[data-cart-summary]");
    if (summaryHost) {
      var rules = cfg.shipping || {};
      var blocked = checkoutBlocked(cart);
      summaryHost.innerHTML =
        '<h2 class="display cart-summary-title">Order summary</h2>' +
        '<div class="summary-row"><span>Subtotal</span><span>' + money(totals.subtotal) + "</span></div>" +
        '<div class="summary-row"><span>Delivery</span><span>' +
        (totals.shipping ? money(totals.shipping) : "Free") + "</span></div>" +
        '<div class="summary-row summary-total"><span>Total</span><span>' + money(totals.total) + "</span></div>" +
        fxNote() +
        '<p class="summary-note">' + esc(rules.note || "") + "</p>" +
        (blocked
          ? '<div class="checkout-alert">Remove preview-only or unavailable items before checkout.</div>'
          : '<a class="btn btn-primary checkout-btn" href="checkout.html">Continue to checkout</a>') +
        '<a class="continue-link" href="collection.html">← Continue shopping</a>';
    }
  }

  /* ---------------- Checkout page ---------------- */
  function renderCheckout() {
    var cart = getCart();
    var summaryHost = document.querySelector("[data-checkout-summary]");
    var methodsHost = document.querySelector("[data-payment-methods]");
    var form = document.getElementById("checkout-form");
    if (!summaryHost || !methodsHost || !form) return;

    if (!cart.length) {
      summaryHost.innerHTML =
        '<div class="empty-state"><p class="display empty-title">Nothing to check out.</p>' +
        '<a class="btn btn-primary" href="collection.html">Browse the collection</a></div>';
      form.hidden = true;
      return;
    }

    var totals = cartTotals();
    summaryHost.innerHTML =
      "<h2 class=\"display cart-summary-title\">Your order</h2>" +
      cart
        .map(function (item) {
          var p = findProduct(item.id);
          return p
            ? '<div class="checkout-line"><span>' + esc(p.name) +
              " × " + (Number(item.qty) || 1) +
              '<small>' + esc(item.size || "One size") +
              (item.notes ? " · " + esc(item.notes.split("\n")[0]) : "") +
              "</small></span><span>" +
              money(p.price * (Number(item.qty) || 1)) + "</span></div>"
            : "";
        })
        .join("") +
      '<div class="summary-row"><span>Delivery</span><span>' +
      (totals.shipping ? money(totals.shipping) : "Free") + "</span></div>" +
      '<div class="summary-row summary-total"><span>Total</span><span>' + money(totals.total) + "</span></div>" +
      fxNote() +
      '<p class="summary-note">' + esc((cfg.supplier && cfg.supplier.productionDays) || "") +
      " days production · " + esc((cfg.supplier && cfg.supplier.shippingDays) || "") + " days shipping</p>";

    var methods = (cfg.payments && cfg.payments.methods) || [];
    var selected = false;
    methodsHost.innerHTML = methods
      .map(function (m) {
        var unavailable = m.enabled === false;
        var checked = !unavailable && !selected;
        if (checked) selected = true;
        return (
          '<label class="payment-method' + (unavailable ? " is-disabled" : "") + '">' +
          '<input type="radio" name="paymentMethod" value="' + esc(m.id) + '"' +
          (checked ? " checked" : "") +
          (unavailable ? " disabled" : "") + ">" +
          '<span class="payment-name">' + esc(m.label) + "</span>" +
          '<span class="payment-desc">' + esc(m.description) +
          (unavailable ? " — coming soon" : "") + "</span>" +
          (m.brands && m.brands.length && !unavailable
            ? '<span class="payment-brands">' +
              m.brands
                .map(function (b) {
                  return '<span class="payment-brand">' + esc(b) + "</span>";
                })
                .join("") +
              "</span>"
            : "") +
          "</label>"
        );
      })
      .join("");

    var bankHost = document.querySelector("[data-bank-details]");
    if (bankHost) {
      var b = (cfg.payments && cfg.payments.bank) || {};
      bankHost.innerHTML =
        '<p class="bank-title display">Payment details</p>' +
        "<p>" + esc(b.bankName || "Payment details will be confirmed on WhatsApp") + "</p>" +
        "<p>" + esc(b.accountName || "BAGGI") + "</p>" +
        "<p>" + esc(b.accountNumber || "—") + "</p>" +
        '<p class="bank-note">' + esc(b.note || "") + "</p>";
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var consent = document.getElementById("order-consent");
      if (consent && !consent.checked) {
        toast("Please agree to the terms and privacy policy before placing your order.");
        consent.focus();
        return;
      }
      if (checkoutBlocked(cart)) {
        toast("A preview-only or unavailable item is in your bag. Refresh the page.");
        renderCheckout();
        return;
      }
      var submitBtn = form.querySelector('[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = "Processing…";

      var selectedMethod = form.querySelector('input[name="paymentMethod"]:checked');
      var payload = {
        items: cart.map(function (item) {
          return {
            id: item.id,
            size: item.size,
            qty: Number(item.qty) || 1,
            notes: item.notes || ""
          };
        }),
        customer: {
          name: document.getElementById("cust-name").value.trim(),
          email: document.getElementById("cust-email").value.trim(),
          phone: document.getElementById("cust-phone").value.trim(),
          address: document.getElementById("cust-address").value.trim(),
          city: document.getElementById("cust-city").value.trim(),
          state: document.getElementById("cust-state").value.trim(),
          postcode: document.getElementById("cust-postcode").value.trim()
        },
        paymentMethod: selectedMethod ? selectedMethod.value : "whatsapp"
      };

      submitOrder(payload, submitBtn);
    });
  }

  function apiBase() {
    var url = cfg.backendUrl || "";
    var isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)/i;
    var onLocalPage = isLocal.test(window.location.href);
    if (!url) {
      // Empty URL = same origin. The standalone preview server on :8000 has no
      // API, so point that one case at the local Express API on :3001.
      if (onLocalPage && window.location.port === "8000") {
        return window.location.protocol + "//" + window.location.hostname + ":3001";
      }
      return "";
    }
    // A localhost backend cannot be reached from a public storefront; use the
    // same origin instead (Express serves both the site and the API).
    if (isLocal.test(url) && !onLocalPage) return "";
    return url;
  }

  function showError(message, host, submitBtn) {
    if (!host) {
      toast(message);
      return;
    }
    host.hidden = false;
    host.innerHTML =
      '<div class="result-card result-error">' +
      '<p class="eyebrow">Could not place order</p>' +
      '<h2 class="display result-title">Something went wrong.</h2>' +
      "<p>" + esc(message) + "</p>" +
      '<a class="btn btn-outline" href="mailto:' +
      esc(contact.email) +
      '">Email us instead</a>' +
      "</div>";
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Place order";
    }
  }

  function submitOrder(payload, submitBtn) {
    var endpoint = apiBase() + "/api/checkout";
    var resultHost = document.querySelector("[data-checkout-result]");

    fetch(endpoint, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (r) {
        return r.json().then(function (data) {
          return { ok: r.ok, status: r.status, data: data };
        });
      })
      .then(function (res) {
        if (!res.ok) {
          showError(
            (res.data && res.data.error) || "Server returned " + res.status,
            resultHost,
            submitBtn
          );
          return;
        }
        if (res.data.orderId && res.data.orderToken) {
          try {
            localStorage.setItem(
              "baggi_last_order",
              JSON.stringify({ id: res.data.orderId, token: res.data.orderToken })
            );
          } catch (e) { /* browser storage may be disabled */ }
        }
        if (res.data.inline) {
          startPaystackInline(res.data, resultHost, submitBtn);
          return;
        }
        if (res.data.paymentUrl) {
          window.location.href = res.data.paymentUrl;
          return;
        }
        showResult(res.data, resultHost, submitBtn, Boolean(res.data.demo));
      })
      .catch(function () {
        var orderId = "DEMO-" + Date.now().toString().slice(-6);
        showResult(
          {
            orderId: orderId,
            status: "demo",
            message: "Backend is not reachable — this is a demo order. Start server/ to go live.",
            supplierOrderId: "CJ-DEMO"
          },
          resultHost,
          submitBtn,
          true
        );
      });
  }

  function paystackInlineVersion() {
    // v2 exposes a PaystackPop class with .checkout(); v1 exposes .setup().
    if (
      typeof window.PaystackPop === "function" &&
      window.PaystackPop.prototype &&
      typeof window.PaystackPop.prototype.checkout === "function"
    ) {
      return 2;
    }
    if (window.PaystackPop && typeof window.PaystackPop.setup === "function") return 1;
    return 0;
  }

  function loadPaystackInline() {
    return new Promise(function (resolve, reject) {
      if (paystackInlineVersion()) return resolve();
      var existing = document.querySelector("script[data-paystack-inline]");
      if (existing) {
        existing.addEventListener("load", resolve);
        existing.addEventListener("error", function () {
          reject(new Error("Could not load the Paystack payment form."));
        });
        return;
      }
      var script = document.createElement("script");
      // v2 is required for Google Pay / Apple Pay inside the Paystack checkout.
      script.src = "https://js.paystack.co/v2/inline.js";
      script.async = true;
      script.setAttribute("data-paystack-inline", "2");
      script.onload = resolve;
      script.onerror = function () {
        reject(new Error("Could not load the Paystack payment form."));
      };
      document.head.appendChild(script);
    });
  }

  function paystackSuccess(data, host, submitBtn) {
    showResult(
      {
        orderId: data.reference,
        orderToken: data.orderToken,
        status: "payment_submitted",
        message:
          "Payment received. We are confirming it and will arrange your supplier order shortly.",
        supplierOrderId: null
      },
      host,
      submitBtn,
      false
    );
  }

  function paystackClosed(submitBtn) {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Place order";
    }
  }

  function startPaystackInline(data, host, submitBtn) {
    loadPaystackInline()
      .then(function () {
        var version = paystackInlineVersion();
        if (!version) throw new Error("Paystack payment form is unavailable.");

        if (version === 2) {
          // v2 detects wallet support from the device and the merchant's
          // dashboard settings, then shows Google Pay / Apple Pay in checkout.
          var pop = new window.PaystackPop();
          return pop.checkout({
            key: data.publicKey,
            email: data.email,
            amount: Number(data.amount),
            currency: data.currency || "NGN",
            ref: data.reference,
            onSuccess: function () {
              paystackSuccess(data, host, submitBtn);
            },
            onCancel: function () {
              paystackClosed(submitBtn);
            },
            onClose: function () {
              paystackClosed(submitBtn);
            }
          });
        }

        // Fallback if an older cached v1 script is already on the page.
        var handler = window.PaystackPop.setup({
          key: data.publicKey,
          email: data.email,
          amount: Number(data.amount),
          currency: data.currency || "NGN",
          ref: data.reference,
          callback: function () {
            paystackSuccess(data, host, submitBtn);
          },
          onClose: function () {
            paystackClosed(submitBtn);
          }
        });
        handler.openIframe();
      })
      .catch(function (err) {
        showError(err.message || "Could not open the Paystack payment form.", host, submitBtn);
      });
  }

  function showResult(data, host, submitBtn, demo) {
    if (!host) return;
    var customerMessage =
      "Hi " + brand.name + "! I just placed order " + data.orderId +
      (demo ? " (demo)" : "") + ". Please confirm payment and delivery.";
    host.hidden = false;
    host.innerHTML =
      '<div class="result-card">' +
      '<p class="eyebrow">' + (demo ? "Demo mode" : "Order created") + "</p>" +
      '<h2 class="display result-title">Thank you.</h2>' +
      "<p>" + esc(data.message || "Your order has been received.") + "</p>" +
      '<p class="result-meta">Order ID: <strong>' + esc(data.orderId) + "</strong></p>" +
      (data.orderToken
        ? '<p class="result-meta">Private tracking code: <strong>' + esc(data.orderToken) + "</strong></p>"
        : "") +
      (data.supplierOrderId
        ? '<p class="result-meta">Supplier order: <strong>' + esc(data.supplierOrderId) + "</strong></p>"
        : "") +
      (data.orderToken ? '<a class="btn btn-outline" href="order-status.html">Track this order</a>' : "") +
      '<a class="btn btn-primary" target="_blank" rel="noreferrer" href="' +
      esc(waUrl(customerMessage)) + '">Confirm on WhatsApp</a>' +
      "</div>";
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Place order";
    }
    localStorage.removeItem(CART_KEY);
    renderCartCount();
  }

  /* ---------------- Global click handling ---------------- */
  document.addEventListener("click", function (e) {
    var authOpen = e.target.closest("[data-auth-open]");
    if (authOpen) {
      openAuth(authOpen.getAttribute("data-auth-open") || "login");
      return;
    }

    var authClose = e.target.closest("[data-auth-close]");
    if (authClose) {
      closeAuth();
      return;
    }

    var authTab = e.target.closest("[data-auth-tab]");
    if (authTab) {
      setAuthView(authTab.getAttribute("data-auth-tab") || "login");
      return;
    }

    var authLogout = e.target.closest("[data-auth-logout]");
    if (authLogout) {
      authRequest("/api/auth/logout", "POST")
        .catch(function () {})
        .then(function () {
          account = null;
          updateAuthButton();
          closeAuth();
          toast("Logged out.");
        });
      return;
    }

    var authForgot = e.target.closest("[data-auth-forgot]");
    if (authForgot) {
      setAuthView("reset");
      return;
    }

    var authBack = e.target.closest("[data-auth-back]");
    if (authBack) {
      setAuthView("login");
      return;
    }

    var authResend = e.target.closest("[data-auth-resend]");
    if (authResend) {
      authResend.disabled = true;
      authRequest("/api/auth/verify-resend", "POST")
        .then(function (res) {
          toast((res.data && (res.data.message || res.data.error)) ||
            "Could not send verification email.");
        })
        .catch(function () { toast("Could not reach the server."); })
        .then(function () { authResend.disabled = false; });
      return;
    }

    var authExport = e.target.closest("[data-auth-export]");
    if (authExport) {
      authExport.disabled = true;
      fetch(apiBase() + "/api/auth/export", { credentials: "same-origin" })
        .then(function (r) {
          if (!r.ok) throw new Error("export failed");
          return r.blob();
        })
        .then(function (blob) {
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url;
          a.download = "baggi-account-export.json";
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          toast("Your data has been downloaded.");
        })
        .catch(function () { toast("Could not export your data."); })
        .then(function () { authExport.disabled = false; });
      return;
    }

    var authDeleteToggle = e.target.closest("[data-auth-delete-toggle]");
    if (authDeleteToggle) {
      var deleteForm = document.querySelector('[data-auth-form="delete"]');
      if (deleteForm) {
        deleteForm.hidden = false;
        var first = deleteForm.querySelector("input");
        if (first) first.focus();
      }
      return;
    }

    var authDeleteCancel = e.target.closest("[data-auth-delete-cancel]");
    if (authDeleteCancel) {
      var openDeleteForm = document.querySelector('[data-auth-form="delete"]');
      if (openDeleteForm) openDeleteForm.hidden = true;
      return;
    }

    var add = e.target.closest("[data-add]");
    if (add) {
      var id = add.getAttribute("data-add");
      var select = document.querySelector('[data-size-for="' + id + '"]');
      var colour = document.querySelector('[data-colour-for="' + id + '"]');
      var notes = colour ? "Colour: " + colour.value : "";
      addToCart(id, select ? select.value : "One size", notes);
      return;
    }


    var remove = e.target.closest("[data-remove]");
    if (remove) {
      var cart = getCart();
      cart.splice(Number(remove.getAttribute("data-remove")), 1);
      saveCart(cart);
      renderCartPage();
      return;
    }

    var qtyBtn = e.target.closest("[data-qty]");
    if (qtyBtn) {
      var c = getCart();
      var index = Number(qtyBtn.getAttribute("data-index"));
      var direction = qtyBtn.getAttribute("data-qty");
      if (direction === "inc") c[index].qty = (Number(c[index].qty) || 1) + 1;
      if (direction === "dec") {
        c[index].qty = (Number(c[index].qty) || 1) - 1;
        if (c[index].qty < 1) c.splice(index, 1);
      }
      saveCart(c);
      renderCartPage();
    }
  });

  /* ---------------- Auth form handling ---------------- */
  document.addEventListener("submit", function (e) {
    var form = e.target.closest("[data-auth-form]");
    if (!form) return;
    e.preventDefault();

    var type = form.getAttribute("data-auth-form");
    var data = new FormData(form);
    var email = String(data.get("email") || "").trim().toLowerCase();
    var password = String(data.get("password") || "");
    var name = String(data.get("name") || "").trim();
    var button = form.querySelector("button[type=submit]");
    var originalLabel = button ? button.textContent : "";

    function busy() { if (button) { button.disabled = true; button.textContent = "Please wait…"; } }
    function ready() { if (button) { button.disabled = false; button.textContent = originalLabel; } }

    if (type === "reset") {
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        toast("Enter a valid email address.");
        return;
      }
      busy();
      authRequest("/api/auth/reset-request", "POST", { email: email })
        .then(function (res) {
          toast((res.data && (res.data.message || res.data.error)) ||
            "If that email has an account, a reset link has been sent.");
          if (res.ok) setAuthView("login");
        })
        .catch(function () { toast("Could not reach the server."); })
        .then(ready);
      return;
    }

    if (type === "delete") {
      if (!password) {
        toast("Enter your password to confirm deletion.");
        return;
      }
      busy();
      authRequest("/api/auth/account", "DELETE", { password: password })
        .then(function (res) {
          if (!res.ok || !res.data || !res.data.ok) {
            toast((res.data && res.data.error) || "Could not delete your account.");
            return;
          }
          account = null;
          updateAuthButton();
          closeAuth();
          toast("Your account has been deleted.");
        })
        .catch(function () { toast("Could not reach the server."); })
        .then(ready);
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8 ||
        (type === "signup" && !name)) {
      toast("Enter a valid email and a password of at least 8 characters.");
      return;
    }

    busy();

    var isSignup = type === "signup";
    var path = isSignup ? "/api/auth/signup" : "/api/auth/login";
    var payload = isSignup
      ? { name: name, email: email, password: password }
      : { email: email, password: password };

    authRequest(path, "POST", payload)
      .then(function (res) {
        if (!res.ok || !res.data || !res.data.ok) {
          var message = (res.data && res.data.error) || "Could not sign in. Please try again.";
          toast(message);
          if (res.status === 409) setAuthView("login");
          return;
        }
        account = res.data.user;
        updateAuthButton();
        closeAuth();
        toast(isSignup
          ? "Account created. Welcome, " + account.name.split(" ")[0] + "."
          : "Welcome back, " + account.name.split(" ")[0] + ".");
        if (isSignup && account.emailVerified === false) {
          toast("Check your email to verify your address.");
        }
      })
      .catch(function () { toast("Could not reach the server. Please try again."); })
      .then(ready);
  });

  /* ---------------- Password reset page ---------------- */
  document.addEventListener("submit", function (e) {
    var form = e.target.closest("[data-reset-form]");
    if (!form) return;
    e.preventDefault();
    var token = String(new URLSearchParams(window.location.search).get("token") || "");
    var password = String(new FormData(form).get("password") || "");
    var host = document.querySelector("[data-reset-result]");
    if (host) host.hidden = false;
    if (!token || password.length < 8) {
      if (host) {
        host.innerHTML = '<div class="result-card result-error"><p class="eyebrow">Check details</p>' +
          "<p>Use a password of at least 8 characters and open the link from your email.</p></div>";
      }
      return;
    }
    if (host) host.innerHTML = '<p class="eyebrow">Updating…</p>';
    authRequest("/api/auth/reset-confirm", "POST", { token: token, password: password })
      .then(function (res) {
        var message = (res.data && (res.data.message || res.data.error)) ||
          (res.ok ? "Password updated." : "Could not reset password.");
        if (host) {
          host.innerHTML =
            '<div class="result-card' + (res.ok ? "" : " result-error") + '">' +
            '<p class="eyebrow">' + (res.ok ? "Done" : "Not saved") + "</p>" +
            "<p>" + esc(message) + "</p>" +
            (res.ok ? '<p><a class="btn btn-primary" href="/">Continue to BAGGI</a></p>' : "") +
            "</div>";
        }
        form.hidden = !res.ok;
      })
      .catch(function () {
        if (host) {
          host.innerHTML = '<div class="result-card result-error"><p class="eyebrow">Offline</p>' +
            "<p>Could not reach the server.</p></div>";
        }
      });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeAuth();
  });

  /* ---------------- Order status ---------------- */
  function renderOrderStatus() {
    var form = document.getElementById("order-status-form");
    if (!form) return;
    var idInput = document.getElementById("status-order-id");
    var tokenInput = document.getElementById("status-token");
    var host = document.querySelector("[data-order-status-result]");

    try {
      var saved = JSON.parse(localStorage.getItem("baggi_last_order") || "null");
      if (saved && saved.id && saved.token) {
        if (idInput && !idInput.value) idInput.value = saved.id;
        if (tokenInput && !tokenInput.value) tokenInput.value = saved.token;
      }
    } catch (e) { /* browser storage may be disabled */ }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var id = String(idInput ? idInput.value : "").trim();
      var token = String(tokenInput ? tokenInput.value : "").trim();
      if (!id || !token || !host) return;
      host.hidden = false;
      host.innerHTML = '<p class="eyebrow">Checking…</p>';

      fetch(apiBase() + "/api/orders/" + encodeURIComponent(id), {
        headers: { "x-order-token": token }
      })
        .then(function (r) {
          return r.json().then(function (data) { return { ok: r.ok, data: data }; });
        })
        .then(function (res) {
          if (!res.ok || !res.data || res.data.error) {
            host.innerHTML =
              '<div class="result-card result-error"><p class="eyebrow">Not found</p>' +
              '<h2 class="display result-title">Check your details.</h2>' +
              "<p>The order ID and private tracking code must both match.</p></div>";
            return;
          }
          var d = res.data;
          var lines = (d.timeline || []).map(function (item) {
            return "<li>" + esc(String(item.event || "").replace(/_/g, " ")) +
              (item.at ? " — " + esc(item.at) : "") + "</li>";
          }).join("");
          host.innerHTML =
            '<div class="result-card"><p class="eyebrow">Order ' + esc(d.id) + "</p>" +
            '<h2 class="display result-title">' +
            esc(String(d.status || "pending").replace(/_/g, " ")) + "</h2>" +
            '<p class="result-meta">Total: ' + esc(cfg.payments.symbol || "₦") +
            esc(Number(d.amount || 0).toLocaleString("en-NG")) + "</p>" +
            (d.supplierMessage ? "<p>" + esc(d.supplierMessage) + "</p>" : "") +
            (lines ? '<ul class="status-timeline">' + lines + "</ul>" : "") +
            "</div>";
        })
        .catch(function () {
          host.innerHTML =
            '<div class="result-card result-error"><p class="eyebrow">Offline</p>' +
            "<p>Could not check order status right now.</p></div>";
        });
    });
  }

  /* ---------------- Init ---------------- */
  function init() {
    document.addEventListener("baggi:currencychange", refreshPrices);
    renderChrome();
    renderCopy();
    renderProducts();
    renderContact();
    renderDesign();
    renderCartPage();
    renderCheckout();
    renderOrderStatus();
    restoreSession();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
