# PROFORM Team Hub

An installable offline PWA with two entry points: **Find a Part & Price** and **Featured & New Products**. The catalog retains the five-part lookup and existing pricing rules. The SEMA/Tundra guide retains its specifications, FAQs, sell sheets, and original images. Featured catalog results link into the guide, which uses the same `products.js` prices. Missing prices remain explicitly unavailable.

## Install and use offline

Open https://rsalata.github.io/proform-prices/ while connected. Wait for **Ready offline**. Use **Install app** when available, Chrome/Edge's install menu, or Safari's **Share → Add to Home Screen** on iPhone/iPad. Both sections and all bundled images are cached before readiness is reported. External websites and sending messages still need connectivity. Browser storage can be cleared or evicted; reopen online if the offline copy is lost.

## Quarterly releases

Rebuild `products.js` using the existing command below, then run:

```sh
python scripts/prepare-release.py --pricing-date YYYY-MM-DD
node scripts/check-release.mjs
```

Use the date the price dataset was prepared, not the date an app-only edit was made. The initial combined release retains the December 3, 2026 price dataset and its existing 2027 effective-date labels. The release script updates the catalog count, generates `release.js`, and fingerprints every offline asset into `service-worker.js`. Run it after **any** app, guide, image, or data edit. Commit the generated files alongside source changes, then publish via the existing GitHub Pages main-branch workflow. Do not commit source spreadsheets or wholesale pricing.

Users select **Check for updates** while online. A complete new bundle downloads before **Update now** appears; selecting it reloads the app and clears in-progress lookups. A failed download leaves the previous offline version available. An older installed price app may need to be opened online and closed/reopened once to receive the new hub. Keep the existing Pages URL and manifest identity to preserve installations.

`prices.html` and `guide.html` are separate same-origin views within the hub. Guide images are deduplicated into `assets/`; no remote image requests are needed. `featured.js` maps part numbers to guide sections, including the 81 Tundra variants. Update that mapping if featured product coverage changes. Edit the readable worker template, then regenerate the worker; avoid editing the generated worker directly.

## Existing price-data sources

An offline capable product search app. Enter up to five part numbers for a quick price lookup, or search by part number, name, or words in a short description and add a result to an open lookup slot. Retail prices use 2027 UPP/MRP where supplied (effective February 1, 2027), then the November 19, 2026 retail export, then the older 2026 retail list. Missing prices stay unavailable. Older prices are labeled on their product cards.

The checked in `products.js` is generated from the existing app's part numbers in `catalog-parts.json`, the PIM product export, the **2027 matched** tab in the revised retail workbook, the historical retail workbook's second tab, the 2027 UPP/MRP column in the WD workbook, and the discontinued list. Repeated retail rows with identical prices collapse into one product. The archived unmatched tab is not treated as active pricing. Source exports and PROFORM wholesale prices are not checked into this public repository.

To rebuild after receiving updated files:

```sh
python3 scripts/build-products.py --products products.csv --baseline catalog-parts.json --retail-current reconciled-retail.xlsx --retail-history historical-retail.xlsx --wd 2027-prices.xlsx --disco discontinued.xlsx
```

Rebuilding the price dataset requires Python with pandas and an Excel reader. Preparing a release uses Python's standard library only. GitHub Pages serves `index.html` directly.
