/* Inklar production handoff.
   BAGGI creates the artwork on its own site. The server stores the finished PNG
   and queues it for the BAGGI team to publish on the BAGGI Inklar creator store.
   No API key is needed for this route. */
const STORE_URL = String(process.env.INKLAR_STORE_URL || "").trim();
const CREATOR_SIGNUP = "https://www.inklar.com/become-a-creator/";
const SITE = "https://www.inklar.com/";

function status() {
  return {
    mode: "manual-handoff",
    provider: "Inklar",
    site: SITE,
    creatorSignup: CREATOR_SIGNUP,
    storeUrl: STORE_URL || null,
    storeUrlConfigured: Boolean(STORE_URL),
    apiKeyRequired: false
  };
}

async function createProductionRequest(record) {
  const message = STORE_URL
    ? "Design saved on BAGGI. Our team will publish this artwork on our Inklar store for making. Reference: " + record.id + "."
    : "Design saved on BAGGI. Our team will hand the PNG to our Inklar print partner for making. Reference: " + record.id + ".";

  return {
    status: "saved_for_inklar",
    mode: "manual-handoff",
    provider: "Inklar",
    message: message,
    providerOrderId: null,
    artworkUrl: record.artworkUrl || null,
    storeUrl: STORE_URL || null,
    reference: record.id
  };
}

module.exports = { status, createProductionRequest };
