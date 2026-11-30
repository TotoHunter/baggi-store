# BAGGI — Release notes

## Update: real Inklar store link wired in
**Date:** 2026-11-30
**Build version:** `v36`

- Created the BAGGI Inklar creator account with the real business email `hello@baggiclothingco.com`; reserved the store link `https://www.inklar.com/creators/baggi/`.
- Set `customProvider.storeUrl` in `js/config.js` and added a “See BAGGI on Inklar” link to the successful save status in `js/design-studio.js`.
- Documented the remaining owner actions: click the Inklar confirmation email, approve the first product/sample, and set `INKLAR_STORE_URL` in Render.
- The Inklar store is still a private preview with 0 designs; no product was uploaded, no price/profit set, no sample ordered and no payment made. No prices, SKUs, currency, product count or checkout behaviour changed.

## Update: custom designs now hand off to Inklar
**Date:** 2026-11-30
**Build version:** `v35`

- Replaced the AfrPrint API handoff with Inklar's no-API-key creator route, per the owner's instruction “lets use inklar let do it BANKAI”.
- The BAGGI design editor stays on-site. It now exports a print-ready PNG at up to 2000 × 2000 px with a transparent background, matching Inklar's published file guidance, with safe smaller fallbacks.
- “Save design for Inklar” stores the artwork durably on BAGGI and records a manual handoff for the BAGGI team to publish on the owner's Inklar creator store. No account, store URL, sample, price, product ID or payment was invented.
- Added `server/services/inklar.js`, optional `INKLAR_STORE_URL`, and updated health/status output to report `inklar.mode = manual-handoff`. All `AFRPRINT_*` variables were removed from `.env.example`.
- Replaced `AFRPRINT-CUSTOM-FLOW.md` with `INKLAR-CUSTOM-FLOW.md`; updated custom-product copy, docs and asset cache-buster from `v34` to `v35`.
- Prices, sizes, SKUs, supplier objects, payment, currency and product count unchanged. Custom previews still stay out of paid checkout; BAGGI Puffer remains preview-only.

## Update: design is made on BAGGI, then sent to AfrPrint
**Date:** 2026-11-30
**Build version:** `v34`

- Replaced the external AfrPrint studio handoff with a working on-site design editor at `fit-advisor.html`: product/size selection, text, image upload, move/scale/rotate, background choice and live canvas preview.
- “Save & send to AfrPrint” exports the finished PNG and POSTs it to the new `/api/custom-production` endpoint. The server stores the design durably, exposes a public artwork URL, and forwards to AfrPrint only when owner-approved API settings exist.
- Custom cards and product pages now open the BAGGI editor with the right product preselected. WhatsApp remains the price-confirmation fallback and previews stay out of paid checkout.
- Added `server/services/afrprint.js`, custom-design storage, status/artwork endpoints and `AFRPRINT_*` environment variables. Default mode is `handoff`; no account, key, product map, payment or sample order was invented.
- Prices, sizes, SKUs, supplier objects, payment, currency and product count unchanged; BAGGI Puffer stays preview-only.
- Full API facts and the remaining activation checklist are in `AFRPRINT-CUSTOM-FLOW.md`.

## Update: AfrPrint becomes the custom-order route
**Date:** 2026-11-30  
**Build version:** `v33`

- Added a `customProvider` block pointing to AfrPrint's public design studio. Custom collection cards, product detail pages and the Design Yours form now show a **Design on AfrPrint** button, with WhatsApp kept as the confirmation route.
- Custom previews still stay out of the paid bag. No AfrPrint account, API key, store URL, wholesale price, product ID or sample order was invented or added.
- Ready-made stock, prices, sizes, SKUs, supplier objects, payment methods and currency are unchanged. The BAGGI Puffer remains preview-only.
- Recorded the integration checklist in `AFRPRINT-CUSTOM-FLOW.md`: account/store URL, API access, real product/variant IDs and costs, sample approval, payment ownership, white-label terms and tracking.
- Asset cache-buster bumped from `v32` to `v33` across all storefront HTML pages.

## Fix: eight product photos from the supplied set
**Date:** 2026-11-30  
**Build version:** `v32`

