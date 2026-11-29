# BAGGI — Business setup packet

**Prepared:** 2026-11-29
**Purpose:** Question sheets for you to fill in before registering the business and buying insurance. This is an administrative checklist, not legal or financial advice.

---

## A. CAC registration sheet (Nigeria)

Take these answers to a registered agent or the CAC portal (https://www.cac.gov.ng).

### 1. Entity choice
- [ ] Business name (sole proprietorship) — cheaper, but no limited liability
- [x] Limited liability company (LTD) — **selected by the owner on 2026-11-29** because BAGGI takes customer money and contracts with a supplier.

Proposed name options:
1. ______________________________________________
2. ______________________________________________
3. ______________________________________________

### 2. Owner / directors
| Field | Answer |
| --- | --- |
| Full legal name | ______________________________ |
| Date of birth | ______________________________ |
| Nationality | ______________________________ |
| Phone / WhatsApp | ______________________________ |
| Email | ______________________________ |
| Residential address | ______________________________ |
| Means of ID (NIN / passport / driver's licence / voter card) | ______________________________ |
| ID number | ______________________________ |
| Next of kin / second director (if LTD) | ______________________________ |

### 3. Business details
| Field | Answer |
| --- | --- |
| Registered address | ______________________________ |
| Start date | ______________________________ |
| Business activity | Retail of clothing and made-to-order apparel |
| Number of employees | ______________________________ |
| Annual turnover estimate | ______________________________ |
| Bank name / account to use | Currently a personal Palmpay account — replace with a business account |

### 4. After registration
- [ ] Obtain TIN / tax registration
- [ ] Open a business bank account in the registered name
- [ ] Update `js/config.js` with the business bank details instead of the personal Palmpay details
- [ ] Update `terms.html` and `privacy.html` with the registered legal name
- [ ] Keep the CAC certificate and articles in a dated folder
- [ ] Tell the lawyer the final registered name and entity type

---

## B. Insurance question sheet

Ask for quotes from at least two brokers. Give them the same answers so you can compare.

### 1. About the business
| Question | Answer |
| --- | --- |
| Legal entity name | ______________________________ |
| Trading name | BAGGI |
| Website | https://baggi-store.onrender.com |
| Where do customers live? | Mostly Nigeria; others: __________________ |
| Where do you ship from / fulfil? | CJ Dropshipping + local delivery |
| Annual turnover estimate | ______________________________ |
| Number of orders per month | ______________________________ |
| Average order value | ______________________________ |
| Do you hold stock? | No / Yes — value: _______________ |
| Do you use AI-generated product images? | Yes — disclosed as representative visuals |

### 2. Cyber / data-breach cover
| Question | Answer |
| --- | --- |
| Do you collect customer names, emails, phone numbers and addresses? | Yes |
| Do you store passwords? | Yes — salted one-way hashes in Postgres |
| Do you take card numbers directly? | No — Paystack handles card data |
| Approximate number of customer records | ______________________________ |
| Do you have a breach response plan? | Yes — `BREACH-RESPONSE.md` |
| Requested cover limit | ______________________________ |

### 3. Product liability
| Question | Answer |
| --- | --- |
| What do you sell? | Clothing and accessories |
| Any children's products? | ______________________________ |
| Supplier | CJ Dropshipping |
| Do you inspect goods before delivery? | ______________________________ |
| Requested cover limit | ______________________________ |

### 4. Professional indemnity (only if you sell paid design work)
| Question | Answer |
| --- | --- |
| Do you take paid custom design requests? | ______________________________ |
| Do you charge for design separately? | ______________________________ |
| Requested cover limit | ______________________________ |

### 5. Quote comparison
| Insurer / broker | Cover type | Limit | Premium | Excess | Renewal date | Contact |
| --- | --- | --- | --- | --- | --- | --- |
| __________________ | ____________ | ______ | _______ | ______ | ____________ | _________ |
| __________________ | ____________ | ______ | _______ | ______ | ____________ | _________ |

Once purchased, record the policy number, insurer and renewal date in `COMPLIANCE.md`.

---

## C. What I still cannot do for you

- Register the business or sign documents — needs your identity documents and signature.
- Apply for insurance or bind cover — needs your answers, quotes and payment.
- Appoint a lawyer — needs your selection and engagement.

Everything in this packet is ready to hand to an agent, broker or lawyer.
