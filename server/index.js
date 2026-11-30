/* BAGGI store server — checkout, payment webhooks, supplier automation. */
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const payments = require("./services/payments");
const cj = require("./services/cj");
const inklar = require("./services/inklar");
const storage = require("./services/storage");
const auth = require("./services/auth");
const email = require("./services/email");
const vm = require("vm");

/* Load the same config.js the browser uses, so the server can price orders
   authoritatively instead of trusting an amount sent by the client. */
function loadCatalog() {
  try {
    const code = fs.readFileSync(path.join(__dirname, "..", "js", "config.js"), "utf8");
    const sandbox = { window: {} };
    vm.runInNewContext(code, sandbox, { timeout: 1000 });
    return sandbox.window.BAGGI_CONFIG || null;
  } catch (e) {
    console.error("Could not load product catalog:", e.message);
    return null;
  }
}
const CATALOG = loadCatalog();
const PRODUCTS = new Map(
  CATALOG && Array.isArray(CATALOG.products)
    ? CATALOG.products.map((p) => [p.id, p])
    : []
);

/* Fill in supplier identifiers and pricing from the catalog, ignoring any
   values supplied by the browser. A selected size must resolve to a real CJ
   variant; stale or unknown sizes are rejected instead of silently falling
   back to a different SKU. */
function enrichItems(items) {
  if (!PRODUCTS.size) return null;
  return items.map((item) => {
    const product = PRODUCTS.get(item && item.id);
    if (!product) return null; // unknown product — never trust a made-up price
    if (product.podPending) return null; // POD previews are WhatsApp-only, never shipped by CJ
    const supplier = product.supplier || {};
    let sku = supplier.sku || "";
    let vid = supplier.vid || "";

    if (supplier.sizes && Object.keys(supplier.sizes).length) {
      if (!item.size || !Object.prototype.hasOwnProperty.call(supplier.sizes, item.size)) {
        return null; // stale size from an old cart — never guess a variant
      }
      const variant = supplier.sizes[item.size];
      if (!variant) return null;
      sku = variant.sku || "";
      vid = variant.vid || "";
    }

    if (!String(sku).trim() || !String(vid).trim()) return null;

    return {
      ...item,
      name: product.name,
      variant: product.variant,
      sku: String(sku).trim(),
      vid: String(vid).trim(),
      supplierCostCny: Number(supplier.costCny) || 0
    };
  });
}

/* Keep only the fields needed to deliver an order. The browser can send extra
   data; nothing outside this list is written to the order record. */
function deliveryFields(customer) {
  const clean = (value, max) => String(value == null ? "" : value).trim().slice(0, max);
  return {
    name: clean(customer.name, 100),
    email: clean(customer.email, 120),
    phone: clean(customer.phone, 30),
    address: clean(customer.address, 300),
    city: clean(customer.city, 100),
    state: clean(customer.state, 100),
    postcode: clean(customer.postcode, 20).replace(/[A-Za-z]/g, "").trim()
  };
}

/* Recalculate the payable total from real product prices + CJ delivery. */
function priceOrder(items) {
  if (!PRODUCTS.size) return null;
  let subtotal = 0;
  let delivery = 0;
  for (const item of items) {
    const product = PRODUCTS.get(item.id);
    if (!product) return null; // unknown product — never trust a made-up price
    const qty = Number(item.qty) || 1;
    subtotal += (Number(product.price) || 0) * qty;
    delivery += (Number(product.supplier && product.supplier.deliveryNgn) || 0) * qty;
  }
  return {
    subtotal: Math.round(subtotal),
    delivery: Math.round(delivery),
    total: Math.round(subtotal + delivery)
  };
}

const app = express();
const PORT = process.env.PORT || 3000;

/* Render terminates TLS and supplies X-Forwarded-For. Use it so rate limits
   apply per visitor instead of per proxy connection. */
app.set("trust proxy", 1);

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN
      ? process.env.FRONTEND_ORIGIN.split(",")
      : true, // reflect the request origin so credentialed cookies are allowed
    credentials: true
  })
);
app.use(
  express.json({
    limit: "1mb",
    verify: (req, res, buf) => {
      req.rawBody = buf;
    }
  })
);

