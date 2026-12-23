import { MONTH_SCRIPTS } from '../../data/storyScript.ts';
import { EXPERT_CONFIG, PRODUCT_CATALOG, PRODUCT_ORDER } from './config.ts';
import {
  computeProductUnitCost,
  getCurrentInvoicePrices,
  getExpertMacroTable,
  getMarketProductPrices,
  getTotalBeansLbs,
} from './engine.ts';
import type {
  ExpertGameState,
  ExpertLevers,
  ProductId,
  ReactiveDialogueLine,
} from './types.ts';

export interface TutorialChatLine {
  speaker: 'maya' | 'hale' | 'rosa' | 'jake' | 'boss';
  stageDirection?: string;
  text: string;
  /** Optional flavor reply button shown right after this line finishes typing. */
  playerReplyLabel?: string;
  /** If true, shows the live Rosa free-text negotiation input box right on this beat (Scene B). */
  openRosaHaggleInput?: boolean;
  /** If true, requires placing an order in Supplier Phone (or Skip) to advance (Scene A). */
  requiresOrderAction?: boolean;
}

export interface TutorialStep {
  id: string;
  target: 'counter' | 'tv' | 'drawer' | 'chalkboard' | 'phone' | 'rosa' | 'ledger' | 'hale-lesson' | 'jake' | 'open';
  title: string;
  speaker: 'maya' | 'hale' | 'jake' | 'rosa';
  text: string;
  guideTip?: string;
  actionLabel?: string;
  /** Optional multi-line natural conversation scene (Scenes A, B, C, D). */
  lines?: TutorialChatLine[];
  /** Highlight wage + market wage field in Management Ledger during Scene C. */
  highlightWageField?: boolean;
  secondaryLine?: { speaker: 'hale'; text: string; guideTip: string };
}

/**
 * Computes live Month 1 tutorial placeholders strictly from current game state & levers:
 * - weekly usage = base units / 4.3 (or last month's usage / 4.3)
 * - fixedTotal = rent + payroll + utilities + insurance
 * - avgContribution = sales-weighted avg (price - unitCost) over active products
 * - breakEvenUnits = fixedTotal / avgContribution rounded to nearest 100
 */
function computeTutorialNumbers(state: ExpertGameState, levers: ExpertLevers) {
  const table = getExpertMacroTable();
  const t = Math.min(state.month - 1, table.months.length - 1);
  const cpiLag = table.cpiRatio[Math.max(0, t - 1)];
  const rentIndex = state.month >= 13 ? table.cpiRatio[12] : table.cpiRatio[0];

  const inv = getCurrentInvoicePrices(
    state.month,
    {
      beans: levers.supplies.beans.supplier,
      milk: levers.supplies.milk.supplier,
      pastry: levers.supplies.pastry.supplier,
    },
    state.negotiations,
    state.beanContract,
  );

  // Weekly usage from base units in Month 1 (or last month's sales if available)
  const lastRep = state.history[state.history.length - 1];
  let monthlyBeansUsed = 0;
  let monthlyMilkUsed = 0;
  let totalContribution = 0;
  let totalWeightUnits = 0;

  for (const id of PRODUCT_ORDER) {
    const spec = PRODUCT_CATALOG[id];
    const prodLever = levers.products[id];
    if (!prodLever.active) continue;

    const units = lastRep
      ? (lastRep.products.find((p) => p.id === id)?.sold ?? spec.baseUnitsPerMonth)
      : spec.baseUnitsPerMonth;

    monthlyBeansUsed += units * spec.beansLbs;
    monthlyMilkUsed += units * spec.milkGal;

    const unitCost = computeProductUnitCost(id, inv);
    totalContribution += units * (prodLever.price - unitCost);
    totalWeightUnits += units;
  }

  const beansPerWeekRaw = Math.max(1, monthlyBeansUsed / 4.3);
  const milkPerWeekRaw = Math.max(1, monthlyMilkUsed / 4.3);
  const beansWeeks = (getTotalBeansLbs(state) / beansPerWeekRaw).toFixed(1);
  const milkWeeks = (state.milkGal / milkPerWeekRaw).toFixed(1);
  const milkPerWeek = Math.round(milkPerWeekRaw);

  const rent = Math.round(EXPERT_CONFIG.baseRent * rentIndex);
  const payroll = Math.round(state.staff.length * EXPERT_CONFIG.hoursPerFullTimeStaff * levers.hourlyWage);
  const utilities = Math.round(EXPERT_CONFIG.baseUtilities * cpiLag);
  const insurance = EXPERT_CONFIG.insurancePerMonth;
  const fixedTotal = rent + payroll + utilities + insurance;

  const avgContribution = totalWeightUnits > 0 ? totalContribution / totalWeightUnits : 3.3;
  const breakEvenUnits = Math.max(
    100,
    Math.round(fixedTotal / Math.max(0.25, avgContribution) / 100) * 100,
  );

  const latteSpec = PRODUCT_CATALOG.latte;
  const beansCost = latteSpec.beansLbs * inv.beanPricePerLb;
  const milkCost = latteSpec.milkGal * inv.milkPricePerGal;
  const latteCost = computeProductUnitCost('latte', inv);

  return {
    milkWeeks,
    beansWeeks,
    milkPerWeek,
    wage: `$${levers.hourlyWage.toFixed(2)}`,
    marketWage: `$${state.marketWage.toFixed(2)}`,
    beansLb: latteSpec.beansLbs.toFixed(2),
    beansPrice: `$${inv.beanPricePerLb.toFixed(2)}`,
    beansCost: `$${beansCost.toFixed(2)}`,
    milkGal: latteSpec.milkGal.toFixed(2),
    milkPrice: `$${inv.milkPricePerGal.toFixed(2)}`,
    milkCost: `$${milkCost.toFixed(2)}`,
    cupCost: `$${latteSpec.packagingCost.toFixed(2)}`,
    suppliesCost: `$${latteSpec.otherSuppliesCost.toFixed(2)}`,
    latteCost: `$${latteCost.toFixed(2)}`,
    lattePrice: `$${levers.products.latte.price.toFixed(2)}`,
    rent: `$${rent.toLocaleString('en-US')}`,
    payroll: `$${payroll.toLocaleString('en-US')}`,
    utilities: `$${utilities.toLocaleString('en-US')}`,
    insurance: `$${insurance.toLocaleString('en-US')}`,
    fixedTotal: `$${fixedTotal.toLocaleString('en-US')}`,
    avgContribution: `$${avgContribution.toFixed(2)}`,
    breakEvenUnits: breakEvenUnits.toLocaleString('en-US'),
  };
}

