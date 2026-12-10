
from pathlib import Path
import json

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "data" / "raw"
REPORT_DIR = ROOT / "data" / "reports"
FILE_PATH = RAW_DIR / "online_retail_II.xlsx"
# file path : analytics-service\data\raw\online_retail_II.xlsx

REPORT_DIR.mkdir(parents=True, exist_ok=True)

if not FILE_PATH.exists():
    raise FileNotFoundError(f"Dataset not found: {FILE_PATH}")

frames = []

# Read both sheets, preserving identifiers as text.
with pd.ExcelFile(FILE_PATH, engine="openpyxl") as workbook:
    for sheet in workbook.sheet_names:
        df = pd.read_excel(
            workbook,
            sheet_name=sheet,
            dtype={
                "Invoice": "string",
                "StockCode": "string",
                "Customer ID": "string",
            },
        )
        df["source_sheet"] = sheet
        frames.append(df)

data = pd.concat(frames, ignore_index=True)

# Normalize column names for easier SQL and Python use.
data.columns = [
    col.strip().lower().replace(" ", "_")
    for col in data.columns
]

data["invoicedate"] = pd.to_datetime(
    data["invoicedate"], errors="coerce"
)
data["quantity"] = pd.to_numeric(
    data["quantity"], errors="coerce"
)
data["price"] = pd.to_numeric(
    data["price"], errors="coerce"
)

# Diagnostic flags; do not remove rows.
data["is_cancelled_invoice"] = (
    data["invoice"].str.startswith("C", na=False)
)
data["line_amount"] = data["quantity"] * data["price"]

summary = {
    "source_file": str(FILE_PATH),
    "total_rows": int(len(data)),
    "sheet_counts": {
        str(k): int(v)
        for k, v in data["source_sheet"].value_counts().items()
    },
    "columns": list(data.columns),
    "duplicate_full_rows": int(
        data.duplicated(
            subset=[
                c for c in data.columns
                if c not in [
                    "source_sheet",
                    "is_cancelled_invoice",
                    "line_amount",
                ]
            ]
        ).sum()
    ),
    "cancelled_invoice_rows": int(
        data["is_cancelled_invoice"].sum()
    ),
    "negative_quantity_rows": int(
        data["quantity"].lt(0).sum()
    ),
    "zero_quantity_rows": int(
        data["quantity"].eq(0).sum()
    ),
    "negative_price_rows": int(
        data["price"].lt(0).sum()
    ),
    "zero_price_rows": int(
        data["price"].eq(0).sum()
    ),
    "missing_customer_id_rows": int(
        data["customer_id"].isna().sum()
    ),
    "missing_description_rows": int(
        data["description"].isna().sum()
    ),
    "missing_invoice_rows": int(
        data["invoice"].isna().sum()
    ),
    "missing_invoice_date_rows": int(
        data["invoicedate"].isna().sum()
    ),
    "distinct_invoice_ids": int(
        data["invoice"].nunique()
    ),
    "distinct_stock_codes": int(
        data["stockcode"].nunique()
    ),
    "distinct_customers": int(
        data["customer_id"].nunique()
    ),
    "date_min": (
        str(data["invoicedate"].min())
        if data["invoicedate"].notna().any()
        else None
    ),
    "date_max": (
        str(data["invoicedate"].max())
        if data["invoicedate"].notna().any()
        else None
    ),
    "raw_line_amount_sum": round(
        float(data["line_amount"].sum()), 2
    ),
}

missing = (
    data.isna()
    .sum()
    .rename("missing_count")
    .to_frame()
)
missing["missing_percent"] = (
    missing["missing_count"] / len(data) * 100
).round(2)

missing.to_csv(REPORT_DIR / "missing_values.csv")

with open(
    REPORT_DIR / "data_quality_summary.json",
    "w",
    encoding="utf-8",
) as f:
    json.dump(summary, f, indent=2, ensure_ascii=False)

print("\n=== DATA QUALITY SUMMARY ===")
print(json.dumps(summary, indent=2, ensure_ascii=False))

print("\n=== MISSING VALUES ===")
print(missing.to_string())

print(f"\nReports saved to: {REPORT_DIR}")
