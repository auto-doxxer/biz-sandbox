import type { EndingRank, MacroMonth } from '../../types/game.ts';

export type ProductId =
  | 'latte'
  | 'drip'
  | 'coldBrew'
  | 'tea'
  | 'muffin'
  | 'croissant'
  | 'sandwich'
  | 'baggedBeans';

export type ProductCategory = 'drink' | 'food' | 'retail';

export type SupplyCategory = 'beans' | 'milk' | 'pastry';

export type SupplierType = 'family' | 'wholesaler' | 'importer';

export type NegotiationTactic =
  | 'volume'
  | 'long_contract'
  | 'upfront'
  | 'threat_switch'
  | 'relationship'
  | 'flattery'
  | 'lowball'
  | 'rude_insult'
  | 'off_topic_nonsense'
  | 'other';

export type SupplierMood = 'pleased' | 'neutral' | 'annoyed' | 'furious';

export interface ProductSpec {
  id: ProductId;
  name: string;
  category: ProductCategory;
  startPrice: number;
  startUnitCost: number;
  elasticity: number;
  baseUnitsPerMonth: number;
  /** Recipe quantities per unit sold. */
  beansLbs: number;
  milkGal: number;
  pastryUnits: number;
  /** Fixed packaging/consumable cost per unit (cup, tea leaf, bean bag). */
  packagingCost: number;
  /** Additional per-drink supplies cost ($0.35 for lid, sleeve, sugar/syrup, napkin, water filter). */
  otherSuppliesCost: number;
  /** Ready-made wholesale base price (for pastries/sandwiches). */
  pastryBaseWholesale: number;
  seasonNote: string;
}

export interface SupplierSpec {
  id: SupplierType;
  category: SupplyCategory;
  name: string;
  contactName: string;
  typeLabel: string;
  priceFactor: number;
  lateChance: number;
  qualityBonus: number;
  traitsSummary: string;
  tacticWeights: Record<NegotiationTactic, number>;
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'head_barista' | 'barista';
  morale: number;
  lowMoraleMonths: number;
  isMaya: boolean;
}

export interface ProductLever {
  active: boolean;
  price: number;
}

export interface SupplyOrderLever {
  supplier: SupplierType;
  orderQty: number;
  /** Optional 6-month bean price lock contract (beans category only). */
  startBeanLock?: boolean;
}

export interface ExpertLevers {
  products: Record<ProductId, ProductLever>;
  supplies: Record<SupplyCategory, SupplyOrderLever>;
  hourlyWage: number;
  /** Number of new staff applications to submit this month (0..3). */
  hireCount: number;
  /** Number of non-Maya staff to lay off this month (0..3). */
  fireCount: number;
  /** Daily shop opening hours (6..14). */
  openingHoursPerDay: number;
  allowOvertime: boolean;
  autoEmergencyRestock: boolean;
  marketingBudget: number;
  /** Positive = borrow on variable credit line; Negative = repay debt. */
  loanDelta: number;
  /** Positive = move cash into 12m CD deposit; Negative = withdraw from deposits. */
  depositDelta: number;
  /** Forced special offer decisions (M9 catering, M24 equipment lease). */
  acceptCateringOffer?: boolean;
  acceptEquipmentLease?: boolean;
  /** SVB bank run protection action in M21 (shift deposits to Treasury/insured bank). */
  protectDepositsM21?: boolean;
}

export interface BeanContractState {
  active: boolean;
  lockedPricePerLb: number;
  monthsRemaining: number;
  prepaidAssetValue: number;
  monthlyIncludedLbs: number;
}

export interface CateringContractState {
  active: boolean;
  monthsRemaining: number;
  lockedLattePrice: number;
  lockedPastryPrice: number;
  monthlyLattes: number;
  monthlyPastries: number;
}

export interface NegotiationDeal {
  supplier: SupplierType;
  /** Positive = earned discount (up to +0.15); Negative = angry surcharge (down to -0.15 = +15% price!). */
  discountPct: number;
  attemptsThisMonth: number;
  lockedOutThisMonth: boolean;
  mood?: SupplierMood;
  lastReply?: string;
}

export interface NegotiationResult {
  tactics: NegotiationTactic[];
  strength: number; // 0..1
  reply: string;
  /** Net change to discountPct this turn (negative = price hike surcharge!). */
  discountAwardedPct: number;
  lockedOut: boolean;
  mood: SupplierMood;
  source: 'gemini' | 'offline';
}

export interface ProductMonthResult {
  id: ProductId;
  name: string;
  active: boolean;
  price: number;
  marketPrice: number;
  demand: number;
  sold: number;
  unmet: number;
  revenue: number;
}