export function getMonth1TutorialSteps(
  state: ExpertGameState,
  levers: ExpertLevers,
): TutorialStep[] {
  const n = computeTutorialNumbers(state, levers);

  return [
    {
      id: 'tut-1-counter',
      target: 'counter',
      title: 'Welcome to Expert Mode — Full Owner Control',
      speaker: 'maya',
      text: 'Morning, boss. New rule from your parents: you run everything now. Prices, staff, beans. I just make lattes.',
      guideTip:
        'Goal: Survive 24 real months (Jul 2021–Jun 2023) without hitting $0 cash or 0 Parents Trust. Unlike Story Mode, there are no choice cards—you run the actual café tools.',
    },
    {
      id: 'tut-2-tv',
      target: 'tv',
      title: 'Wall Café TV — Your 1–2 Month Early Warning Radar',
      speaker: 'maya',
      text: "That's the TV up on the left wall. Hale keeps saying the numbers decide everything. Confused? Click it and bug him, not me.",
      guideTip:
        'Click the glowing Café TV on the top-left wall! Arabica spikes hit bean invoices 2 months later; Dairy, CPI, and Unemployment hit 1 month later.',
      actionLabel: 'Open Café TV',
      secondaryLine: {
        speaker: 'hale',
        text: "Today's numbers tell you about next month's bills. Most owners only read the bills.",
        guideTip: 'Check the TV every month to spot cost shocks before invoices jump.',
      },
    },
    {
      id: 'tut-3-drawer',
      target: 'drawer',
      title: 'Cash Drawer — Raw Invoices & Recipes',
      speaker: 'maya',
      text: "Invoices live in the drawer. Beans, milk, pastries, rent, our pay. If a number goes up, it's in there first.",
      guideTip:
        'Open the Cash Drawer below to inspect exact wholesale prices, fixed bills, and recipe quantities.',
      actionLabel: 'Inspect Cash Drawer',
    },
    {
      id: 'tut-4-chalkboard',
      target: 'chalkboard',
      title: 'Chalkboard Menu — 8 Products, Seasons & Elasticity',
      speaker: 'maya',
      text: "Board's yours up on the right wall. Change a price, add cold brew, kill the muffins, whatever. Just remember who has to explain it to the regulars.",
      guideTip:
        'Click the glowing Menu Board on the wall to toggle any of 8 items ON/OFF and set prices freely.',
      actionLabel: 'Edit Menu Board',
    },
    // Scene A — Pigeons (at the Supplier Phone step)
    {
      id: 'scene-a-pigeons',
      target: 'phone',
      title: 'Scene A · Pigeons',
      speaker: 'maya',
      text: 'Six muffins and four croissants. Straight to the pigeons. Again.',
      actionLabel: 'Open Supplier Phone',
      lines: [
        {
          speaker: 'maya',
          stageDirection: 'dropping a full trash bag by the door',
          text: 'Six muffins and four croissants. Straight to the pigeons. Again.',
          playerReplyLabel: 'Why did we order so many?',
        },
        {
          speaker: 'maya',
          text: 'Ask whoever ordered them. Oh wait. Last owner. Who is now you.',
        },
        {
          speaker: 'hale',
          stageDirection: 'not looking up from his newspaper',
          text: 'Count what you sell in a week, multiply by the weeks you want covered. Pastries die in a day. Milk sulks for a week. Beans live for months.',
        },
        {
          speaker: 'maya',
          text: `Right now we've got ${n.milkWeeks} weeks of milk and ${n.beansWeeks} weeks of beans. We go through about ${n.milkPerWeek} gallons a week. I'm just the messenger.`,
        },
        {
          speaker: 'maya',
          text: "Phone's right there, boss. Order something before I start serving 'black coffee, artisanal, no milk, by choice.'",
          requiresOrderAction: true,
        },
      ],
    },
    // Scene B — Calling Rosa (right after Scene A)
    {
      id: 'scene-b-rosa',
      target: 'rosa',
      title: 'Scene B · Calling Rosa',
      speaker: 'rosa',
      text: 'Ah, the new boss! Your mother sent me a photo of you as a baby. Very chubby. So! The usual beans?',
      lines: [
        {
          speaker: 'rosa',
          stageDirection: 'on the supplier phone',
          text: 'Ah, the new boss! Your mother sent me a photo of you as a baby. Very chubby. So! The usual beans?',
        },
        {
          speaker: 'maya',
          stageDirection: 'whispering beside the counter',
          text: "Haggle. She likes people. She hates cheapskates. Don't be weird.",
          openRosaHaggleInput: true,
        },
      ],
    },
    // Scene C — Maya wants a raise (at the Management Panel step)
    {
      id: 'scene-c-raise',
      target: 'ledger',
      title: 'Scene C · Maya Wants a Raise',
      speaker: 'maya',
      text: 'So. Prices went up five percent this year. I did the math. That means I deserve a twenty percent raise.',
      actionLabel: 'Open Management Ledger',
      highlightWageField: true,
      lines: [
        {
          speaker: 'maya',
          stageDirection: 'leaning on the counter, arms crossed',
          text: 'So. Prices went up five percent this year. I did the math. That means I deserve a twenty percent raise.',
          playerReplyLabel: 'How is five percent... twenty?',
        },
        {
          speaker: 'maya',
          text: 'Five percent rent, five percent groceries, five percent gas, five percent emotional damage. Twenty.',
        },
        {
          speaker: 'hale',
          stageDirection: 'lowering his newspaper',
          text: "That's not how percentages work, Maya. Five percent on everything is still five percent.",
        },
        {
          speaker: 'maya',
          text: 'Whose side are you on?',
        },
        {
          speaker: 'hale',
          text: "Arithmetic's. But she's not wrong about the problem. If her pay stays flat while prices rise, she's taking a pay cut without anyone saying so.",
        },
        {
          speaker: 'hale',
          text: `Look at that number in the panel. You pay ${n.wage} an hour. Cafés around here pay ${n.marketWage}. That's the number your staff compare you to, not the TV.`,
        },
        {
          speaker: 'maya',
          text: 'See? The professor agrees with me.',
        },
        {
          speaker: 'hale',
          text: 'I agree with the market. You happen to be standing near it.',
        },
        {
          speaker: 'maya',
          stageDirection: 'to you',
          text: 'Anyway. You can pay us whatever. We can also leave whenever. Just saying, boss.',
          playerReplyLabel: "I'll think about it.",
        },
        {
          speaker: 'maya',
          text: 'Think fast. The place on 5th is hiring.',
        },
      ],
    },
    // Scene D — Hale's last free lesson (after Scene C)
    {
      id: 'scene-d-hale-lesson',
      target: 'hale-lesson',
      title: "Scene D · Hale's Last Free Lesson",
      speaker: 'maya',
      text: "While you're bothering him, ask how he priced the menu last year. He loves this stuff. It's sad.",
      lines: [
        {
          speaker: 'maya',
          stageDirection: 'sliding the chalk across the counter',
          text: "While you're bothering him, ask how he priced the menu last year. He loves this stuff. It's sad.",
          playerReplyLabel: 'Hale, how do I even set prices?',
        },
        {
          speaker: 'hale',
          stageDirection: 'sighing, folding the newspaper',
          text: `Fine. Start small. What does one latte cost you? Beans ${n.beansLb} lb at ${n.beansPrice}, that's ${n.beansCost}. Milk ${n.milkGal} gallons at ${n.milkPrice}, ${n.milkCost}. Cup ${n.cupCost}, lid and the rest ${n.suppliesCost}. About ${n.latteCost}.`,
          playerReplyLabel: `And we sell it for ${n.lattePrice}? We're rich.`,
        },
        {
          speaker: 'maya',
          text: 'Ha. Tell that to the landlord.',
        },
        {
          speaker: 'hale',
          text: `She's right, for once. Rent ${n.rent}. Payroll ${n.payroll}. Utilities ${n.utilities}. Insurance ${n.insurance}. About ${n.fixedTotal} a month before anyone orders anything.`,
        },
        {
          speaker: 'hale',
          text: `Each item leaves you roughly ${n.avgContribution}. Divide the bills by that. You need about ${n.breakEvenUnits} sales a month just to break even. Rich comes after.`,
          playerReplyLabel: 'So when do I raise prices?',
        },
        {
          speaker: 'hale',
          text: "Ask yourself three things every month. Did my costs move? The invoices know. Did everyone else's prices move? The TV knows. Will people still come? Coffee people are loyal. Muffin people are not.",
          playerReplyLabel: 'And how do I know if—',
        },
        {
          speaker: 'hale',
          stageDirection: 'raising a hand',
          text: "You ask a lot of questions for someone who hasn't paid for a single one. That was the free tour. From now on, my wisdom has a price.",
        },
        {
          speaker: 'maya',
          text: "Told you. He's been waiting two years to say that.",
        },
        {
          speaker: 'hale',
          text: 'Inflation, kid. Even for professors.',
        },
      ],
    },
    // Existing Jake bursts in step (unchanged)
    {
      id: 'tut-7-jake',
      target: 'jake',
      title: 'Listen Critically — Not All Advice Is Equal',
      speaker: 'jake',
      text: "Bro! Frost in Brazil! Coffee's about to go nuclear! Do something big TODAY!",
      guideTip:
        'Characters react live to your actual numbers. Jake chases hype (~35% accurate) while Hale reads the data (~70% accurate).',
      secondaryLine: {
        speaker: 'hale',
        text: 'Frost kills trees. Trees take years. Whether that matters this month is a different question.',
        guideTip:
          'You can always click "Ask Hale ($50)" for deeper economic concepts—though he will never hand you exact answers.',
      },
    },
    // Existing Open button step (unchanged)
    {
      id: 'tut-8-open',
      target: 'open',
      title: 'Ready to Open Your Doors!',
      speaker: 'maya',
      text: "When you're done fiddling, flip the sign. First month's on you, boss.",
      guideTip:
        'Use "Undo All" anytime to reset draft edits, or click "Open for Jul 2021" to run the month and see your P&L Cause Report.',
    },
  ];
}

