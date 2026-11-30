/* AfrPrint production handoff.
   BAGGI creates the artwork on its own site. This service either sends the
   saved design to AfrPrint's documented REST API, or keeps it queued until the
   owner supplies an account, API key and real product/variant IDs. */
const axios = require("axios");

const API_KEY = String(process.env.AFRPRINT_API_KEY || "").trim();
const API_BASE = String(process.env.AFRPRINT_API_BASE || "https://api.afrprint.com").trim();
const MODE = String(process.env.AFRPRINT_MODE || "handoff").trim().toLowerCase();

function productMap() {
  const raw = String(process.env.AFRPRINT_PRODUCT_MAP || "").trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    console.error("AFRPRINT_PRODUCT_MAP is not valid JSON:", err.message);
    return {};
  }
}

const PRODUCTS = productMap();

function status() {
  return {
    mode: MODE,
    apiKeyConfigured: Boolean(API_KEY),
    productMapConfigured: Object.keys(PRODUCTS).length > 0
  };
}

function configured() {
  return MODE === "live" && Boolean(API_KEY) && Object.keys(PRODUCTS).length > 0;
}

async function createProductionRequest(record) {
  const mapping = PRODUCTS[record.productId];

  if (!mapping || !mapping.product_id) {
    return {
      status: "awaiting_product_mapping",
      mode: MODE,
      message: "Design saved on BAGGI. Add this BAGGI product to AFRPRINT_PRODUCT_MAP before it can be sent to AfrPrint.",
      providerOrderId: null
    };
  }
  if (!API_KEY) {
    return {
      status: "awaiting_api_key",
      mode: MODE,
      message: "Design saved on BAGGI. Add the AfrPrint API key to the server environment before it can be sent for making.",
      providerOrderId: null
    };
  }
  if (MODE !== "live") {
    return {
      status: "awaiting_api_activation",
      mode: MODE,
      message: "Design saved on BAGGI. Set AFRPRINT_MODE=live after partner approval to send it to AfrPrint.",
      providerOrderId: null
    };
  }
  if (!record.artworkUrl) {
    return {
      status: "awaiting_public_artwork_url",
      mode: MODE,
      message: "Design saved on BAGGI, but AfrPrint needs a public artwork URL.",
      providerOrderId: null
    };
  }

  const variantId = mapping.variants && mapping.variants[record.size];
  const body = {
    product_id: mapping.product_id,
    design_url: record.artworkUrl,
    quantity: Number(record.quantity) || 1,
    shipping_address: record.shipping,
    partner_reference: record.id
  };

  /* The API reference names variant_id; the business page example sends a
     variant object. Send whichever the configured mapping actually supplies. */
  if (variantId) body.variant_id = variantId;
  else body.variant = { color: record.color, size: record.size };

  try {
    const response = await axios.post(API_BASE.replace(/\/$/, "") + "/v1/orders", body, {
      headers: { "X-API-Key": API_KEY, "Content-Type": "application/json" },
      timeout: 20000
    });
    return {
      status: "sent_to_afrprint",
      mode: MODE,
      message: "Design and production request sent to AfrPrint.",
      providerOrderId: response.data && (response.data.id || response.data.order_id) || null,
      providerResponse: response.data || null
    };
  } catch (err) {
    const detail = err.response && err.response.data && (err.response.data.message || err.response.data.error);
    return {
      status: "afrprint_error",
      mode: MODE,
      message: "BAGGI saved the design, but AfrPrint did not accept the request. " + (detail || err.message),
      providerOrderId: null
    };
  }
}

module.exports = { status, configured, createProductionRequest };
