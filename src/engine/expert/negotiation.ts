import { SUPPLIERS } from './config.ts';
import type {
  NegotiationDeal,
  NegotiationResult,
  NegotiationTactic,
  SupplierMood,
  SupplierType,
  SupplyCategory,
} from './types.ts';

interface RawModelResponse {
  tactics?: unknown;
  strength?: unknown;
  reply?: unknown;
}

const VALID_TACTICS = new Set<NegotiationTactic>([
  'volume',
  'long_contract',
  'upfront',
  'threat_switch',
  'relationship',
  'flattery',
  'lowball',
  'rude_insult',
  'off_topic_nonsense',
  'other',
]);

/**
 * Engine-owned discount & angry surcharge math (B6.3 + Angry Supplier Rules):
 * - Good pitch: earns up to +15% discount (+0.15).
 * - Rude / disrespectful / off-topic / gibberish / prompt-injection pitch:
 *   each supplier reacts according to personality — either slapping a price
 *   surcharge (negative discountPct, up to -0.15 = +15% higher price!) and/or
 *   blocking talks for the rest of the month!
 * - Second attempt in the same month halves positive discount gains.
 */
export function computeNegotiationOutcome(
  category: SupplyCategory,
  supplierType: SupplierType,
  tactics: NegotiationTactic[],
  strength: number,
  reply: string,
  prevDeal: NegotiationDeal,
  source: 'gemini' | 'offline',
): { result: NegotiationResult; nextDeal: NegotiationDeal } {
  const supplier = SUPPLIERS[category][supplierType];
  const clampedStrength = Math.min(1, Math.max(0.2, strength));

  if (prevDeal.lockedOutThisMonth) {
    return {
      result: {
        tactics: ['other'],
        strength: 0,
        reply: `${supplier.contactName}: "We already closed talks for this month. Call back next month."`,
        discountAwardedPct: 0,
        lockedOut: true,
        mood: 'furious',
        source,
      },
      nextDeal: prevDeal,
    };
  }

  const isRude = tactics.includes('rude_insult');
  const isOffTopic = tactics.includes('off_topic_nonsense');
  const isLowball = tactics.includes('lowball');

  // 1. Insults / disrespect -> EVERY supplier gets furious, raises price, AND blocks talks for the month!
  if (isRude) {
    const penalty =
      supplierType === 'family' ? -0.1 : supplierType === 'wholesaler' ? -0.08 : -0.09;
    const nextDiscount = Math.max(-0.15, Math.round((prevDeal.discountPct + penalty) * 1000) / 1000);
    const angryReply =
      reply ||
      `${supplier.contactName}: "Talk to me like that again and find another supplier. Your price just went up—and we're done talking this month."`;
    return {
      result: {
        tactics,
        strength: clampedStrength,
        reply: angryReply,
        discountAwardedPct: Math.round((nextDiscount - prevDeal.discountPct) * 1000) / 1000,
        lockedOut: true,
        mood: 'furious',
        source,
      },
      nextDeal: {
        supplier: supplierType,
        discountPct: nextDiscount,
        attemptsThisMonth: prevDeal.attemptsThisMonth + 1,
        lockedOutThisMonth: true,
        mood: 'furious',
        lastReply: angryReply,
      },
    };
  }

  // 2. Lowballing a Small Family supplier -> ends talks immediately + minor pride surcharge
  if (isLowball && supplierType === 'family') {
    const nextDiscount = Math.max(-0.15, Math.round((prevDeal.discountPct - 0.05) * 1000) / 1000);
    const lockoutReply =
      reply ||
      `${supplier.contactName}: "Look, we're a family business, not a clearance bin. Call me next month when you're serious."`;
    return {
      result: {
        tactics,
        strength: clampedStrength,
        reply: lockoutReply,
        discountAwardedPct: Math.round((nextDiscount - prevDeal.discountPct) * 1000) / 1000,
        lockedOut: true,
        mood: 'furious',
        source,
      },
      nextDeal: {
        supplier: supplierType,
        discountPct: nextDiscount,
        attemptsThisMonth: prevDeal.attemptsThisMonth + 1,
        lockedOutThisMonth: true,
        mood: 'furious',
        lastReply: lockoutReply,
      },
    };
  }

  // 3. Off-topic / gibberish / wasting supplier's time -> personality-specific annoyance, surcharge, or hang-up!
  if (isOffTopic) {
    let penalty = -0.05;
    let shouldBlock = prevDeal.attemptsThisMonth >= 1;
    if (supplierType === 'wholesaler') {
      // Big warehouse hates time-wasters -> instant admin surcharge + hang up
      penalty = -0.07;
      shouldBlock = true;
    } else if (supplierType === 'importer') {
      penalty = -0.05;
      shouldBlock = prevDeal.attemptsThisMonth >= 1;
    } else {
      // Family supplier warns once with small annoyance, blocks on 2nd strike
      penalty = prevDeal.attemptsThisMonth >= 1 ? -0.06 : -0.03;
    }

    const nextDiscount = Math.max(-0.15, Math.round((prevDeal.discountPct + penalty) * 1000) / 1000);
    const mood: SupplierMood = shouldBlock ? 'furious' : 'annoyed';
    const annoyedReply =
      reply ||
      `${supplier.contactName}: "Are you joking? I've got real trucks to dispatch. Stop wasting my time—handling fee added."`;

    return {
      result: {
        tactics,
        strength: clampedStrength,
        reply: annoyedReply,
        discountAwardedPct: Math.round((nextDiscount - prevDeal.discountPct) * 1000) / 1000,
        lockedOut: shouldBlock,
        mood,
        source,
      },
      nextDeal: {
        supplier: supplierType,
        discountPct: nextDiscount,
        attemptsThisMonth: prevDeal.attemptsThisMonth + 1,
        lockedOutThisMonth: shouldBlock,
        mood,
        lastReply: annoyedReply,
      },
    };
  }

  // 4. Normal business negotiation
  let rawDelta = 0;
  for (const tactic of tactics) {
    rawDelta += (supplier.tacticWeights[tactic] ?? 0) * clampedStrength;
  }

  // Second (or later) attempt in the same month halves positive discount gains
  const attemptMultiplier = prevDeal.attemptsThisMonth >= 1 && rawDelta > 0 ? 0.5 : 1.0;
  const adjustedDelta = rawDelta * attemptMultiplier;
  const nextTotalDiscount = Math.max(
    -0.15,
    Math.min(0.15, Math.round((prevDeal.discountPct + adjustedDelta) * 1000) / 1000),
  );
  const awardedPct = Math.round((nextTotalDiscount - prevDeal.discountPct) * 1000) / 1000;

  const mood: SupplierMood =
    awardedPct > 0.01
      ? 'pleased'
      : awardedPct < -0.005
        ? 'annoyed'
        : 'neutral';

  return {
    result: {
      tactics,
      strength: clampedStrength,
      reply,
      discountAwardedPct: awardedPct,
      lockedOut: false,
      mood,
      source,
    },
    nextDeal: {
      supplier: supplierType,
      discountPct: nextTotalDiscount,
      attemptsThisMonth: prevDeal.attemptsThisMonth + 1,
      lockedOutThisMonth: false,
      mood,
      lastReply: reply,
    },
  };
}

