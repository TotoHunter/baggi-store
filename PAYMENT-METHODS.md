# BAGGI — payment methods

**Updated:** 2026-11-29

## What customers can use now

The store takes payment in **Nigerian naira (NGN)** only. The display currency selector changes how prices look, not what is charged.

| Method | Status | Where it is handled |
| --- | --- | --- |
| Visa, **Mastercard**, Verve, Amex | Working | Paystack card channel, inside the on-site checkout |
| Bank transfer / USSD | Shown by Paystack when enabled on your dashboard | Paystack checkout |
| Palmpay direct transfer | Working | Manual details on checkout, confirmed on WhatsApp |
| Google Pay | **Left off by owner decision (2026-11-29)** | Not active — normal card form is the fallback |
| Apple Pay | **Live — domain verified 2026-11-29** | Paystack checkout, v2 script |
| Flutterwave, Stripe, PayPal | Not connected — no keys | Shown as "coming soon" until credentials are supplied |

The checkout now loads **InlineJS v2** (`https://js.paystack.co/v2/inline.js`), which is required for wallet buttons. If an older v1 script is already cached on the page, the code falls back to the v1 `setup()` flow so checkout still works. Orders are priced and verified in NGN exactly as before; the Paystack reference is still the BAGGI order ID.

## Google Pay — left off

The owner decided on 2026-11-29 to **leave Google Pay off**. Do not send the support request in `PAYSTACK-SUPPORT-REQUEST.md` and do not spend further time on dashboard activation.

For the record: Paystack's Developers page on this account shows only API configuration, Transfer approvals, Apple Pay and Webhooks — no Google Pay tab. The checkout code is already InlineJS v2 compatible, so this is purely an account-side setting. Customers on supported devices simply get the normal card form with Visa/Mastercard, and Apple Pay remains available where supported. No code change is required.

## Apple Pay — completed 2026-11-29

- Added `baggi-store.onrender.com` under **Developers → Apple Pay**.
- Downloaded the exact verification file Paystack supplied and committed it as `.well-known/apple-developer-merchantid-domain-association` (228 bytes, no extension).
- Added an explicit route in `server/index.js` so it is served at `https://baggi-store.onrender.com/.well-known/apple-developer-merchantid-domain-association` with `Content-Type: text/plain; charset=utf-8` and `Cache-Control: no-cache`. Live check returned **200** with the exact file contents.
- Clicked **Add domain** in the dashboard; it reported **"Domain verified"** and the domain now shows **Active**.

**Do not delete that file** — Paystack states Apple Pay stops working on the website if the verification file is removed. International payments were already enabled on the account.

## How to confirm it worked

- Android Chrome or Brave → normal card form. Google Pay is intentionally left off.
- iPhone or Mac Safari with a card in Apple Wallet → **Apple Pay** button in the Paystack card section (domain is active).
- Any other device → normal card form with Mastercard/Visa/Verve/Amex.

If a wallet button does not appear, it is usually one of: wallet not enabled in the Paystack dashboard, no card saved on the device, unsupported browser, or the Apple Pay verification file missing.

## Important limits

- No real supplier spending: `CJ_SANDBOX=1` and `CJ_PAY_TYPE=3` are unchanged.
- The Paystack key in Render is a live **restricted** key. It cannot call server-side `transaction/initialize` until the merchant account has an active channel; checkout uses only the public key.
- Google Pay / Apple Pay charges are processed by Paystack and settled to your Paystack account. Your bank or card provider applies its own FX rate to non-NGN cards.
- Never paste a Paystack secret key into chat. Treat the previously shared key as exposed and rotate it after business verification.