- Installed the eight matching images from the owner-supplied `BAGGI_product_images.zip`: Zip Hood, BAGGI Sweat, Utility Vest, BAGGI Beanie, Crossbody Bag, BAGGI Socks, BAGGI Cap and Denim Shirt.
- Each image was captioned locally and checked against its filename before installation; all eight matched their intended product type. No Vortex images were used.
- Zip Hood now has its own grey zip-hoodie picture, so Ash Hood and Zip Hood no longer share a photo. The previous black-hoodie v31 image and the old placeholder graphics are backed up outside the repo at `baggi-asset-backups/20261130-product-images-v32`.
- The previously drafted prompt list is kept as `IMAGE-PROMPTS-NEEDED.md` with its status updated to fulfilled.
- No prices, sizes, SKUs, supplier data, payment or currency changes. Asset cache-buster bumped from `v31` to `v32` across all 49 storefront HTML pages.

## Fix: Zip Hood photo from the supplied generated image set
**Date:** 2026-11-30  
**Build version:** `v31`

- Used the owner-supplied `BAGGI_all_generated_images.zip` set. All 24 images were captioned locally and checked against every existing asset; none were exact duplicates of live photos.
- Zip Hood no longer reuses Ash Hood's grey-hoodie picture (`night-baggi.jpg`). It now uses `zip-hoodie-grey-v31.jpg`, converted from the hoodie portrait in the supplied set. The blank placeholder `zip-hoodie-grey.jpg` is backed up outside the repo and left untouched.
- Ash Hood keeps `night-baggi.jpg`; no product now shares another product's photo. The supplied hoodie portrait is identified by the captioner as a black hoodie, so it is an approximate visual for the "Washed Grey" variant rather than an exact colour match.
- No prices, sizes, SKUs, supplier data, payment or currency changes. Asset cache-buster bumped from `v30` to `v31` across all 49 storefront HTML pages.

## Refresh: source product photos from Downloads
**Date:** 2026-11-30  
**Build version:** `v30`

- Checked the product photos in `C:\Users\JOAN WOLUGBOM\Downloads` against every live product image with perceptual hashes and local image captions. No Vortex files were used.
- 18 of the 19 matching Downloads originals were already byte-for-byte identical to the optimised JPEGs in `assets/`; those files were left unchanged after verification. The source-to-asset mapping is recorded in `DOWNLOADS-IMAGE-SOURCES.json`.
- The BAGGI Puffer preview image was re-encoded from `Moody Black Puffer Streetwear Portrait.png` at its existing 1254×1254 dimensions.
- Ash Hood and Zip Hood still share the grey-hoodie picture because Downloads contains no separate zip-hoodie photo; the placeholder accessory graphics also remain until true product photos are supplied.
- No product assignments, prices, sizes, SKUs, payment or currency data changed. Asset cache-buster bumped from `v29` to `v30`.

## Fix: final product photos aligned with descriptions
**Date:** 2026-11-30  
**Build version:** `v29`

- Re-captioning with the local vision model confirmed `baggi-short.jpg` shows a white long-sleeve/sweatshirt with black jeans, while `long-sleeve.jpg` shows a white tee with blue denim.
- Night BAGGI now uses the unused `baggi-jacket.jpg` black-jeans photo; Long Sleeve now uses `baggi-short.jpg`; Sky BAGGI keeps `long-sleeve.jpg` for its light-blue denim.
- `socks-black.jpg` and `sweatpant-black.jpg` remain generic black/yellow placeholder graphics because no accurate replacement exists in the current asset set. New product photos are needed for a true match.
- No new files, prices, sizes, SKUs, payment or currency changes. Asset cache-buster bumped from `v28` to `v29`.

## Fix: Ash Hood picture corrected
**Date:** 2026-11-29  
**Build version:** `v28`

- A live re-check with the vision captioner showed Ash Hood still showing a blank white box (`zip-hoodie-grey.jpg`), not a grey hoodie.
- Ash Hood now uses the grey-hoodie picture (`night-baggi.jpg`), the same garment shown for Zip Hood. No new files, prices, sizes, SKUs, payment or currency changes. Asset cache-buster bumped from `v27` to `v28`.

## Fix: remaining product pictures arranged to match descriptions
**Date:** 2026-11-29  
**Build version:** `v27`

- Image generation was unavailable (OpenCode image credits exhausted), so the remaining pictures were re-arranged using only the images already in the store.
- Night BAGGI now uses the black-jeans picture; Ash Hood uses the grey hoodie picture; Zip Hood uses the grey hoodie/denim picture; Custom Poster uses the held-artwork picture.
- No new files, no prices, sizes, SKUs, payment or currency changes. Asset cache-buster bumped from `v26` to `v27`.

## Fix: product pictures matched to their descriptions
**Date:** 2026-11-29  
**Build version:** `v26`

