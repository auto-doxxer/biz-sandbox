import React, { useState } from 'react';
import { ClipboardList, FileText, Receipt, X } from 'lucide-react';
import { EXPERT_CONFIG, SUPPLIERS } from '../../engine/expert/config.ts';
import { getCurrentInvoicePrices, getExpertMacroTable } from '../../engine/expert/engine.ts';
import type { ExpertGameState, ExpertLevers } from '../../engine/expert/types.ts';
import { soundEngine } from '../../engine/soundEngine.ts';
import { AutoFitBox } from '../game/AutoFitBox.tsx';

interface CashDrawerModalProps {
  state: ExpertGameState;
  levers: ExpertLevers;
  onClose: () => void;
}

export const CashDrawerModal: React.FC<CashDrawerModalProps> = ({ state, levers, onClose }) => {
  const [tab, setTab] = useState<'current' | 'last'>('current');
  const table = getExpertMacroTable();
  const t = Math.min(state.month - 1, table.months.length - 1);
  const cpiLag = table.cpiRatio[Math.max(0, t - 1)];
  const rentIndex = state.month >= 13 ? table.cpiRatio[12] : table.cpiRatio[0];

  const selectedSuppliers = {
    beans: levers.supplies.beans.supplier,
    milk: levers.supplies.milk.supplier,
    pastry: levers.supplies.pastry.supplier,
  };
  const inv = getCurrentInvoicePrices(
    state.month,
    selectedSuppliers,
    state.negotiations,
    state.beanContract,
  );

  const lastReport = state.history[state.history.length - 1];
  const rentEst = Math.round(EXPERT_CONFIG.baseRent * rentIndex);
  const utilEst = Math.round(EXPERT_CONFIG.baseUtilities * cpiLag);
  const muffinWholesale = (1.3 * inv.pastryPriceIndex).toFixed(2);
  const croissantWholesale = (1.5 * inv.pastryPriceIndex).toFixed(2);
  const sandwichWholesale = (3.4 * inv.pastryPriceIndex).toFixed(2);
  const payrollEst = Math.round(state.staff.length * 160 * levers.hourlyWage);
  const totalFixedEst = rentEst + utilEst + EXPERT_CONFIG.insurancePerMonth + payrollEst;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C120C]/75 p-2 sm:p-4 backdrop-blur-sm">
      <AutoFitBox padding={10} className="w-[min(96vw,840px)]">
        <div className="animate-modal-pop overflow-hidden rounded-3xl border-[4px] border-[#6B442A] bg-[#FFFBF5] text-[#2B1B12] shadow-2xl">
          {/* Clean Header */}
          <div className="flex items-center justify-between gap-2 bg-[#3A2416] px-5 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <Receipt className="h-5 w-5 text-[#F5C16C]" />
              <div>
                <p className="font-mono-cozy text-[10px] font-bold tracking-widest text-[#E6B87A] uppercase">
                  Cash Drawer · Raw Invoices &amp; Bills
                </p>
                <h2 className="font-serif-cozy text-lg font-bold">
                  Supplier Sheets, Rent &amp; Counter Recipes
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="cursor-pointer rounded-xl bg-white/10 p-1.5 text-white hover:bg-white/20"
              aria-label="Close Cash Drawer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Dedicated Full-Width Segmented Tab Bar */}
          <div className="grid grid-cols-2 gap-2.5 border-b border-[#E7D8C3] bg-[#F5EBDC] px-4 py-2.5">
            <button
              type="button"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                setTab('current');
              }}
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 text-xs sm:text-sm font-extrabold transition ${
                tab === 'current'
                  ? 'border-[#D46A28] bg-[#FFFBF5] text-[#2B1B12] shadow-md'
                  : 'border-transparent bg-[#EBE0CE]/75 text-[#634A3A] hover:bg-[#FFFBF5]/70'
              }`}
            >
              <FileText className="h-4 w-4 text-[#D46A28]" />
              <span>This Month’s Invoice Rates &amp; Recipes</span>
            </button>

            <button
              type="button"
              disabled={!lastReport}
              onMouseEnter={() => {
                if (lastReport) soundEngine.playHover();
              }}
              onClick={() => {
                soundEngine.playClick();
                setTab('last');
              }}
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 text-xs sm:text-sm font-extrabold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                tab === 'last'
                  ? 'border-[#D46A28] bg-[#FFFBF5] text-[#2B1B12] shadow-md'
                  : 'border-transparent bg-[#EBE0CE]/75 text-[#634A3A] hover:bg-[#FFFBF5]/70'
              }`}
            >
              <ClipboardList className="h-4 w-4 text-[#2F7D57]" />
              <span>
                {lastReport
                  ? `Last Month Paid (${lastReport.dateLabel})`
                  : 'Last Month Receipts (Available M2+)'}
              </span>
            </button>
          </div>

          {tab === 'current' ? (
            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
              <div className="space-y-2.5">
                <div className="rounded-2xl border border-[#DFCBB1] bg-[#FAF4EB] p-3.5">
                  <p className="text-[10px] font-extrabold tracking-wider text-[#8C5427] uppercase">
                    Active Supplier Invoice Rates (Month {state.month})
                  </p>
                  <div className="mt-2 space-y-1.5 font-mono-cozy text-xs">
                    <div className="flex justify-between">
                      <span>Roasted Beans ({SUPPLIERS.beans[selectedSuppliers.beans].contactName})</span>
                      <strong className="text-[#2B1B12]">${inv.beanPricePerLb.toFixed(2)} / lb</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Whole Milk ({SUPPLIERS.milk[selectedSuppliers.milk].contactName})</span>
                      <strong className="text-[#2B1B12]">${inv.milkPricePerGal.toFixed(2)} / gal</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        Pastries ({SUPPLIERS.pastry[selectedSuppliers.pastry].contactName})
                        {inv.eggShockActive ? ' +25% eggs!' : ''}
                      </span>
                      <strong className="text-[#2B1B12]">
                        ${muffinWholesale} / ${croissantWholesale} / ${sandwichWholesale}
                      </strong>
                    </div>
                    <p className="font-sans text-[10px] text-[#7A614F]">
                      (Muffin / Croissant / Breakfast Sandwich per unit)
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#DFCBB1] bg-[#FAF4EB] p-3.5">
                  <p className="text-[10px] font-extrabold tracking-wider text-[#8C5427] uppercase">
                    Fixed Monthly Bills &amp; Payroll
                  </p>
                  <div className="mt-2 space-y-1.5 font-mono-cozy text-xs">
                    <div className="flex justify-between">
                      <span>Shop Lease Rent (CPI July)</span>
                      <strong>${rentEst.toLocaleString('en-US')}/mo</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Utilities (CPI lag 1m)</span>
                      <strong>${utilEst.toLocaleString('en-US')}/mo</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Insurance + Card Fees</span>
                      <strong>$250 + 2.5% rev</strong>
                    </div>
                    <div className="flex justify-between border-t border-[#E6D6C0] pt-1.5">
                      <span>Payroll ({state.staff.length} staff × 160h)</span>
                      <strong>
                        ${Math.round(state.staff.length * 160 * levers.hourlyWage).toLocaleString('en-US')}/mo
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF8EE] p-3.5">
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-[#8C5427] uppercase">
                    <FileText className="h-3.5 w-3.5" />
                    Counter Recipe Card (Do Your Own Math!)
                  </p>
                  <ul className="mt-2 space-y-1 text-xs font-semibold text-[#4A3222]">
                    <li>• House Latte: 0.04 lb beans + 0.07 gal milk + $0.15 cup</li>
                    <li>• Drip Coffee: 0.03 lb beans + $0.12 cup</li>
                    <li>• Cold Brew: 0.05 lb beans + $0.15 cup</li>
                    <li>• Artisan Tea: $0.25 tea leaf + $0.15 cup</li>
                    <li>• Bagged Beans (1 lb): 1.10 lb beans + $0.80 bag</li>
                    <li>• Muffin / Croissant / Sandwich: ready-made wholesale units</li>
                    <li>• Every drink: + $0.35 other supplies (lid, sleeve, sugar, napkin, filter)</li>
                  </ul>
                  <p className="mt-2 rounded-xl border border-[#E6B87A]/70 bg-[#FFF3DF] px-2.5 py-1.5 text-[11px] font-semibold leading-snug text-[#6B442A]">
                    Why drinks sell far above raw ingredient cost: coffee shops pay{' '}
                    <strong>~${totalFixedEst.toLocaleString('en-US')}/mo</strong> in rent, payroll,
                    utilities &amp; insurance (~$2.80–$3.20 fixed overhead per cup!).
                  </p>
                </div>

                <div className="rounded-2xl border border-[#2F7D57]/35 bg-[#F2FAF5] p-3.5 text-xs">
                  <p className="text-[10px] font-extrabold tracking-wider text-[#1F5C3F] uppercase">
                    Active Contracts &amp; Commitments
                  </p>
                  <div className="mt-1.5 space-y-1 font-medium text-[#1F3F2E]">
                    <p>
                      • Bean Price Lock:{' '}
                      <strong>
                        {state.beanContract.active
                          ? `Active ($${state.beanContract.lockedPricePerLb.toFixed(2)}/lb · ${state.beanContract.monthsRemaining} mo left)`
                          : 'None (Spot pricing)'}
                      </strong>
                    </p>
                    <p>
                      • Office Catering:{' '}
                      <strong>
                        {state.cateringContract.active
                          ? `Active (${state.cateringContract.monthsRemaining} mo left @ $${state.cateringContract.lockedLattePrice.toFixed(2)} latte)`
                          : 'None'}
                      </strong>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : lastReport ? (
            <div className="p-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 font-mono-cozy text-xs">
                {[
                  ['Beans Invoice', lastReport.invoices.beansBill],
                  ['Milk Invoice', lastReport.invoices.milkBill],
                  ['Pastries Invoice', lastReport.invoices.pastryBill],
                  ['Emergency Restock', lastReport.invoices.emergencyRestockBill],
                  ['Wages + Overtime', lastReport.invoices.wagesBill + lastReport.invoices.overtimeBill],
                  ['Rent + Utilities + Ins.', lastReport.invoices.rentBill + lastReport.invoices.utilitiesBill + lastReport.invoices.insuranceBill],
                  ['Card Fees (2.5%)', lastReport.invoices.cardFeesBill],
                  ['Marketing + Hiring', lastReport.invoices.marketingBill + lastReport.invoices.hiringBill],
                  ['Loan Interest', lastReport.invoices.interestBill],
                ].map(([label, amt]) => (
                  <div
                    key={String(label)}
                    className="rounded-xl border border-[#E7D8C3] bg-[#FAF4EB] p-2.5"
                  >
                    <p className="font-sans text-[10px] font-bold text-[#7A614F] uppercase">
                      {label}
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-[#2B1B12]">
                      ${Math.round(Number(amt)).toLocaleString('en-US')}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between rounded-xl border border-[#DFCBB1] bg-[#FFF8EE] px-4 py-2 text-xs font-bold">
                <span>
                  Spoilage Waste Last Month: ${Math.round(lastReport.invoices.wasteValue).toLocaleString('en-US')}
                </span>
                <span className="text-[#2F7D57]">
                  CD Interest Earned: +${Math.round(lastReport.invoices.depositInterestEarned).toLocaleString('en-US')}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </AutoFitBox>
    </div>
  );
};
