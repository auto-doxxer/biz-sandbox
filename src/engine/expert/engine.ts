import type { EndingRank } from '../../types/game.ts';
import { loadDefaultScenario } from '../scenarioLoader.ts';
import {
  EXPERT_CONFIG,
  EXTRA_STAFF_NAMES,
  getSeasonalityFactor,
  PRODUCT_CATALOG,
  PRODUCT_ORDER,
  SUPPLIERS,
} from './config.ts';
import type {
  ExpertEndingSummary,
  ExpertGameState,
  ExpertLevers,
  ExpertMacroIndexTable,
  MonthlyInvoiceSummary,
  MonthlyReport,
  ProductId,
  ProductLever,
  ProductMonthResult,
  StaffMember,
  SupplierType,
  SupplyCategory,
} from './types.ts';

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function roundMoney(v: number): number {
  return Math.round(v * 100) / 100;
}

/** Deterministic pseudo-random [0, 1) seeded by integer key so engine stays 100% pure & reproducible. */
function seededUnit(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return x / 4294967296;
}

let cachedMacroTable: ExpertMacroIndexTable | null = null;

/**
 * Builds chained FAFH, Dairy, and CPI indices from unmodified src/data/scenarios.json.
 */
export function getExpertMacroTable(): ExpertMacroIndexTable {
  if (cachedMacroTable) return cachedMacroTable;
  const scenario = loadDefaultScenario();
  const months = scenario.months;
  const fafhIndex: number[] = [];
  const dairyIndex: number[] = [];
  const cpiRatio: number[] = [];

  const startCpi = months[0]?.cpiIndex ?? 271.903;
  let fafh = 1.0;
  let dairy = 1.0;

  for (let i = 0; i < months.length; i++) {
    const m = months[i];
    if (i > 0) {
      fafh = fafh * (1 + m.foodAwayFromHomeCpiMoM / 100);
      dairy = dairy * (1 + m.dairyCpiMoM / 100);
    }
    fafhIndex.push(fafh);
    dairyIndex.push(dairy);
    cpiRatio.push(m.cpiIndex / startCpi);
  }

  cachedMacroTable = { months, fafhIndex, dairyIndex, cpiRatio };
  return cachedMacroTable;
}

export function getMarketProductPrices(monthNumber: number): Record<ProductId, number> {
  const table = getExpertMacroTable();
  const idx = clamp(monthNumber - 1, 0, table.months.length - 1);
  const fafh = table.fafhIndex[idx];
  const result = {} as Record<ProductId, number>;
  for (const id of PRODUCT_ORDER) {
    result[id] = roundMoney(PRODUCT_CATALOG[id].startPrice * fafh);
  }
  return result;
}

export function getCurrentInvoicePrices(
  monthNumber: number,
  suppliers: Record<SupplyCategory, SupplierType>,
  negotiations: ExpertGameState['negotiations'],
  beanContract: ExpertGameState['beanContract'],
): {
  beanPricePerLb: number;
  milkPricePerGal: number;
  pastryPriceIndex: number;
  eggShockActive: boolean;
} {
  const table = getExpertMacroTable();
  const t = clamp(monthNumber - 1, 0, table.months.length - 1);

  // B2 lags: Arabica lags 2 months, Dairy lags 1 month, FAFH lags 0 months
  const arabicaMonth = table.months[Math.max(0, t - 2)];
  const arabicaUsdPerLb = arabicaMonth.arabicaCentsPerLb / 100;
  const dairyIdx = table.dairyIndex[Math.max(0, t - 1)];
  const fafhIdx = table.fafhIndex[t];

  const beanSup = SUPPLIERS.beans[suppliers.beans];
  const milkSup = SUPPLIERS.milk[suppliers.milk];
  const pastrySup = SUPPLIERS.pastry[suppliers.pastry];

  const beanDiscount =
    negotiations.beans.supplier === suppliers.beans ? negotiations.beans.discountPct : 0;
  const milkDiscount =
    negotiations.milk.supplier === suppliers.milk ? negotiations.milk.discountPct : 0;
  const pastryDiscount =
    negotiations.pastry.supplier === suppliers.pastry ? negotiations.pastry.discountPct : 0;

  const spotBeanPrice =
    (EXPERT_CONFIG.beanBaseRoastUsd + EXPERT_CONFIG.beanArabicaMultiplier * arabicaUsdPerLb) *
    beanSup.priceFactor *
    (1 - beanDiscount);

  const beanPricePerLb = roundMoney(
    beanContract.active && beanContract.monthsRemaining > 0
      ? Math.min(spotBeanPrice, beanContract.lockedPricePerLb)
      : spotBeanPrice,
  );

  const milkPricePerGal = roundMoney(
    EXPERT_CONFIG.milkBaseUsdPerGal * dairyIdx * milkSup.priceFactor * (1 - milkDiscount),
  );

  // Egg shortage Jan-Mar 2023 (months 19, 20, 21) -> +25% pastry cost
  const eggShockActive = monthNumber >= 19 && monthNumber <= 21;
  const pastryPriceIndex =
    fafhIdx * pastrySup.priceFactor * (eggShockActive ? 1.25 : 1.0) * (1 - pastryDiscount);

  return {
    beanPricePerLb,
    milkPricePerGal,
    pastryPriceIndex,
    eggShockActive,
  };
}

/**
 * Computes the effective variable unit cost for a product from current raw invoice prices
 * (including $0.35 other supplies for drinks). Used for engine checks; never shown directly on the chalkboard.
 */
export function computeProductUnitCost(
  productId: ProductId,
  invoicePrices: { beanPricePerLb: number; milkPricePerGal: number; pastryPriceIndex: number },
): number {
  const spec = PRODUCT_CATALOG[productId];
  const pastryCost =
    spec.pastryUnits > 0 ? spec.pastryBaseWholesale * invoicePrices.pastryPriceIndex : 0;
  return roundMoney(
    spec.beansLbs * invoicePrices.beanPricePerLb +
      spec.milkGal * invoicePrices.milkPricePerGal +
      pastryCost +
      spec.packagingCost +
      spec.otherSuppliesCost,
  );
}

export function getTotalBeansLbs(state: ExpertGameState): number {
  return roundMoney(
    state.beanBucketsLbs[0] + state.beanBucketsLbs[1] + state.beanBucketsLbs[2],
  );
}

export function getCreditLimitForMonth(monthNumber: number, rating: number): number {
  const table = getExpertMacroTable();
  const m = table.months[clamp(monthNumber - 1, 0, table.months.length - 1)];
  const rateFactor = clamp(1 - (m.primeRate - 3.25) * 0.08, 0.45, 1.0);
  const ratingFactor = clamp(0.65 + (rating - 3.0) * 0.2, 0.45, 1.15);
  return Math.max(5_000, Math.round((EXPERT_CONFIG.baseCreditLimit * rateFactor * ratingFactor) / 500) * 500);
}

export function computeNetWorth(state: ExpertGameState): number {
  return roundMoney(
    state.cash +
      state.deposits +
      state.beanContract.prepaidAssetValue -
      state.debt -
      state.futureCommitments,
  );
}

export function createDefaultProducts(): Record<ProductId, ProductLever> {
  const products = {} as Record<ProductId, ProductLever>;
  for (const id of PRODUCT_ORDER) {
    products[id] = {
      active: true,
      price: PRODUCT_CATALOG[id].startPrice,
    };
  }
  return products;
}

