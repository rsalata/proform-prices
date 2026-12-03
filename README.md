# PROFORM Parts Price Lookup

An offline capable product search app. Enter up to five part numbers for a quick price lookup, or search by part number, name, or words in a short description and add a result to an open lookup slot. Retail prices use 2027 UPP/MRP where supplied (effective February 1, 2027), then the November 19, 2026 retail export, then the older 2026 retail list. Missing prices stay unavailable. Older prices are labeled on their product cards.

The checked in `products.js` is generated from the existing app's part numbers in `catalog-parts.json`, the PIM product export, the **2027 matched** tab in the revised retail workbook, the historical retail workbook's second tab, the 2027 UPP/MRP column in the WD workbook, and the discontinued list. Repeated retail rows with identical prices collapse into one product. The archived unmatched tab is not treated as active pricing. Source exports and PROFORM wholesale prices are not checked into this public repository.

To rebuild after receiving updated files:

```sh
python3 scripts/build-products.py --products products.csv --baseline catalog-parts.json --retail-current reconciled-retail.xlsx --retail-history historical-retail.xlsx --wd 2027-prices.xlsx --disco discontinued.xlsx
```

Rebuilding requires Python with pandas and an Excel reader. Change the cache name in `service-worker.js` when publishing new data so installed offline copies download the replacement dataset. GitHub Pages serves `index.html` directly.