export interface ForcedBeatInfo {
  month: number;
  title: string;
  lines: ReactiveDialogueLine[];
  hasCateringOffer?: boolean;
  hasEquipmentLeaseOffer?: boolean;
  hasSvbAlert?: boolean;
}

/**
 * Forced story beats by month (Game Script — Expert Mode, page 6).
 */
export function getForcedBeatForMonth(state: ExpertGameState): ForcedBeatInfo | null {
  const table = getExpertMacroTable();
  const macro = table.months[Math.min(state.month - 1, table.months.length - 1)];

  switch (state.month) {
    case 4: // Oct 2021
      return {
        month: 4,
        title: 'Brazil Frost Reaches the Invoices',
        lines: [
          {
            speaker: state.mayaStatus === 'working' ? 'maya' : 'lily',
            role: state.mayaStatus === 'working' ? 'Head Barista' : 'Barista',
            text: `Rosa just called: "Next delivery's price is up. Not my fault, blame Brazil."`,
            tag: 'forced',
          },
          ...(state.haleVisiting
            ? [
                {
                  speaker: 'hale' as const,
                  role: 'Retired Econ Professor',
                  text: "Do you know what one latte costs you now? Most owners don't.",
                  tag: 'forced' as const,
                },
              ]
            : []),
        ],
      };
    case 6: // Dec 2021
      return {
        month: 6,
        title: 'Omicron Winter Wave',
        lines: [
          {
            speaker: state.mayaStatus === 'working' ? 'maya' : 'lily',
            role: state.mayaStatus === 'working' ? 'Head Barista' : 'Barista',
            text: 'Half the regulars are home sick. The other half are home scared.',
            tag: 'forced',
          },
        ],
      };
    case 7: // Jan 2022
      return {
        month: 7,
        title: 'Competitor Wage Printouts',
        lines: [
          {
            speaker: state.mayaStatus === 'working' ? 'maya' : 'lily',
            role: state.mayaStatus === 'working' ? 'Head Barista' : 'Barista',
            text: `Left a printout of competitor job ads on the desk. The place on 5th is advertising $${state.marketWage.toFixed(2)}/hr.`,
            tag: 'forced',
          },
          ...(state.haleVisiting
            ? [
                {
                  speaker: 'hale' as const,
                  role: 'Retired Econ Professor',
                  text: 'Labor is priced like beans now. It has a market.',
                  tag: 'forced' as const,
                },
              ]
            : []),
        ],
      };
    case 9: // Mar 2022
      return {
        month: 9,
        title: 'Fed First Hike & Office Tower Offer',
        hasCateringOffer: true,
        lines: [
          ...(state.haleVisiting
            ? [
                {
                  speaker: 'hale' as const,
                  role: 'Retired Econ Professor',
                  text: 'An office tower offered you a 6-month fixed-price catering deal? Fixed prices in a rising market. Read that twice.',
                  tag: 'forced' as const,
                },
              ]
            : [
                {
                  speaker: 'lily' as const,
                  role: 'Barista',
                  text: 'An office tower left a voicemail offering a 6-month fixed-price catering contract. Check the Supplier Phone.',
                  tag: 'forced' as const,
                },
              ]),
        ],
      };
    case 12: // Jun 2022
      return {
        month: 12,
        title: 'CPI Hits 9.1% Peak',
        lines: [
          ...(state.jakeVisiting
            ? [
                {
                  speaker: 'jake' as const,
                  role: 'Neighborhood Regular',
                  text: "Bro, everything's up nine percent, raise everything twenty!",
                  tag: 'forced' as const,
                },
              ]
            : []),
          ...(state.haleVisiting
            ? [
                {
                  speaker: 'hale' as const,
                  role: 'Retired Econ Professor',
                  text: 'Nine percent is the average. Your costs are not average.',
                  tag: 'forced' as const,
                },
              ]
            : []),
        ],
      };
    case 15: // Sep 2022
      return {
        month: 15,
        title: 'Big Chain Opens Across the Street',
        lines: [
          {
            speaker: state.mayaStatus === 'working' ? 'maya' : 'lily',
            role: state.mayaStatus === 'working' ? 'Head Barista' : 'Barista',
            text:
              state.rating >= 4.2
                ? 'Big chain just opened across the street. Regulars walked right past them—our rating is holding strong.'
                : 'Big chain opened across the street with neon signs. Unless our rating hits 4.2★, expect softer foot traffic.',
            tag: 'forced',
          },
        ],
      };
    case 18: // Dec 2022
      return {
        month: 18,
        title: 'Real Returns Check',
        lines: state.haleVisiting
          ? [
              {
                speaker: 'hale',
                role: 'Retired Econ Professor',
                text: `Your savings earn ${macro.cdRate12mNational.toFixed(2)}%. Prices rose ${macro.inflationYoY.toFixed(1)}%. Which number is bigger?`,
                tag: 'forced',
              },
            ]
          : [],
      };
    case 19: // Jan 2023
    case 20: // Feb 2023
      return {
        month: state.month,
        title: 'Egg Shortage Hits Pastries',
        lines: [
          {
            speaker: state.mayaStatus === 'working' ? 'maya' : 'lily',
            role: state.mayaStatus === 'working' ? 'Head Barista' : 'Barista',
            text: 'Egg shortage pushed pastry invoices up 25%. Muffins now cost more than my rent. Almost.',
            tag: 'forced',
          },
        ],
      };
    case 21: // Mar 2023
      return {
        month: 21,
        title: 'SVB & Regional Bank Turmoil',
        hasSvbAlert: true,
        lines: [
          ...(state.haleVisiting
            ? [
                {
                  speaker: 'hale' as const,
                  role: 'Retired Econ Professor',
                  text: 'Regional banks are wobbling on the news. Any deposits sitting above $15,000 at our local bank carry risk this month—check the Management Ledger.',
                  tag: 'forced' as const,
                },
              ]
            : [
                {
                  speaker: 'lily' as const,
                  role: 'Barista',
                  text: 'TV says regional banks are freezing large accounts. Check deposits in the Ledger.',
                  tag: 'forced' as const,
                },
              ]),
        ],
      };
    case 24: // Jun 2023
      return {
        month: 24,
        title: 'Final Month & Deferred Lease Offer',
        hasEquipmentLeaseOffer: true,
        lines: [
          {
            speaker: state.mayaStatus === 'working' ? 'maya' : 'lily',
            role: state.mayaStatus === 'working' ? 'Head Barista' : 'Barista',
            text: 'Final month of the two-year run. An equipment rep also called offering $2,000 cash today for a lease starting next month.',
            tag: 'forced',
          },
        ],
      };
    default:
      return null;
  }
}

