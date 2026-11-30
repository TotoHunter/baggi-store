# BAGGI — Next actions handoff

**Prepared:** 2026-11-30
**Purpose:** One place to see what is live, what is blocked, and the exact next step for each blocker. This is an administrative/engineering handoff, not legal or financial advice.

---

## Verified live status (2026-11-29)

- Storefront: `https://baggi-store.onrender.com`; 49 of 50 HTML pages return `200`. `admin.html` returning `404` is intentional.
- Latest live build: `v30` (Downloads source-image refresh). Product images were checked against the original files in Downloads; 18 matched byte-for-byte and the puffer preview was re-encoded. All 26 referenced image URLs return `200`. Full history in `RELEASE-NOTES.md`.
- Health: `ok=true`, `storage.durable=true`, `paystack=true`, `supplier=true`. Apple Pay verification file still returns `200`.
- Lighthouse on the collection page (2026-11-29): Accessibility `1`, Best Practices `1`, SEO `1`.
- Accounts: server-side Postgres-backed accounts since v18; verification, reset, export and password-confirmed deletion since v19.
- Account email: private Google Apps Script HTTPS relay. Signup returned `verificationSent:true`; **Verify your BAGGI email** and **Reset your BAGGI password** both arrived in Gmail. Wrong-secret calls are rejected. Test accounts were deleted.
- Security: `npm audit --omit=dev --audit-level=high` reports zero vulnerabilities after `nodemailer` was upgraded to 10.6.1. A weekly GitHub Action now repeats that scan.
- Guardrails still in force: `CJ_SANDBOX=1`, `CJ_PAY_TYPE=3`. No real supplier charges. No paid plan changes.
- Currency display (v20): overseas visitors get prices converted for display, with a header selector to override. Conversion is indicative only — all prices and charges remain in NGN. Rates come from `open.er-api.com` and the region hint from `ipwho.is`; both are disclosed in the privacy policy.

**Owner decisions (2026-11-29):** register a **limited liability company**; hand the paperwork packet directly to a CAC agent rather than putting personal ID details in chat; keep Paystack on restricted keys with Inline checkout; **leave Google Pay off**; **back up order data now**.

---

## Priority 1 — Data safety (hard deadline: 2026-12-29)

The Free Postgres database `baggi-store-db` expires on **2026-12-29**. The paid upgrade was declined, so this is the only item with a real clock on it.

- Reminders are scheduled for **2026-12-15** and **2026-12-27** (Africa/Lagos).
- **Backup taken 2026-11-29:** local file `baggi-backups/baggi-db-backup-20261129-083745.json` (outside the Git repo, ACL restricted to the current Windows user). It contains all five tables: 1 order, 1 user, 0 fulfilment claims, 1 session, 1 token. The remaining records are real customer data, not test artefacts.
- To repeat: reveal the **External Database URL** in the Render database dashboard, then run `DATABASE_URL=... node server/tools/backup-db.js <output.json>` from the repo root. Keep every output outside Git and delete old copies securely.
- Options when the time comes:
  1. Export/backup orders and accounts before expiry.
  2. Create a new Free database and update Render `DATABASE_URL` + `PGSSLMODE=require`.
  3. Approve the paid upgrade (requires your explicit go-ahead and payment).
- Do nothing silently: any of these needs your choice first.

## Priority 2 — Legal entity (needs your identity, signature and payment)

- **Entity choice is settled:** limited liability company (LTD), selected by the owner on 2026-11-29.
- Registration sheets are in `BUSINESS-SETUP-PACKET.md` section A. An agent-ready packet is also prepared as `CAC-AGENT-HANDOFF.md` in this repo and as a printable PDF at `baggi-handoff/BAGGI-CAC-Agent-Packet.pdf` outside the repo. Identity fields are blank by design.
- `CAC-AGENT-OUTREACH.md` contains an email draft, WhatsApp draft, agent-vetting checklist and post-reply steps. Fill the three proposed names and your contact details, then send it with the PDF. No browser or keyboard was used for this step, per your instruction.
- Portal: `https://www.cac.gov.ng` or a registered CAC agent. The agent has not been selected yet — that is your decision.
- I cannot supply your legal name, date of birth, ID number, address, BVN or signature, and I cannot sign on your behalf. Give those directly to the agent; do not paste them into chat.

## Priority 3 — Payments and banking

