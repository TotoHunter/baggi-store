# BAGGI × Inklar — custom-order flow

**Decision date:** 2026-11-30
**Owner instruction:** “lets use inklar let do it BANKAI”
**Current build:** `v35`. On-site editor + manual Inklar handoff. No API key is used.

## What is live now

- `fit-advisor.html` is a working design studio hosted on BAGGI. The customer chooses a custom piece and size, types words, uploads a PNG/JPG, moves/scales/rotates it, picks a text colour and transparent or solid background, and sees a live canvas preview.
- The finished artwork is exported as a print-ready PNG, preferably **2000 × 2000 px with a transparent background**, matching Inklar’s published file guidance. If the file would exceed the server limit, BAGGI steps down to a smaller PNG, then JPEG, before saving.
- “Save design for Inklar” POSTs the artwork with product/size/delivery details to `/api/custom-production`. The BAGGI server stores the design durably and returns a BAGGI reference plus a public artwork URL.
- The handoff is **manual**: the BAGGI team publishes the saved artwork on the BAGGI Inklar creator store. No API key, partner dashboard or invented product ID is needed.
- Custom collection cards and custom product detail pages open `fit-advisor.html?product=<id>` — the design happens on BAGGI.
- WhatsApp stays as the quote/confirmation fallback until the Inklar store link exists. Custom previews remain out of the paid BAGGI bag and checkout.
- Ready-made BAGGI stock keeps the existing store checkout and current CJ catalogue lines.

## Important honesty about the current handoff

I did **not** create an Inklar account, choose a store link, set a profit, order a sample, accept terms or move money. No Inklar store URL has been supplied, so `INKLAR_STORE_URL` is empty and the site does not pretend a live store order was placed. The customer is told the design was saved and that the BAGGI team will hand it to Inklar.

Nothing fake was invented: no account was created, no contract signed, no sample ordered, no API key added, no retail price changed, and no BAGGI or CJ paid order placed.

## Verified Inklar creator facts

From `https://www.inklar.com/become-a-creator/`:

- Free to join; no stock to buy; Inklar prints, packs and delivers each order in Nigeria.
- Creator gets a link like `inklar.com/creators/your-name`.
- Tees, hoodies, caps, mugs and more are available in Inklar’s design studio.
- Creator chooses the profit; Inklar shows the customer price.
- A PNG with a transparent background works best, at least **2000px on the long side**. Inklar’s upload tools can trim empty space and remove simple backgrounds.
- Inklar reviews every product for print quality, rights and content within **5 working days** before it goes live.
- Misprints and defects are reprinted by Inklar at its cost.
- Earnings are payable 8 days after delivery and paid monthly to a bank account once the balance reaches ₦5,000.
- New stores start with 10 products; the limit rises to 50 after 5 sales. Partner creators have no limit.
- Open creators can start selling straight away; influencer/partner creator applications are reviewed.

These are Inklar’s public terms as read on 2026-11-30. Final account approval, sample quality and pricing remain to be confirmed by the owner.

## Exact next steps to activate the live route

1. Create the BAGGI creator account on `https://www.inklar.com/become-a-creator/` using the owner’s own email, password and bank details. I cannot do this part safely without those details and approval.
2. Send me the real store link, e.g. `https://www.inklar.com/creators/baggi`.
3. I will set `INKLAR_STORE_URL` on the server and, if a customer-facing link is wanted, add the same link to `js/config.js` under `customProvider.storeUrl`.
4. Upload/approve the first artwork products on Inklar, choose the owner-approved profit per product, and approve samples for print quality, placement, packaging and delivery time.
5. Decide who owns customer payment and refunds. With this manual route, Inklar handles the custom-order checkout and delivery; BAGGI must not also charge for the same piece.
6. After approval, the BAGGI team can publish each saved PNG from `/api/custom-production/:id/artwork` to the matching Inklar product and pass the BAGGI reference as the order reference.

## Commercial data deliberately unchanged

- Prices, sizes, SKUs, supplier objects, payment methods and currency.
- Product count. The BAGGI Puffer remains preview-only.
- No new product was created from this change.

## Files touched

- `js/design-studio.js` — on-site editor, 2000px transparent PNG export and Inklar handoff UI.
- `js/app.js`, `js/product-page.js`, `js/product-details.js`, `fit-advisor.html`, `js/config.js`, `css/styles.css` — Inklar copy, design buttons and cache bust to `v35`.
- `server/services/inklar.js` — manual handoff adapter; no API key.
- `server/index.js`, `server/services/storage.js` — durable custom-design records plus status/artwork endpoints.
- `server/.env.example` — optional `INKLAR_STORE_URL`; all `AFRPRINT_*` variables removed from the example.
- `RELEASE-NOTES.md`, `NEXT-ACTIONS.md` — build history and remaining owner actions.
