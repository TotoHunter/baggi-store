# Paystack support request — Google Pay activation

**Prepared:** 2026-11-29  
**Status:** **Do not send.** The owner decided on 2026-11-29 to leave Google Pay off. Kept for reference only; nothing was ever sent.

## Email

**To:** `support@paystack.com`  
**From:** `phpwo2@gmail.com` (the email on the Paystack account)  
**Subject:** `Request to enable Google Pay - SideDeskStudio (2110643)`

**Body:**

> Hello Paystack Support,
>
> I am writing about business **SideDeskStudio** (Paystack business ID **2110643**, email `phpwo2@gmail.com`).
>
> Paystack's documentation says Google Pay is activated on the Developers page under the Google Pay tab. On my dashboard the Developers page shows only **API configuration**, **Transfer approvals**, **Apple Pay**, and **Webhooks**. There is no Google Pay tab, and opening `/v2/developers/google-pay` directly falls back to API configuration. The legacy dashboard has no Google Pay option either.
>
> Could you please enable Google Pay for this account, or tell me what is required for the tab to appear? The account is currently marked **Pre-Approved**, and server-side `POST /transaction/initialize` returns **"No active channel to process transaction. Please contact merchant"**.
>
> For context: the **Card** channel is enabled, international payments are enabled, and the Apple Pay domain `baggi-store.onrender.com` is verified and Active.
>
> Thank you,
> Patrick Wolugbom

## Why it was not sent automatically

- The public contact form at `https://paystack.com/contact/support` is protected by a Cloudflare Turnstile challenge in the in-app browser. I filled the form but the submit did not complete because of that bot check; I will not solve CAPTCHAs.
- The logged-in dashboard's "Open support menu" loaded a blank Front Chat widget in Brave, so there was no usable chat field.
- No email was sent from any account. Nothing was published or charged.

## What to do

Nothing. Google Pay is intentionally left off. Keep the normal card checkout (Visa/Mastercard/Verve/Amex) and Apple Pay as the payment options. This file is retained only as a record of the issue and the decision.