- **Paystack key rotation (in progress on 2026-11-29):** the old `sk_live_...1618` was exposed and revoked. Inline checkout still works with the public key alone (`PAYSTACK_USE_INLINE=1`).
  - The logged-in dashboard shows this account offers **restricted keys only** — there is no full legacy secret key to generate. I configured a new live restricted key with only `Transactions Write`/`Transactions Read` scopes, name `BAGGI Store Server 2026`, 12-month expiry.
  - The key was created by the owner on 2026-11-29. Live API test: `GET /transaction` succeeded (read scope works), but `POST /transaction/initialize` returned **400 "No active channel to process transaction. Please contact merchant"**. This means the Paystack merchant account is not fully activated (no payment channel enabled), so server-side checkout cannot be used yet.
  - The key is now stored only in **Render → baggi-store → Environment → `PAYSTACK_SECRET_KEY`**; Render rebuilt and deployed successfully on 2026-11-29 and `/api/health` remains healthy.
  - **Decision:** keep `PAYSTACK_USE_INLINE=1`. The code already forces Inline for any `rk_live_` key, so storing the key in Render does not change checkout behaviour. It is still useful for authenticated read calls once the merchant account is active.
  - **Security note:** this key was pasted into the chat transcript. Treat it as exposed: after the Paystack merchant account is activated, revoke it and generate a replacement that is entered directly into Render, never in chat, Git or a ticket.
  - To switch to server-side checkout later: activate a Paystack payment channel (usually requires business verification and a settlement bank account after CAC registration), issue a fresh key, test `transaction/initialize`, then set `PAYSTACK_USE_INLINE=0`.
- **Card and wallet options (v21):** the checkout loads Paystack InlineJS v2. Mastercard, Visa, Verve and Amex already work on Paystack's card channel. Full details are in `PAYMENT-METHODS.md`.
  - **Apple Pay — done 2026-11-29:** `baggi-store.onrender.com` was registered under Developers → Apple Pay, the supplied verification file is committed at `.well-known/apple-developer-merchantid-domain-association`, served with `text/plain`, and the dashboard shows the domain as **Active**. Do not delete that file.
  - **Google Pay — left off by owner decision (2026-11-29):** no support request should be sent and no further activation work is planned. `PAYSTACK-SUPPORT-REQUEST.md` is kept for reference only. Normal card checkout (Visa/Mastercard) and Apple Pay remain available.
  - Wallet buttons only show on supported devices with a saved card; the normal card form remains the fallback.
- **Business bank account:** required after CAC registration. The checkout currently shows a personal Palmpay account in `js/config.js`. Once you have business account details, I can replace them and update `terms.html` / `privacy.html` with the registered legal entity name.

## Priority 4 — Insurance (needs quotes and payment)

- Question sheets for two comparable brokers are in `BUSINESS-SETUP-PACKET.md` section B.
- Needed: cyber/data-breach cover and product liability for clothing; professional indemnity only if paid design work is added later.
- I can compare quotes you collect, but binding cover needs your answers, identity and payment.

## Priority 5 — Legal review (needs engagement)

- `LEGAL-REVIEW-PACKET.md` contains the site description, 10 review questions, document list and evidence log.
- Send that packet plus the four public policy pages to a qualified lawyer in the jurisdictions where you actually sell.
- Add the lawyer's findings and the final registered entity name to that packet, then update effective dates in the policy pages.

## Priority 6 — Supplier / staged concept

- One concept, `puffer-black.jpg`, is staged in `js/config.js` as `supplier: { type: "none" }` with paid CJ checkout disabled. It stays that way until real CJ SKU/VID, cost and delivery figures exist.
- Other products already have real CJ SKU/VID values; the "generic match" notes flag items to inspect before heavier live trading.
- CJ funding and switching off sandbox both require explicit approval and payment.
- **Custom/POD route (owner correction 2026-11-30):** The artwork is made on BAGGI's own design page, stored on the BAGGI server, and handed by the BAGGI team to Inklar. No API key is needed. Custom previews still stay out of paid checkout. Full checklist is in `INKLAR-CUSTOM-FLOW.md`.

## Paused by your instruction

- The GPT image watcher (`aut_224ec75a2001GiK2xCfRWhMfjq`) remains paused.
- Image state: 7 present / 40 missing. No further image harvesting without a new instruction.

---

## Minimum I need from you to go further

1. **Paystack:** nothing further is needed from you right now. The restricted key is created and stored in Render, Inline checkout stays on, Apple Pay is active, and Google Pay is intentionally off.
2. **CAC agent:** choose a registered agent and send them `baggi-handoff/BAGGI-CAC-Agent-Packet.pdf` (or `CAC-AGENT-HANDOFF.md`). Give them your ID, signature and fee directly — not in chat.
3. **Explicit approval** before any payment, insurance binding, lawyer engagement or CJ funding.
4. **Real CJ SKU/VID** for any staged concept you want made payable.
5. **Inklar email confirmation + first product approval.** The creator account and reserved link `https://www.inklar.com/creators/baggi/` now exist, but the store is a private preview until the confirmation email is clicked and a product is approved. No API key is needed. Set `INKLAR_STORE_URL` in Render when convenient; the site already shows the link.

Everything else I can prepare, verify, document and deploy without you.
