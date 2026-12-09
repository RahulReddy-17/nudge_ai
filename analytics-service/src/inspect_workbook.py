
from pathlib import Path
import pandas as pd
import os

ROOT_DIR = Path(os.path.dirname(os.path.abspath(__file__))).parent.parent
DATA_DIR = ROOT_DIR / "analytics-service/data/raw"
file_path = DATA_DIR / "online_retail_II.xlsx"

if not file_path.exists():
    available_files = list(DATA_DIR.glob("*"))
    raise FileNotFoundError(
        f"Workbook not found: {file_path.resolve()}\n"
        f"Files available: {available_files}"
    )

with pd.ExcelFile(file_path, engine="openpyxl") as workbook:
    print(f"Workbook: {file_path.resolve()}")
    print(f"Sheets: {workbook.sheet_names}")

    for sheet in workbook.sheet_names:
        print(f"\n{'=' * 60}")
        print(f"SHEET: {sheet}")
        print("=" * 60)

        sample = pd.read_excel(
            workbook,
            sheet_name=sheet,
            nrows=5
        )

        print("\nColumns:")
        print(sample.columns.tolist())

        print("\nSample records:")
        print(sample.to_string(index=False))