export interface MonthlyInvoiceSummary {
  month: number;
  dateLabel: string;
  beanPricePerLb: number;
  milkPricePerGal: number;
  pastryPriceIndex: number;
  beansBill: number;
  milkBill: number;
  pastryBill: number;
  emergencyRestockBill: number;
  wagesBill: number;
  overtimeBill: number;
  hiringBill: number;
  rentBill: number;
  utilitiesBill: number;
  insuranceBill: number;
  cardFeesBill: number;
  marketingBill: number;
  interestBill: number;
  depositInterestEarned: number;
  wasteValue: number;
  lateDeliveries: SupplyCategory[];
}

export interface MonthlyReport {
  month: number;
  dateLabel: string;
  products: ProductMonthResult[];
  totalRevenue: number;
  totalUnitsSold: number;
  totalUnmetUnits: number;
  stockoutItems: string[];
  invoices: MonthlyInvoiceSummary;
  totalExpenses: number;
  netProfit: number;
  causes: string[];
  endingCash: number;
  endingDeposits: number;
  endingDebt: number;
  endingNetWorth: number;
  rating: number;
  avgMorale: number;
  trust: number;
  staffCount: number;
  staffQuitNames: string[];
  hiredCount: number;
  overtimeHours: number;
  understaffed: boolean;
  trafficDeltaPct: number;
  mayaQuitThisMonth: boolean;
  haleLeftThisMonth: boolean;
  haleReturnedThisMonth: boolean;
  jakeLeftThisMonth: boolean;
  jakeReturnedThisMonth: boolean;
  svbLoss: number;
}

export interface ReactiveDialogueLine {
  speaker: 'maya' | 'hale' | 'jake' | 'lily' | 'boss';
  role: string;
  text: string;
  tag: 'forced' | 'consequence' | 'warning' | 'flavor' | 'paid';
}

export interface ExpertGameState {
  month: number; // 1..24
  runNumber: number;
  cash: number;
  deposits: number;
  debt: number;
  creditLimit: number;
  /** Future off-balance-sheet obligations (e.g., M24 deferred equipment lease). */
  futureCommitments: number;
  /** Beans tracked in 3 monthly age buckets [fresh, 1-mo-old, 2-mo-old] in lbs. */
  beanBucketsLbs: [number, number, number];
  /** Milk on hand in gallons (50% of leftover spoils monthly). */
  milkGal: number;
  /** Ready-made pastry units on hand (100% of leftover spoils monthly). */
  pastryUnits: number;
  /** Active product pricing & on/off menu state. */
  products: Record<ProductId, ProductLever>;
  /** Selected suppliers per category. */
  selectedSuppliers: Record<SupplyCategory, SupplierType>;
  /** Active hourly wage ($/h). */
  hourlyWage: number;
  /** Market prevailing wage ($/h). */
  marketWage: number;
  /** Current opening hours/day. */
  openingHoursPerDay: number;
  allowOvertime: boolean;
  autoEmergencyRestock: boolean;
  /** Staff roster including Maya. */
  staff: StaffMember[];
  /** Pending hires arriving next month. */
  pendingHires: number;
  mayaStatus: 'working' | 'quit';
  /** Rating on 1.0 - 5.0 scale. */
  rating: number;
  /** Parents Trust 0 - 100. */
  trust: number;
  /** Customer visits state for Hale & Jake. */
  haleVisiting: boolean;
  haleReturnStreak: number;
  jakeVisiting: boolean;
  /** Tracking streaks for reactive dialogue triggers. */
  priceUnchangedMonths: number;
  zeroMarketingMonths: number;
  lastMarketingSpend: number;
  lastRaiseMonth: number | null;
  lastSpokenLineIds: Record<string, string>;
  /** Active contracts. */
  beanContract: BeanContractState;
  cateringContract: CateringContractState;
  /** Current month negotiation discounts per category. */
  negotiations: Record<SupplyCategory, NegotiationDeal>;
  /** Monthly reports history. */
  history: MonthlyReport[];
  /** Ending state. */
  isGameOver: boolean;
  failReason: 'none' | 'bankrupt' | 'parents_takeover';
}

export interface ExpertEndingSummary {
  status: 'survived' | 'bankrupt' | 'parents_takeover';
  rank: EndingRank;
  title: string;
  subtitle: string;
  epilogue: string;
  mayaLine: string;
  valuation: number;
  finalNetWorth: number;
  realNetWorthTarget: number;
  beatInflation: boolean;
  marketFinalNetWorth: number;
  bestPossibleFinalNetWorth: number;
  diffVsMarket: number;
  haleClosing: string;
}

export interface ExpertMacroIndexTable {
  months: MacroMonth[];
  fafhIndex: number[];
  dairyIndex: number[];
  cpiRatio: number[];
}
