import React, { useState } from 'react';
import {
  CheckCircle2,
  Coffee,
  Croissant,
  Lock,
  MessageSquare,
  Milk,
  Minus,
  Phone,
  Plus,
  Send,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import { EXPERT_CONFIG, SUPPLIERS } from '../../engine/expert/config.ts';
import { getCurrentInvoicePrices, getTotalBeansLbs } from '../../engine/expert/engine.ts';
import { negotiateWithSupplier } from '../../engine/expert/negotiation.ts';
import type {
  ExpertGameState,
  ExpertLevers,
  NegotiationDeal,
  SupplierType,
  SupplyCategory,
} from '../../engine/expert/types.ts';
import { soundEngine } from '../../engine/soundEngine.ts';
import { AutoFitBox } from '../game/AutoFitBox.tsx';

interface SupplierPhoneModalProps {
  state: ExpertGameState;
  levers: ExpertLevers;
  monthLabel: string;
  hasCateringOffer: boolean;
  hasEquipmentLeaseOffer: boolean;
  onChangeLevers: (next: ExpertLevers) => void;
  onUpdateNegotiation: (category: SupplyCategory, nextDeal: NegotiationDeal) => void;
  onClose: () => void;
}

const SUPPLIER_TYPES: SupplierType[] = ['family', 'wholesaler', 'importer'];

export const SupplierPhoneModal: React.FC<SupplierPhoneModalProps> = ({
  state,
  levers,
  monthLabel,
  hasCateringOffer,
  hasEquipmentLeaseOffer,
  onChangeLevers,
  onUpdateNegotiation,
  onClose,
}) => {
  const [cat, setCat] = useState<SupplyCategory>('beans');
  const [offerText, setOfferText] = useState('');
  const [sending, setSending] = useState(false);
  const [lastSource, setLastSource] = useState<'gemini' | 'offline' | null>(null);

  const selectedType = levers.supplies[cat].supplier;
  const activeSupplier = SUPPLIERS[cat][selectedType];
  const deal = state.negotiations[cat];
  const sameSupplierDeal =
    deal.supplier === selectedType
      ? deal
      : { supplier: selectedType, discountPct: 0, attemptsThisMonth: 0, lockedOutThisMonth: false };

  const invPrices = getCurrentInvoicePrices(
    state.month,
    {
      beans: levers.supplies.beans.supplier,
      milk: levers.supplies.milk.supplier,
      pastry: levers.supplies.pastry.supplier,
    },
    state.negotiations,
    state.beanContract,
  );

  const totalBeans = Math.round(getTotalBeansLbs(state));
  const totalMilk = Math.round(state.milkGal);

  const stockInfo =
    cat === 'beans'
      ? {
          unit: 'lbs',
          step: 20,
          max: 800,
          onHand: `${totalBeans} lbs on hand (~${(totalBeans / 55).toFixed(1)} wks · lasts 3 mos)`,
          unitPrice: `$${invPrices.beanPricePerLb.toFixed(2)}/lb`,
        }
      : cat === 'milk'
        ? {
            unit: 'gal',
            step: 10,
            max: 400,
            onHand: `${totalMilk} gal on hand (~${(totalMilk / 32).toFixed(1)} wks · 50% leftover spoils)`,
            unitPrice: `$${invPrices.milkPricePerGal.toFixed(2)}/gal`,
          }
        : {
            unit: 'units',
            step: 50,
            max: 3000,
            onHand: `${state.pastryUnits} units on hand (100% leftover spoils at month end)`,
            unitPrice: `~$${(1.72 * invPrices.pastryPriceIndex).toFixed(2)}/unit`,
          };

  const setCategoryLever = (patch: Partial<ExpertLevers['supplies'][SupplyCategory]>) => {
    onChangeLevers({
      ...levers,
      supplies: {
        ...levers.supplies,
        [cat]: { ...levers.supplies[cat], ...patch },
      },
    });
  };

  const handleSendNegotiation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerText.trim() || sending || sameSupplierDeal.lockedOutThisMonth) return;
    setSending(true);
    soundEngine.playClick();
    const { result, nextDeal } = await negotiateWithSupplier(
      cat,
      selectedType,
      offerText.trim(),
      sameSupplierDeal,
      { monthLabel, orderQty: levers.supplies[cat].orderQty },
    );
    setLastSource(result.source);
    onUpdateNegotiation(cat, nextDeal);
    setOfferText('');
    setSending(false);
    if (result.lockedOut || result.discountAwardedPct < 0) soundEngine.playWrong();
    else if (result.discountAwardedPct > 0) soundEngine.playCorrect();
  };

  const categoryTabs: Array<{
    id: SupplyCategory;
    label: string;
    stockTag: string;
    orderTag: string;
    icon: typeof Coffee;
  }> = [
    {
      id: 'beans',
      label: 'Coffee Beans',
      stockTag: `${totalBeans} lb stock`,
      orderTag: `Order +${levers.supplies.beans.orderQty} lb`,
      icon: Coffee,
    },
    {
      id: 'milk',
      label: 'Whole Milk',
      stockTag: `${totalMilk} gal stock`,
      orderTag: `Order +${levers.supplies.milk.orderQty} gal`,
      icon: Milk,
    },
    {
      id: 'pastry',
      label: 'Pastries & Food',
      stockTag: `0 leftover`,
      orderTag: `Order +${levers.supplies.pastry.orderQty} units`,
      icon: Croissant,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C120C]/76 p-2 sm:p-4 backdrop-blur-sm">
      <AutoFitBox padding={10} className="w-[min(96vw,920px)]">
        <div className="animate-modal-pop overflow-hidden rounded-3xl border-[4px] border-[#4A3222] bg-[#FFFBF5] text-[#2B1B12] shadow-2xl">
          {/* Clean Header — Title & Close Only */}
          <div className="flex items-center justify-between gap-2 bg-[#2B1B12] px-5 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <Phone className="h-5 w-5 text-[#F5C16C]" />
              <div>
                <p className="font-mono-cozy text-[10px] font-bold tracking-widest text-[#E6B87A] uppercase">
                  Supplier Phone · Order &amp; Haggle
                </p>
                <h2 className="font-serif-cozy text-lg font-bold">
                  Choose Suppliers, Quantities &amp; Negotiate Discounts
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="cursor-pointer rounded-xl bg-white/10 p-1.5 text-white transition hover:bg-white/20"
              aria-label="Close Supplier Phone"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Dedicated Full-Width Segmented Category Bar (Impossible to Miss!) */}
          <div className="grid grid-cols-3 gap-2 border-b border-[#E7D8C3] bg-[#F5EBDC] px-4 py-2.5">
            {categoryTabs.map((t) => {
              const Icon = t.icon;
              const active = cat === t.id;
              const tabDeal = state.negotiations[t.id];
              const hasDiscount =
                tabDeal.supplier === levers.supplies[t.id].supplier && tabDeal.discountPct > 0;
              const hasSurcharge =
                tabDeal.supplier === levers.supplies[t.id].supplier && tabDeal.discountPct < 0;
              return (
                <button
                  key={t.id}
                  type="button"
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.playClick();
                    setCat(t.id);
                  }}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2 text-left transition ${
                    active
                      ? 'border-[#D46A28] bg-[#FFFBF5] shadow-md'
                      : 'border-transparent bg-[#EBE0CE]/75 text-[#634A3A] hover:bg-[#FFFBF5]/70'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        active ? 'bg-[#D46A28] text-white' : 'bg-[#DFCBB1] text-[#5C3A21]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#2B1B12]">{t.label}</p>
                      <p className="truncate font-mono-cozy text-[10px] font-bold text-[#7A614F]">
                        {t.orderTag}
                      </p>
                    </div>
                  </div>
                  {hasDiscount && (
                    <span className="shrink-0 rounded-full bg-[#2F7D57] px-2 py-0.5 font-mono-cozy text-[10px] font-extrabold text-white">
                      -{Math.round(tabDeal.discountPct * 100)}%
                    </span>
                  )}
                  {hasSurcharge && (
                    <span className="shrink-0 rounded-full bg-[#C44536] px-2 py-0.5 font-mono-cozy text-[10px] font-extrabold text-white">
                      +{Math.round(Math.abs(tabDeal.discountPct) * 100)}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3.5 p-4 sm:grid-cols-12">
            {/* Left 7 cols: 3 Supplier Cards + Order Qty + Contracts */}
            <div className="space-y-2.5 sm:col-span-7">
              <div className="flex items-center justify-between rounded-xl border border-[#E7D8C3] bg-[#FAF4EB] px-3 py-2 text-xs">
                <span className="font-bold text-[#4A3222]">{stockInfo.onHand}</span>
                <span className="font-mono-cozy font-extrabold text-[#D46A28]">
                  {stockInfo.unitPrice}
                </span>
              </div>

              {/* 3 Supplier Choices */}
              <div className="grid grid-cols-3 gap-2">
                {SUPPLIER_TYPES.map((st) => {
                  const sup = SUPPLIERS[cat][st];
                  const active = selectedType === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setCategoryLever({ supplier: st });
                      }}
                      className={`flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-2.5 text-left transition ${
                        active
                          ? 'border-[#D46A28] bg-[#FFF5EA] shadow-sm'
                          : 'border-[#E7D8C3] bg-white hover:border-[#C7A078]'
                      }`}
                    >
                      <div>
                        <p className="text-[10px] font-extrabold text-[#8C5427] uppercase">
                          {sup.typeLabel}
                        </p>
                        <p className="mt-0.5 text-xs font-extrabold leading-tight text-[#2B1B12]">
                          {sup.name}
                        </p>
                      </div>
                      <div className="mt-2 space-y-0.5 font-mono-cozy text-[10px] font-bold text-[#634A3A]">
                        <p>Price: {Math.round(sup.priceFactor * 100)}%</p>
                        <p>Late risk: {Math.round(sup.lateChance * 100)}%</p>
                        <p>
                          Quality:{' '}
                          <span
                            className={
                              sup.qualityBonus > 0
                                ? 'text-[#2F7D57]'
                                : sup.qualityBonus < 0
                                  ? 'text-[#C44536]'
                                  : ''
                            }
                          >
                            {sup.qualityBonus > 0 ? '+0.2★' : sup.qualityBonus < 0 ? '-0.2★' : '0★'}
                          </span>
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Order Stepper + Options */}
              <div className="rounded-2xl border border-[#DFCBB1] bg-[#FAF4EB] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2B1B12]">
                      <Truck className="h-3.5 w-3.5 text-[#D46A28]" />
                      Order Quantity ({stockInfo.unit})
                    </p>
                    <p className="text-[10px] font-medium text-[#7A614F]">
                      Delivered for this month’s service (late risk cuts shipment 40%).
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setCategoryLever({
                          orderQty: Math.max(0, levers.supplies[cat].orderQty - stockInfo.step),
                        });
                      }}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#DFCBB1] bg-white hover:border-[#D46A28]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-16 text-center font-mono-cozy text-sm font-extrabold text-[#D46A28]">
                      {levers.supplies[cat].orderQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setCategoryLever({
                          orderQty: Math.min(
                            stockInfo.max,
                            levers.supplies[cat].orderQty + stockInfo.step,
                          ),
                        });
                      }}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#DFCBB1] bg-white hover:border-[#D46A28]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Extra toggles */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7D8C3] pt-2 text-[11px]">
                  {cat === 'beans' && !state.beanContract.active && (
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-[#2B1B12]">
                      <input
                        type="checkbox"
                        checked={Boolean(levers.supplies.beans.startBeanLock)}
                        onChange={(e) => setCategoryLever({ startBeanLock: e.target.checked })}
                        className="accent-[#2F7D57]"
                      />
                      <span>
                        Lock 6-mo Bean Price (prepay 2 mos ≈ $
                        {Math.round(
                          EXPERT_CONFIG.beanContractMonthlyLbs * 2 * invPrices.beanPricePerLb,
                        ).toLocaleString('en-US')}
                        )
                      </span>
                    </label>
                  )}

                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-[#634A3A]">
                    <input
                      type="checkbox"
                      checked={levers.autoEmergencyRestock}
                      onChange={(e) =>
                        onChangeLevers({
                          ...levers,
                          autoEmergencyRestock: e.target.checked,
                        })
                      }
                      className="accent-[#D46A28]"
                    />
                    <span>Auto emergency restock (+20% rush cost)</span>
                  </label>
                </div>
              </div>

              {/* Forced Special Offers (M9 Catering / M24 Equipment Lease) */}
              {hasCateringOffer && !state.cateringContract.active && (
                <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#E69F35] bg-[#FFF7E6] px-3 py-2 text-xs">
                  <div>
                    <p className="font-extrabold text-[#7D4A10]">
                      Incoming Offer: Office Tower 6-Mo Catering
                    </p>
                    <p className="text-[11px] text-[#6B5140]">
                      Fixed $4.40 lattes (320/mo) + $3.30 pastries (220/mo) for 6 months.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeLevers({
                        ...levers,
                        acceptCateringOffer: !levers.acceptCateringOffer,
                      });
                    }}
                    className={`shrink-0 cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                      levers.acceptCateringOffer
                        ? 'bg-[#2F7D57] text-white'
                        : 'bg-[#2B1B12] text-[#F5C16C]'
                    }`}
                  >
                    {levers.acceptCateringOffer ? 'Accepted ✓' : 'Accept Deal'}
                  </button>
                </div>
              )}

              {hasEquipmentLeaseOffer && (
                <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#C44536] bg-[#FDF1EF] px-3 py-2 text-xs">
                  <div>
                    <p className="font-extrabold text-[#8E2A1E]">
                      Incoming Offer: Deferred Equipment Lease
                    </p>
                    <p className="text-[11px] text-[#6B5140]">
                      +$2,000 cash today; $8,500 lease commitment starts next month.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeLevers({
                        ...levers,
                        acceptEquipmentLease: !levers.acceptEquipmentLease,
                      });
                    }}
                    className={`shrink-0 cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                      levers.acceptEquipmentLease
                        ? 'bg-[#C44536] text-white'
                        : 'bg-[#2B1B12] text-[#F5C16C]'
                    }`}
                  >
                    {levers.acceptEquipmentLease ? 'Signed ✓' : 'Sign Lease'}
                  </button>
                </div>
              )}
            </div>

            {/* Right 5 cols: Free-Text AI Negotiation Box (B6) */}
            <div className="flex flex-col justify-between rounded-2xl border-2 border-[#DFCBB1] bg-[#FAF4EB] p-3.5 sm:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2B1B12]">
                    <MessageSquare className="h-4 w-4 text-[#D46A28]" />
                    Haggle with {activeSupplier.contactName}
                  </p>
                  {sameSupplierDeal.discountPct > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4EC] px-2 py-0.5 font-mono-cozy text-[10px] font-extrabold text-[#1F5C3F]">
                      <CheckCircle2 className="h-3 w-3" />-
                      {(sameSupplierDeal.discountPct * 100).toFixed(1)}% off
                    </span>
                  )}
                  {sameSupplierDeal.discountPct < 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FCE8E6] px-2 py-0.5 font-mono-cozy text-[10px] font-extrabold text-[#A93226]">
                      +{(Math.abs(sameSupplierDeal.discountPct) * 100).toFixed(1)}% SURCHARGE!
                    </span>
                  )}
                </div>

                <p className="mt-1 text-[11px] font-medium text-[#6B5140]">
                  Trait: <strong className="text-[#2B1B12]">{activeSupplier.traitsSummary}</strong>
                </p>

                <div className="mt-2.5 min-h-[104px] rounded-xl border border-[#E7D8C3] bg-white p-3 text-xs leading-relaxed font-semibold text-[#2B1B12]">
                  {sameSupplierDeal.lastReply ? (
                    <>
                      <p>{sameSupplierDeal.lastReply}</p>
                      {lastSource && (
                        <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#8A6D5A]">
                          <Sparkles className="h-3 w-3 text-[#D46A28]" />
                          {lastSource === 'gemini'
                            ? 'Negotiated via Gemini AI + Engine Discount Rules'
                            : 'Negotiated via Local Trait Engine (max 15% cap)'}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-[#8A6D5A] italic">
                      Pitch your own words below—mention loyalty, bulk volume, upfront cash, or
                      long-term orders depending on who you’re calling. (Max 15% discount.)
                    </p>
                  )}
                </div>
              </div>

              <form onSubmit={handleSendNegotiation} className="mt-3 space-y-2">
                {sameSupplierDeal.lockedOutThisMonth ? (
                  <div className="flex items-center gap-2 rounded-xl border border-[#C44536]/40 bg-[#FCE8E6] px-3 py-2 text-xs font-bold text-[#9A2B1F]">
                    <Lock className="h-4 w-4 shrink-0" />
                    <span>
                      {activeSupplier.contactName} blocked talks for this month!
                      {sameSupplierDeal.discountPct < 0
                        ? ` (+${Math.round(Math.abs(sameSupplierDeal.discountPct) * 100)}% angry surcharge active)`
                        : ''}
                    </span>
                  </div>
                ) : (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={offerText}
                      onChange={(e) => setOfferText(e.target.value)}
                      placeholder={`Write your pitch to ${activeSupplier.contactName}...`}
                      maxLength={220}
                      className="min-w-0 flex-1 rounded-xl border border-[#DFCBB1] bg-white px-3 py-2 text-xs font-semibold text-[#2B1B12] focus:border-[#D46A28] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sending || !offerText.trim()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#D46A28] px-3 py-2 text-xs font-extrabold text-white transition hover:bg-[#B8571C] disabled:opacity-45"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{sending ? '...' : 'Pitch'}</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onClose();
                  }}
                  className="w-full cursor-pointer rounded-xl bg-[#2B1B12] py-2 text-xs font-extrabold text-[#FFFBF5] transition hover:bg-[#3A2416]"
                >
                  Save Orders &amp; Hang Up ✓
                </button>
              </form>
            </div>
          </div>
        </div>
      </AutoFitBox>
    </div>
  );
};
