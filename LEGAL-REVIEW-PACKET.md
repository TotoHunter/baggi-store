# BAGGI — Legal review packet

**Prepared:** 2026-11-29
**Purpose:** A one-time packet for a qualified lawyer to review before heavier live trading. This is an engineering checklist, not legal advice.

## 1. What the site currently does

- Storefront: `https://baggi-store.onrender.com`, Docker web service on Render, repo `TotoHunter/baggi-store`.
- Sells made-to-order clothing in Nigerian naira. Most items are fulfilled by CJ Dropshipping; design previews are WhatsApp-only.
- Payments: Paystack Inline is live. Flutterwave, Stripe, PayPal, Palmpay transfer and WhatsApp confirmation are shown but unconfigured/demo.
- Accounts: real server-side accounts in Postgres since v18. Passwords are stored as scrypt hashes with a unique salt; sessions are random tokens in an HttpOnly SameSite cookie, with only the token's SHA-256 digest stored and a 30-day expiry. Since v19, email verification and password-reset links use one-time tokens whose hashes alone are stored (24-hour and 1-hour expiry). Account export and password-confirmed deletion are available in the account menu.
- Data collected: name, email, WhatsApp phone, delivery address, city, state, postcode, order details, basic host logs, cart, account credentials and the private tracking code in browser storage. On deletion, account/session/token records are removed and order records are kept with customer details anonymised.
- Recipients: Paystack, CJ Dropshipping, Render, WhatsApp/Meta, email provider, couriers.
- Public policies: `privacy.html`, `terms.html`, `refunds.html`, `accessibility.html`.
- Internal records: `COMPLIANCE.md`, `BREACH-RESPONSE.md`, `ASSET-LICENSES.md`.

## 2. Questions for the lawyer

1. Which laws actually apply based on where BAGGI's customers are? Confirm NDPA, GDPR/UK GDPR, CCPA/CPRA, COPPA and any others.
2. Are the Privacy Policy, Terms, Refund Policy and Accessibility Statement adequate for those laws? Edit the effective dates when changes are made.
3. Is the liability limit in `terms.html` enforceable in the relevant jurisdictions?
4. Are the made-to-order return exclusions and 7-day faulty-goods window acceptable?
5. Do the product images being AI-assisted visuals and the "representative photo" wording need stronger disclosure?
6. Are the account Terms adequate now that accounts are real, including the 30-day session expiry, password handling, one-time verification/reset links, self-service export/deletion, and retaining anonymised order records after deletion?
7. Are the payment disclosures and the personal Palmpay account details acceptable, or is a business account required?
8. What breach-notification timelines and regulator contacts should replace the generic 72-hour wording in `BREACH-RESPONSE.md`?
9. Does BAGGI need an accessibility statement beyond WCAG 2.1 AA, given the European Accessibility Act?
10. What contract terms should BAGGI use if it later sells to businesses or takes custom/bulk orders?

## 3. Documents to send with this packet

- Live URLs of the four public policy pages.
- `COMPLIANCE.md`, `BREACH-RESPONSE.md`, `ASSET-LICENSES.md`.
- `js/config.js` (data map, prices, payment methods, bank details).
- `server/index.js` and `server/services/*` (checkout, webhooks, storage, CJ adapter).
- A sanitised sample order record with no real customer details.
- Screenshots of checkout, consent checkbox, account modal and order-status page.
- Lighthouse results: accessibility 1.00, best practices 1.00, SEO 1.00 on the homepage.

## 4. Business-entity checklist

- [ ] Register a business name/entity with the Corporate Affairs Commission (Nigeria) if not already done.
- [ ] Open a business bank account and replace the personal Palmpay details in `js/config.js`.
- [ ] Obtain any required tax identification and update accounting records.
- [ ] Sign terms with the supplier/courier that match BAGGI's customer Terms and Refund Policy.
- [ ] Keep a dated copy of every policy version and legal review.

## 5. Insurance checklist

- [ ] Get quotes for cyber liability / data-breach cover.
- [ ] Ask whether product liability cover is needed for clothing sold to consumers.
- [ ] Ask whether professional indemnity is relevant if BAGGI later takes paid design work.
- [ ] Record the policy number, insurer and renewal date in `COMPLIANCE.md`.

## 6. Still open technically

- [x] Set `DATABASE_URL` in Render — `storage.durable` is `true` as of 2026-11-29.
- [ ] Upgrade or recreate the Free Postgres database before it expires on 2026-12-29.
- [ ] Keep `CJ_SANDBOX=1` and `CJ_PAY_TYPE=3` until a funded CJ account and a real live payment are authorised.
- [ ] Keep Paystack Inline until the Paystack merchant account has an active payment channel and a fresh key can initialize transactions (tested 2026-11-29: read calls work, `transaction/initialize` returns 400 "No active channel").
- [x] Replace browser-only demo auth with server-side accounts (v18).
- [x] Add password reset, email verification and an account deletion/export path (v19).
- [x] Configure an outbound email provider so verification/reset links are delivered in production — private Google Apps Script HTTPS relay, verified live on 2026-11-29.

## 7. Evidence log

| Date | Review / test | Result | Evidence |
| --- | --- | --- | --- |
| 2026-11-29 | Server hardening review | Passed local API tests | `RELEASE-NOTES.md` v17 |
| 2026-11-29 | Lighthouse accessibility | 1.00 | Live homepage audit |
| 2026-11-29 | Policy pages published | Live | Footer links on every page |
| 2026-11-29 | Breach runbook | Drafted with known contacts | `BREACH-RESPONSE.md` |
| 2026-11-29 | Durable storage | Live `storage.durable=true`; order write/read + token 404 verified | `/api/health`, `DEPLOY.md` §4 |
| 2026-11-29 | Account email relay | Signup `verificationSent:true`; verification and reset mail arrived in Gmail; wrong secret rejected; test account deleted | Gmail search, `DEPLOY.md` §3 |
| 2026-11-29 | Public page smoke test | 49/50 HTML pages `200`; `admin.html` intentionally `404`; health and relay healthy | Live site, `/api/health` |

**Next action:** book a one-time lawyer review and add the lawyer's findings to this packet. See `NEXT-ACTIONS.md` for the consolidated handoff of every remaining blocker and the exact information still needed from the owner.