export function createInitialExpertState(runNumber = 1): ExpertGameState {
  const initialStaff: StaffMember[] = [
    {
      id: 'staff-maya',
      name: 'Maya',
      role: 'head_barista',
      morale: EXPERT_CONFIG.startingMorale,
      lowMoraleMonths: 0,
      isMaya: true,
    },
    {
      id: 'staff-lily',
      name: 'Lily',
      role: 'barista',
      morale: EXPERT_CONFIG.startingMorale,
      lowMoraleMonths: 0,
      isMaya: false,
    },
    {
      id: 'staff-sam',
      name: 'Sam',
      role: 'barista',
      morale: EXPERT_CONFIG.startingMorale,
      lowMoraleMonths: 0,
      isMaya: false,
    },
    {
      id: 'staff-tom',
      name: 'Tom',
      role: 'barista',
      morale: EXPERT_CONFIG.startingMorale,
      lowMoraleMonths: 0,
      isMaya: false,
    },
  ];

  return {
    month: 1,
    runNumber: Math.max(1, runNumber),
    cash: EXPERT_CONFIG.startingCash,
    deposits: EXPERT_CONFIG.startingDeposits,
    debt: EXPERT_CONFIG.startingDebt,
    creditLimit: getCreditLimitForMonth(1, EXPERT_CONFIG.startingRating),
    futureCommitments: 0,
    beanBucketsLbs: [EXPERT_CONFIG.startingBeansLbs, 0, 0],
    milkGal: EXPERT_CONFIG.startingMilkGal,
    pastryUnits: EXPERT_CONFIG.startingPastryUnits,
    products: createDefaultProducts(),
    selectedSuppliers: {
      beans: 'family',
      milk: 'family',
      pastry: 'family',
    },
    hourlyWage: EXPERT_CONFIG.startingWage,
    marketWage: EXPERT_CONFIG.startingWage,
    openingHoursPerDay: EXPERT_CONFIG.startingOpeningHours,
    allowOvertime: true,
    autoEmergencyRestock: false,
    staff: initialStaff,
    pendingHires: 0,
    mayaStatus: 'working',
    rating: EXPERT_CONFIG.startingRating,
    trust: EXPERT_CONFIG.startingTrust,
    haleVisiting: true,
    haleReturnStreak: 0,
    jakeVisiting: true,
    priceUnchangedMonths: 0,
    zeroMarketingMonths: 0,
    lastMarketingSpend: 0,
    lastRaiseMonth: null,
    lastSpokenLineIds: {},
    beanContract: {
      active: false,
      lockedPricePerLb: 0,
      monthsRemaining: 0,
      prepaidAssetValue: 0,
      monthlyIncludedLbs: 0,
    },
    cateringContract: {
      active: false,
      monthsRemaining: 0,
      lockedLattePrice: 0,
      lockedPastryPrice: 0,
      monthlyLattes: 0,
      monthlyPastries: 0,
    },
    negotiations: {
      beans: { supplier: 'family', discountPct: 0, attemptsThisMonth: 0, lockedOutThisMonth: false },
      milk: { supplier: 'family', discountPct: 0, attemptsThisMonth: 0, lockedOutThisMonth: false },
      pastry: { supplier: 'family', discountPct: 0, attemptsThisMonth: 0, lockedOutThisMonth: false },
    },
    history: [],
    isGameOver: false,
    failReason: 'none',
  };
}

/**
 * Generates sensible draft levers from the current state (used for initial turn defaults & Undo All).
 */
export function buildDraftLeversFromState(state: ExpertGameState): ExpertLevers {
  const products = {} as Record<ProductId, ProductLever>;
  for (const id of PRODUCT_ORDER) {
    products[id] = { ...state.products[id] };
  }

  // Reasonable baseline monthly replenishment suggestions (player can freely override to 0 or anything)
  const existingBeans = getTotalBeansLbs(state);
  const suggestedBeans = Math.max(0, Math.round((240 - existingBeans) / 10) * 10);
  const suggestedMilk = Math.max(0, Math.round((135 - state.milkGal) / 5) * 5);
  const suggestedPastries = 1_350;

  return {
    products,
    supplies: {
      beans: {
        supplier: state.selectedSuppliers.beans,
        orderQty: suggestedBeans,
        startBeanLock: false,
      },
      milk: {
        supplier: state.selectedSuppliers.milk,
        orderQty: suggestedMilk,
      },
      pastry: {
        supplier: state.selectedSuppliers.pastry,
        orderQty: suggestedPastries,
      },
    },
    hourlyWage: state.hourlyWage,
    hireCount: 0,
    fireCount: 0,
    openingHoursPerDay: state.openingHoursPerDay,
    allowOvertime: state.allowOvertime,
    autoEmergencyRestock: state.autoEmergencyRestock,
    marketingBudget: state.lastMarketingSpend,
    loanDelta: 0,
    depositDelta: 0,
    acceptCateringOffer: false,
    acceptEquipmentLease: false,
    protectDepositsM21: false,
  };
}

/**
 * Pure deterministic monthly simulation engine for Expert Mode (Part B2 - B10).
 * No UI imports, no mutation of input state.
 */
