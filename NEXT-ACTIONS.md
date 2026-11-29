# BAGGI — Next actions handoff

**Prepared:** 2026-11-29
**Purpose:** One place to see what is live, what is blocked, and the exact next step for each blocker. This is an administrative/engineering handoff, not legal or financial advice.

---

## Verified live status (2026-11-29)

- Storefront: `https://baggi-store.onrender.com`; 49 of 50 HTML pages return `200`. `admin.html` returning `404` is intentional.
- Health: `ok=true`, `storage.durable=true`, `paystack=true`, `supplier=true`.
- Accounts: server-side Postgres-backed accounts since v18; verification, reset, export and password-confirmed deletion since v19.
- Account email: private Google Apps Script HTTPS relay. Signup returned `verificationSent:true`; **Verify your BAGGI email** and **Reset your BAGGI password** both arrived in Gmail. Wrong-secret calls are rejected. Test accounts were deleted.
- Security: `npm audit --omit=dev --audit-level=high` reports zero vulnerabilities after `nodemailer` was upgraded to 10.6.1. A weekly GitHub Action now repeats that scan.
- Guardrails still in force: `CJ_SANDBOX=1`, `CJ_PAY_TYPE=3`. No real supplier charges. No paid plan changes.

**Owner decisions (2026-11-29):** register a **limited liability company**; hand the paperwork packet directly to a CAC agent rather than putting personal ID details in chat; walk through generating a new Paystack full secret key; **back up order data now**.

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

- Registration sheets are ready in `BUSINESS-SETUP-PACKET.md` section A.
- **First decision needed:** business name (sole proprietorship) or limited liability company. An LTD is the safer fit because BAGGI takes customer money and contracts with a supplier.
- Portal: `https://www.cac.gov.ng` or any registered CAC agent.
- I cannot supply your legal name, date of birth, ID number, address, BVN or signature, and I cannot sign on your behalf.

## Priority 3 — Payments and banking

- **Paystack full secret:** the old `sk_live_...1618` was exposed and revoked. The restricted replacement cannot call the Paystack API, so Inline checkout is used (`PAYSTACK_USE_INLINE=1`) and works with the public key alone.
  - **Walkthrough (owner chose this on 2026-11-29):**
    1. Sign in at `https://dashboard.paystack.com` and switch the mode toggle to **Live** (not Test).
    2. Open **Settings → API Keys** (or **Developers → API Keys**).
    3. Under **Live keys**, confirm the exposed `sk_live_...1618` is revoked/deleted.
    4. Choose **Generate new key / Create key** to issue a fresh full live secret key.
    5. Copy it straight into **Render → baggi-store → Environment → `PAYSTACK_SECRET_KEY`**, save, rebuild and deploy. Never paste it in chat, Git, or a ticket.
    6. Tell me it is set. I will switch `PAYSTACK_USE_INLINE=0`, redeploy, and verify a signed server-side test.
  - Until that is done, Inline checkout with the public key remains live and working.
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

## Paused by your instruction

- The GPT image watcher (`aut_224ec75a2001GiK2xCfRWhMfjq`) remains paused.
- Image state: 7 present / 40 missing. No further image harvesting without a new instruction.

---

## Minimum I need from you to go further

1. **Entity choice:** business name or LTD.
2. **Whether to pre-fill forms** with your identity details, or hand the packet straight to an agent (recommended — less sensitive data in chat).
3. **Paystack:** log in and add the new full secret key in Render, or ask me to walk you through it.
4. **Explicit approval** before any payment, insurance binding, lawyer engagement or CJ funding.
5. **Real CJ SKU/VID** for any staged concept you want made payable.

Everything else I can prepare, verify, document and deploy without you.