/* Accounts and checkout use cookie-based sessions. Reject state-changing API
   requests whose Origin does not match this site, so another site cannot drive
   a signed-in browser. Webhook paths are exempt (providers do not send Origin). */
app.use("/api", function (req, res, next) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return next();
  const origin = req.get("origin");
  if (!origin) return next();
  let sameOrigin = false;
  try { sameOrigin = new URL(origin).host === req.get("host"); } catch (err) { /* invalid origin */ }
  if (sameOrigin) return next();
  const allowed = String(process.env.FRONTEND_ORIGIN || "")
    .split(",").map(function (s) { return s.trim(); }).filter(Boolean);
  if (allowed.includes(origin)) return next();
  return res.status(403).json({ error: "Invalid request origin." });
});

/* ---------- Small in-memory rate limiter ---------- */
const rateBuckets = new Map();
function rateLimit(label, max, windowMs) {
  return function (req, res, next) {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const key = label + ":" + ip;
    const now = Date.now();
    let bucket = rateBuckets.get(key);
    if (!bucket || now - bucket.start >= windowMs) bucket = { start: now, count: 0 };
    bucket.count += 1;
    rateBuckets.set(key, bucket);
    if (bucket.count > max) {
      res.set("Retry-After", String(Math.ceil((bucket.start + windowMs - now) / 1000)));
      return res.status(429).json({ error: "Too many requests. Please try again later." });
    }
    return next();
  };
}
const checkoutLimiter = rateLimit("checkout", 10, 10 * 60 * 1000);
const customLimiter = rateLimit("custom-design", 10, 10 * 60 * 1000);
const statusLimiter = rateLimit("status", 30, 60 * 1000);
const signupLimiter = rateLimit("signup", 5, 60 * 60 * 1000);
const loginLimiter = rateLimit("login", 10, 10 * 60 * 1000);
const resetLimiter = rateLimit("reset", 3, 60 * 60 * 1000);
const tokenLimiter = rateLimit("token", 10, 60 * 60 * 1000);
const accountLimiter = rateLimit("account", 5, 10 * 60 * 1000);
setInterval(function () {
  const cutoff = Date.now() - 60 * 60 * 1000;
  for (const [key, bucket] of rateBuckets) {
    if (bucket.start < cutoff) rateBuckets.delete(key);
  }
}, 10 * 60 * 1000).unref();

function tokenMatches(provided, expected) {
  if (typeof provided !== "string" || typeof expected !== "string" || !provided) return false;
  const a = crypto.createHash("sha256").update(provided).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}
function requestToken(req) {
  return String(req.get("x-order-token") || req.query.token || "");
}

const readOrders = () => storage.readOrders();
const saveOrder = (order) => storage.saveOrder(order);

function newOrderId() {
  return "VTX-" + Date.now().toString(36).toUpperCase() + "-" +
    Math.random().toString(36).slice(2, 6).toUpperCase();
}

/* ---------- Accounts (server-side sessions) ---------- */
app.post("/api/auth/signup", signupLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const name = String(body.name || "").trim().slice(0, 80);
    const emailAddress = String(body.email || "").trim().toLowerCase().slice(0, 120);
    const password = String(body.password || "");
    if (!name || !/^\S+@\S+\.\S+$/.test(emailAddress) || password.length < 8) {
      return res.status(400).json({
        error: "Enter a name, a valid email and a password of at least 8 characters."
      });
    }
    const verifyByEmail = email.configured();
    const user = await storage.createUser({
      id: crypto.randomBytes(16).toString("hex"),
      name: name,
      email: emailAddress,
      passwordHash: auth.hashPassword(password),
      emailVerified: !verifyByEmail,
      createdAt: new Date().toISOString()
    });
    if (!user) {
      return res.status(409).json({ error: "That email already has an account. Log in instead." });
    }
    let verificationSent = false;
    if (verifyByEmail) {
      try {
        const token = await auth.issueAccountToken(user.id, "verify", 24);
        verificationSent = await email.sendVerification(user, token);
      } catch (err) {
        console.error("verification email error", err.message);
      }
    }
    auth.setCookie(res, await auth.issueSession(user.id));
    res.json({ ok: true, user: auth.publicUser(user), verificationSent: verificationSent });
  } catch (err) {
    console.error("signup error", err);
    res.status(500).json({ error: "Could not create account." });
  }
});