/**
 * Quarterly Parent Check-In Texts (Sep 21 M3, Dec 21 M6, Mar 22 M9, Jun 22 M12, Sep 22 M15, Dec 22 M18, Mar 23 M21).
 */
export function getQuarterlyParentText(state: ExpertGameState): string | null {
  const quarterMonths = new Set([3, 6, 9, 12, 15, 18, 21]);
  if (!quarterMonths.has(state.month)) return null;

  let base = '';
  if (state.trust >= 75) {
    base = 'Your father keeps telling the neighbors about you. Please make him stop.';
  } else if (state.trust >= 50) {
    base = "How's the shop? Eating properly? Paying Maya properly?";
  } else if (state.trust >= 25) {
    base = 'We looked at the numbers. Can we talk this weekend? Nothing scary.';
  } else {
    base = "Honey, we're worried. If it keeps going like this, we'll need to step in.";
  }

  if (state.mayaStatus === 'quit') {
    base += " Maya's mom told us she left. What happened?";
  }
  return base;
}

/**
 * Generates state-reactive dialogue lines for the current month (Game Script pages 3-5):
 * Priority: forced beat > consequence scene > warning trigger > flavor.
 * At most 1 Maya/Lily line, 1 Hale line, 1 Jake line, plus forced beat.
 */
