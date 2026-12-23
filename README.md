# ☕ Rewinomics: Brew 2022

**24 months. Real data. One coffee shop. Can you survive inflation?**

Rewinomics drops you into July 2021. Your parents just handed you their small neighborhood coffee shop in the US — right before the biggest inflation shock in 40 years. Every month you make real business decisions on pricing, inventory, wages, loans, and cash reserves while the economy unfolds exactly as it did from July 2021 to June 2023.

You don't get to see the future. You only get hindsight… and a second chance to rewind the clock.

> 🎮 **Play the demo:** https://rewinomic.pages.dev/
> 🎥 **Demo video:** https://youtu.be/I_N62auTS1A

---

## Why we built this

Most people learn about inflation, interest rates, and real returns from textbooks — as static definitions. Small business owners learned them in 2021–2023 the hard way.

Rewinomics turns real macroeconomic history into decisions you feel:
- Why raising prices 5% when inflation is 8% is actually a **real price cut**
- Why a "cheap" variable-rate loan turns painful once the Fed starts hiking
- Why cash sitting in a 0.1% checking account quietly loses purchasing power
- Why the loudest advice at the counter isn't always the smartest advice

## Features

- **24 monthly turns (Jul 2021 – Jun 2023)** powered by 9 official FRED macroeconomic time series
- **Story Mode (Learner):** Visual-novel 24-month café experience with animated characters — Maya (head barista), Hale (retired economics professor), Jake (bold regular), plus customers and Mom & Dad phone check-ins
- **Expert Sandbox Mode (Full Owner Simulation):** No choice cards—run the actual café via diegetic tools: editable **Chalkboard Menu** (8 seasonal products with elasticity & basket effects), **Cash Drawer** (raw invoices, fixed bills & recipes), **Supplier Phone** (3 suppliers per category with spoilage & contracts), **AI Supplier Negotiation** (free-text haggling powered by **Gemini 2.5 Flash** via Cloudflare Pages Functions with deterministic engine discount/surcharge rules & offline fallback), **Management Ledger** (staff morale, wages, hours, overtime, marketing, variable Prime + 2.75% loans & CD deposits), reactive characters who leave when mistreated, and a **3-Line Post-Mortem** (*You vs. Typical Market Cafe vs. Best Possible*)
- **Interactive Café TV & live glossary** — monthly news briefings dock onto the wall TV; click highlighted economic terms to ask Hale for an in-character explanation on the spot
- **Economic traps & Napkin Math** — real-world dilemmas covering nominal vs. real pricing, sunk costs, price elasticity, break-even math, variable-rate risk, and deposit yields, plus Hale's pop quizzes that permanently discount his consultation fee
- **Multiple endings & Post-Mortem** — 7 endings ranked `S` to `F`, complete with an inflation-adjusted net worth target, shop valuation, and month-by-month hindsight review
- **Time Loop replayability** — rewind to July 2021 with your past-run memories unlocked and a ghost cash-curve overlay to beat your previous run
- **Procedural audio + dynamic BGM** — custom Web Audio API Undertale-style character voice blips, café ambience, UI sound effects, and automatic calm/tense background music crossfades
- **Responsive Desktop & Mobile Landscape UI** — viewport-fitted layout with zero page scrollbars and automatic mobile landscape guidance

## Real data (FRED, Federal Reserve Bank of St. Louis)

| Series | What it drives in the game |
|---|---|
| `CPIAUCSL` | Inflation, fixed cost drift, real net worth target |
| `MPRIME` | Prime lending rate & credit line interest |
| `PCOFFOTMUSDM` | Arabica coffee bean commodity cost |
| `CUSR0000SEFV` | Food-away-from-home market pricing reference |
| `CUSR0000SEFJ` | Dairy (milk) input cost |
| `UNRATE` | Labor market tightness & wage pressure |
| `UMCSENT` | Consumer sentiment & foot traffic demand |
| `A191RL1Q225SBEA` | Real GDP growth & macro demand shifts |
| `NDR12MCD` | 12-month CD benchmark return on cash |

Raw FRED CSVs live in `src/data/raw/`, and the compiled scenario dataset (`src/data/scenarios.json`) is generated with `python docs/build_scenarios.py`.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:5173

### Build & verify

```bash
# Type-check and build production bundle (outputs to dist/ for Cloudflare Pages)
npm run build

# Run automated accounting & formula verification suites
node scripts/verifyMath.ts
node scripts/verifyExpertMath.ts

# Run linter
npm run lint
```

## Tech stack

React 19 · Vite 8 · TypeScript · Tailwind CSS v4 · Recharts · Web Audio API · Cloudflare Pages & Functions · Google Gemini API (Supplier Negotiation)

## Team

- **Kendrick** — Business, data & story
- **Jason** — Simulation engine & game integration
- **Tristan** — UI & frontend

## Credits

- **Economic data:** Federal Reserve Economic Data (FRED), Federal Reserve Bank of St. Louis
- **Background music** (sourced from [Pixabay Music](https://pixabay.com/music/), [Pixabay Content License](https://pixabay.com/service/license-summary/)):
  - Calm café BGM (`bgm-calm.mp3`): *"Cafe - Coffee Shop Music"* by **andriih**
  - Tense event BGM (`bgm-tense.mp3`): *"Investigation Piano"* by **leberch**
- **Voice blips, café ambience & UI SFX:** Procedurally synthesized in-browser via the Web Audio API

## AI Assistance & Pre-Existing Work Disclosure

- **AI assistance:** AI coding assistants were used during the hackathon to accelerate React/TypeScript UI implementation, procedural Web Audio API sound synthesis, responsive layout iteration, and automated test scaffolding. All game concepts, economic modeling logic, story writing, balancing decisions, playtesting, and final integration were directed and verified by the team.
- **Pre-existing data & third-party assets:** Historical U.S. macroeconomic data from FRED (Jul 2021 – Jun 2023), the two royalty-free Pixabay Music tracks credited above, and standard open-source libraries (React, Vite, TypeScript, Tailwind CSS, Recharts, Lucide React). No pre-existing game codebase was reused.

---

*Rewinomics is a series concept: Brew 2022 is the first title. Future modes & titles expand into Expert sandbox controls, trading, investing, and central banking.*