app.post("/api/auth/login", loginLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const emailAddress = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const user = await storage.findUserByEmail(emailAddress);
    if (!user || !auth.verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: "Email or password is incorrect." });
    }
    auth.setCookie(res, await auth.issueSession(user.id));
    res.json({ ok: true, user: auth.publicUser(user) });
  } catch (err) {
    console.error("login error", err);
    res.status(500).json({ error: "Could not log in." });
  }
});

app.post("/api/auth/logout", async (req, res) => {
  try {
    const token = auth.readToken(req);
    if (token) await storage.deleteSession(auth.tokenHash(token));
  } catch (err) {
    console.error("logout error", err);
  }
  auth.clearCookie(res);
  res.json({ ok: true });
});

app.get("/api/auth/me", statusLimiter, async (req, res) => {
  try {
    const user = await auth.currentUser(req);
    if (!user) return res.status(401).json({ error: "Not signed in." });
    res.json({ ok: true, user });
  } catch (err) {
    console.error("session lookup error", err);
    res.status(500).json({ error: "Could not check session." });
  }
});

async function signedInUser(req, res) {
  const publicUser = await auth.currentUser(req);
  if (!publicUser) {
    res.status(401).json({ error: "Not signed in." });
    return null;
  }
  return storage.findUserById(publicUser.id);
}

app.post("/api/auth/reset-request", resetLimiter, async (req, res) => {
  const message = { ok: true, message: "If that email has an account, a reset link has been sent." };
  try {
    const address = String((req.body || {}).email || "").trim().toLowerCase();
    if (/^\S+@\S+\.\S+$/.test(address)) {
      const user = await storage.findUserByEmail(address);
      if (user) {
        await storage.deleteAccountTokensForUser(user.id, "reset");
        const token = await auth.issueAccountToken(user.id, "reset", 1);
        await email.sendPasswordReset(user, token);
      }
    }
  } catch (err) {
    console.error("reset request error", err.message);
  }
  res.json(message);
});

app.post("/api/auth/reset-confirm", tokenLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const password = String(body.password || "");
    if (password.length < 8) {
      return res.status(400).json({ error: "Use a password of at least 8 characters." });
    }
    const record = await storage.consumeAccountToken(
      auth.tokenHash(String(body.token || "")), "reset"
    );
    if (!record) {
      return res.status(400).json({ error: "This reset link is invalid or has expired." });
    }
    const user = await storage.findUserById(record.userId);
    if (!user) {
      return res.status(400).json({ error: "This reset link is invalid or has expired." });
    }
    user.passwordHash = auth.hashPassword(password);
    await storage.updateUser(user);
    await storage.deleteSessionsForUser(user.id);
    await storage.deleteAccountTokensForUser(user.id, "reset");
    auth.clearCookie(res);
    res.json({ ok: true, message: "Password updated. Please log in." });
  } catch (err) {
    console.error("reset confirm error", err);
    res.status(500).json({ error: "Could not reset password." });
  }
});

app.get("/api/auth/verify", tokenLimiter, async (req, res) => {
  try {
    const record = await storage.consumeAccountToken(
      auth.tokenHash(String(req.query.token || "")), "verify"
    );
    if (!record) return res.redirect("/account-message.html?type=verify&ok=0");
    const user = await storage.findUserById(record.userId);
    if (user && !user.emailVerified) {
      user.emailVerified = true;
      await storage.updateUser(user);
    }
    return res.redirect("/account-message.html?type=verify&ok=1");
  } catch (err) {
    console.error("email verification error", err);
    return res.redirect("/account-message.html?type=verify&ok=0");
  }
});