- Checked the live images with a local vision captioner because several pictures clearly did not match what the product text says.
- Sky BAGGI now uses the light-blue denim image; BAGGI Short now uses the black-shorts image; BAGGI Jacket now uses the denim-jacket image.
- No prices, sizes, SKUs, payment or currency data changed. Asset cache-buster bumped from `v24` to `v26` (v25 was reverted).

## Fix: category bar no longer jumps while scrolling the collection
**Date:** 2026-11-29  
**Build version:** `v24`

- Watching the collection page while scrolling showed the category bar sliding up and parking under the sticky header. It is now `position: static`, so it stays with the page content and does not jump.
- The header itself remains pinned at the top, and the three-line intro reserve keeps the bar at the same starting position on All and every category page.
- No payment, currency or account changes. Asset cache-buster bumped from `v23` to `v24`.

## Fix: navigation bar no longer scrolls away on the collection
**Date:** 2026-11-29  
**Build version:** `v23`

- The header was `position: sticky` but lived inside a small `[data-header]` wrapper, so it was trapped in that wrapper and scrolled off the top of long pages such as the collection. The wrapper is now `display: contents`, letting the header stick to the viewport for the whole page.
- The category bar now sticks at `73px`, directly under the 73px sticky header, instead of overlapping it by a pixel.
- Collection pages reserve the same three-line intro space, so the category bar sits at the same position on **All** and on every single-category page instead of jumping 26px between them.
- No markup, payment or currency behaviour changed. Asset cache-buster bumped from `v22` to `v23` across all 49 storefront HTML pages.

## Official change: automatic, location-based currency display
**Date:** 2026-11-29  
**Build version:** `v22`

- The header now defaults to **🌍 Auto**: on a first visit the display currency follows the visitor's location instead of staying on NGN. The detected result is cached in the browser for 7 days, so the 49 storefront pages do not each make a lookup.
- IP lookup tries `ipwho.is` first, then `ipapi.co`, `ipinfo.io` and `api.country.is`. A rate-limited or blocked provider no longer leaves a visitor on the wrong currency; browser locale and the last good value remain fallbacks.
- Added a country → currency map for more regions and 13 more display currencies (XAF, INR, PKR, PHP, EGP, CNY, JPY, BRL, MXN, AED, MAD, TZS, UGX). Countries without a specific entry use USD as a familiar international default. Nigeria still resolves to NGN.
- Picking a currency from the header still switches to a manual, remembered choice; selecting **Auto** clears it and resumes location detection. The v21 stuck-manual flag is cleared once for returning visitors.
- Privacy policy now discloses the fallback lookup providers and the cached country hint.
- **Display only:** all prices, cart totals, API values and Paystack charges remain in NGN. No keys, payment settings or sandbox flags changed.
- Asset cache-buster bumped from `v21` to `v22` across all 49 storefront HTML pages.

## Official change: Apple Pay domain verified
**Date:** 2026-11-29  
**Commit:** `7727de3`

- Registered `baggi-store.onrender.com` in Paystack → Developers → Apple Pay; the dashboard now reports the domain as **Active**.
- Added `.well-known/apple-developer-merchantid-domain-association` (the exact 228-byte file Paystack supplied) and a dedicated route serving it with `Content-Type: text/plain; charset=utf-8` and `Cache-Control: no-cache`. Live URL returns 200 with the exact contents.
- Updated `PAYMENT-METHODS.md` and `NEXT-ACTIONS.md`: Apple Pay is live. Google Pay is **left off by owner decision**; the support draft in `PAYSTACK-SUPPORT-REQUEST.md` must not be sent. The checkout code is already compatible and needs no further change.

## Official change: Card and wallet checkout options
**Date:** 2026-11-29  
**Build version:** `v21`

- Checkout now loads Paystack InlineJS v2 (`new PaystackPop().checkout()`), which is required for Google Pay and Apple Pay. A v1 `setup()` fallback remains in place so checkout still works if an older cached script is present.
- The Paystack payment option now names the accepted cards — Visa, Mastercard, Verve and Amex — and explains that wallet buttons appear on supported devices.
- No keys or credentials changed. Charges and order verification remain in NGN, and the Paystack order reference is unchanged.
- Added `PAYMENT-METHODS.md` with the exact Paystack dashboard steps to activate Google Pay and to verify the domain for Apple Pay. Mastercard already works; wallet activation needs the owner's dashboard access.
- Asset cache-buster bumped from `v20` to `v21`.

