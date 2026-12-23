import type {
  ProductId,
  ProductSpec,
  SupplierSpec,
  SupplierType,
  SupplyCategory,
} from './types.ts';

/**
 * Single tunable configuration file for Rewinomics Expert Mode (Part B spec).
 * All economic defaults, recipes, supplier traits, and thresholds live here.
 */
export const EXPERT_CONFIG = {
  totalMonths: 24,
  startingCash: 25_000,
  startingDeposits: 0,
  startingDebt: 0,
  baseCreditLimit: 35_000,
  startingRating: 4.0,
  startingTrust: 70,
  startingMorale: 70,
  startingWage: 15.0,
  startingOpeningHours: 10,
  /** Starting inventory (~2 weeks of beans, ~1.5 weeks of milk, 0 leftover pastries). */
  startingBeansLbs: 110,
  startingMilkGal: 55,
  startingPastryUnits: 0,

  // Fixed monthly costs (B5)
  baseRent: 4_500,
  baseUtilities: 900,
  insurancePerMonth: 250,
  cardFeeRate: 0.025,

  // Variable wholesale baselines (B5)
  beanBaseRoastUsd: 5.5,
  beanArabicaMultiplier: 1.25,
  milkBaseUsdPerGal: 3.8,
  drinkOtherSuppliesCost: 0.35,
  emergencyRestockPremium: 1.2,
  lateDeliveryCutFactor: 0.6, // 40% cut -> 60% arrives

  // Bean 6-month lock contract (B5)
  beanContractMonths: 6,
  beanContractPrepayMonths: 2,
  beanContractMonthlyLbs: 140,

  // Financing (B2)
  loanSpreadOverPrime: 2.75,

  // Marketing (B4)
  marketingMaxLift: 0.12,
  marketingScaleUsd: 1_500,
  marketingCarryover: 0.5,

  // Staffing & Capacity (B7)
  hoursPerFullTimeStaff: 160,
  transactionsPerFullTimeStaff: 1_300,
  minStaffOnShift: 2,
  overtimeMultiplier: 1.5,
  hiringCostPerApplicant: 300,
  tightLaborUnempThreshold: 4.5,
  tightLaborFillChance: 0.5,

  // Characters & Failure Thresholds (B7 & B10)
  mayaQuitMoraleThreshold: 25,
  mayaQuitConsecutiveMonths: 2,
  haleLeavePriceRatio: 1.2,
  haleReturnPriceRatio: 1.15,
  jakeLeaveRating: 3.5,
  jakeLeavePriceRatio: 1.35,
  jakeReturnRating: 3.8,

  // Special forced offers (Script p.6)
  cateringMonth: 9, // Mar 2022
  cateringDurationMonths: 6,
  cateringMonthlyLattes: 320,
  cateringMonthlyPastries: 220,
  cateringLockedLattePrice: 4.4,
  cateringLockedPastryPrice: 3.3,
  equipmentLeaseMonth: 24, // Jun 2023
  equipmentLeaseUpfrontCash: 2_000,
  equipmentLeaseFutureCommitment: 8_500,
  svbMonth: 21, // Mar 2023
  svbInsuredDepositLimit: 15_000,
  svbUninsuredHaircutPct: 0.18,

  // Valuation & Ranks (B10)
  valuationProfitMultiple: 2.5,
  realNetWorthTarget: 28_083,
  haleDeepTipCost: 50,
} as const;

export const PRODUCT_ORDER: ProductId[] = [
  'latte',
  'drip',
  'coldBrew',
  'tea',
  'muffin',
  'croissant',
  'sandwich',
  'baggedBeans',
];