app.post("/api/auth/verify-resend", accountLimiter, async (req, res) => {
  try {
    const user = await signedInUser(req, res);
    if (!user) return;
    if (!auth.isVerified(user)) {
      await storage.deleteAccountTokensForUser(user.id, "verify");
      const token = await auth.issueAccountToken(user.id, "verify", 24);
      const sent = await email.sendVerification(user, token);
      if (!sent) {
        return res.status(503).json({ error: "Email delivery is not configured yet. Please contact support." });
      }
    }
    res.json({ ok: true, message: "Verification email sent." });
  } catch (err) {
    console.error("verify resend error", err);
    res.status(500).json({ error: "Could not send verification email." });
  }
});

app.get("/api/auth/export", accountLimiter, async (req, res) => {
  try {
    const user = await signedInUser(req, res);
    if (!user) return;
    const orders = await storage.readOrders();
    const mine = orders.filter(function (order) {
      const emailMatch = order.customer &&
        String(order.customer.email || "").toLowerCase() === user.email;
      return order.userId === user.id || emailMatch;
    });
    const payload = {
      exportedAt: new Date().toISOString(),
      account: auth.publicUser(user),
      orders: mine
    };
    res.set("Content-Type", "application/json; charset=utf-8");
    res.set("Content-Disposition", 'attachment; filename="baggi-account-export.json"');
    res.send(JSON.stringify(payload, null, 2));
  } catch (err) {
    console.error("account export error", err);
    res.status(500).json({ error: "Could not export your data." });
  }
});

app.delete("/api/auth/account", accountLimiter, async (req, res) => {
  try {
    const user = await signedInUser(req, res);
    if (!user) return;
    const password = String((req.body || {}).password || "");
    if (!auth.verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: "Password is incorrect." });
    }
    await storage.deleteUser(user.id, user.email);
    auth.clearCookie(res);
    res.json({ ok: true, message: "Account deleted." });
  } catch (err) {
    console.error("account deletion error", err);
    res.status(500).json({ error: "Could not delete your account." });
  }
});

/* ---------- Health ---------- */
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    paymentsConfigured: {
      paystack: Boolean(process.env.PAYSTACK_SECRET_KEY),
      flutterwave: Boolean(process.env.FLUTTERWAVE_SECRET_KEY),
      stripe: Boolean(process.env.STRIPE_SECRET_KEY),
      paypal: Boolean(process.env.PAYPAL_CLIENT_ID)
    },
    supplierConfigured: Boolean(process.env.CJ_API_KEY),
    inklar: inklar.status(),
    storage: storage.status()
  });
});

/* ---------- Custom designs made on BAGGI, handed to Inklar ----------
   The artwork is created in the browser. The server stores it durably so the
   BAGGI team can publish it on the Inklar creator store. No API key is needed,
   and no BAGGI card payment is taken here. */
function cleanText(value, max) {
  return String(value == null ? "" : value).trim().slice(0, max);
}
function artworkParts(dataUrl) {
  const match = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ""));
  if (!match) return null;
  const buffer = Buffer.from(match[2], "base64");
  if (!buffer.length || buffer.length > 700000) return null;
  return { mime: "image/" + match[1], buffer: buffer };
}
function publicBase(req) {
  return req.protocol + "://" + req.get("host");
}

