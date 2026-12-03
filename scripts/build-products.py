"""Build offline lookup data from the existing catalog and retail price sources.

Usage: python3 scripts/build-products.py --products products.csv \
    --retail-current reconciled.xlsx --retail-history retail-history.xlsx \
    --wd 2027.xlsx --disco discontinued.xlsx \
    --baseline catalog-parts.json
"""
import argparse
import json
import re
from pathlib import Path

import pandas as pd


def key(value):
    return re.sub(r"\s+", "", str(value or "").upper())


def value(row, column):
    return str(row.get(column, "") or "").strip()


def money(raw):
    try:
        return round(float(str(raw).replace("$", "").replace(",", "")), 2)
    except (ValueError, TypeError):
        return None


def first(*choices):
    return next((item.strip() for item in choices if isinstance(item, str) and item.strip()), "")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for flag in ("products", "retail-current", "retail-history", "wd", "disco", "baseline"):
        parser.add_argument(f"--{flag}", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path("products.js"))
    args = parser.parse_args()

    pim = pd.read_csv(args.products, dtype=str, keep_default_na=False, encoding="utf-8-sig")
    current_retail = pd.read_excel(args.retail_current, sheet_name="2027 matched", dtype=str).fillna("")
    historical_retail = pd.read_excel(args.retail_history, sheet_name=1, dtype=str).fillna("")
    if not {"Part Number", "Price", "Des"}.issubset(historical_retail.columns):
        raise ValueError("Expected the historical retail price data on the second worksheet")
    wd = pd.read_excel(args.wd, skiprows=2, dtype=str).fillna("")
    disco_sheets = pd.read_excel(args.disco, sheet_name=None, dtype=str)
    discontinued = set()
    for sheet_name in ("Disco'd-numbers", "Page", "Ford"):
        discontinued.update(disco_sheets[sheet_name].iloc[:, 0].dropna().map(key))

    pim_by_part = {}
    for _, row in pim.iterrows():
        part = key(row["Part Number"])
        score = sum(bool(value(row, col)) for col in ("DES", "PartNumberSEODescription", "Web Part Number Title 1", "Product Tile Des 1"))
        if part and (part not in pim_by_part or score > pim_by_part[part][0]):
            pim_by_part[part] = (score, row)

    baseline = set(json.loads(args.baseline.read_text(encoding="utf-8")))
    current_by_part = {}
    for _, row in current_retail.iterrows():
        part = key(row["Part Number"])
        if not part:
            continue
        if part in current_by_part and money(current_by_part[part]["Price"]) != money(row["Price"]):
            raise ValueError(f"Conflicting retail prices for {part}")
        current_by_part[part] = row

    historical_by_part = {}
    for _, row in historical_retail.iterrows():
        part = key(row["Part Number"])
        amount = money(value(row, "Price"))
        if not part or amount is None:
            continue
        if part in historical_by_part and money(historical_by_part[part]["Price"]) != amount:
            raise ValueError(f"Conflicting historical retail prices for {part}")
        historical_by_part[part] = row

    upp_by_part = {}
    for _, row in wd.iterrows():
        part = key(row["Part #"])
        amount = money(value(row, "2027 UPP/MRP"))
        if not part or amount is None:
            continue
        if part in upp_by_part and upp_by_part[part] != amount:
            raise ValueError(f"Conflicting UPP retail prices for {part}")
        upp_by_part[part] = amount

    results = []
    for part in sorted((baseline | set(current_by_part)) - discontinued):
        p = pim_by_part.get(part, (None, {}))[1]
        j = current_by_part.get(part, {})
        h = historical_by_part.get(part, {})
        name = first(value(p, "Web Part Number Title 1"), value(p, "Product Tile Des 1"), value(j, "name"), value(p, "SHO"), value(p, "DES"), value(h, "Des"))
        description = first(value(p, "PartNumberSEODescription"), value(p, "DES"), value(p, "SHO"), value(j, "name"), value(h, "Des"))
        # The SEO field is usually a short sentence; avoid sending a long paragraph to the result card.
        if len(description) > 240:
            description = first(value(p, "DES"), value(p, "SHO"), value(j, "name"), value(h, "Des"))
        upp_price = upp_by_part.get(part)
        current_price = money(value(j, "Price"))
        historical_price = money(value(h, "Price"))
        retail_price = next((price for price in (upp_price, current_price, historical_price) if price is not None), None)
        results.append({
            "partNo": part,
            "name": name,
            "description": description,
            "terms": first(value(p, "Part Terminology Name"), value(p, "Part Type")),
            "retailerName": value(j, "name"),
            "retailPrice": retail_price,
            "retailPriceSource": "UPP 2027" if upp_price is not None else "Retail Nov 2026" if current_price is not None else "Retail 2026 archive" if historical_price is not None else "",
        })

    args.output.write_text("window.PROFORM_PRODUCTS = " + json.dumps(results, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{len(results)} products; {sum(p['retailPriceSource'] == 'UPP 2027' for p in results)} UPP, {sum(p['retailPriceSource'] == 'Retail Nov 2026' for p in results)} recent retail, {sum(p['retailPriceSource'] == 'Retail 2026 archive' for p in results)} historical retail, {sum(p['retailPrice'] is None for p in results)} without retail")


if __name__ == "__main__":
    main()
