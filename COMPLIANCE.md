# BAGGI — Compliance review record

**Review date:** 2026-11-29
**Scope:** `baggi-store` static storefront (HTML, CSS, JS) and its public pages.
**Purpose:** Document the reasonable steps taken to reduce legal and security risk. This is an internal engineering record, not legal advice.

## What was reviewed
- Authentication and account code (`js/app.js`).
- Checkout form and payment configuration (`checkout.html`, `js/config.js`).
- Data collected from customers and where it is sent.
- Public-facing policies and accessibility.
- Third-party scripts, fonts and assets.

## Decisions and changes made
| Area | Finding | Action taken |
| --- | --- | --- |
| Privacy | No privacy policy existed | Added `privacy.html` with data map, purposes, recipients, transfers, retention, rights and contact. |
| Terms/liability | No Terms of Service | Added `terms.html` with scope, payment, IP, acceptable use, liability limit and governing law. |
| Refunds | No refund terms | Added `refunds.html` covering cancellation, faulty goods, change of mind and refund timing. |
| Accessibility | Lighthouse accessibility score 0.95; contrast and naming issues | Added `accessibility.html`; raised muted text contrast; fixed button/link accessible names; all 41 existing pages already had alt text and labelled inputs. |
| Checkout consent | No explicit agreement checkbox | Added required-by-JS consent checkbox linking Terms and Privacy. |
| Payments | Card data handled by Paystack; no local card storage | Kept Paystack integration; added explicit statement that card details are never stored by BAGGI. |
| Accounts | Demo auth stored a weak hash in browser localStorage | Replaced with server-side accounts: scrypt + salt password hashes in Postgres, random tokens with only their SHA-256 digest stored, HttpOnly SameSite session cookie, 30-day expiry, and rate limits on signup/login. Added one-time email verification and password-reset tokens plus account export/deletion. |
| Marketing | No newsletter or messaging list | No opt-in collection added; policy states no marketing without consent. |
| User content | No user posting feature | No moderation burden currently; noted for future features. |
| Third parties | No external scripts or web fonts | System font stack only; no third-party JS on the site. |
| AI assets | Product images are AI-assisted visuals | Disclosed in Terms; asset inventory kept in `ASSET-LICENSES.md`. |
| Order access | Order status was readable by anyone with an order ID | Added a private per-order tracking token; status endpoints now return 404 without it. |
| Webhook verification | Only Paystack checked the paid amount | Added amount and currency checks for Flutterwave, Stripe and PayPal; added durable fulfilment claims to block duplicate supplier orders. |
| Order records | Orders were stored in an ephemeral container file | Added a Postgres adapter via `DATABASE_URL` with legacy-file migration; file fallback is explicitly non-durable. |
| Abuse | Checkout and status endpoints had no rate limits | Added per-IP rate limits (10 checkouts / 10 minutes, 30 status checks / minute, 5 signups / hour, 10 logins / 10 minutes, 3 reset requests / hour, 10 token uses / hour, 5 account actions / 10 minutes) plus an Origin check on state-changing API calls. |
| Admin tooling | `admin.html` was publicly reachable | Excluded admin pages and scripts from the production Docker image. |

## Verification performed
- `node --check js/app.js` passed.
- Lighthouse run on the live homepage: accessibility 0.95, best practices 1.00, SEO 1.00 before the final contrast pass.
- Browser console checked on homepage, collection and product pages: no JavaScript errors.
- All HTML pages load the same stylesheet and scripts with a cache-busting version.
- Local API tests on 2026-11-29: unauthenticated status returned 404, token status returned 200, an underpaid Flutterwave webhook was rejected, and the limiter returned 429 after the threshold.
- Local account lifecycle test on 2026-11-29: signup, email verification, reset request, reset confirm, session invalidation, export, account deletion, and anonymised order retention all passed against the file backend.
- Live account email on 2026-11-29: signup `verificationSent:true`; verification and reset messages received in Gmail; wrong-secret webhook calls rejected; test account deleted.
- Live page smoke test on 2026-11-29: 49/50 HTML pages `200`; `admin.html` intentionally `404`; health, Paystack, supplier and relay all reporting healthy.

## Open items for a human / lawyer
1. Have a qualified lawyer review the policies for the countries where you actually sell.
2. Upgrade or recreate the Free Postgres database before it expires on 2026-12-29; order records would otherwise be lost.
3. Confirm whether a business name/company registration and a business bank account should replace the personal Palmpay account shown at checkout.
4. ~~Configure an outbound email provider so verification and reset links are actually delivered in production.~~ Done — private Google Apps Script HTTPS relay, verified live on 2026-11-29.
5. Confirm the retention wording for anonymised orders after account deletion with the lawyer.
6. Keep a screenshot or PDF copy of each review and scan as evidence of reasonable care.
7. ~~Set up regular dependency and security scans if server code is added.~~ Done — weekly `npm audit` GitHub Action (`.github/workflows/dependency-audit.yml`); zero high/critical advisories on 2026-11-29 after upgrading nodemailer to 10.6.1.
8. Consider cyber liability insurance.

## Change control
Every policy change should update the effective date in the relevant page and add a row here with the date and reviewer.