app.post("/api/custom-production", customLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const product = PRODUCTS.get(body.productId);
    if (
      !product ||
      !product.podPending ||
      !(product.category === "custom" || product.id === "gods-plan-tee")
    ) {
      return res.status(400).json({ error: "That is not a custom BAGGI design product." });
    }

    const parts = artworkParts(body.artwork);
    if (!parts) {
      return res.status(400).json({ error: "The design file is missing or too large. Save it again." });
    }

    const sizes = (product.supplier && product.supplier.sizes) || {};
    const size = cleanText(body.size, 20);
    if (Object.keys(sizes).length && !Object.prototype.hasOwnProperty.call(sizes, size)) {
      return res.status(400).json({ error: "Choose a valid size for this product." });
    }

    const customer = body.customer || {};
    const shippingIn = body.shipping || {};
    const shipping = {
      name: cleanText(shippingIn.name || customer.name, 100),
      email: cleanText(shippingIn.email || customer.email, 120),
      phone: cleanText(shippingIn.phone || customer.phone, 30),
      address: cleanText(shippingIn.address, 300),
      city: cleanText(shippingIn.city, 100),
      state: cleanText(shippingIn.state, 100),
      postcode: cleanText(shippingIn.postcode, 20),
      country: cleanText(shippingIn.country || "NG", 2).toUpperCase()
    };
    if (!shipping.name || !shipping.address || !shipping.city || !shipping.state || !shipping.country) {
      return res.status(400).json({ error: "Add the delivery name, address, city and state." });
    }

    const id = "BAGGI-CUSTOM-" + crypto.randomBytes(8).toString("hex").toUpperCase();
    const record = {
      id: id,
      kind: "custom_production_request",
      status: "saved",
      createdAt: new Date().toISOString(),
      accessToken: crypto.randomBytes(24).toString("hex"),
      productId: product.id,
      productName: product.name,
      size: size || "One size",
      color: cleanText(body.color, 40) || "BAGGI",
      designText: cleanText(body.designText, 600),
      quantity: Math.min(10, Math.max(1, Number(body.quantity) || 1)),
      artwork: body.artwork,
      artworkUrl: null,
      shipping: shipping,
      supplierResult: null
    };

    record.artworkUrl = publicBase(req) + "/api/custom-production/" + id + "/artwork";
    await storage.saveCustomDesign(record);

    const supplierResult = await inklar.createProductionRequest({
      id: id,
      productId: record.productId,
      size: record.size,
      color: record.color,
      quantity: record.quantity,
      shipping: record.shipping,
      artworkUrl: record.artworkUrl
    });
    record.status = supplierResult.status;
    record.supplierResult = supplierResult;
    await storage.saveCustomDesign(record);

    res.status(202).json({
      id: id,
      status: record.status,
      provider: supplierResult.provider,
      message: supplierResult.message,
      providerOrderId: supplierResult.providerOrderId,
      storeUrl: supplierResult.storeUrl,
      artworkUrl: record.artworkUrl,
      statusUrl: "/api/custom-production/" + id + "?token=" + record.accessToken
    });
  } catch (err) {
    console.error("Custom production request failed:", err);
    res.status(500).json({ error: "Could not save the design right now." });
  }
});

/* Public artwork URL so the BAGGI team can publish the PNG on Inklar. */
app.get("/api/custom-production/:id/artwork", statusLimiter, async (req, res) => {
  const design = await storage.getCustomDesign(req.params.id);
  if (!design) return res.status(404).json({ error: "Design not found" });
  const parts = artworkParts(design.artwork);
  if (!parts) return res.status(404).json({ error: "Artwork not available" });
  res.set("Content-Type", parts.mime);
  res.set("Cache-Control", "public, max-age=86400");
  return res.send(parts.buffer);
});

app.get("/api/custom-production/:id", statusLimiter, async (req, res) => {
  const design = await storage.getCustomDesign(req.params.id);
  if (!design || !tokenMatches(requestToken(req), design.accessToken)) {
    return res.status(404).json({ error: "Design not found" });
  }
  res.json({
    id: design.id,
    status: design.status,
    message: design.supplierResult && design.supplierResult.message,
    providerOrderId: design.supplierResult && design.supplierResult.providerOrderId,
    productName: design.productName,
    size: design.size,
    artworkUrl: design.artworkUrl,
    createdAt: design.createdAt
  });
});