## Official change: Visitor currency display
**Date:** 2026-11-29  
**Build version:** `v20`

### What shipped
- Overseas visitors now see prices converted into a familiar currency automatically. Detection uses a best-effort public IP region lookup with a browser-locale fallback, and the visitor can override it with a currency selector in the site header.
- Supported display currencies: NGN, USD, GBP, EUR, CAD, AUD, GHS, KES, ZAR and West African CFA (XOF).
- Daily reference rates come from the free `open.er-api.com` endpoint, cached in browser storage for 12 hours, with approximate fallback rates if the API is unreachable.
- **Display only.** Product prices, cart totals, the API and Paystack remain in NGN. A note on product pages, the bag and checkout makes clear that the conversion is indicative and the charge is in NGN.
- Privacy policy and terms were updated to disclose the region lookup, the rate provider and the stored display preference.
- Asset cache-buster bumped from `v19` to `v20` across all 49 storefront HTML pages.

## Maintenance: dependency security
**Date:** 2026-11-29

- Upgraded `nodemailer` from 6.10.1 to 10.6.1 after a high-severity advisory was found. The SMTP path is only a local fallback (Render uses the HTTPS email relay); the `createTransport`/`sendMail` API used by `server/services/email.js` was smoke-tested with 10.6.1.
- `npm audit --omit=dev --audit-level=high` now reports zero vulnerabilities.
- Added a weekly GitHub Actions dependency scan at `.github/workflows/dependency-audit.yml`.
- Added `server/tools/backup-db.js` for repeatable Postgres backups ahead of the Free database expiry on 2026-12-29. A first backup was taken on 2026-11-29 and stored outside the Git repo with restricted permissions.
- Prepared an agent-ready CAC registration packet (`CAC-AGENT-HANDOFF.md` and a printable PDF in `baggi-handoff/`) with all identity fields blank for the owner to complete directly with a registered agent.
- Rotated the Paystack key: a least-privilege live restricted key is now in Render and a deploy completed. Read calls work; transaction initialization is blocked by the Paystack merchant account having no active channel, so Inline checkout remains enabled. The key should be rotated again after business verification because it was shared in chat.

## Official change: Account recovery and data controls
**Date:** 2026-11-29  
**Build version:** `v19`

### What shipped
- Email verification on signup: one-time 24-hour token, only its hash stored, with a resend button in the account menu.
- Password reset: `POST /api/auth/reset-request` and `POST /api/auth/reset-confirm`, with a one-time 1-hour token, new `reset-password.html` page, and all existing sessions invalidated on success.
- `GET /api/auth/export` downloads your account and linked order records as JSON.
- `DELETE /api/auth/account` permanently deletes the account after password confirmation; sessions and tokens are removed and order records are kept with customer details anonymised.
- Signed-in checkouts now link orders to the account.
- Added rate limits for reset requests, token use and account actions.
- Added `EMAIL_WEBHOOK_URL` / SMTP configuration for outbound mail.

### Account email delivery (completed 2026-11-29)
- Render blocks outbound SMTP on 587/465, so account mail is sent through a private Google Apps Script HTTPS web app (`GmailApp.sendEmail` from `phpwo2@gmail.com`) with a shared-secret payload.
- `EMAIL_WEBHOOK_URL` and `EMAIL_WEBHOOK_SECRET` are configured only in Render; the Apps Script source lives in the signed-in Google account.
- Live verification: signup returned `verificationSent:true` and `Verify your BAGGI email` arrived in Gmail; `POST /api/auth/reset-request` returned 200 and `Reset your BAGGI password` arrived in Gmail. Wrong-secret calls are rejected. Test accounts were deleted.

### Migration note
- Accounts created before v19 are treated as already verified; new accounts require email verification.

---

## Official change: Real server-side accounts
**Date:** 2026-11-29  
**Build version:** `v18`

### What shipped
- Replaced the browser-only demo accounts with real accounts stored in Postgres.
- Passwords are hashed with scrypt and a unique random salt; no plain-text password is stored.
- Signing in sets an HttpOnly, SameSite session cookie. Only the token's SHA-256 digest is stored, and sessions expire after 30 days.
- Added `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout` and `GET /api/auth/me`.
- Added rate limits (5 signups/hour, 10 logins/10 minutes) and an Origin check on state-changing API requests.
- Updated Terms and Privacy so they no longer describe demo accounts.

### Migration note
- Old demo accounts existed only in browser localStorage and cannot be transferred. Existing visitors need to create a new account once.

