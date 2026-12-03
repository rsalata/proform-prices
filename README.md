# PROFORM Parts Price Lookup

An offline capable product search app. Search by part number, name, or words in a short description. Retail prices use 2027 UPP/MRP where supplied (effective February 1, 2027), then JEGS prices from the November 19, 2026 export, then the older `Jegs-2026` list. Missing prices stay unavailable. Older prices are labeled on their product cards.

The checked in `products.js` is generated from the existing app's part numbers in `catalog-parts.json`, the PIM product export, the **2027 matched** tab in the revised JEGS workbook, the historical `Jegs-2026` tab, the 2027 UPP/MRP column in the WD workbook, and the discontinued list. Repeated JEGS rows with identical prices collapse into one product. The archived unmatched JEGS tab is not treated as active pricing. Source exports and PROFORM wholesale prices are not checked into this public repository.

To rebuild after receiving updated files:

```sh
python3 scripts/build-products.py --products SpecialtyAuto_Products.csv --baseline catalog-parts.json --jegs JEGS_2027_pricing_reconciled.xlsx --jegs-history JEGS-retail-pricing-2026-2022.xlsx --wd 2027_Proform_WD.xlsx --disco 1-Running_Parts_Disco_list.xlsx
```

Rebuilding requires Python with pandas and an Excel reader. Change the cache name in `service-worker.js` when publishing new data so installed offline copies download the replacement dataset. GitHub Pages serves `index.html` directly.