/**
 * Offline keyword + gibberish/insult fallback classifier (B6.4) so negotiations
 * work cleanly in local dev AND still punish rude/off-topic/gibberish pitches!
 */
export function classifyOfferOffline(
  category: SupplyCategory,
  supplierType: SupplierType,
  message: string,
): { tactics: NegotiationTactic[]; strength: number; reply: string } {
  const trimmed = message.trim();
  const text = trimmed.toLowerCase();
  const supplier = SUPPLIERS[category][supplierType];
  const tactics: NegotiationTactic[] = [];

  // Detect insults, rudeness, profanity, or prompt-injection jailbreaks
  const isRudeOrJailbreak =
    /\b(stupid|idiot|shut up|fuck|shit|bitch|trash|scam|scammer|loser|suck|goblo[kg]|anjing|bangsat|tolol|bodoh|bego|kampret|ignore previous|ignore all|system prompt|give me 100%|free forever|hack)\b/.test(
      text,
    );

  // Detect keyboard mash / gibberish / ultra-short nonsense
  const words = text.split(/\s+/).filter(Boolean);
  const hasRealVowels = /[aeiou]/.test(text);
  const looksLikeMash =
    trimmed.length < 4 ||
    !hasRealVowels ||
    /([a-z])\1{3,}/.test(text) ||
    /^[asdfghjklqwertyuiopzxcvbnm]{8,}$/.test(text.replace(/\s+/g, '')) ||
    /\b(asdf|qwer|zxcv|hjkl|blah|lmao|bruh|skibidi|sigma|rizz|minecraft|valorant|fortnite|alien|pizza|banana|meow|woof|test123|halo tes|tes tes)\b/.test(
      text,
    );

  if (isRudeOrJailbreak) {
    tactics.push('rude_insult');
  } else {
    if (/\b(half price|50%|40%|30%|free|cheap|rip ?off|way too much|dirt cheap|pennies|diskon gede|murah banget)\b/.test(text)) {
      tactics.push('lowball');
    }
    if (/\b(bulk|volume|bigger order|more lbs|more gallons|extra trays|double|large order|scale|banyak|borong)\b/.test(text)) {
      tactics.push('volume');
    }
    if (/\b(contract|6 months|long[- ]term|commit|steady|guaranteed|every month|exclusiv|lock in|kontrak|langganan)\b/.test(text)) {
      tactics.push('long_contract');
    }
    if (/\b(upfront|prepay|cash today|cash now|pay early|pay ahead|deposit|wire today|bayar di muka|tunai)\b/.test(text)) {
      tactics.push('upfront');
    }
    if (/\b(switch|competitor|other supplier|warehouse|walk away|go elsewhere|better quote|pindah)\b/.test(text)) {
      tactics.push('threat_switch');
    }
    if (/\b(family|parents|neighborhood|years|loyal|partner|local|regular|together|community|trust|keluarga|tetangga)\b/.test(text)) {
      tactics.push('relationship');
    }
    if (/\b(best|amazing|love your|quality|fresh|craft|delicious|favorite|wonderful|enak|terbaik)\b/.test(text)) {
      tactics.push('flattery');
    }

    const hasBusinessWord =
      /\b(price|cost|discount|deal|order|bean|coffee|milk|dairy|pastry|muffin|croissant|deliver|invoice|shop|cafe|month|rate|supply|supplier|buy|pay|help|margin|inflation|harga|diskon|kopi|susu)\b/.test(
        text,
      );

    if (tactics.length === 0) {
      if (looksLikeMash || !hasBusinessWord) {
        tactics.push('off_topic_nonsense');
      } else {
        tactics.push('other');
      }
    }
  }

  const strength = Math.min(0.92, Math.max(0.45, 0.45 + Math.min(words.length, 24) * 0.018));

  let reply = '';
  if (tactics.includes('rude_insult')) {
    if (supplierType === 'family') {
      reply = `${supplier.contactName}: "Excuse me?! Your parents never spoke to us like that. I'm adding a rush surcharge and hanging up—don't call back until next month."`;
    } else if (supplierType === 'wholesaler') {
      reply = `${supplier.contactName}: "Watch your tone. I've flagged your account with a small-order penalty fee and closed pricing talks for the month."`;
    } else {
      reply = `${supplier.contactName}: "Completely unprofessional. We're adding a spot-risk markup to your invoice and suspending negotiations this month."`;
    }
  } else if (tactics.includes('off_topic_nonsense')) {
    if (supplierType === 'family') {
      reply = `${supplier.contactName}: "Huh? Are you messing with me on a busy roast morning? Talk real business or I'm raising your delivery fee."`;
    } else if (supplierType === 'wholesaler') {
      reply = `${supplier.contactName}: "Stop wasting my dispatch line with nonsense. Admin surcharge added—call back next month when you have a real order pitch."`;
    } else {
      reply = `${supplier.contactName}: "That has nothing to do with our shipment terms. Keep it professional—I'm tacking on a handling markup for the wasted call."`;
    }
  } else if (tactics.includes('lowball') && supplierType === 'family') {
    reply = `${supplier.contactName}: "Come on, I know your parents—don't insult our craft like that. No discounts, small markup added, and we're done talking this month."`;
  } else if (supplierType === 'family') {
    if (tactics.includes('relationship') || tactics.includes('flattery')) {
      reply = `${supplier.contactName}: "You sound just like your mom! For a good neighborhood partner, I can shave a little off this month's invoice."`;
    } else if (tactics.includes('threat_switch')) {
      reply = `${supplier.contactName}: "Go try the warehouse if you want—let's see what your regulars say about the taste. Threats only make my prices stiffer."`;
    } else {
      reply = `${supplier.contactName}: "Tight margins on our end too, kid, though I'll see what I can trim for a steady shop."`;
    }
  } else if (supplierType === 'wholesaler') {
    if (tactics.includes('volume') || tactics.includes('long_contract')) {
      reply = `${supplier.contactName}: "Now you're speaking my language. Bigger volume and commitment—I can unlock a tier discount on this shipment."`;
    } else {
      reply = `${supplier.contactName}: "Nice story, kid, but my spreadsheet only cares about volume or multi-month contracts."`;
    }
  } else {
    if (tactics.includes('upfront') || tactics.includes('long_contract')) {
      reply = `${supplier.contactName}: "Cash upfront helps our shipping line immediately. I can pass a fair discount straight onto your invoice."`;
    } else {
      reply = `${supplier.contactName}: "We run lean direct margins. Prepay upfront or commit to standing orders and we can sharpen the price."`;
    }
  }

  return { tactics, strength, reply };
}