/* ---------- Checkout ---------- */
app.post("/api/checkout", checkoutLimiter, async (req, res) => {
  try {
    const { items, customer, paymentMethod } = req.body || {};

    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ error: "No items in order." });
    }
    if (!customer || !customer.email || !customer.name || !customer.phone ||
        !customer.address || !customer.city || !customer.postcode) {
      return res.status(400).json({ error: "Complete all delivery details, including postcode." });
    }
    const delivery = deliveryFields(customer);
    if (!delivery.postcode) {
      return res.status(400).json({ error: "Postcode must contain numbers, symbols or spaces only." });
    }

    const priced = priceOrder(items);
    const enriched = enrichItems(items);
    if (!priced || !enriched || enriched.some((item) => !item)) {
      return res.status(400).json({
        error: "One or more items is a design preview or has an unavailable size/CJ variant. Previews are WhatsApp-only. Refresh and try again."
      });
    }

    const sessionUser = await auth.currentUser(req);
    const catalogSupplier = (CATALOG && CATALOG.supplier) || {};
    const rate = Number(process.env.EXCHANGE_RATE_CNY_TO_NGN) ||
      Number(catalogSupplier.exchangeRateToNgn) || 240;
    const supplierCostCny = enriched.reduce(
      (sum, item) => sum + (Number(item.supplierCostCny) || 0) * (Number(item.qty) || 1),
      0
    );
    const supplierCostNgn = Math.round(supplierCostCny * rate);

    const order = {
      id: newOrderId(),
      accessToken: crypto.randomBytes(24).toString("hex"),
      userId: sessionUser ? sessionUser.id : null,
      createdAt: new Date().toISOString(),
      status: "pending_payment",
      items: enriched,
      customer: delivery,
      paymentMethod: paymentMethod || "whatsapp",
      amount: priced.total,
      currency: "NGN",
      shipping: priced.delivery,
      supplier: {
        name: catalogSupplier.name || "CJ Dropshipping",
        mode: catalogSupplier.mode || "api"
      },
      supplierCostCny,
      supplierCostNgn,
      marginNgn: Math.round(priced.total - supplierCostNgn - priced.delivery),
      payment: null,
      supplierOrder: null,
      timeline: [
        { at: new Date().toISOString(), event: "order_created" }
      ]
    };

    const paymentResult = await payments.initiate(order.paymentMethod, order);
    order.payment = {
      provider: order.paymentMethod,
      reference: paymentResult.reference,
      demo: Boolean(paymentResult.demo),
      inline: Boolean(paymentResult.inline),
      message: paymentResult.message || null
    };
    order.status = paymentResult.paymentUrl ? "awaiting_payment" : "manual_confirmation";
    order.timeline.push({
      at: new Date().toISOString(),
      event: "payment_initiated",
      demo: Boolean(paymentResult.demo)
    });
    await saveOrder(order);

    res.json({
      orderId: order.id,
      orderToken: order.accessToken,
      status: order.status,
      paymentUrl: paymentResult.paymentUrl,
      // Paystack Inline runs entirely in the browser with the public key. The
      // browser needs these fields to open the payment modal; none are secret.
      inline: Boolean(paymentResult.inline),
      publicKey: paymentResult.publicKey || null,
      email: paymentResult.email || null,
      amount: paymentResult.amount || null,
      currency: paymentResult.currency || null,
      demo: Boolean(paymentResult.demo),
      message: paymentResult.message || "Order created. Complete payment to continue.",
      supplierOrderId: null
    });
  } catch (err) {
    console.error("checkout error", err);
    res.status(500).json({ error: "Could not create order." });
  }
});

/* ---------- Payment webhooks ---------- */
async function handlePaidOrder(order, eventName, reference) {
  if (!order || order.status === "supplier_ordered") return order;
  order.status = "paid";
  order.timeline.push({
    at: new Date().toISOString(),
    event: eventName,
    reference: reference || null
  });

  if ((order.supplier && order.supplier.mode) === "manual") {
    // Manual mode: keep the order ready for you to place in CJ yourself.
    order.supplierOrder = {
      id: "MANUAL-" + order.id,
      demo: true,
      message:
        "Supplier is in manual mode. Log in to CJ Dropshipping and place this order using the saved SKUs and CNY costs.",
      createdAt: new Date().toISOString()
    };
    order.status = "awaiting_manual_supplier";
    order.timeline.push({
      at: new Date().toISOString(),
      event: "supplier_manual_required"
    });
  } else {
    const supplierResult = await cj.createSupplierOrder(order);
    order.supplierOrder = {
      id: supplierResult.id,
      demo: Boolean(supplierResult.demo),
      message: supplierResult.message || null,
      createdAt: new Date().toISOString()
    };
    order.status = supplierResult.demo ? "supplier_demo" : "supplier_ordered";
    order.timeline.push({
      at: new Date().toISOString(),
      event: "supplier_order_created",
      supplierOrderId: supplierResult.id
    });
  }
  await saveOrder(order);
  return order;
}

