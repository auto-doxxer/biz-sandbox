# ☕ Rewinomics: Brew 2022

**24 months. Real data. One coffee shop. Can you survive inflation?**

Rewinomics drops you into July 2021. Your parents just handed you their small coffee shop in the US — right before the biggest inflation shock in 40 years. Every month you make decisions on prices, wages, stock, loans and savings, while the economy moves exactly as it did in real life.

You don't get to see the future. You only get hindsight… after it's too late.

> 🎮 **Play the demo:** _[add Vercel link here]_
> 🎥 **Video:** _[add video link here]_

---

## Why we built this

Most people learn about inflation, interest rates and real returns from textbooks — as definitions. Small business owners learned them in 2021–2023 the hard way.

Rewinomics turns real macroeconomic history into decisions you feel:
- Why raising prices 5% when inflation is 8% is actually a **price cut**
- Why a "cheap" variable-rate loan becomes expensive when the Fed hikes
- Why cash sitting in a 0.1% account quietly loses value
- Why the loudest advice isn't always the right advice

## Features

- **24 monthly turns** (Jul 2021 – Jun 2023) driven by real FRED data
- **Story mode** with characters: Maya (barista), Hale (the careful advisor) and Jake (the confident one — not always right)
- **Economic traps** built from real concepts: nominal vs. real, sunk cost, elasticity, break-even, rate risk
- **Napkin math** moments that teach the calculation, not just the answer
- **Multiple endings** with a shop valuation and an inflation-adjusted net worth target
- **Post-mortem** showing what really happened each month — and what you could have done

## Real data (FRED, Federal Reserve Bank of St. Louis)

| Series | What it drives in the game |
|---|---|
| CPIAUCSL | Inflation, real net worth target |
| MPRIME | Loan interest rate |
| PCOFFOTMUSDM | Arabica coffee bean cost |
| CUSR0000SEFV | Food-away-from-home prices |
| CUSR0000SEFJ | Dairy (milk) cost |
| UNRATE | Hiring and wage pressure |
| UMCSENT | Customer demand |
| A191RL1Q225SBEA | Real GDP growth |
| NDR12MCD | Deposit / CD rates |

Raw CSVs are in `src/data/raw/`, and the game scenario file is built with `python docs/build_scenarios.py`.

## Run locally

```bash
npm install
npm run dev
```
Then open http://localhost:5173

## Tech stack

React · Vite · TypeScript · Tailwind CSS · Recharts · Web Audio API

## Team

- **Kendrick** — Business, data & story
- **[Name]** — Simulation engine
- **Tristan** — UI & frontend

## Credits

- Economic data: Federal Reserve Economic Data (FRED), Federal Reserve Bank of St. Louis
- Music: _[add track title, artist, source and license]_
- Character voice blips & UI sound effects: generated with the Web Audio API

---

*Rewinomics is a series concept: Brew 2022 is the first title. Future titles may cover trading, investing and central banking.*