export const PRODUCT_CATALOG: Record<ProductId, ProductSpec> = {
  latte: {
    id: 'latte',
    name: 'House Latte',
    category: 'drink',
    startPrice: 5.0,
    startUnitCost: 1.15,
    elasticity: -0.5,
    baseUnitsPerMonth: 1_600,
    beansLbs: 0.04,
    milkGal: 0.07,
    pastryUnits: 0,
    packagingCost: 0.15,
    otherSuppliesCost: 0.35,
    pastryBaseWholesale: 0,
    seasonNote: 'Winter +10%',
  },
  drip: {
    id: 'drip',
    name: 'Drip Coffee',
    category: 'drink',
    startPrice: 3.25,
    startUnitCost: 0.45,
    elasticity: -0.4,
    baseUnitsPerMonth: 1_400,
    beansLbs: 0.03,
    milkGal: 0,
    pastryUnits: 0,
    packagingCost: 0.12,
    otherSuppliesCost: 0.35,
    pastryBaseWholesale: 0,
    seasonNote: 'Winter +10%',
  },
  coldBrew: {
    id: 'coldBrew',
    name: 'Cold Brew',
    category: 'drink',
    startPrice: 4.5,
    startUnitCost: 0.7,
    elasticity: -0.6,
    baseUnitsPerMonth: 900,
    beansLbs: 0.05,
    milkGal: 0,
    pastryUnits: 0,
    packagingCost: 0.15,
    otherSuppliesCost: 0.35,
    pastryBaseWholesale: 0,
    seasonNote: 'Summer +40%, Winter -40%',
  },
  tea: {
    id: 'tea',
    name: 'Artisan Tea',
    category: 'drink',
    startPrice: 3.5,
    startUnitCost: 0.4,
    elasticity: -0.7,
    baseUnitsPerMonth: 300,
    beansLbs: 0,
    milkGal: 0,
    pastryUnits: 0,
    packagingCost: 0.4, // $0.25 tea + $0.15 cup
    otherSuppliesCost: 0.35,
    pastryBaseWholesale: 0,
    seasonNote: 'Winter +15%',
  },
  muffin: {
    id: 'muffin',
    name: 'Bakery Muffin',
    category: 'food',
    startPrice: 4.0,
    startUnitCost: 1.3,
    elasticity: -1.2,
    baseUnitsPerMonth: 700,
    beansLbs: 0,
    milkGal: 0,
    pastryUnits: 1,
    packagingCost: 0,
    otherSuppliesCost: 0,
    pastryBaseWholesale: 1.3,
    seasonNote: 'Flat',
  },
  croissant: {
    id: 'croissant',
    name: 'Butter Croissant',
    category: 'food',
    startPrice: 4.25,
    startUnitCost: 1.5,
    elasticity: -1.2,
    baseUnitsPerMonth: 450,
    beansLbs: 0,
    milkGal: 0,
    pastryUnits: 1,
    packagingCost: 0,
    otherSuppliesCost: 0,
    pastryBaseWholesale: 1.5,
    seasonNote: 'Flat',
  },
  sandwich: {
    id: 'sandwich',
    name: 'Breakfast Sandwich',
    category: 'food',
    startPrice: 8.5,
    startUnitCost: 3.4,
    elasticity: -1.0,
    baseUnitsPerMonth: 250,
    beansLbs: 0,
    milkGal: 0,
    pastryUnits: 1,
    packagingCost: 0,
    otherSuppliesCost: 0,
    pastryBaseWholesale: 3.4,
    seasonNote: 'Flat',
  },
  baggedBeans: {
    id: 'baggedBeans',
    name: 'Bagged Beans (1 lb)',
    category: 'retail',
    startPrice: 16.0,
    startUnitCost: 7.5,
    elasticity: -1.5,
    baseUnitsPerMonth: 80,
    beansLbs: 1.1,
    milkGal: 0,
    pastryUnits: 0,
    packagingCost: 0.8,
    otherSuppliesCost: 0,
    pastryBaseWholesale: 0,
    seasonNote: 'Dec +60%',
  },
};