export function simulateMonth(
  prevState: ExpertGameState,
  levers: ExpertLevers,
): ExpertGameState {
  if (prevState.isGameOver) return prevState;

  const table = getExpertMacroTable();
  const month = prevState.month;
  const t = clamp(month - 1, 0, table.months.length - 1);
  const macro = table.months[t];
  const prevMacro = table.months[Math.max(0, t - 1)];
  const gdpMacro = table.months[Math.max(0, t - 3)];
  const cpiRatioLag1 = table.cpiRatio[Math.max(0, t - 1)];
  const marketPrices = getMarketProductPrices(month);

  const causes: string[] = [];
  let cash = prevState.cash;
  let deposits = prevState.deposits;
  let debt = prevState.debt;
  let futureCommitments = prevState.futureCommitments;
  let trust = prevState.trust;

  // 1. Apply pending hires arriving this month + voluntary layoffs
  let staff: StaffMember[] = prevState.staff.map((s) => ({ ...s }));
  const hiredCount = prevState.pendingHires;
  if (hiredCount > 0) {
    for (let i = 0; i < hiredCount; i++) {
      const usedNames = new Set(staff.map((s) => s.name));
      const nextName =
        EXTRA_STAFF_NAMES.find((n) => !usedNames.has(n)) ?? `Barista ${staff.length + 1}`;
      staff.push({
        id: `staff-m${month}-${i}-${nextName.toLowerCase()}`,
        name: nextName,
        role: 'barista',
        morale: 72,
        lowMoraleMonths: 0,
        isMaya: false,
      });
    }
    causes.push(`+${hiredCount} new barista joined the team.`);
  }

  const fireCount = Math.max(0, Math.round(levers.fireCount));
  if (fireCount > 0) {
    let removed = 0;
    for (let i = staff.length - 1; i >= 0 && removed < fireCount; i--) {
      if (!staff[i].isMaya) {
        staff.splice(i, 1);
        removed++;
      }
    }
    if (removed > 0) {
      // Layoffs dent remaining team morale slightly
      for (const s of staff) s.morale = clamp(s.morale - 4, 0, 100);
      causes.push(`Let go ${removed} barista(s) to trim payroll.`);
    }
  }

  // 2. Market wage update (B7): grows monthly by 0.2% + 0.1% * (5.5 - unemployment), floor 0.1%
  const wageGrowthRate =
    month === 1
      ? 0
      : Math.max(0.001, 0.002 + 0.001 * (5.5 - prevMacro.unemploymentRate));
  const marketWage = roundMoney(prevState.marketWage * (1 + wageGrowthRate));
  const hourlyWage = Math.max(0, roundMoney(levers.hourlyWage));
  const gaveRaise = hourlyWage > prevState.hourlyWage + 0.01;

  // 3. Financing & Deposits adjustments (B2)
  const creditLimit = getCreditLimitForMonth(month, prevState.rating);
  let actualLoanDelta = roundMoney(levers.loanDelta);
  if (actualLoanDelta > 0) {
    const maxBorrow = Math.max(0, creditLimit - debt);
    actualLoanDelta = Math.min(actualLoanDelta, maxBorrow);
    debt = roundMoney(debt + actualLoanDelta);
    cash = roundMoney(cash + actualLoanDelta);
  } else if (actualLoanDelta < 0) {
    const repay = Math.min(debt, Math.abs(actualLoanDelta));
    debt = roundMoney(debt - repay);
    cash = roundMoney(cash - repay);
  }

  let actualDepositDelta = roundMoney(levers.depositDelta);
  if (actualDepositDelta > 0) {
    actualDepositDelta = Math.min(actualDepositDelta, Math.max(0, cash));
    cash = roundMoney(cash - actualDepositDelta);
    deposits = roundMoney(deposits + actualDepositDelta);
  } else if (actualDepositDelta < 0) {
    const withdraw = Math.min(deposits, Math.abs(actualDepositDelta));
    deposits = roundMoney(deposits - withdraw);
    cash = roundMoney(cash + withdraw);
  }

  // 4. Special forced offers (M9 Catering, M21 SVB, M24 Equipment Lease)
  const cateringContract = { ...prevState.cateringContract };
  if (month === EXPERT_CONFIG.cateringMonth && levers.acceptCateringOffer && !cateringContract.active) {
    cateringContract.active = true;
    cateringContract.monthsRemaining = EXPERT_CONFIG.cateringDurationMonths;
    cateringContract.lockedLattePrice = EXPERT_CONFIG.cateringLockedLattePrice;
    cateringContract.lockedPastryPrice = EXPERT_CONFIG.cateringLockedPastryPrice;
    cateringContract.monthlyLattes = EXPERT_CONFIG.cateringMonthlyLattes;
    cateringContract.monthlyPastries = EXPERT_CONFIG.cateringMonthlyPastries;
    causes.push('Signed 6-month office tower catering contract at fixed pricing.');
  }

  if (month === EXPERT_CONFIG.equipmentLeaseMonth && levers.acceptEquipmentLease) {
    cash = roundMoney(cash + EXPERT_CONFIG.equipmentLeaseUpfrontCash);
    futureCommitments = roundMoney(
      futureCommitments + EXPERT_CONFIG.equipmentLeaseFutureCommitment,
    );
    causes.push('Signed deferred equipment lease (+$2,000 now, -$8,500 valuation commitment).');
  }

  let svbLoss = 0;
  if (
    month === EXPERT_CONFIG.svbMonth &&
    deposits > EXPERT_CONFIG.svbInsuredDepositLimit &&
    !levers.protectDepositsM21
  ) {
    const uninsured = deposits - EXPERT_CONFIG.svbInsuredDepositLimit;
    svbLoss = roundMoney(uninsured * EXPERT_CONFIG.svbUninsuredHaircutPct);
    deposits = roundMoney(deposits - svbLoss);
    causes.push(
      `Regional bank turmoil froze uninsured deposits above $15k (-$${svbLoss.toLocaleString('en-US')}).`,
    );
  }

  // 5. Suppliers, Contracts, Late Delivery & Ordering (B5)
  const selectedSuppliers: Record<SupplyCategory, SupplierType> = {
    beans: levers.supplies.beans.supplier,
    milk: levers.supplies.milk.supplier,
    pastry: levers.supplies.pastry.supplier,
  };

  const beanContract = { ...prevState.beanContract };
  const invoicePrices = getCurrentInvoicePrices(
    month,
    selectedSuppliers,
    prevState.negotiations,
    beanContract,
  );

  // Start new 6-month bean price lock contract (prepay 2 months)
  let contractPrepayOutflow = 0;
  if (levers.supplies.beans.startBeanLock && !beanContract.active) {
    const prepayLbs =
      EXPERT_CONFIG.beanContractMonthlyLbs * EXPERT_CONFIG.beanContractPrepayMonths;
    contractPrepayOutflow = roundMoney(prepayLbs * invoicePrices.beanPricePerLb);
    beanContract.active = true;
    beanContract.lockedPricePerLb = invoicePrices.beanPricePerLb;
    beanContract.monthsRemaining = EXPERT_CONFIG.beanContractMonths;
    beanContract.prepaidAssetValue = contractPrepayOutflow;
    beanContract.monthlyIncludedLbs = EXPERT_CONFIG.beanContractMonthlyLbs;
    cash = roundMoney(cash - contractPrepayOutflow);
    causes.push(
      `Locked 6-mo bean price at $${invoicePrices.beanPricePerLb.toFixed(2)}/lb (prepaid $${Math.round(contractPrepayOutflow).toLocaleString('en-US')}).`,
    );
  }

  // Age existing beans by 1 month: bucket[2] expires after 3 months shelf life!
  const expiredBeansLbs = prevState.beanBucketsLbs[2];
  let beanBuckets: [number, number, number] = [
    0,
    prevState.beanBucketsLbs[0],
    prevState.beanBucketsLbs[1],
  ];
  let wasteValue = roundMoney(expiredBeansLbs * invoicePrices.beanPricePerLb);

  const lateDeliveries: SupplyCategory[] = [];
  const checkLate = (cat: SupplyCategory, orderQty: number): number => {
    if (orderQty <= 0) return 0;
    const sup = SUPPLIERS[cat][selectedSuppliers[cat]];
    const seed =
      prevState.runNumber * 10_000 +
      month * 97 +
      (cat === 'beans' ? 11 : cat === 'milk' ? 23 : 37) +
      (sup.id === 'family' ? 1 : sup.id === 'wholesaler' ? 2 : 3);
    if (seededUnit(seed) < sup.lateChance) {
      lateDeliveries.push(cat);
      return Math.round(orderQty * EXPERT_CONFIG.lateDeliveryCutFactor);
    }
    return orderQty;
  };

  // Beans delivery (contract monthly allocation + manual order)
  const contractDeliveredLbs =
    beanContract.active && beanContract.monthsRemaining > 0
      ? beanContract.monthlyIncludedLbs
      : 0;
  const manualBeanOrder = Math.max(0, levers.supplies.beans.orderQty);
  const deliveredManualBeans = checkLate('beans', manualBeanOrder);
  const totalDeliveredBeans = contractDeliveredLbs + deliveredManualBeans;
  beanBuckets[0] = roundMoney(totalDeliveredBeans);

  // Pay for delivered beans (amortize prepaid contract value across 6 months)
  let beansBill = roundMoney(deliveredManualBeans * invoicePrices.beanPricePerLb);
  if (beanContract.active && beanContract.monthsRemaining > 0) {
    const monthlyContractTotal = roundMoney(
      contractDeliveredLbs * beanContract.lockedPricePerLb,
    );
    const prepaidDraw = Math.min(
      beanContract.prepaidAssetValue,
      roundMoney(monthlyContractTotal / 3),
    );
    beanContract.prepaidAssetValue = roundMoney(beanContract.prepaidAssetValue - prepaidDraw);
    beansBill = roundMoney(beansBill + (monthlyContractTotal - prepaidDraw));
    beanContract.monthsRemaining -= 1;
    if (beanContract.monthsRemaining <= 0) {
      beanContract.active = false;
      beanContract.prepaidAssetValue = 0;
    }
  }

  // Milk delivery
  const milkOrder = Math.max(0, levers.supplies.milk.orderQty);
  const deliveredMilk = checkLate('milk', milkOrder);
  let milkAvailable = roundMoney(prevState.milkGal + deliveredMilk);
  const milkBill = roundMoney(deliveredMilk * invoicePrices.milkPricePerGal);

  // Pastry delivery (average wholesale unit weighted across muffin/croissant/sandwich)
  const pastryOrder = Math.max(0, Math.round(levers.supplies.pastry.orderQty));
  const deliveredPastries = checkLate('pastry', pastryOrder);
  let pastriesAvailable = Math.round(prevState.pastryUnits + deliveredPastries);
  const avgBasePastryCost = 1.72;
  const pastryUnitWholesale = roundMoney(avgBasePastryCost * invoicePrices.pastryPriceIndex);
  const pastryBill = roundMoney(deliveredPastries * pastryUnitWholesale);

  if (lateDeliveries.length > 0) {
    causes.push(`Late supplier delivery (-40% shipment) on: ${lateDeliveries.join(', ')}.`);
  }

  // 6. Capacity, Opening Hours & Overtime (B7)
  const openingHoursPerDay = clamp(Math.round(levers.openingHoursPerDay), 6, 14);
  const requiredShiftHours = openingHoursPerDay * 30 * EXPERT_CONFIG.minStaffOnShift;
  const regularStaffHours = staff.length * EXPERT_CONFIG.hoursPerFullTimeStaff;
  const hoursShortfall = Math.max(0, requiredShiftHours - regularStaffHours);

  let overtimeHours = 0;
  let hoursRatio = 1.0;
  let understaffed = false;

  if (staff.length === 0) {
    hoursRatio = 0;
    understaffed = true;
    causes.push('Zero baristas on staff—shop could not open!');
  } else if (hoursShortfall > 0) {
    if (levers.allowOvertime) {
      // Cap realistic overtime at 45% of regular hours
      const maxOvertime = regularStaffHours * 0.45;
      overtimeHours = Math.min(hoursShortfall, maxOvertime);
      const effectiveHours = regularStaffHours + overtimeHours;
      hoursRatio = clamp(effectiveHours / requiredShiftHours, 0, 1);
      understaffed = overtimeHours > regularStaffHours * 0.1 || hoursRatio < 0.95;
    } else {
      hoursRatio = clamp(regularStaffHours / requiredShiftHours, 0, 1);
      understaffed = true;
      causes.push(
        `Short-staffed with overtime off: opening hours cut to ${Math.round(hoursRatio * 100)}%.`,
      );
    }
  }

  const totalTxCapacity = Math.round(
    (staff.length * EXPERT_CONFIG.transactionsPerFullTimeStaff +
      overtimeHours * (EXPERT_CONFIG.transactionsPerFullTimeStaff / EXPERT_CONFIG.hoursPerFullTimeStaff)) *
      hoursRatio,
  );

  // 7. Demand Calculation per Product (B4)
  const activeProducts = PRODUCT_ORDER.filter((id) => levers.products[id].active);
  const hasFoodActive = activeProducts.some((id) => PRODUCT_CATALOG[id].category === 'food');
  const hasDrinkActive = activeProducts.some((id) => PRODUCT_CATALOG[id].category === 'drink');

  // Event traffic factor (B2)
  let eventTrafficFactor = 1.0;
  if (month === 6 || month === 7) {
    // Omicron Dec 2021 - Jan 2022: -12%
    eventTrafficFactor *= 0.88;
    causes.push('Omicron wave cut neighborhood foot traffic by 12%.');
  }
  if (month >= 15 && month <= 17 && prevState.rating < 4.2) {
    // Big chain opens Sep 2022: -8% for 3 months unless rating >= 4.2
    eventTrafficFactor *= 0.92;
    causes.push('Nearby coffee chain drew -8% traffic (rating below 4.2★).');
  }

  const sentimentFactor = Math.pow(Math.max(25, prevMacro.consumerSentiment) / 81.2, 0.5);
  const unempFactor = 1 - 0.02 * (prevMacro.unemploymentRate - 5.4);
  const gdpFactor = 1 + 0.004 * clamp(gdpMacro.realGdpGrowthQoQAnnualized - 2.0, -5, 5);
  const trafficFactor = sentimentFactor * unempFactor * gdpFactor * eventTrafficFactor * hoursRatio;

  const ratingFactor = 1 + 0.15 * (prevState.rating - 4.0);
  const effectiveMarketing =
    Math.max(0, levers.marketingBudget) +
    EXPERT_CONFIG.marketingCarryover * prevState.lastMarketingSpend;
  const marketingFactor =
    1 +
    EXPERT_CONFIG.marketingMaxLift *
      (1 - Math.exp(-effectiveMarketing / EXPERT_CONFIG.marketingScaleUsd));

  const rawDemands = {} as Record<ProductId, number>;
  let totalRawDemand = 0;

  for (const id of PRODUCT_ORDER) {
    const spec = PRODUCT_CATALOG[id];
    const lever = levers.products[id];
    if (!lever.active || lever.price <= 0 || staff.length === 0) {
      rawDemands[id] = 0;
      continue;
    }

    const pMkt = marketPrices[id];
    if (lever.price > 2.5 * pMkt) {
      rawDemands[id] = 0;
      continue;
    }

    const season = getSeasonalityFactor(id, macro.date);
    const priceRatio = lever.price / pMkt;
    const priceTerm = Math.pow(Math.max(0.25, priceRatio), spec.elasticity);

    let basketK = 1.0;
    if (spec.category === 'drink' && !hasFoodActive) basketK = 0.92;
    if (spec.category === 'food' && !hasDrinkActive) basketK = 0.5;

    const q = Math.round(
      spec.baseUnitsPerMonth * season * trafficFactor * priceTerm * basketK * ratingFactor * marketingFactor,
    );
    rawDemands[id] = Math.max(0, q);
    totalRawDemand += rawDemands[id];
  }

  // Add catering volume if contract active
  let cateringRevenue = 0;
  let cateringBeansNeed = 0;
  let cateringMilkNeed = 0;
  let cateringPastryNeed = 0;
  if (cateringContract.active && cateringContract.monthsRemaining > 0 && staff.length > 0) {
    cateringBeansNeed = cateringContract.monthlyLattes * PRODUCT_CATALOG.latte.beansLbs;
    cateringMilkNeed = cateringContract.monthlyLattes * PRODUCT_CATALOG.latte.milkGal;
    cateringPastryNeed = cateringContract.monthlyPastries;
    cateringRevenue = roundMoney(
      cateringContract.monthlyLattes * cateringContract.lockedLattePrice +
        cateringContract.monthlyPastries * cateringContract.lockedPastryPrice,
    );
    cateringContract.monthsRemaining -= 1;
    if (cateringContract.monthsRemaining <= 0) cateringContract.active = false;
  }

  // 8. Fulfill Sales vs Service Capacity & Ingredient Stock (with optional Auto Emergency Restock)
  const capScale =
    totalRawDemand > 0 && totalRawDemand > totalTxCapacity
      ? totalTxCapacity / totalRawDemand
      : 1.0;

  if (capScale < 0.99 && staff.length > 0) {
    understaffed = true;
    causes.push(
      `Barista capacity capped sales at ${totalTxCapacity.toLocaleString('en-US')} of ${totalRawDemand.toLocaleString('en-US')} orders.`,
    );
  }

  // Helper to consume beans FIFO (oldest bucket[2] -> bucket[1] -> bucket[0])
  const totalBeansAvailable = () => beanBuckets[0] + beanBuckets[1] + beanBuckets[2];
  const consumeBeans = (lbs: number) => {
    let rem = lbs;
    for (let b = 2; b >= 0 && rem > 0; b--) {
      const take = Math.min(beanBuckets[b], rem);
      beanBuckets[b] = roundMoney(beanBuckets[b] - take);
      rem = roundMoney(rem - take);
    }
  };

  let emergencyRestockBill = 0;
  const stockoutItems = new Set<string>();

  // Fulfill catering ingredients first (emergency-restock if needed)
  if (cateringRevenue > 0) {
    if (totalBeansAvailable() < cateringBeansNeed) {
      const shortage = cateringBeansNeed - totalBeansAvailable();
      emergencyRestockBill = roundMoney(
        emergencyRestockBill +
          shortage * invoicePrices.beanPricePerLb * EXPERT_CONFIG.emergencyRestockPremium,
      );
      beanBuckets[0] = roundMoney(beanBuckets[0] + shortage);
    }
    consumeBeans(cateringBeansNeed);

    if (milkAvailable < cateringMilkNeed) {
      const shortage = cateringMilkNeed - milkAvailable;
      emergencyRestockBill = roundMoney(
        emergencyRestockBill +
          shortage * invoicePrices.milkPricePerGal * EXPERT_CONFIG.emergencyRestockPremium,
      );
      milkAvailable = roundMoney(milkAvailable + shortage);
    }
    milkAvailable = roundMoney(milkAvailable - cateringMilkNeed);

    if (pastriesAvailable < cateringPastryNeed) {
      const shortage = cateringPastryNeed - pastriesAvailable;
      emergencyRestockBill = roundMoney(
        emergencyRestockBill +
          shortage * pastryUnitWholesale * EXPERT_CONFIG.emergencyRestockPremium,
      );
      pastriesAvailable += shortage;
    }
    pastriesAvailable -= cateringPastryNeed;
  }

  const productResults: ProductMonthResult[] = [];
  let totalRevenue = cateringRevenue;
  let totalUnitsSold = 0;
  let totalUnmetUnits = 0;
  let packagingBill =
    cateringRevenue > 0
      ? roundMoney(
          cateringContract.monthlyLattes *
            (PRODUCT_CATALOG.latte.packagingCost + PRODUCT_CATALOG.latte.otherSuppliesCost),
        )
      : 0;

  for (const id of PRODUCT_ORDER) {
    const spec = PRODUCT_CATALOG[id];
    const lever = levers.products[id];
    const demand = rawDemands[id];
    const capAllowed = Math.floor(demand * capScale);
    let sold = capAllowed;

    if (sold > 0) {
      // Check Beans
      const beansNeeded = sold * spec.beansLbs;
      if (beansNeeded > 0 && totalBeansAvailable() < beansNeeded) {
        if (levers.autoEmergencyRestock) {
          const shortage = beansNeeded - totalBeansAvailable();
          emergencyRestockBill = roundMoney(
            emergencyRestockBill +
              shortage * invoicePrices.beanPricePerLb * EXPERT_CONFIG.emergencyRestockPremium,
          );
          beanBuckets[0] = roundMoney(beanBuckets[0] + shortage);
        } else {
          const maxByBeans = Math.floor(totalBeansAvailable() / spec.beansLbs);
          if (maxByBeans < sold) {
            sold = maxByBeans;
            stockoutItems.add('beans');
          }
        }
      }

      // Check Milk
      const milkNeeded = sold * spec.milkGal;
      if (milkNeeded > 0 && milkAvailable < milkNeeded) {
        if (levers.autoEmergencyRestock) {
          const shortage = milkNeeded - milkAvailable;
          emergencyRestockBill = roundMoney(
            emergencyRestockBill +
              shortage * invoicePrices.milkPricePerGal * EXPERT_CONFIG.emergencyRestockPremium,
          );
          milkAvailable = roundMoney(milkAvailable + shortage);
        } else {
          const maxByMilk = Math.floor(milkAvailable / spec.milkGal);
          if (maxByMilk < sold) {
            sold = maxByMilk;
            stockoutItems.add('milk');
          }
        }
      }

      // Check Pastries
      const pastryNeeded = sold * spec.pastryUnits;
      if (pastryNeeded > 0 && pastriesAvailable < pastryNeeded) {
        if (levers.autoEmergencyRestock) {
          const shortage = pastryNeeded - pastriesAvailable;
          emergencyRestockBill = roundMoney(
            emergencyRestockBill +
              shortage * pastryUnitWholesale * EXPERT_CONFIG.emergencyRestockPremium,
          );
          pastriesAvailable += shortage;
        } else {
          const maxByPastry = Math.floor(pastriesAvailable / spec.pastryUnits);
          if (maxByPastry < sold) {
            sold = maxByPastry;
            stockoutItems.add('pastries');
          }
        }
      }

      consumeBeans(sold * spec.beansLbs);
      milkAvailable = roundMoney(Math.max(0, milkAvailable - sold * spec.milkGal));
      pastriesAvailable = Math.max(0, pastriesAvailable - sold * spec.pastryUnits);
    }

    const unmet = Math.max(0, demand - sold);
    const rev = roundMoney(sold * lever.price);
    totalRevenue = roundMoney(totalRevenue + rev);
    totalUnitsSold += sold;
    totalUnmetUnits += unmet;
    packagingBill = roundMoney(
      packagingBill + sold * (spec.packagingCost + spec.otherSuppliesCost),
    );

    productResults.push({
      id,
      name: spec.name,
      active: lever.active,
      price: lever.price,
      marketPrice: marketPrices[id],
      demand,
      sold,
      unmet,
      revenue: rev,
    });
  }

  // 9. Month-End Spoilage & Waste (B5)
  const spoiledMilkGal = roundMoney(milkAvailable * 0.5);
  const endingMilkGal = roundMoney(milkAvailable - spoiledMilkGal);
  const spoiledPastries = pastriesAvailable;
  const endingPastries = 0;

  wasteValue = roundMoney(
    wasteValue +
      spoiledMilkGal * invoicePrices.milkPricePerGal +
      spoiledPastries * pastryUnitWholesale,
  );
  if (wasteValue > 300) {
    causes.push(
      `Spoilage waste cost ~$${Math.round(wasteValue).toLocaleString('en-US')} (50% leftover milk + 100% leftover pastries).`,
    );
  }

  // 10. Operating Expenses, Payroll, Rent, Utilities, Interest & Deposits (B5 & B7)
  const wagesBill = roundMoney(regularStaffHours * hourlyWage);
  const overtimeBill = roundMoney(overtimeHours * hourlyWage * EXPERT_CONFIG.overtimeMultiplier);
  const hireRequests = clamp(Math.round(levers.hireCount), 0, 3);
  const hiringBill = roundMoney(hireRequests * EXPERT_CONFIG.hiringCostPerApplicant);

  // Rent indexed to CPI every July (M1 & M13)
  const rentIndex = month >= 13 ? table.cpiRatio[12] : table.cpiRatio[0];
  const rentBill = roundMoney(EXPERT_CONFIG.baseRent * rentIndex);
  const utilitiesBill = roundMoney(EXPERT_CONFIG.baseUtilities * cpiRatioLag1);
  const insuranceBill = EXPERT_CONFIG.insurancePerMonth;
  const cardFeesBill = roundMoney(totalRevenue * EXPERT_CONFIG.cardFeeRate);
  const marketingBill = roundMoney(Math.max(0, levers.marketingBudget));

  const variableLoanApr = macro.primeRate + EXPERT_CONFIG.loanSpreadOverPrime;
  const interestBill = roundMoney(debt * (variableLoanApr / 100 / 12));
  const depositInterestEarned = roundMoney(deposits * (macro.cdRate12mNational / 100 / 12));
  deposits = roundMoney(deposits + depositInterestEarned);

  const totalCashExpenses = roundMoney(
    beansBill +
      milkBill +
      pastryBill +
      packagingBill +
      emergencyRestockBill +
      wagesBill +
      overtimeBill +
      hiringBill +
      rentBill +
      utilitiesBill +
      insuranceBill +
      cardFeesBill +
      marketingBill +
      interestBill,
  );

  cash = roundMoney(cash + totalRevenue - totalCashExpenses);
  const netProfit = roundMoney(totalRevenue + depositInterestEarned - totalCashExpenses);

  // 11. Hiring Resolution for Next Month (B7: 50% fill chance when unemp < 4.5%)
  let nextPendingHires = 0;
  for (let i = 0; i < hireRequests; i++) {
    const isTightLabor = prevMacro.unemploymentRate < EXPERT_CONFIG.tightLaborUnempThreshold;
    const seed = prevState.runNumber * 7919 + month * 131 + i * 17;
    if (!isTightLabor || seededUnit(seed) < EXPERT_CONFIG.tightLaborFillChance) {
      nextPendingHires++;
    }
  }
  if (hireRequests > 0 && nextPendingHires < hireRequests) {
    causes.push(
      `Tight labor market (${prevMacro.unemploymentRate.toFixed(1)}% unemp): only ${nextPendingHires}/${hireRequests} job posting(s) filled.`,
    );
  }

  // 12. Morale & Staff Quits (B7)
  const overtimePct = regularStaffHours > 0 ? overtimeHours / regularStaffHours : 0;
  const wageRatio = marketWage > 0 ? hourlyWage / marketWage : 1;
  const staffQuitNames: string[] = [];
  let mayaStatus = prevState.mayaStatus;
  let mayaQuitThisMonth = false;

  // First update morale
  for (const s of staff) {
    let delta = 40 * (wageRatio - 1);
    if (overtimePct > 0.1) delta -= 5;
    if (gaveRaise) delta += 3;
    s.morale = clamp(Math.round((s.morale + delta) * 10) / 10, 0, 100);
    if (s.morale < EXPERT_CONFIG.mayaQuitMoraleThreshold) {
      s.lowMoraleMonths += 1;
    } else {
      s.lowMoraleMonths = 0;
    }
  }

  // Evaluate quits (wage == $0 -> everyone quits!)
  const survivingStaff: StaffMember[] = [];
  for (let idx = 0; idx < staff.length; idx++) {
    const member = staff[idx];
    let quits = false;
    if (hourlyWage <= 0) {
      quits = true;
    } else if (member.isMaya) {
      if (member.lowMoraleMonths >= EXPERT_CONFIG.mayaQuitConsecutiveMonths) {
        quits = true;
      }
    } else {
      const quitChance =
        0.03 + 1.5 * Math.max(0, 1 - wageRatio) + (member.morale < 40 ? 0.1 : 0);
      const seed = prevState.runNumber * 3571 + month * 211 + idx * 43;
      if (seededUnit(seed) < quitChance) {
        quits = true;
      }
    }

    if (quits) {
      staffQuitNames.push(member.name);
      if (member.isMaya) {
        mayaStatus = 'quit';
        mayaQuitThisMonth = true;
      }
    } else {
      survivingStaff.push(member);
    }
  }

  // Colleague quit morale penalty (-5)
  if (staffQuitNames.length > 0) {
    for (const s of survivingStaff) {
      s.morale = clamp(s.morale - 5, 0, 100);
    }
    causes.push(
      `${staffQuitNames.join(', ')} quit${wageRatio < 0.98 ? ` (wage ${Math.round((1 - wageRatio) * 100)}% below market $${marketWage.toFixed(2)}/h)` : ''}.`,
    );
  }
  staff = survivingStaff;

  // 13. Rating Update (1-5 scale, B7)
  const avgSupQuality =
    (SUPPLIERS.beans[selectedSuppliers.beans].qualityBonus +
      SUPPLIERS.milk[selectedSuppliers.milk].qualityBonus +
      SUPPLIERS.pastry[selectedSuppliers.pastry].qualityBonus) /
    3;

  const activeDrinkRatios = (['latte', 'drip', 'coldBrew', 'tea'] as ProductId[])
    .filter((id) => levers.products[id].active)
    .map((id) => levers.products[id].price / marketPrices[id]);
  const avgDrinkPriceRatio =
    activeDrinkRatios.length > 0
      ? activeDrinkRatios.reduce((a, b) => a + b, 0) / activeDrinkRatios.length
      : 1.0;

  const activeAllRatios = activeProducts.map((id) => levers.products[id].price / marketPrices[id]);
  const avgPriceRatio =
    activeAllRatios.length > 0
      ? activeAllRatios.reduce((a, b) => a + b, 0) / activeAllRatios.length
      : 1.0;

  const hadStockout = stockoutItems.size > 0;
  const targetRating = clamp(
    4.0 +
      avgSupQuality +
      (understaffed ? -0.5 : 0) -
      0.6 * Math.max(0, avgPriceRatio - 1.15) -
      (hadStockout ? 0.3 : 0),
    1.0,
    5.0,
  );
  const nextRating =
    Math.round(clamp(prevState.rating + 0.3 * (targetRating - prevState.rating), 1.0, 5.0) * 100) /
    100;

  // Diagnostic price & stockout cause bullets (B9)
  const lattePctVsMkt = Math.round(
    ((levers.products.latte.price - marketPrices.latte) / marketPrices.latte) * 100,
  );
  if (levers.products.latte.active && lattePctVsMkt >= 12) {
    causes.push(
      `Pricing pressure: your latte ($${levers.products.latte.price.toFixed(2)}) is +${lattePctVsMkt}% above market ($${marketPrices.latte.toFixed(2)}).`,
    );
  } else if (levers.products.latte.active && lattePctVsMkt <= -10) {
    causes.push(
      `Volume surge: latte priced ${Math.abs(lattePctVsMkt)}% below market boosted foot traffic but thinned margin.`,
    );
  }
  if (hadStockout) {
    causes.push(
      `Stockout on ${Array.from(stockoutItems).join(', ')} lost ${totalUnmetUnits.toLocaleString('en-US')} orders and hurt rating.`,
    );
  }
  if (emergencyRestockBill > 0) {
    causes.push(
      `Auto emergency restock spent $${Math.round(emergencyRestockBill).toLocaleString('en-US')} (+20% rush markup).`,
    );
  }
  if (invoicePrices.eggShockActive && pastryBill > 0) {
    causes.push('Egg shortage pushed wholesale pastry invoices up +25%.');
  }
  if (causes.length === 0) {
    causes.push(
      netProfit >= 0
        ? `Steady operations: sold ${totalUnitsSold.toLocaleString('en-US')} items at ${nextRating.toFixed(1)}★ rating.`
        : 'Operating costs outpaced gross sales this month.',
    );
  }

  // 14. Hale & Jake Visiting / Leaving State (B7 + Script p.5)
  let haleVisiting = prevState.haleVisiting;
  let haleReturnStreak = prevState.haleReturnStreak;
  let haleLeftThisMonth = false;
  let haleReturnedThisMonth = false;

  if (haleVisiting && avgDrinkPriceRatio > EXPERT_CONFIG.haleLeavePriceRatio) {
    haleVisiting = false;
    haleReturnStreak = 0;
    haleLeftThisMonth = true;
  } else if (!haleVisiting) {
    if (avgDrinkPriceRatio <= EXPERT_CONFIG.haleReturnPriceRatio) {
      haleReturnStreak += 1;
      if (haleReturnStreak >= 1) {
        haleVisiting = true;
        haleReturnedThisMonth = true;
      }
    } else {
      haleReturnStreak = 0;
    }
  }

  let jakeVisiting = prevState.jakeVisiting;
  let jakeLeftThisMonth = false;
  let jakeReturnedThisMonth = false;

  if (
    jakeVisiting &&
    (nextRating < EXPERT_CONFIG.jakeLeaveRating ||
      avgDrinkPriceRatio > EXPERT_CONFIG.jakeLeavePriceRatio)
  ) {
    jakeVisiting = false;
    jakeLeftThisMonth = true;
  } else if (!jakeVisiting && nextRating >= EXPERT_CONFIG.jakeReturnRating) {
    jakeVisiting = true;
    jakeReturnedThisMonth = true;
  }

  // 15. Parents Trust Update (B7)
  if (netProfit >= 0) trust += 2;
  else trust -= 3;
  if (cash < 5_000) trust -= 5;
  trust -= staffQuitNames.length * 2;
  if (mayaQuitThisMonth) trust -= 10;
  trust = clamp(trust, 0, 100);

  // 16. Streaks & Tracking
  const anyPriceChanged = PRODUCT_ORDER.some(
    (id) => Math.abs(levers.products[id].price - prevState.products[id].price) > 0.001,
  );
  const priceUnchangedMonths = anyPriceChanged ? 0 : prevState.priceUnchangedMonths + 1;
  const zeroMarketingMonths =
    levers.marketingBudget <= 0 ? prevState.zeroMarketingMonths + 1 : 0;

  const prevSold = prevState.history[prevState.history.length - 1]?.totalUnitsSold ?? totalUnitsSold;
  const trafficDeltaPct =
    prevSold > 0 ? Math.round(((totalUnitsSold - prevSold) / prevSold) * 100) : 0;

  const avgMorale =
    staff.length > 0
      ? Math.round((staff.reduce((sum, s) => sum + s.morale, 0) / staff.length) * 10) / 10
      : 0;

  // 17. Fail & Game Over Rules (B10)
  let isGameOver = false;
  let failReason: ExpertGameState['failReason'] = 'none';
  if (cash < 0) {
    isGameOver = true;
    failReason = 'bankrupt';
  } else if (trust <= 0) {
    isGameOver = true;
    failReason = 'parents_takeover';
  } else if (month >= EXPERT_CONFIG.totalMonths) {
    isGameOver = true;
  }

  const nextProducts = {} as Record<ProductId, ProductLever>;
  for (const id of PRODUCT_ORDER) {
    nextProducts[id] = { ...levers.products[id] };
  }

  const invoices: MonthlyInvoiceSummary = {
    month,
    dateLabel: macro.dateLabel,
    beanPricePerLb: invoicePrices.beanPricePerLb,
    milkPricePerGal: invoicePrices.milkPricePerGal,
    pastryPriceIndex: roundMoney(invoicePrices.pastryPriceIndex),
    beansBill,
    milkBill,
    pastryBill,
    emergencyRestockBill,
    wagesBill,
    overtimeBill,
    hiringBill,
    rentBill,
    utilitiesBill,
    insuranceBill,
    cardFeesBill,
    marketingBill,
    interestBill,
    depositInterestEarned,
    wasteValue,
    lateDeliveries,
  };

  const endingNetWorth = roundMoney(
    cash + deposits + beanContract.prepaidAssetValue - debt - futureCommitments,
  );

  const report: MonthlyReport = {
    month,
    dateLabel: macro.dateLabel,
    products: productResults,
    totalRevenue,
    totalUnitsSold,
    totalUnmetUnits,
    stockoutItems: Array.from(stockoutItems),
    invoices,
    totalExpenses: totalCashExpenses,
    netProfit,
    causes,
    endingCash: cash,
    endingDeposits: deposits,
    endingDebt: debt,
    endingNetWorth,
    rating: nextRating,
    avgMorale,
    trust,
    staffCount: staff.length,
    staffQuitNames,
    hiredCount,
    overtimeHours: Math.round(overtimeHours),
    understaffed,
    trafficDeltaPct,
    mayaQuitThisMonth,
    haleLeftThisMonth,
    haleReturnedThisMonth,
    jakeLeftThisMonth,
    jakeReturnedThisMonth,
    svbLoss,
  };

  const nextMonth = isGameOver ? month : month + 1;

  return {
    month: nextMonth,
    runNumber: prevState.runNumber,
    cash,
    deposits,
    debt,
    creditLimit: getCreditLimitForMonth(nextMonth, nextRating),
    futureCommitments,
    beanBucketsLbs: beanBuckets,
    milkGal: endingMilkGal,
    pastryUnits: endingPastries,
    products: nextProducts,
    selectedSuppliers,
    hourlyWage,
    marketWage,
    openingHoursPerDay,
    allowOvertime: levers.allowOvertime,
    autoEmergencyRestock: levers.autoEmergencyRestock,
    staff,
    pendingHires: nextPendingHires,
    mayaStatus,
    rating: nextRating,
    trust,
    haleVisiting,
    haleReturnStreak,
    jakeVisiting,
    priceUnchangedMonths,
    zeroMarketingMonths,
    lastMarketingSpend: Math.max(0, levers.marketingBudget),
    lastRaiseMonth: gaveRaise ? month : prevState.lastRaiseMonth,
    lastSpokenLineIds: prevState.lastSpokenLineIds,
    beanContract,
    cateringContract,
    // Reset monthly negotiation discounts for the new month
    negotiations: {
      beans: { supplier: selectedSuppliers.beans, discountPct: 0, attemptsThisMonth: 0, lockedOutThisMonth: false },
      milk: { supplier: selectedSuppliers.milk, discountPct: 0, attemptsThisMonth: 0, lockedOutThisMonth: false },
      pastry: { supplier: selectedSuppliers.pastry, discountPct: 0, attemptsThisMonth: 0, lockedOutThisMonth: false },
    },
    history: [...prevState.history, report],
    isGameOver,
    failReason,
  };
}