export function getReactiveDialogueForMonth(state: ExpertGameState): ReactiveDialogueLine[] {
  const lines: ReactiveDialogueLine[] = [];
  const table = getExpertMacroTable();
  const macro = table.months[Math.min(state.month - 1, table.months.length - 1)];
  const prevReport = state.history[state.history.length - 1];
  const marketPrices = getMarketProductPrices(state.month);

  const activeDrinkIds: ProductId[] = ['latte', 'drip', 'coldBrew', 'tea'].filter(
    (id) => state.products[id as ProductId].active,
  ) as ProductId[];
  const avgPriceRatio =
    activeDrinkIds.length > 0
      ? activeDrinkIds.reduce(
          (sum, id) => sum + state.products[id].price / marketPrices[id],
          0,
        ) / activeDrinkIds.length
      : 1.0;

  // 1. Forced story beat first
  const forced = getForcedBeatForMonth(state);
  if (forced) {
    lines.push(...forced.lines);
  }

  // 2. Consequence scenes (Leaving & Returning — page 5)
  if (prevReport?.mayaQuitThisMonth) {
    lines.push({
      speaker: 'lily',
      role: 'Note on the Counter',
      text: 'Note from Maya: "Found a place that pays what the TV says it should. Good luck. Water the plant. — M"',
      tag: 'consequence',
    });
  }
  if (prevReport?.haleLeftThisMonth) {
    lines.push({
      speaker: state.mayaStatus === 'working' ? 'maya' : 'lily',
      role: state.mayaStatus === 'working' ? 'Head Barista' : 'Barista',
      text: "Hale didn't come in today. First time in two years. His stool stays empty.",
      tag: 'consequence',
    });
  } else if (prevReport?.haleReturnedThisMonth) {
    lines.push({
      speaker: 'hale',
      role: 'Retired Econ Professor',
      text: 'Prices came back to earth. So did I.',
      tag: 'consequence',
    });
  }
  if (prevReport?.jakeLeftThisMonth) {
    lines.push({
      speaker: state.mayaStatus === 'working' ? 'maya' : 'lily',
      role: state.mayaStatus === 'working' ? 'Head Barista' : 'Barista',
      text: 'Jake posted a story from the chain place. With a heart emoji.',
      tag: 'consequence',
    });
  } else if (prevReport?.jakeReturnedThisMonth) {
    lines.push({
      speaker: 'jake',
      role: 'Neighborhood Regular',
      text: "Bro, I heard you fixed it. Don't make it weird.",
      tag: 'consequence',
    });
  }

  // 3. Maya (or Lily if Maya quit) — operations line
  const mayaInStaff = state.staff.find((s) => s.isMaya);
  const beansWeeks = getTotalBeansLbs(state) / 55;
  const milkWeeks = state.milkGal / 32;
  const lowItem = milkWeeks < 1 ? 'milk' : beansWeeks < 1 ? 'beans' : null;

  if (state.mayaStatus === 'quit') {
    lines.push({
      speaker: 'lily',
      role: 'Barista',
      text: lowItem
        ? `Low on ${lowItem}. Check the supplier phone.`
        : `Register is open for ${macro.dateLabel}. Let me know if prices change.`,
      tag: 'flavor',
    });
  } else {
    let mayaText = "Grinder's making that noise again. Ignore it. Like I do.";
    let mayaTag: ReactiveDialogueLine['tag'] = 'flavor';

    if (mayaInStaff && mayaInStaff.morale < 35) {
      mayaText = "I'm tired, boss. Not the coffee kind.";
      mayaTag = 'warning';
    } else if (prevReport && prevReport.staffQuitNames.length > 0) {
      mayaText = `${prevReport.staffQuitNames[0]} quit. Left the apron on the hook. That's how you know it's serious.`;
      mayaTag = 'consequence';
    } else if (lowItem) {
      mayaText = `We're almost out of ${lowItem}. Unless 'sold out' is the new vibe.`;
      mayaTag = 'warning';
    } else if (prevReport && prevReport.totalUnmetUnits > 0 && prevReport.stockoutItems.length > 0) {
      mayaText = `We turned people away for ${prevReport.stockoutItems[0]} last month. They went across the street. They looked happy.`;
      mayaTag = 'warning';
    } else if (prevReport && prevReport.invoices.wasteValue > 300) {
      mayaText = `I threw out $${Math.round(prevReport.invoices.wasteValue)} of pastries and milk last night. The pigeons send their thanks.`;
      mayaTag = 'warning';
    } else if (state.hourlyWage < 0.85 * state.marketWage) {
      mayaText = "Two of the girls are interviewing elsewhere. I'm not supposed to tell you. So I didn't.";
      mayaTag = 'warning';
    } else if (state.hourlyWage < 0.95 * state.marketWage) {
      mayaText = `The place on 5th pays $${state.marketWage.toFixed(2)} an hour. Just saying. Loudly.`;
      mayaTag = 'warning';
    } else if (prevReport && prevReport.overtimeHours > 40) {
      mayaText = 'Third double shift this week. I can make art with foam, not with sleep.';
      mayaTag = 'warning';
    } else if (prevReport && prevReport.understaffed) {
      mayaText = 'Line was out the door at 8. Half of them left before ordering.';
      mayaTag = 'warning';
    } else if (state.rating < 3.5) {
      mayaText = "Someone wrote 'slow and pricey' on Yelp. Spelled it right, too.";
      mayaTag = 'warning';
    } else if (avgPriceRatio > 1.15) {
      mayaText = 'A regular asked if the latte comes with a mortgage.';
      mayaTag = 'warning';
    } else if (avgPriceRatio < 0.95) {
      mayaText = "We're the cheapest on the block. Customers love it. Your parents' accountant might not.";
      mayaTag = 'warning';
    } else if (state.lastRaiseMonth === state.month - 1) {
      mayaText = 'Saw the new pay rate. ...Fine. Thanks, boss.';
      mayaTag = 'flavor';
    } else if (state.lastMarketingSpend > 0 && prevReport && prevReport.trafficDeltaPct > 0) {
      mayaText = "New faces this week. Someone's flyer actually worked.";
      mayaTag = 'flavor';
    }

    lines.push({
      speaker: 'maya',
      role: 'Head Barista',
      text: mayaText,
      tag: mayaTag,
    });
  }

  // 4. Hale — economics (only if visiting!)
  if (state.haleVisiting && !forced?.lines.some((l) => l.speaker === 'hale')) {
    let haleText = '';
    let haleTag: ReactiveDialogueLine['tag'] = 'flavor';

    if (state.priceUnchangedMonths >= 3 && macro.foodAwayFromHomeCpiMoM > 0.2) {
      haleText = "Your prices haven't moved in months. Everyone else's have. Standing still is also a decision.";
      haleTag = 'warning';
    } else if (macro.arabicaChangeMoM >= 4 && !state.beanContract.active) {
      haleText = 'Watch the coffee number on that TV. Invoices tend to arrive a little after the news does.';
      haleTag = 'warning';
    } else if (macro.primeRate >= 5.5 && state.debt > 0) {
      haleText = "Your loan floats. The Fed is not floating, it's climbing.";
      haleTag = 'warning';
    } else if (state.cash > 15_000 && state.deposits <= 0 && macro.cdRate12mNational > 2.0) {
      haleText = 'Idle cash is a guest who eats and never pays.';
      haleTag = 'warning';
    } else if (state.month >= 19 && macro.inflationYoY < 6.5) {
      haleText = 'Prices rising slower is not prices falling. Read the sentence twice.';
      haleTag = 'warning';
    } else if (avgPriceRatio > 1.1) {
      haleText = "I'll keep coming. For now. I do have a pension to protect.";
      haleTag = 'warning';
    } else {
      const learnerScript = MONTH_SCRIPTS.find((m) => m.month === state.month);
      haleText =
        learnerScript?.haleShortLine ??
        `CPI is ${macro.inflationYoY.toFixed(1)}% YoY and Prime sits at ${macro.primeRate.toFixed(2)}%. Watch the drawer before it surprises you.`;
    }

    lines.push({
      speaker: 'hale',
      role: 'Retired Econ Professor',
      text: haleText,
      tag: haleTag,
    });
  }

  // 5. Jake — hype (only if visiting!)
  if (state.jakeVisiting && !forced?.lines.some((l) => l.speaker === 'jake')) {
    let jakeText = '';
    let jakeTag: ReactiveDialogueLine['tag'] = 'flavor';

    if (avgPriceRatio > 1.25) {
      jakeText = "Seven bucks for a latte? I'm a podcaster, not a hedge fund.";
      jakeTag = 'warning';
    } else if (state.rating < 3.6) {
      jakeText = "Bro... the vibe's off. I'm just being honest.";
      jakeTag = 'warning';
    } else if (state.zeroMarketingMonths >= 3) {
      jakeText = 'Nobody knows you exist, bro. Let me post about you. Small fee.';
      jakeTag = 'warning';
    } else if (state.rating >= 4.3) {
      jakeText = "This place is popping! I'm telling my followers. All forty of them.";
      jakeTag = 'flavor';
    } else if (macro.inflationYoY >= 8 || macro.arabicaChangeMoM >= 5) {
      jakeText = 'Bro, did you SEE the news? Do something big. Anything. Today.';
      jakeTag = 'flavor';
    } else {
      const learnerScript = MONTH_SCRIPTS.find((m) => m.month === state.month);
      jakeText = learnerScript?.jakeShortLine ?? 'Vibes feel strong today, bro—time to go big!';
    }

    lines.push({
      speaker: 'jake',
      role: 'Neighborhood Regular',
      text: jakeText,
      tag: jakeTag,
    });
  }

  return lines;
}

/**
 * Paid deep economic tip from Hale ($50) — never reveals the exact answer, teaches the concept!
 */
export function getHalePaidDeepTip(state: ExpertGameState): string {
  const learnerScript = MONTH_SCRIPTS.find((m) => m.month === state.month);
  if (learnerScript?.halePaidExplanation) {
    return learnerScript.halePaidExplanation;
  }
  const table = getExpertMacroTable();
  const macro = table.months[Math.min(state.month - 1, table.months.length - 1)];
  return `Look at real vs. nominal numbers: CPI is ${macro.inflationYoY.toFixed(1)}% YoY and your variable loan floats at ${(macro.primeRate + 2.75).toFixed(2)}%. Measure each drink's ingredient recipe against the raw drawer invoices—and remember inelastic staples tolerate price updates better than elastic pastries.`;
}