export const SUPPLIERS: Record<SupplyCategory, Record<SupplierType, SupplierSpec>> = {
  beans: {
    family: {
      id: 'family',
      category: 'beans',
      name: "Rosa's Family Roastery",
      contactName: 'Rosa',
      typeLabel: 'Small Family Roaster',
      priceFactor: 1.05,
      lateChance: 0.03,
      qualityBonus: 0.2,
      traitsSummary: 'Warms to relationship & loyalty; dislikes lowballing.',
      tacticWeights: {
        relationship: 0.09,
        flattery: 0.06,
        long_contract: 0.05,
        upfront: 0.04,
        volume: 0.02,
        threat_switch: -0.04,
        lowball: -0.1,
        rude_insult: -0.12,
        off_topic_nonsense: -0.04,
        other: 0.01,
      },
    },
    wholesaler: {
      id: 'wholesaler',
      category: 'beans',
      name: 'Metro Bean Warehouse',
      contactName: 'Derek (Sales)',
      typeLabel: 'Big Wholesaler',
      priceFactor: 0.92,
      lateChance: 0.12,
      qualityBonus: -0.2,
      traitsSummary: 'Responds only to big volume & multi-month contracts.',
      tacticWeights: {
        volume: 0.1,
        long_contract: 0.09,
        upfront: 0.04,
        threat_switch: 0.03,
        relationship: 0,
        flattery: 0,
        lowball: -0.03,
        rude_insult: -0.1,
        off_topic_nonsense: -0.06,
        other: 0,
      },
    },
    importer: {
      id: 'importer',
      category: 'beans',
      name: 'Andes Direct Co-op',
      contactName: 'Mateo',
      typeLabel: 'Direct Importer',
      priceFactor: 1.0,
      lateChance: 0.06,
      qualityBonus: 0,
      traitsSummary: 'Values upfront payment and steady contract terms.',
      tacticWeights: {
        upfront: 0.1,
        long_contract: 0.08,
        volume: 0.04,
        relationship: 0.03,
        flattery: 0.01,
        threat_switch: 0.02,
        lowball: -0.04,
        rude_insult: -0.1,
        off_topic_nonsense: -0.05,
        other: 0.01,
      },
    },
  },
  milk: {
    family: {
      id: 'family',
      category: 'milk',
      name: 'Clover Creek Family Dairy',
      contactName: 'Hannah',
      typeLabel: 'Small Family Dairy',
      priceFactor: 1.05,
      lateChance: 0.03,
      qualityBonus: 0.2,
      traitsSummary: 'Warms to neighborhood loyalty; hates cheap lowballing.',
      tacticWeights: {
        relationship: 0.09,
        flattery: 0.06,
        long_contract: 0.05,
        upfront: 0.04,
        volume: 0.02,
        threat_switch: -0.04,
        lowball: -0.1,
        rude_insult: -0.12,
        off_topic_nonsense: -0.04,
        other: 0.01,
      },
    },
    wholesaler: {
      id: 'wholesaler',
      category: 'milk',
      name: 'Tri-State Dairy Depot',
      contactName: 'Greg',
      typeLabel: 'Big Wholesaler',
      priceFactor: 0.92,
      lateChance: 0.12,
      qualityBonus: -0.2,
      traitsSummary: 'All numbers—wants bulk gallons & long commitments.',
      tacticWeights: {
        volume: 0.1,
        long_contract: 0.09,
        upfront: 0.04,
        threat_switch: 0.03,
        relationship: 0,
        flattery: 0,
        lowball: -0.03,
        rude_insult: -0.1,
        off_topic_nonsense: -0.06,
        other: 0,
      },
    },
    importer: {
      id: 'importer',
      category: 'milk',
      name: 'Heartland Creamery Direct',
      contactName: 'Claire',
      typeLabel: 'Direct Producer',
      priceFactor: 1.0,
      lateChance: 0.06,
      qualityBonus: 0,
      traitsSummary: 'Rewards upfront payment and standing weekly schedules.',
      tacticWeights: {
        upfront: 0.1,
        long_contract: 0.08,
        volume: 0.04,
        relationship: 0.03,
        flattery: 0.01,
        threat_switch: 0.02,
        lowball: -0.04,
        rude_insult: -0.1,
        off_topic_nonsense: -0.05,
        other: 0.01,
      },
    },
  },
  pastry: {
    family: {
      id: 'family',
      category: 'pastry',
      name: "Nona's Corner Bakery",
      contactName: 'Nona',
      typeLabel: 'Small Family Bakery',
      priceFactor: 1.05,
      lateChance: 0.03,
      qualityBonus: 0.2,
      traitsSummary: 'Loves personal warmth & compliments; refuses lowballers.',
      tacticWeights: {
        relationship: 0.09,
        flattery: 0.06,
        long_contract: 0.05,
        upfront: 0.04,
        volume: 0.02,
        threat_switch: -0.04,
        lowball: -0.1,
        rude_insult: -0.12,
        off_topic_nonsense: -0.04,
        other: 0.01,
      },
    },
    wholesaler: {
      id: 'wholesaler',
      category: 'pastry',
      name: 'Apex Commercial Bakehouse',
      contactName: 'Victor',
      typeLabel: 'Big Wholesaler',
      priceFactor: 0.92,
      lateChance: 0.12,
      qualityBonus: -0.2,
      traitsSummary: 'Cares only about tray volume and multi-month contracts.',
      tacticWeights: {
        volume: 0.1,
        long_contract: 0.09,
        upfront: 0.04,
        threat_switch: 0.03,
        relationship: 0,
        flattery: 0,
        lowball: -0.03,
        rude_insult: -0.1,
        off_topic_nonsense: -0.06,
        other: 0,
      },
    },
    importer: {
      id: 'importer',
      category: 'pastry',
      name: 'Artisan Co-op Kitchen',
      contactName: 'Sora',
      typeLabel: 'Direct Kitchen Co-op',
      priceFactor: 1.0,
      lateChance: 0.06,
      qualityBonus: 0,
      traitsSummary: 'Open to cash upfront and predictable standing orders.',
      tacticWeights: {
        upfront: 0.1,
        long_contract: 0.08,
        volume: 0.04,
        relationship: 0.03,
        flattery: 0.01,
        threat_switch: 0.02,
        lowball: -0.04,
        rude_insult: -0.1,
        off_topic_nonsense: -0.05,
        other: 0.01,
      },
    },
  },
};

export const EXTRA_STAFF_NAMES = [
  'Jess',
  'Alex',
  'Noah',
  'Chloe',
  'Marco',
  'Priya',
  'Devon',
  'Tessa',
];

/**
 * Returns seasonality multiplier S_i(t) for calendar month (1=Jan..12=Dec).
 */
export function getSeasonalityFactor(productId: ProductId, isoDate: string): number {
  const calMonth = Number(isoDate.split('-')[1] ?? 7);
  const isWinter = calMonth === 12 || calMonth === 1 || calMonth === 2;
  const isSummer = calMonth === 6 || calMonth === 7 || calMonth === 8;

  switch (productId) {
    case 'latte':
    case 'drip':
      return isWinter ? 1.1 : 1.0;
    case 'coldBrew':
      if (isSummer) return 1.4;
      if (isWinter) return 0.6;
      return 1.0;
    case 'tea':
      return isWinter ? 1.15 : 1.0;
    case 'baggedBeans':
      return calMonth === 12 ? 1.6 : 1.0;
    default:
      return 1.0;
  }
}
