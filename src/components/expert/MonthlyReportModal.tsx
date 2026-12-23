import React from 'react';
import { ArrowRight, BookOpen, Star, TrendingDown, TrendingUp } from 'lucide-react';
import type { MonthlyReport } from '../../engine/expert/types.ts';
import { soundEngine } from '../../engine/soundEngine.ts';
import { AutoFitBox } from '../game/AutoFitBox.tsx';

interface MonthlyReportModalProps {
  report: MonthlyReport;
  nextMonthLabel: string;
  onContinue: () => void;
}

/**
 * Opening Monthly Cause Report (B9):
 * Shown first at the start of every month (Month 2+) explaining WHY numbers moved,
 * not just raw totals.
 */
export const MonthlyReportModal: React.FC<MonthlyReportModalProps> = ({
  report,
  nextMonthLabel,
  onContinue,
}) => {
  const profitable = report.netProfit >= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C120C]/78 p-2 sm:p-4 backdrop-blur-sm">
      <AutoFitBox padding={10} className="w-[min(96vw,840px)]">
        <div className="animate-modal-pop overflow-hidden rounded-3xl border-[4px] border-[#5C3A21] bg-[#FFFBF5] text-[#2B1B12] shadow-2xl">
          {/* Cashbook Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#2B1B12] px-5 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <BookOpen className="h-5 w-5 text-[#F5C16C]" />
              <div>
                <p className="font-mono-cozy text-[10px] font-bold tracking-widest text-[#E6B87A] uppercase">
                  Month {report.month} Cashbook · {report.dateLabel}
                </p>
                <h2 className="font-serif-cozy text-lg sm:text-xl font-bold">
                  Last Month’s P&amp;L &amp; Cause Breakdown
                </h2>
              </div>
            </div>

            <div
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-mono-cozy text-sm font-extrabold ${
                profitable ? 'bg-[#1F5C3F] text-[#C8F5DC]' : 'bg-[#7D2218] text-[#FFD7D2]'
              }`}
            >
              {profitable ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )}
              <span>
                {profitable ? '+' : '-'}${Math.abs(Math.round(report.netProfit)).toLocaleString('en-US')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 p-4 sm:grid-cols-12">
            {/* Left 7 cols: Cause Bullets + Product Sales Summary */}
            <div className="space-y-3 sm:col-span-7">
              <div className="rounded-2xl border-2 border-[#E6B87A]/60 bg-[#FFF8EE] p-3.5">
                <p className="text-[10px] font-extrabold tracking-wider text-[#8C5427] uppercase">
                  What Drove Last Month’s Numbers
                </p>
                <ul className="mt-2 space-y-1.5 text-xs font-semibold text-[#2B1B12]">
                  {report.causes.slice(0, 5).map((c, idx) => (
                    <li key={idx} className="flex items-start gap-2 leading-snug">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D46A28]" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Compact Product Sold vs Unmet */}
              <div className="grid grid-cols-4 gap-1.5 font-mono-cozy text-[11px]">
                {report.products.map((p) => (
                  <div
                    key={p.id}
                    className={`rounded-xl border px-2 py-1.5 ${
                      !p.active
                        ? 'border-[#EFE3D3] bg-[#F8F2E9] opacity-50'
                        : p.unmet > 0
                          ? 'border-[#C44536]/45 bg-[#FDF1EF]'
                          : 'border-[#E7D8C3] bg-white'
                    }`}
                  >
                    <p className="truncate font-sans text-[10px] font-bold text-[#634A3A]">
                      {p.name.split(' ')[0]}
                    </p>
                    <p className="font-extrabold text-[#2B1B12]">{p.sold}</p>
                    {p.unmet > 0 && (
                      <p className="text-[9px] font-extrabold text-[#C44536]">-{p.unmet} lost</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Right 5 cols: Key Ledger Totals */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#DFCBB1] bg-[#FAF4EB] p-3.5 sm:col-span-5">
              <div className="space-y-1.5 font-mono-cozy text-xs">
                <div className="flex justify-between">
                  <span className="font-sans text-[#634A3A]">Gross Revenue</span>
                  <strong className="text-[#2F7D57]">
                    +${Math.round(report.totalRevenue).toLocaleString('en-US')}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-[#634A3A]">Supplies (Beans/Milk/Pastry)</span>
                  <strong>
                    -$
                    {Math.round(
                      report.invoices.beansBill +
                        report.invoices.milkBill +
                        report.invoices.pastryBill +
                        report.invoices.emergencyRestockBill,
                    ).toLocaleString('en-US')}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-[#634A3A]">Wages + Overtime</span>
                  <strong>
                    -$
                    {Math.round(
                      report.invoices.wagesBill + report.invoices.overtimeBill,
                    ).toLocaleString('en-US')}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-[#634A3A]">Rent, Util., Fees &amp; Int.</span>
                  <strong>
                    -$
                    {Math.round(
                      report.invoices.rentBill +
                        report.invoices.utilitiesBill +
                        report.invoices.insuranceBill +
                        report.invoices.cardFeesBill +
                        report.invoices.interestBill +
                        report.invoices.marketingBill,
                    ).toLocaleString('en-US')}
                  </strong>
                </div>
                <div className="flex justify-between border-t border-[#DFCBB1] pt-1.5 text-sm">
                  <span className="font-sans font-extrabold">Ending Cash</span>
                  <strong className="text-[#2B1B12]">
                    ${Math.round(report.endingCash).toLocaleString('en-US')}
                  </strong>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-1.5 border-t border-[#E7D8C3] pt-2.5 text-center font-mono-cozy text-[11px]">
                <div className="rounded-lg bg-white px-2 py-1">
                  <p className="font-sans text-[9px] font-bold text-[#7A614F]">Rating</p>
                  <p className="inline-flex items-center gap-0.5 font-extrabold text-[#D46A28]">
                    <Star className="h-3 w-3 fill-[#F5C16C] text-[#D46A28]" />
                    {report.rating.toFixed(1)}
                  </p>
                </div>
                <div className="rounded-lg bg-white px-2 py-1">
                  <p className="font-sans text-[9px] font-bold text-[#7A614F]">Morale</p>
                  <p className="font-extrabold">{Math.round(report.avgMorale)}</p>
                </div>
                <div className="rounded-lg bg-white px-2 py-1">
                  <p className="font-sans text-[9px] font-bold text-[#7A614F]">Trust</p>
                  <p className="font-extrabold text-[#2F7D57]">{report.trust}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#E7D8C3] bg-[#FAF2E6] px-5 py-3">
            <span className="text-xs font-medium text-[#6B5140]">
              Spoilage waste: ${Math.round(report.invoices.wasteValue).toLocaleString('en-US')} ·
              Active staff: {report.staffCount}
            </span>
            <button
              type="button"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                onContinue();
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#D46A28] px-5 py-2 text-xs sm:text-sm font-extrabold text-white shadow-md transition hover:bg-[#B8571C]"
            >
              <span>Step onto Café Floor ({nextMonthLabel})</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </AutoFitBox>
    </div>
  );
};
