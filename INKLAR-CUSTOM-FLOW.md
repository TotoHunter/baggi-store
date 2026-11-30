# BAGGI × Inklar — custom-order flow

**Decision date:** 2026-11-30
**Owner instruction:** “lets use inklar let do it BANKAI”
**Current build:** `v36`. On-site editor + manual Inklar handoff to the reserved BAGGI creator store. No API key is used.

## What is live now

- `fit-advisor.html` is a working design studio hosted on BAGGI. The customer chooses a custom piece and size, types words, uploads a PNG/JPG, moves/scales/rotates it, picks a text colour and transparent or solid background, and sees a live canvas preview.
- The finished artwork is exported as a print-ready PNG, preferably **2000 × 2000 px with a transparent background**, matching Inklar’s published file guidance. If the file would exceed the server limit, BAGGI steps down to a smaller PNG, then JPEG, before saving.
- “Save design for Inklar” POSTs the artwork with product/size/delivery details to `/api/custom-production`. The BAGGI server stores the design durably and returns a BAGGI reference plus a public artwork URL.
- The handoff is **manual**: the BAGGI team publishes the saved artwork on the BAGGI Inklar creator store. No API key, partner dashboard or invented product ID is needed.
- Custom collection cards and custom product detail pages open `fit-advisor.html?product=<id>` — the design happens on BAGGI.
- WhatsApp stays as the quote/confirmation fallback until the Inklar store link exists. Custom previews remain out of the paid BAGGI bag and checkout.
- Ready-made BAGGI stock keeps the existing store checkout and current CJ catalogue lines.

## Important honesty about the current handoff

The BAGGI creator account was created on 2026-11-30 with the real business email `hello@baggiclothingco.com` and the store link **https://www.inklar.com/creators/baggi/** is reserved. It is still a **private preview**: Inklar shows “Only you can see this preview. Your store goes public — and your link starts working for everyone — once your first product is approved.” The creator dashboard is gated behind an email confirmation link sent to that inbox, valid for 3 days.

I did **not** click that confirmation link (no inbox access), set a profit, upload/approve a product, order a sample, accept a payout arrangement or move money. `INKLAR_STORE_URL` is set in `js/config.js` so BAGGI shows the real reserved link, but the server health field stays unset until the environment variable is configured in Render. No live Inklar order is placed by BAGGI.

Nothing fake was invented: no API key added, no retail price changed, no SKU invented, no contract signed outside the creator signup, no sample ordered, and no BAGGI or CJ paid order placed.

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

1. Open the confirmation email sent to `hello@baggiclothingco.com` and click the link (valid 3 days). This unlocks the Inklar creator dashboard. There is a “Send me a new link” button on https://www.inklar.com/creator-dashboard/ if it expired.
2. In the dashboard, upload the first artwork product, choose the owner-approved profit and submit it for Inklar review. Products are reviewed within about 5 working days; the store goes public after the first product is approved.
3. Approve a sample for print quality, placement, packaging and delivery time before taking customer money.
4. Add `INKLAR_STORE_URL=https://www.inklar.com/creators/baggi/` in Render → baggi-store → Environment for server-side health output. The customer-facing link is already set in `js/config.js`.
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