---

## Official change: Server hardening and private order tracking
**Date:** 2026-11-29  
**Build version:** `v17`

### What shipped
- Order status APIs now require a private tracking code issued at checkout; requests without it return 404.
- Added an `order-status.html` page so customers can check status with their order ID and tracking code.
- Added per-IP rate limits to checkout and order status endpoints.
- Added paid-amount and currency checks to Flutterwave, Stripe and PayPal webhooks, matching the Paystack check.
- Added atomic fulfilment claims so a retried webhook cannot place a duplicate supplier order after a restart.
- Added a Postgres storage adapter (`DATABASE_URL`) with automatic migration of the old JSON orders file. Without a database URL the file fallback remains, but it is not durable on Render's free tier.
- Removed the public admin helper from the production Docker image.

### Verification
- Local API tests: unauthenticated status 404, token status 200, underpaid Flutterwave webhook rejected, rate limiter returns 429.
- `node --check` passed for `js/app.js`, `server/index.js` and `server/services/storage.js`.

### Database configured on Render (2026-11-29)
- Created `baggi-store-db` on Render (Free plan, Oregon) and set its internal URL as `DATABASE_URL`, plus `PGSSLMODE=require`.
- Live `/api/health` reports `storage: {"backend":"postgres","durable":true}`.
- Live checkout + token-protected status read verified; unauthenticated status returned 404.
- The Free database expires on 2026-12-29 and must be upgraded or recreated before then.

---

## Official change: Privacy, terms, refund and accessibility pages
**Date:** 2026-11-29  
**Build version:** `v16`

### What shipped
- Added linked Privacy Policy, Terms of Service, Refund Policy and Accessibility Statement pages.
- Added required checkout consent checkbox linking Terms and Privacy.
- Fixed accessible-name mismatches and raised muted-text contrast.
- Added `COMPLIANCE.md`, `BREACH-RESPONSE.md` and `ASSET-LICENSES.md` internal records.

---

## Official change: Sign in / Log in accounts
**Date:** 2026-11-29  
**Build version:** `v15`

### What shipped
- Added a header **Sign in / Log in** button on every page.
- Added a graphite-toned account modal with two working tabs: **Log in** and **Sign up**.
- Sign up creates a local account with name, email and password; log in validates the saved account.
- Active session is remembered across pages in this browser; the header shows the first name and opens an account panel with **Log out**.
- Added validation for email format, duplicate accounts and 6+ character passwords.
- Passwords are stored as a simple local hash, not plain text.

### Important limitation
- This is a **browser-only demo account system**. It is not secure authentication and must not be used for real passwords, payments or customer data. A real backend provider is required for production auth.

### Build hygiene
- Bumped all HTML asset references from `?v=14` to `?v=15`.

---

## Official change: Graphite refinement / shine reduction
**Date:** 2026-11-29  
**Build version:** `v14`

### What shipped
- Added a new mid-grey **ash** tone (`#6f747c`) and **steel** tone (`#3a3d42`).
- Trust strip and features bands moved from near-white to a softer grey (`#e3e5e8` on `#6f747c`).
- Hero panel, product cards, PDP blocks and footer now use graphite-grey gradients instead of bright white highlights.
- Reduced the lime glow variable from `24px / 0.28` to `12px / 0.12`.
- Softened the announcement shimmer to 22% opacity and slowed it to 9s.
- Reduced pulse glows, button hover glow, image shadows and text shadows.
- Headline and footer wordmark now use fog/grey strokes instead of bright white shine.

### Build hygiene
- Bumped all HTML asset references from `?v=13` to `?v=14`.
- Updated `theme-color` from `#0e0f11` to `#141517` across 39 pages.

---

## Previous official change: Grey / White Splash
**Build version:** `v13`

- Added a final CSS layer with chalk, fog, silver and smoke surfaces.
- Hero gained an angled grey/white panel, brighter white headline treatment and a lighter image frame.
- Trust strip and features became light bands with dark text.
- Product cards, cart summary, PDP image blocks, contact cards and steps used grey-silver gradients with white borders.
- Product prices became chalk-white pills; outline button and footer used white/grey accents.
- Restored missing live scripts `js/product-details.js` and `js/product-page.js`.

### Verification
- Homepage, collection and a product page open with no JavaScript errors.
- All CSS/JS references resolve locally.

### Pending
- Image harvest is paused. 7 of 47 expected images are present. Missing images will appear broken until the remaining GPT images are generated/imported.
