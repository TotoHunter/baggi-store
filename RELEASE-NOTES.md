# BAGGI — Release notes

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
