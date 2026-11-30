# BAGGI × AfrPrint — custom-order flow

**Decision date:** 2026-11-30
**Owner correction:** The design is made on BAGGI's own site, then sent to AfrPrint to be made.
**Current build:** `v34`. On-site editor + server handoff. No paid API integration is active yet.

## What is live now

- `fit-advisor.html` is a working design studio hosted on BAGGI. The customer chooses a custom piece and size, types words, uploads a PNG/JPG, moves/scales/rotates it, picks a text colour and transparent or solid background, and sees a live canvas preview.
- “Save & send to AfrPrint” downloads nothing silently: it exports the finished artwork PNG on the client, POSTs it with product/size/delivery details to `/api/custom-production`, and shows the returned status.
- The BAGGI server saves the design in durable storage and exposes a public artwork URL for the API handoff.
- Custom collection cards and custom product detail pages now link to `fit-advisor.html?product=<id>` — the design happens on BAGGI, not in AfrPrint's external studio.
- WhatsApp stays as the quote/confirmation fallback. Design previews are still kept out of the paid BAGGI bag and checkout.
- Ready-made BAGGI stock keeps the existing store checkout and current CJ catalog lines.

## Important honesty about the current handoff

The design file is saved on BAGGI and the request is recorded, but it is **not yet sent to AfrPrint** because there is no BAGGI AfrPrint partner account, API key, or real AfrPrint product/variant ID map. The site tells the customer exactly this: “Design saved on BAGGI… waiting for the real AfrPrint product ID / API key / partner activation.”

Nothing fake was invented: no account was created, no contract signed, no sample ordered, no API key added, no retail price changed, and no BAGGI or CJ paid order placed.

## Verified AfrPrint API facts

From `https://afrprint.com/api-docs`:

- Base URL: `api.afrprint.com`
- Auth header: `X-API-Key: pk_live_...`
- `GET /v1/products` lists real product and variant IDs.
- `POST /v1/orders` accepts `product_id`, `variant_id`, `design_url`, `quantity`, `shipping_address`, and optional `partner_reference`.
- The public business page also shows a `variant` object example (`color`, `size`), so the server sends `variant_id` when the configured map supplies one; otherwise it sends the `variant` object.
- Accepted artwork formats in the public design studio: PNG, JPG, PDF, SVG up to 50MB. The on-site editor exports PNG (or JPEG if the PNG would exceed the API body limit).

## Exact next steps to make the send live

1. Create or supply the BAGGI AfrPrint partner account and apply for API access.
2. Generate the API key in the partner dashboard and add it only to the server environment as `AFRPRINT_API_KEY`.
3. Call `GET /v1/products` with the key, then put the real IDs into `AFRPRINT_PRODUCT_MAP` for:
   - `custom-jeans`
   - `custom-tee`
   - `custom-hoodie`
   - `custom-mug`
   - `custom-poster`
   - `gods-plan-tee`
4. Approve samples for print quality, fabric feel, placement, packaging and delivery time.
5. Confirm who owns customer payment and refunds: BAGGI checkout with AfrPrint fulfilment, or AfrPrint-hosted checkout. Do not enable both.
6. Confirm white-label packaging and whether AfrPrint tracking can be passed back to BAGGI order-status pages.
7. Set `AFRPRINT_MODE=live` only after steps 1–6 are approved. Until then the server stays in `handoff` mode and only records the design.

## Commercial data deliberately unchanged

- Prices, sizes, SKUs, supplier objects, payment methods and currency.
- Product count. The BAGGI Puffer remains preview-only.
- No new product was created from this change.

## Files touched

- `js/design-studio.js` — new on-site editor and handoff UI.
- `js/app.js`, `js/product-page.js` — custom buttons now open the BAGGI design page.
- `js/config.js` — copy, provider config and design options updated.
- `js/product-details.js` — custom product stories updated.
- `fit-advisor.html`, `css/styles.css` — editor page and styles.
- `server/services/afrprint.js` — API adapter; safe default mode is `handoff`.
- `server/services/storage.js`, `server/index.js` — durable custom-design records and `/api/custom-production` endpoints.
- `server/.env.example` — new AfrPrint environment variables.
