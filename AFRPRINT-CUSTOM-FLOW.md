# BAGGI × AfrPrint — custom-order flow

**Decision date:** 2026-11-30  
**Owner decision:** Use AfrPrint (`https://afrprint.com/`) for BAGGI custom / print-on-demand orders.  
**Current build mode:** Public design-studio handoff (`v33`). No paid API integration is active yet.

## What is live now

- Custom collection cards, custom product detail pages and the “Design Yours” form show a **Design on AfrPrint** button.
- The button opens AfrPrint’s public design studio: `https://afrprint.com/design-studio`.
- WhatsApp remains the confirmation channel. A custom design is still a **preview only** and is never added to the paid BAGGI bag.
- Ready-made BAGGI stock keeps the existing store checkout and existing CJ catalog lines. AfrPrint is used only for custom/POD artwork.
- The BAGGI Puffer preview is not part of this route; it stays preview-only until real SKU, price, stock and owner approval exist.

## What deliberately did not change

- Prices, sizes, SKUs, supplier objects, payment methods, currency and product count.
- No AfrPrint account was created, no contract was signed, no sample was ordered and no API key was added.
- No BAGGI card payment is taken for a custom preview.
- No CJ paid order is created for a custom preview.

## Why this is the safe first stage

AfrPrint publicly offers a free design studio with upload (`PNG`, `JPG`, `PDF`, `SVG`), live mockup preview and drag/resize/rotate controls. Its business page advertises API/white-label fulfilment, Shopify/WooCommerce/Wix/custom-site integration, order tracking and volume pricing, but API access needs an account and commercial terms. BAGGI can send customers to the studio now without inventing product IDs, prices or a store URL.

## Exact next steps to go fully live

1. Create or supply the BAGGI AfrPrint business account and, if wanted, a white-label store URL.
2. Request API access and the current API documentation. AfrPrint’s site shows an order shape such as `POST /v1/orders` with `product_id`, `variant`, `design_url`, `quantity` and `shipping`.
3. Get the wholesale price list and delivery zones for the six BAGGI custom pieces:
   - Custom BAGGI Jeans
   - Custom Box Tee
   - Custom Heavy Hood
   - Custom Mug
   - Custom Poster
   - God’s Plan Tee
4. Order and approve physical samples for print quality, fabric feel, placement accuracy, packaging and delivery time.
5. Confirm who owns the customer payment: BAGGI checkout with AfrPrint fulfilment, or AfrPrint-hosted checkout. Do not enable both.
6. Confirm white-label packaging and whether AfrPrint tracking can be passed back to BAGGI order-status pages.
7. After approval, add the real AfrPrint product IDs, variant IDs, costs and API key to the server environment — never to `js/config.js`.

## What needs owner approval before step 7

- Final retail prices for custom pieces, including AfrPrint cost, shipping, BAGGI margin and any correction/print policy.
- Sample sign-off.
- Written terms: reprint rules, damaged/late-order handling, refunds, data/artwork ownership and delivery guarantees.
- Payment route and who settles customer refunds.

## Files touched by this stage

- `js/config.js` — added `customProvider` and updated custom-related storefront copy.
- `js/app.js` — added AfrPrint links to collection cards and the design form/preview; kept preview-only cart guard.
- `js/product-page.js` — added AfrPrint link and accurate custom preview notes to product detail pages.
- `js/product-details.js` — updated custom product stories/bullets to name AfrPrint.
- `css/styles.css` — secondary-button styling for the WhatsApp fallback.
- All storefront HTML pages — cache-buster bumped to `v33`.