async function findOrderByReference(reference) {
  if (!reference) return null;
  const orders = await readOrders();
  return orders.find(
    (o) =>
      o.id === reference ||
      (o.payment && o.payment.reference === reference)
  );
}

/* Acknowledge immediately, then fulfil in the background. Payment providers
   expect a 200 quickly; CJ calls can take several seconds. The in-flight set
   plus a durable claim stops a retry from placing a duplicate supplier order,
   including after a restart or on another instance. */
const inFlight = new Set();
async function fulfilAsync(res, order, eventName, reference) {
  res.json({ received: true });
  if (!order || !reference || inFlight.has(reference)) return;
  inFlight.add(reference);
  try {
    const claimed = await storage.claimFulfillment(reference);
    if (!claimed) return;
    await handlePaidOrder(order, eventName, reference);
  } catch (err) {
    console.error("Fulfilment error for", reference, err);
  } finally {
    inFlight.delete(reference);
  }
}

function rejectWebhook(res, provider, reference, details) {
  console.error(provider + " webhook rejected:", reference, details);
  return res.json({ received: true, fulfilled: false, reason: "payment_mismatch" });
}

app.post("/webhooks/paystack", async (req, res) => {
  if (!payments.verifyPaystack(req)) return res.status(400).json({ error: "Invalid signature" });
  const event = req.body || {};
  if (event.event === "charge.success") {
    const data = event.data || {};
    const reference = data.reference;
    const order = await findOrderByReference(reference);
    const paidMajor = Number(data.amount);
    const expectedMajor = order ? Math.round(Number(order.amount) * 100) : NaN;
    const currencyOk = !data.currency || data.currency === (order && order.currency);
    if (!order || data.status !== "success" || !Number.isFinite(paidMajor) ||
        paidMajor < expectedMajor || !currencyOk) {
      // Never fulfil an order that was not paid in full. Acknowledge so Paystack
      // does not retry forever, but leave the order pending for manual review.
      return rejectWebhook(res, "Paystack", reference, {
        status: data.status, paid: paidMajor, expected: expectedMajor, currency: data.currency
      });
    }
    return fulfilAsync(res, order, "paystack_charge_success", reference);
  }
  res.json({ received: true });
});

app.post("/webhooks/flutterwave", async (req, res) => {
  if (!payments.verifyFlutterwave(req)) return res.status(400).json({ error: "Invalid hash" });
  const body = req.body || {};
  const data = body.data && typeof body.data === "object" ? body.data : body;
  if (body.status === "successful" || data.status === "successful") {
    const reference = body.tx_ref || data.tx_ref;
    const order = await findOrderByReference(reference);
    const paid = Number(data.amount != null ? data.amount : body.amount);
    const currency = String(data.currency || body.currency || "NGN").toUpperCase();
    const expected = order ? Number(order.amount) : NaN;
    if (!order || !Number.isFinite(paid) || paid + 0.01 < expected || currency !== "NGN") {
      return rejectWebhook(res, "Flutterwave", reference, {
        status: body.status || data.status, paid, expected, currency
      });
    }
    return fulfilAsync(res, order, "flutterwave_success", reference);
  }
  res.json({ received: true });
});

