# BAGGI — payment methods

**Updated:** 2026-11-29

## What customers can use now

The store takes payment in **Nigerian naira (NGN)** only. The display currency selector changes how prices look, not what is charged.

| Method | Status | Where it is handled |
| --- | --- | --- |
| Visa, **Mastercard**, Verve, Amex | Working | Paystack card channel, inside the on-site checkout |
| Bank transfer / USSD | Shown by Paystack when enabled on your dashboard | Paystack checkout |
| Palmpay direct transfer | Working | Manual details on checkout, confirmed on WhatsApp |
| Google Pay | Needs one dashboard switch (see below) | Paystack checkout, v2 script |
| Apple Pay | Needs domain verification (see below) | Paystack checkout, v2 script |
| Flutterwave, Stripe, PayPal | Not connected — no keys | Shown as "coming soon" until credentials are supplied |

The checkout now loads **InlineJS v2** (`https://js.paystack.co/v2/inline.js`), which is required for wallet buttons. If an older v1 script is already cached on the page, the code falls back to the v1 `setup()` flow so checkout still works. Orders are priced and verified in NGN exactly as before; the Paystack reference is still the BAGGI order ID.

## Enable Google Pay (one switch, no code)

1. Sign in to the Paystack Dashboard.
2. Go to **Developers → Google Pay** and turn Google Pay on.
3. Leave the **Card** channel enabled — Google Pay runs on the card channel.
4. Paystack supports Visa and Mastercard for Google Pay. Some merchant categories are excluded; if Paystack reports "Merchant's Category not supported for Google Pay", contact Paystack support.

Because this store uses the Paystack checkout modal (not a self-hosted wallet button), there is no need to create your own Google Pay merchant profile or add merchant details to Paystack — the checkout uses Paystack's profile.

Once enabled, a Google Pay button appears automatically inside the card section for supported devices (Android/Chromium with a card saved to Google Wallet, plus most desktop browsers).

## Enable Apple Pay (domain verification)

1. In the Paystack Dashboard, open **Developers → Apple Pay** and click **Add domain**.
2. Use `baggi-store.onrender.com`. Download the verification file Paystack gives you.
3. Commit that file into the repo under `.well-known/` using the exact filename Paystack provides. It must be served over HTTPS with a plain-text content type.
4. Return to the dashboard and click **Add Domain** again to complete verification.
5. International payments must be enabled for the merchant account; Paystack will tell you if the category is not supported.

After verification, an Apple Pay button appears inside the checkout on Safari/iOS devices with a card set up.

## How to confirm it worked

- Android Chrome or Brave, signed into a Google account with a card in Google Wallet → **Google Pay** button in the Paystack card section.
- iPhone or Mac Safari with a card in Apple Wallet → **Apple Pay** button in the Paystack card section.
- Any other device → normal card form with Mastercard/Visa/Verve/Amex.

If a wallet button does not appear, it is usually one of: wallet not enabled in the Paystack dashboard, no card saved on the device, unsupported browser, or domain verification not completed for Apple Pay.

## Important limits

- No real supplier spending: `CJ_SANDBOX=1` and `CJ_PAY_TYPE=3` are unchanged.
- The Paystack key in Render is a live **restricted** key. It cannot call server-side `transaction/initialize` until the merchant account has an active channel; checkout uses only the public key.
- Google Pay / Apple Pay charges are processed by Paystack and settled to your Paystack account. Your bank or card provider applies its own FX rate to non-NGN cards.
- Never paste a Paystack secret key into chat. Treat the previously shared key as exposed and rotate it after business verification.
