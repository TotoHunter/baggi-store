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
| Accounts | Demo auth stores a local hash in the browser | Kept feature but clearly labelled as a browser-only demo in the modal and Terms; no real passwords should be used. |
| Marketing | No newsletter or messaging list | No opt-in collection added; policy states no marketing without consent. |
| User content | No user posting feature | No moderation burden currently; noted for future features. |
| Third parties | No external scripts or web fonts | System font stack only; no third-party JS on the site. |
| AI assets | Product images are AI-assisted visuals | Disclosed in Terms; asset inventory kept in `ASSET-LICENSES.md`. |

## Verification performed
- `node --check js/app.js` passed.
- Lighthouse run on the live homepage: accessibility 0.95, best practices 1.00, SEO 1.00 before the final contrast pass.
- Browser console checked on homepage, collection and product pages: no JavaScript errors.
- All HTML pages load the same stylesheet and scripts with a cache-busting version.

## Open items for a human / lawyer
1. Have a qualified lawyer review the policies for the countries where you actually sell.
2. Confirm whether a business name/company registration and a business bank account should replace the personal Palmpay account shown at checkout.
3. Replace the browser-only demo accounts with a real auth provider before collecting sensitive customer data.
4. Keep a screenshot or PDF copy of each review and scan as evidence of reasonable care.
5. Set up regular dependency and security scans if server code is added.
6. Consider cyber liability insurance.

## Change control
Every policy change should update the effective date in the relevant page and add a row here with the date and reviewer.