app.post("/webhooks/stripe", async (req, res) => {
  if (!payments.verifyStripe(req)) return res.status(400).json({ error: "Invalid signature" });
  const type = req.body && req.body.type;
  if (type === "checkout.session.completed") {
    const session = req.body.data.object;
    const reference = session.metadata?.orderId || session.id;
    const order = await findOrderByReference(reference);
    const paidMinor = Number(session.amount_total);
    const expectedMinor = order ? Math.round(Number(order.amount) * 100) : NaN;
    const currency = String(session.currency || "").toUpperCase();
    if (!order || session.payment_status !== "paid" || !Number.isFinite(paidMinor) ||
        paidMinor < expectedMinor || currency !== "NGN") {
      return rejectWebhook(res, "Stripe", reference, {
        status: session.payment_status, paid: paidMinor, expected: expectedMinor, currency
      });
    }
    return fulfilAsync(res, order, "stripe_checkout_completed", reference);
  }
  res.json({ received: true });
});

app.post("/webhooks/paypal", async (req, res) => {
  if (!(await payments.verifyPaypal(req))) {
    return res.status(400).json({ error: "Invalid PayPal webhook signature" });
  }
  if (req.body?.event_type === "PAYMENT.CAPTURE.COMPLETED") {
    const resource = req.body.resource || {};
    const unit = (resource.purchase_units || [])[0] || {};
    const reference = unit.reference_id;
    const order = await findOrderByReference(reference);
    const money = resource.amount || unit.amount || {};
    const paid = Number(money.value);
    const currency = String(money.currency_code || "USD").toUpperCase();
    const expectedCurrency = String(process.env.PAYPAL_CURRENCY || "USD").toUpperCase();
    const rate = Number(process.env.NGN_TO_USD_RATE) || 1500;
    const expected = order
      ? Math.round((expectedCurrency === "USD" ? Number(order.amount) / rate : Number(order.amount)) * 100) / 100
      : NaN;
    if (!order || resource.status !== "COMPLETED" || !Number.isFinite(paid) ||
        paid + 0.01 < expected || currency !== expectedCurrency) {
      return rejectWebhook(res, "PayPal", reference, {
        status: resource.status, paid, expected, currency
      });
    }
    return fulfilAsync(res, order, "paypal_capture", reference);
  }
  res.json({ received: true });
});

/* ---------- Order status (private: requires the checkout token) ---------- */
app.get("/api/orders/:id", statusLimiter, async (req, res) => {
  const orders = await readOrders();
  const order = orders.find((o) => o.id === req.params.id);
  if (!order || !tokenMatches(requestToken(req), order.accessToken)) {
    return res.status(404).json({ error: "Order not found" });
  }
  const safe = {
    id: order.id,
    status: order.status,
    amount: order.amount,
    currency: order.currency,
    payment: order.payment,
    supplierOrderId: order.supplierOrder?.id || null,
    supplierMessage: order.supplierOrder?.message || null,
    timeline: order.timeline
  };
  res.json(safe);
});

/* ---------- Supplier status proxy ---------- */
app.get("/api/orders/:id/supplier", statusLimiter, async (req, res) => {
  const orders = await readOrders();
  const order = orders.find((o) => o.id === req.params.id);
  if (!order || !tokenMatches(requestToken(req), order.accessToken)) {
    return res.status(404).json({ error: "Order not found" });
  }
  if (!order.supplierOrder) {
    return res.status(404).json({ error: "No supplier order yet" });
  }
  const status = await cj.getSupplierOrderStatus(order.supplierOrder.id);
  res.json(status);
});

/* ---------- Apple Pay domain verification ---------- */
// Apple requires this file at /.well-known/ with a plain-text content type.
app.get("/.well-known/apple-developer-merchantid-domain-association", function (req, res) {
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.set("Cache-Control", "no-cache");
  res.sendFile(path.join(__dirname, "..", ".well-known", "apple-developer-merchantid-domain-association"));
});

/* ---------- Static storefront ---------- */
app.use(express.static(path.join(__dirname, "..")));

storage.init()
  .then(function () {
    app.listen(PORT, function () {
      console.log("BAGGI server listening on http://localhost:" + PORT);
      console.log("Order storage:", storage.status());
      console.log("Storefront: http://localhost:8000 (or open the static files directly)");
    });
  })
  .catch(function (err) {
    console.error("Storage initialisation failed:", err);
    process.exit(1);
  });