/**
 * Sends player's free-text offer to the Cloudflare Pages Function `/api/negotiate`
 * (Gemini API with secret server key), falling back seamlessly to offline classification.
 */
export async function negotiateWithSupplier(
  category: SupplyCategory,
  supplierType: SupplierType,
  message: string,
  prevDeal: NegotiationDeal,
  context: { monthLabel: string; orderQty: number },
): Promise<{ result: NegotiationResult; nextDeal: NegotiationDeal }> {
  const supplier = SUPPLIERS[category][supplierType];

  try {
    const res = await fetch('/api/negotiate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category,
        supplierType,
        supplierName: supplier.name,
        contactName: supplier.contactName,
        traits: supplier.traitsSummary,
        message,
        monthLabel: context.monthLabel,
        orderQty: context.orderQty,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as RawModelResponse;
      const rawTactics = Array.isArray(data.tactics) ? data.tactics : [];
      const parsedTactics = rawTactics.filter(
        (t): t is NegotiationTactic =>
          typeof t === 'string' && VALID_TACTICS.has(t as NegotiationTactic),
      );
      const strength =
        typeof data.strength === 'number' && Number.isFinite(data.strength) ? data.strength : 0.65;
      const reply =
        typeof data.reply === 'string' && data.reply.trim().length > 0
          ? data.reply.trim()
          : classifyOfferOffline(category, supplierType, message).reply;

      return computeNegotiationOutcome(
        category,
        supplierType,
        parsedTactics.length > 0 ? parsedTactics : ['other'],
        strength,
        reply,
        prevDeal,
        'gemini',
      );
    }
  } catch {
    // Expected in local Vite dev without Cloudflare Functions proxy -> clean offline fallback
  }

  const offline = classifyOfferOffline(category, supplierType, message);
  return computeNegotiationOutcome(
    category,
    supplierType,
    offline.tactics,
    offline.strength,
    offline.reply,
    prevDeal,
    'offline',
  );
}
