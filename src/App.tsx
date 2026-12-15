import { TopBar } from './components/TopBar';
import { KpiCards } from './components/KpiCards';

function App() {
  return (
    <div className="min-h-screen w-full bg-slate-950 text-left text-slate-100">
      <TopBar
        currentMonth={1}
        totalMonths={24}
        dateLabel="Jan 2022"
        newsHeadline={[
          'MACRO BRIEF: U.S. CPI inflation climbs to 7.5% YoY as supply chain bottlenecks push wholesale input costs higher.',
          'FED WATCH: Bank Prime Loan Rate holds steady ahead of anticipated rate hikes — credit costs expected to tighten.',
          'RETAIL OUTLOOK: Consumer price sensitivity rises amid elevated inflation; inventory lead times remain stretched at 30 days.',
        ]}
        scenarioName="U.S. Inflation Surge (2022–2023)"
        />
      <KpiCards
        cash={48500}
        cashRunwayMonths={6.4}
        cashChangePct={4.2}
        inventory={1240}
        inventoryInTransit={350}
        inventoryChange={120}
        totalDebt={25000}
        debtChange={-1500}
        reputation={78}
        reputationChange={2}
      />
    </div>
  );
}

export default App;