/**
 * Computes the passive "Market Cafe" 24-month benchmark using the exact same engine (B11.2):
 * prices rise with FAFH, wage = market wage, fixed staff, no contracts, no marketing, no loans, no deposits.
 */
export function runMarketCafeBaseline(): {
  netWorthSeries: number[];
  finalState: ExpertGameState;
} {
  let state = createInitialExpertState(1);
  const netWorthSeries: number[] = [];

  for (let m = 1; m <= EXPERT_CONFIG.totalMonths; m++) {
    if (state.isGameOver) break;
    const mktPrices = getMarketProductPrices(m);
    const products = {} as Record<ProductId, ProductLever>;
    for (const id of PRODUCT_ORDER) {
      products[id] = { active: true, price: mktPrices[id] };
    }

    // Rehire back to 4 staff if someone randomly quit
    const neededHires = Math.max(0, 4 - (state.staff.length + state.pendingHires));
    const beansOnHand = getTotalBeansLbs(state);
    const beanOrder = Math.max(0, Math.round(215 - beansOnHand));
    const milkOrder = Math.max(0, Math.round(125 - state.milkGal));

    const levers: ExpertLevers = {
      products,
      supplies: {
        beans: { supplier: 'importer', orderQty: beanOrder, startBeanLock: false },
        milk: { supplier: 'importer', orderQty: milkOrder },
        pastry: { supplier: 'importer', orderQty: 1_300 },
      },
      hourlyWage: state.marketWage,
      hireCount: neededHires,
      fireCount: 0,
      openingHoursPerDay: 10,
      allowOvertime: true,
      autoEmergencyRestock: false,
      marketingBudget: 0,
      loanDelta: 0,
      depositDelta: 0,
      acceptCateringOffer: false,
      acceptEquipmentLease: false,
      protectDepositsM21: true,
    };

    state = simulateMonth(state, levers);
    netWorthSeries.push(computeNetWorth(state));
  }

  return { netWorthSeries, finalState: state };
}

