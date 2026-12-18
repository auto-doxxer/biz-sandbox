"""Builds src/data/scenarios.json and src/data/fred_combined.csv from the raw FRED CSVs.
Run from the repo root:  python docs/build_scenarios.py
Raw files in src/data/raw/ are official FRED downloads and are never modified."""
import csv, json, os
RAW = "src/data/raw"
def load(sid):
    with open(os.path.join(RAW, sid + ".csv")) as f:
        return {r["observation_date"][:7]: float(r[sid]) for r in csv.DictReader(f)}
s = {k: load(k) for k in ["CPIAUCSL","MPRIME","PCOFFOTMUSDM","CUSR0000SEFV","CUSR0000SEFJ","UNRATE","UMCSENT","A191RL1Q225SBEA","NDR12MCD"]}
def shift(m, k):
    y, mo = map(int, m.split("-")); i = y*12 + mo-1 + k
    return f"{i//12}-{i%12+1:02d}"
def pct(a, b, d=2): return round((a/b - 1)*100, d)
def quarter_start(m):
    y, mo = map(int, m.split("-")); return f"{y}-{(mo-1)//3*3+1:02d}"
MONTHS = [shift("2021-07", i) for i in range(24)]
NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
rows = []
for i, m in enumerate(MONTHS, 1):
    p = shift(m, -1); y = shift(m, -12)
    rows.append({
        "month": i, "date": m, "dateLabel": f"{NAMES[int(m[5:])-1]} {m[:4]}",
        "cpiIndex": s["CPIAUCSL"][m],
        "inflationMoM": pct(s["CPIAUCSL"][m], s["CPIAUCSL"][p]),
        "inflationYoY": pct(s["CPIAUCSL"][m], s["CPIAUCSL"][y], 1),
        "primeRate": s["MPRIME"][m],
        "arabicaCentsPerLb": round(s["PCOFFOTMUSDM"][m], 2),
        "arabicaChangeMoM": pct(s["PCOFFOTMUSDM"][m], s["PCOFFOTMUSDM"][p], 1),
        "foodAwayFromHomeCpiMoM": pct(s["CUSR0000SEFV"][m], s["CUSR0000SEFV"][p]),
        "dairyCpiMoM": pct(s["CUSR0000SEFJ"][m], s["CUSR0000SEFJ"][p]),
        "unemploymentRate": s["UNRATE"][m],
        "consumerSentiment": s["UMCSENT"][m],
        "realGdpGrowthQoQAnnualized": s["A191RL1Q225SBEA"][quarter_start(m)],
        "cdRate12mNational": round(s["NDR12MCD"][m], 2),
        "headline": "", "advisors": [], "explanation": "",
    })
out = {
    "scenarioId": "us_2021_2023",
    "label": "US Cycle: Cheap Money to Credit Crunch (Jul 2021 - Jun 2023)",
    "note": "Macro fields are real FRED data (latest vintage) or computed from it. headline/advisors/explanation are game content.",
    "sources": {
        "CPIAUCSL": "CPI for All Urban Consumers, seasonally adjusted (BLS via FRED)",
        "MPRIME": "Bank Prime Loan Rate, monthly (Federal Reserve via FRED)",
        "PCOFFOTMUSDM": "Global price of Coffee, Other Mild Arabica, US cents per pound (IMF via FRED)",
        "CUSR0000SEFV": "CPI: Food Away from Home, seasonally adjusted (BLS via FRED)",
        "CUSR0000SEFJ": "CPI: Dairy and Related Products, seasonally adjusted (BLS via FRED)",
        "UNRATE": "Unemployment Rate (BLS via FRED)",
        "UMCSENT": "University of Michigan Consumer Sentiment (via FRED)",
        "A191RL1Q225SBEA": "Real GDP growth, % change from preceding quarter, annualized (BEA via FRED)",
        "NDR12MCD": "National Rate on 12-Month CDs (FDIC via FRED)",
    },
    "computedFields": {
        "inflationMoM": "CPIAUCSL month-over-month % change",
        "inflationYoY": "CPIAUCSL year-over-year % change",
        "arabicaChangeMoM": "PCOFFOTMUSDM month-over-month % change",
        "foodAwayFromHomeCpiMoM": "CUSR0000SEFV month-over-month % change",
        "dairyCpiMoM": "CUSR0000SEFJ month-over-month % change",
        "realGdpGrowthQoQAnnualized": "value of the quarter the month belongs to",
    },
    "months": rows,
}
with open("src/data/scenarios.json", "w") as f: json.dump(out, f, indent=2)
keys = [k for k in rows[0] if k not in ("headline","advisors","explanation")]
with open("src/data/fred_combined.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=keys); w.writeheader()
    for r in rows: w.writerow({k: r[k] for k in keys})
print("Built", len(rows), "months")
