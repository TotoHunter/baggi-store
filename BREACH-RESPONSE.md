# BAGGI — Breach response plan

**Version:** 1.0 — 2026-11-29
Internal runbook. Fill in names and contact details before relying on it.

## 1. Detect and record
- Note the time you became aware, the source of the report and what data may be involved.
- Preserve logs and evidence. Do not delete or overwrite affected records.

## 2. Contain
- Disable the affected feature, key or account if needed.
- Rotate any exposed credentials (Paystack keys, API tokens, hosting access).
- Keep the site online only if it can be done safely.

## 3. Assess
- Work out what data was exposed, how many people are affected and likely harm.
- Check whether card data was involved (it should not be, because Paystack handles it).
- Record findings and decisions in an incident log.

## 4. Notify
- Notify the Nigeria Data Protection Commission and any other regulator where required. Many laws expect notice within about 72 hours of awareness; do not wait for a perfect investigation.
- Tell affected customers clearly and without technical jargon: what happened, what data, what you are doing, and what they should do.
- Use `hello@baggiclothingco.com` and the WhatsApp number in `js/config.js` for customer contact.

## 5. Remediate and review
- Fix the root cause, test the fix and document it.
- Update `COMPLIANCE.md` with the incident and the fix.
- Review whether policies, retention or access controls need to change.

## Contacts to fill in
- Incident lead: ______________________
- Legal adviser: ______________________
- Regulator (NDPC): https://ndpc.gov.ng
- Hosting provider support: Render dashboard
- Payment provider support: Paystack dashboard