/**
 * Evaluates Expert Mode Ending & Valuation (B10 + Script p.7-8).
 */
export function evaluateExpertEnding(
  state: ExpertGameState,
  marketSeries: number[],
  bestSeries: number[],
): ExpertEndingSummary {
  const finalNetWorth = computeNetWorth(state);
  const last12 = state.history.slice(-12);
  const last12Profit = roundMoney(last12.reduce((s, r) => s + r.netProfit, 0));
  const valuation = roundMoney(
    Math.max(0, last12Profit) * EXPERT_CONFIG.valuationProfitMultiple + finalNetWorth,
  );
  const marketFinalNetWorth = marketSeries[marketSeries.length - 1] ?? 28_000;
  const bestPossibleFinalNetWorth = bestSeries[bestSeries.length - 1] ?? 85_000;
  const diffVsMarket = roundMoney(finalNetWorth - marketFinalNetWorth);
  const beatInflation = finalNetWorth >= EXPERT_CONFIG.realNetWorthTarget;
  const haleClosing = 'Hindsight is free. Foresight cost you a TV and some attention.';

  if (state.failReason === 'bankrupt') {
    return {
      status: 'bankrupt',
      rank: 'F',
      title: 'Bankrupt — Lights Out',
      subtitle: `Cash dropped below $0 in Month ${state.history.length}.`,
      epilogue:
        'A bank notice sits on the espresso counter. Dad puts a hand on your shoulder: "We\'ll take it from here. It\'s okay. Come home for dinner." The shop lights click off.',
      mayaLine:
        state.mayaStatus === 'working'
          ? 'Maya wipes the steam wand one last time and locks the door behind you.'
          : 'The empty apron hook behind the counter says the rest.',
      valuation,
      finalNetWorth,
      realNetWorthTarget: EXPERT_CONFIG.realNetWorthTarget,
      beatInflation: false,
      marketFinalNetWorth,
      bestPossibleFinalNetWorth,
      diffVsMarket,
      haleClosing,
    };
  }

  if (state.failReason === 'parents_takeover') {
    return {
      status: 'parents_takeover',
      rank: 'F',
      title: 'Parents Take Over',
      subtitle: `Family Trust reached 0 in Month ${state.history.length}.`,
      epilogue:
        'Mom texts from the front door: "We love you. We\'re taking the shop back for now." No shouting—just quiet disappointment as the keys change hands.',
      mayaLine:
        state.mayaStatus === 'working'
          ? 'Maya hands over the spare keys without saying a word.'
          : 'Even Maya saw this coming months ago.',
      valuation,
      finalNetWorth,
      realNetWorthTarget: EXPERT_CONFIG.realNetWorthTarget,
      beatInflation: false,
      marketFinalNetWorth,
      bestPossibleFinalNetWorth,
      diffVsMarket,
      haleClosing,
    };
  }

  // Survived all 24 months -> Rank S / A / B / C
  let rank: EndingRank = 'C';
  let title = 'Kept the Doors Open';
  let subtitle = 'Survived the 2021–2023 shock, though real purchasing power slipped.';
  let epilogue =
    'June 2024: The little coffee shop is still standing on the corner. Inflation took its bite out of the ledger, yet every scar taught you how the real economy moves.';

  if (
    finalNetWorth >= marketFinalNetWorth + 18_000 &&
    beatInflation &&
    state.rating >= 4.2 &&
    state.mayaStatus === 'working'
  ) {
    rank = 'S';
    title = 'Resilient Corner Titan';
    subtitle = 'Outperformed both inflation and the typical neighborhood café by a wide margin.';
    epilogue =
      'June 2024: Morning lines stretch down the block. Mom framed the June ledger behind the register, Dad refuses to stop bragging to the neighbors, and Hale still claims the first corner stool.';
  } else if (finalNetWorth >= marketFinalNetWorth + 4_000 && beatInflation && state.rating >= 3.8) {
    rank = 'A';
    title = 'Seasoned Operator';
    subtitle = 'Beat inflation and outperformed the market benchmark through rate hikes and supply shocks.';
    epilogue =
      'June 2024: The shop came out stronger than it went in. You read the TV early, kept your margins real, and earned your parents\' full confidence.';
  } else if (beatInflation) {
    rank = 'B';
    title = 'Steady Survivor';
    subtitle = 'Protected real purchasing power through the worst inflation wave in 40 years.';
    epilogue =
      'June 2024: Rent climbed, beans spiked, and rates tripled—yet the register still balances in real dollars. Solid instincts kept the espresso flowing.';
  }

  const mayaLine =
    state.mayaStatus === 'working'
      ? 'Maya grins as she ties her apron: "Same time tomorrow, boss?"'
      : 'A postcard sits on the counter from Maya\'s new specialty shop downtown: "Glad you made it. Water the plant. — M"';

  return {
    status: 'survived',
    rank,
    title,
    subtitle,
    epilogue,
    mayaLine,
    valuation,
    finalNetWorth,
    realNetWorthTarget: EXPERT_CONFIG.realNetWorthTarget,
    beatInflation,
    marketFinalNetWorth,
    bestPossibleFinalNetWorth,
    diffVsMarket,
    haleClosing,
  };
}
