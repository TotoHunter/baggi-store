# BAGGI — Asset and dependency inventory

**Last reviewed:** 2026-11-29

## Fonts
The site uses only system fonts, so no web-font licence is required:
- Display: Impact, Arial Narrow, Arial Black, sans-serif
- Body: system-ui, Arial, Helvetica, sans-serif
- Mono: Consolas, Courier New, ui-monospace, monospace

## Images
- Product and hero images in `assets/` are AI-assisted visuals created for BAGGI under the terms of the AI provider used to generate them.
- Filenames follow the BAGGI prompt document. Product photos are representative and are disclosed as such in the Terms of Service.
- Keep generation prompts and provider terms with the project records. Do not claim third-party brand logos or copyrighted characters.

## JavaScript
- `js/config.js`, `js/app.js`, `js/product-details.js`, `js/product-page.js` are first-party code written for this store.
- No third-party JavaScript libraries or CDN scripts are loaded by the public pages.

## Services used at runtime
- Paystack — payment processing (public key in `js/config.js`, secret keys stay on the server).
- Render — hosting.
- CJ Dropshipping — supplier and fulfilment.
- WhatsApp / email — customer communication.

## Checks to repeat
- Before adding any font, image, plugin or SDK, record its source and licence here.
- Search trademark databases before launching new names or logos.
- Re-run this inventory whenever a dependency is added.

**Note:** This inventory is an engineering record, not a legal opinion on licence compatibility.
