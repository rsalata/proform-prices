"""Build offline lookup data from the existing catalog and retail price sources.

Usage: python3 scripts/build-products.py --products products.csv \
    --jegs reconciled.xlsx --jegs-history jegs-history.xlsx \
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
    for flag in ("products", "jegs", "jegs-history", "wd", "disco", "baseline"):
        parser.add_argument(f"--{flag}", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path("products.js"))
    args = parser.parse_args()

    pim = pd.read_csv(args.products, dtype=str, keep_default_na=False, encoding="utf-8-sig")
    jegs = pd.read_excel(args.jegs, sheet_name="2027 matched", dtype=str).fillna("")
    jegs_history = pd.read_excel(args.jegs_history, sheet_name="Jegs-2026", dtype=str).fillna("")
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
    jegs_by_part = {}
    for _, row in jegs.iterrows():
        part = key(row["Part Number"])
        if not part:
            continue
        if part in jegs_by_part and money(jegs_by_part[part]["Price"]) != money(row["Price"]):
            raise ValueError(f"Conflicting JEGS prices for {part}")
        jegs_by_part[part] = row

    historical_by_part = {}
    for _, row in jegs_history.iterrows():
        part = key(row["Part Number"])
        amount = money(value(row, "Price"))
        if not part or amount is None:
            continue
        if part in historical_by_part and money(historical_by_part[part]["Price"]) != amount:
            raise ValueError(f"Conflicting historical JEGS prices for {part}")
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
    for part in sorted((baseline | set(jegs_by_part)) - discontinued):
        p = pim_by_part.get(part, (None, {}))[1]
        j = jegs_by_part.get(part, {})
        h = historical_by_part.get(part, {})
        name = first(value(p, "Web Part Number Title 1"), value(p, "Product Tile Des 1"), value(j, "name"), value(p, "SHO"), value(p, "DES"), value(h, "Des"))
        description = first(value(p, "PartNumberSEODescription"), value(p, "DES"), value(p, "SHO"), value(j, "name"), value(h, "Des"))
        # The SEO field is usually a short sentence; avoid sending a long paragraph to the result card.
        if len(description) > 240:
            description = first(value(p, "DES"), value(p, "SHO"), value(j, "name"), value(h, "Des"))
        upp_price = upp_by_part.get(part)
        jegs_price = money(value(j, "Price"))
        historical_price = money(value(h, "Price"))
        retail_price = next((price for price in (upp_price, jegs_price, historical_price) if price is not None), None)
        results.append({
            "partNo": part,
            "name": name,
            "description": description,
            "terms": first(value(p, "Part Terminology Name"), value(p, "Part Type")),
            "jegsName": value(j, "name"),
            "retailPrice": retail_price,
            "retailPriceSource": "UPP 2027" if upp_price is not None else "JEGS Nov 2026" if jegs_price is not None else "JEGS 2026 archive" if historical_price is not None else "",
            "jegsUrl": value(j, "link1") if jegs_price is not None else value(h, "URL"),
        })

    args.output.write_text("window.PROFORM_PRODUCTS = " + json.dumps(results, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{len(results)} products; {sum(p['retailPriceSource'] == 'UPP 2027' for p in results)} UPP, {sum(p['retailPriceSource'] == 'JEGS Nov 2026' for p in results)} recent JEGS, {sum(p['retailPriceSource'] == 'JEGS 2026 archive' for p in results)} historical JEGS, {sum(p['retailPrice'] is None for p in results)} without retail")


if __name__ == "__main__":
    main()
