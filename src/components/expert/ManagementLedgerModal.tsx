import React, { useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Clock,
  Landmark,
  Megaphone,
  Minus,
  PiggyBank,
  Plus,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { EXPERT_CONFIG } from '../../engine/expert/config.ts';
import { getExpertMacroTable } from '../../engine/expert/engine.ts';
import type { ExpertGameState, ExpertLevers } from '../../engine/expert/types.ts';
import { soundEngine } from '../../engine/soundEngine.ts';
import { AutoFitBox } from '../game/AutoFitBox.tsx';

interface ManagementLedgerModalProps {
  state: ExpertGameState;
  levers: ExpertLevers;
  hasSvbAlert: boolean;
  highlightWage?: boolean;
  onChangeLevers: (next: ExpertLevers) => void;
  onClose: () => void;
}

export const ManagementLedgerModal: React.FC<ManagementLedgerModalProps> = ({
  state,
  levers,
  hasSvbAlert,
  highlightWage = false,
  onChangeLevers,
  onClose,
}) => {
  const [tab, setTab] = useState<'staff' | 'finance'>('staff');
  const table = getExpertMacroTable();
  const macro = table.months[Math.min(state.month - 1, table.months.length - 1)];
  const prevMacro = table.months[Math.max(0, state.month - 2)];

  const maxBorrow = Math.max(0, Math.floor((state.creditLimit - state.debt) / 500) * 500);
  const maxRepay = Math.min(state.debt, Math.max(0, Math.floor(state.cash / 500) * 500));
  const maxDeposit = Math.max(0, Math.floor(state.cash / 500) * 500);
  const maxWithdraw = Math.max(0, Math.floor(state.deposits / 500) * 500);

  const nonMayaCount = state.staff.filter((s) => !s.isMaya).length;
  const loanApr = macro.primeRate + EXPERT_CONFIG.loanSpreadOverPrime;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C120C]/75 p-2 sm:p-4 backdrop-blur-sm">
      <AutoFitBox padding={10} className="w-[min(96vw,880px)]">
        <div className="animate-modal-pop overflow-hidden rounded-3xl border-[4px] border-[#5C3A21] bg-[#FFFBF5] text-[#2B1B12] shadow-2xl">
          {/* Clean Header — Title & Close Only */}
          <div className="flex items-center justify-between gap-2 bg-[#2B1B12] px-5 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <Landmark className="h-5 w-5 text-[#F5C16C]" />
              <div>
                <p className="font-mono-cozy text-[10px] font-bold tracking-widest text-[#E6B87A] uppercase">
                  Shop Management Ledger
                </p>
                <h2 className="font-serif-cozy text-lg font-bold">
                  Staff, Wages, Hours, Marketing &amp; Banking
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
              aria-label="Close Management Ledger"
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
                setTab('staff');
              }}
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 text-xs sm:text-sm font-extrabold transition ${
                tab === 'staff'
                  ? 'border-[#D46A28] bg-[#FFFBF5] text-[#2B1B12] shadow-md'
                  : 'border-transparent bg-[#EBE0CE]/75 text-[#634A3A] hover:bg-[#FFFBF5]/70'
              }`}
            >
              <Users className="h-4 w-4 text-[#2F7D57]" />
              <span>Staff, Wages &amp; Hours ({state.staff.length} active)</span>
            </button>

            <button
              type="button"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                setTab('finance');
              }}
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 text-xs sm:text-sm font-extrabold transition ${
                tab === 'finance'
                  ? 'border-[#D46A28] bg-[#FFFBF5] text-[#2B1B12] shadow-md'
                  : 'border-transparent bg-[#EBE0CE]/75 text-[#634A3A] hover:bg-[#FFFBF5]/70'
              }`}
            >
              <Banknote className="h-4 w-4 text-[#D46A28]" />
              <span>Marketing, Loans &amp; CD Savings</span>
              {hasSvbAlert && state.deposits > EXPERT_CONFIG.svbInsuredDepositLimit && (
                <span className="rounded-full bg-[#C44536] px-2 py-0.5 text-[10px] text-white">
                  SVB!
                </span>
              )}
            </button>
          </div>

          {tab === 'staff' ? (
            <div className="grid grid-cols-1 gap-3.5 p-4 sm:grid-cols-12">
              {/* Left: Named Roster + Morale */}
              <div className="space-y-2 sm:col-span-6">
                <div className="flex items-center justify-between">
                  <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#4A3222] uppercase">
                    <Users className="h-4 w-4 text-[#2F7D57]" />
                    Active Team ({state.staff.length})
                  </p>
                  {state.pendingHires > 0 && (
                    <span className="rounded-full bg-[#E6F4EC] px-2 py-0.5 text-[10px] font-extrabold text-[#1F5C3F]">
                      +{state.pendingHires} arriving next mo
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  {state.staff.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-xl border border-[#E7D8C3] bg-[#FAF4EB] px-3 py-2"
                    >
                      <div>
                        <p className="text-xs font-extrabold text-[#2B1B12]">
                          {m.name}{' '}
                          <span className="font-medium text-[#7A614F]">
                            · {m.isMaya ? 'Head Barista' : 'Barista'}
                          </span>
                        </p>
                        {m.isMaya && m.morale < 35 && (
                          <p className="text-[10px] font-bold text-[#C44536]">
                            Warning: Maya quits permanently if morale stays &lt;25!
                          </p>
                        )}
                      </div>
                      <div className="w-24">
                        <div className="flex justify-between font-mono-cozy text-[10px] font-bold">
                          <span>Morale</span>
                          <span>{Math.round(m.morale)}</span>
                        </div>
                        <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5D5C3]">
                          <div
                            className={`h-full rounded-full ${
                              m.morale >= 60
                                ? 'bg-[#2F7D57]'
                                : m.morale >= 35
                                  ? 'bg-[#E69F35]'
                                  : 'bg-[#C44536]'
                            }`}
                            style={{ width: `${Math.max(4, m.morale)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  {state.mayaStatus === 'quit' && (
                    <p className="rounded-xl border border-[#C44536]/30 bg-[#FCE8E6] px-3 py-1.5 text-[11px] font-bold text-[#8E2A1E]">
                      Maya resigned permanently.
                    </p>
                  )}
                </div>
              </div>

              {/* Right: Wage, Hiring, Hours, Overtime */}
              <div className="space-y-2.5 sm:col-span-6">
                <div
                  className={`rounded-2xl border p-3 transition ${
                    highlightWage
                      ? 'border-[#D46A28] bg-[#FFF4E2] ring-4 ring-[#F5C16C]/80'
                      : 'border-[#DFCBB1] bg-[#FAF4EB]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                        <span>Hourly Wage</span>
                        {highlightWage && (
                          <span className="rounded-full bg-[#D46A28] px-2 py-0.5 text-[9px] text-white uppercase">
                            Compare vs Market
                          </span>
                        )}
                      </p>
                      <p
                        className={`text-[10px] ${
                          highlightWage
                            ? 'font-extrabold text-[#9A4215]'
                            : 'font-medium text-[#7A614F]'
                        }`}
                      >
                        Local market wage: ${state.marketWage.toFixed(2)}/h ($0 = full walkout!)
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onChangeLevers({
                            ...levers,
                            hourlyWage: Math.max(0, Math.round((levers.hourlyWage - 0.5) * 100) / 100),
                          });
                        }}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#DFCBB1] bg-white hover:border-[#D46A28]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-15 text-center font-mono-cozy text-sm font-extrabold text-[#D46A28]">
                        ${levers.hourlyWage.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onChangeLevers({
                            ...levers,
                            hourlyWage: Math.min(35, Math.round((levers.hourlyWage + 0.5) * 100) / 100),
                          });
                        }}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#DFCBB1] bg-white hover:border-[#D46A28]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Aligned Hire & Layoff Cards */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex flex-col justify-between rounded-2xl border border-[#DFCBB1] bg-[#FAF4EB] p-3">
                    <div>
                      <p className="text-xs font-extrabold">Hire ($300/post)</p>
                      <p className="text-[10px] text-[#7A614F]">
                        Arrives next mo {prevMacro.unemploymentRate < 4.5 ? '(50% fill!)' : ''}
                      </p>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeLevers({
                            ...levers,
                            hireCount: Math.max(0, levers.hireCount - 1),
                          })
                        }
                        className="cursor-pointer rounded-lg border border-[#DFCBB1] bg-white px-2.5 py-0.5 text-xs font-bold hover:border-[#D46A28]"
                      >
                        -
                      </button>
                      <span className="font-mono-cozy text-sm font-extrabold text-[#2F7D57]">
                        +{levers.hireCount}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeLevers({
                            ...levers,
                            hireCount: Math.min(3, levers.hireCount + 1),
                          })
                        }
                        className="cursor-pointer rounded-lg border border-[#DFCBB1] bg-white px-2.5 py-0.5 text-xs font-bold hover:border-[#D46A28]"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between rounded-2xl border border-[#DFCBB1] bg-[#FAF4EB] p-3">
                    <div>
                      <p className="text-xs font-extrabold">Lay Off Staff</p>
                      <p className="text-[10px] text-[#7A614F]">Cuts payroll; lowers morale</p>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeLevers({
                            ...levers,
                            fireCount: Math.max(0, levers.fireCount - 1),
                          })
                        }
                        className="cursor-pointer rounded-lg border border-[#DFCBB1] bg-white px-2.5 py-0.5 text-xs font-bold hover:border-[#D46A28]"
                      >
                        -
                      </button>
                      <span className="font-mono-cozy text-sm font-extrabold text-[#C44536]">
                        -{levers.fireCount}
                      </span>
                      <button
                        type="button"
                        disabled={levers.fireCount >= nonMayaCount}
                        onClick={() =>
                          onChangeLevers({
                            ...levers,
                            fireCount: Math.min(nonMayaCount, levers.fireCount + 1),
                          })
                        }
                        className="cursor-pointer rounded-lg border border-[#DFCBB1] bg-white px-2.5 py-0.5 text-xs font-bold hover:border-[#D46A28] disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Opening Hours + Overtime */}
                <div className="rounded-2xl border border-[#DFCBB1] bg-[#FAF4EB] p-3">
                  <div className="flex items-center justify-between">
                    <p className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                      <Clock className="h-3.5 w-3.5 text-[#8C5427]" />
                      Opening Hours / Day
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeLevers({
                            ...levers,
                            openingHoursPerDay: Math.max(6, levers.openingHoursPerDay - 1),
                          })
                        }
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#DFCBB1] bg-white hover:border-[#D46A28]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-12 text-center font-mono-cozy text-sm font-extrabold text-[#2B1B12]">
                        {levers.openingHoursPerDay}h
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeLevers({
                            ...levers,
                            openingHoursPerDay: Math.min(14, levers.openingHoursPerDay + 1),
                          })
                        }
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#DFCBB1] bg-white hover:border-[#D46A28]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-[11px] font-bold text-[#4A3222]">
                    <input
                      type="checkbox"
                      checked={levers.allowOvertime}
                      onChange={(e) =>
                        onChangeLevers({ ...levers, allowOvertime: e.target.checked })
                      }
                      className="accent-[#D46A28]"
                    />
                    <span>Allow overtime at 1.5x wage when short-staffed (else hours cut)</span>
                  </label>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 p-4">
              {hasSvbAlert && state.deposits > EXPERT_CONFIG.svbInsuredDepositLimit && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#C44536] bg-[#FCE8E6] px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-5 w-5 shrink-0 text-[#C44536]" />
                    <div>
                      <p className="font-extrabold text-[#8E2A1E]">
                        March 2023 Bank-Run Risk on Uninsured Deposits (&gt;$15,000)
                      </p>
                      <p className="text-[11px] text-[#6B231A]">
                        You hold ${Math.round(state.deposits).toLocaleString('en-US')} in deposits.
                        Move excess into insured Treasury sweep this month to avoid a freeze!
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playCorrect();
                      onChangeLevers({
                        ...levers,
                        protectDepositsM21: !levers.protectDepositsM21,
                      });
                    }}
                    className={`shrink-0 cursor-pointer rounded-xl px-3 py-1.5 font-extrabold ${
                      levers.protectDepositsM21
                        ? 'bg-[#2F7D57] text-white'
                        : 'bg-[#C44536] text-white'
                    }`}
                  >
                    {levers.protectDepositsM21 ? 'Protected ✓' : 'Sweep to Insured'}
                  </button>
                </div>
              )}

              {/* Pixel-Aligned 3-Column Financial Controls Grid */}
              <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-3">
                {/* 1. Local Marketing */}
                <div className="flex h-full flex-col justify-between rounded-2xl border border-[#DFCBB1] bg-[#FAF4EB] p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FCE8D4] text-[#D46A28]">
                        <Megaphone className="h-4 w-4" />
                      </span>
                      <p className="text-sm font-extrabold text-[#2B1B12]">Local Marketing</p>
                    </div>
                    <p className="mt-2 min-h-[32px] text-[11px] leading-snug text-[#7A614F]">
                      Diminishing returns + 50% carryover (${Math.round(state.lastMarketingSpend)}{' '}
                      last month).
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EAE0D0] pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onChangeLevers({
                          ...levers,
                          marketingBudget: Math.max(0, levers.marketingBudget - 250),
                        });
                      }}
                      className="h-8 w-20 cursor-pointer rounded-xl border border-[#DFCBB1] bg-white text-xs font-extrabold text-[#2B1B12] hover:border-[#D46A28]"
                    >
                      -$250
                    </button>
                    <span className="font-mono-cozy text-base font-extrabold text-[#D46A28]">
                      ${levers.marketingBudget.toLocaleString('en-US')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onChangeLevers({
                          ...levers,
                          marketingBudget: Math.min(4000, levers.marketingBudget + 250),
                        });
                      }}
                      className="h-8 w-20 cursor-pointer rounded-xl border border-[#DFCBB1] bg-white text-xs font-extrabold text-[#2B1B12] hover:border-[#D46A28]"
                    >
                      +$250
                    </button>
                  </div>
                </div>

                {/* 2. Variable Bank Loan */}
                <div className="flex h-full flex-col justify-between rounded-2xl border border-[#DFCBB1] bg-[#FAF4EB] p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FCE8E6] text-[#C44536]">
                        <Banknote className="h-4 w-4" />
                      </span>
                      <p className="text-sm font-extrabold text-[#2B1B12]">
                        Variable Loan ({loanApr.toFixed(2)}%)
                      </p>
                    </div>
                    <p className="mt-2 min-h-[32px] text-[11px] leading-snug text-[#7A614F]">
                      Debt: ${Math.round(state.debt).toLocaleString('en-US')} / Limit $
                      {Math.round(state.creditLimit).toLocaleString('en-US')} (Prime + 2.75%).
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EAE0D0] pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onChangeLevers({
                          ...levers,
                          loanDelta: Math.max(-maxRepay, levers.loanDelta - 1000),
                        });
                      }}
                      className="h-8 w-20 cursor-pointer rounded-xl border border-[#DFCBB1] bg-white text-xs font-extrabold text-[#2B1B12] hover:border-[#D46A28]"
                    >
                      Repay
                    </button>
                    <span className="font-mono-cozy text-base font-extrabold text-[#2B1B12]">
                      {levers.loanDelta > 0
                        ? `+$${(levers.loanDelta / 1000).toFixed(0)}k`
                        : levers.loanDelta < 0
                          ? `-$${(Math.abs(levers.loanDelta) / 1000).toFixed(0)}k`
                          : '$0'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onChangeLevers({
                          ...levers,
                          loanDelta: Math.min(maxBorrow, levers.loanDelta + 1000),
                        });
                      }}
                      className="h-8 w-20 cursor-pointer rounded-xl border border-[#DFCBB1] bg-white text-xs font-extrabold text-[#2B1B12] hover:border-[#D46A28]"
                    >
                      Borrow
                    </button>
                  </div>
                </div>

                {/* 3. Bank CD Deposit */}
                <div className="flex h-full flex-col justify-between rounded-2xl border border-[#DFCBB1] bg-[#FAF4EB] p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E6F4EC] text-[#2F7D57]">
                        <PiggyBank className="h-4 w-4" />
                      </span>
                      <p className="text-sm font-extrabold text-[#2B1B12]">
                        CD Deposit ({macro.cdRate12mNational.toFixed(2)}%)
                      </p>
                    </div>
                    <p className="mt-2 min-h-[32px] text-[11px] leading-snug text-[#7A614F]">
                      Saved: ${Math.round(state.deposits).toLocaleString('en-US')} — earns monthly
                      interest.
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EAE0D0] pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onChangeLevers({
                          ...levers,
                          depositDelta: Math.max(-maxWithdraw, levers.depositDelta - 1000),
                        });
                      }}
                      className="h-8 w-20 cursor-pointer rounded-xl border border-[#DFCBB1] bg-white text-xs font-extrabold text-[#2B1B12] hover:border-[#D46A28]"
                    >
                      Withdraw
                    </button>
                    <span className="font-mono-cozy text-base font-extrabold text-[#2F7D57]">
                      {levers.depositDelta > 0
                        ? `+$${(levers.depositDelta / 1000).toFixed(0)}k`
                        : levers.depositDelta < 0
                          ? `-$${(Math.abs(levers.depositDelta) / 1000).toFixed(0)}k`
                          : '$0'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onChangeLevers({
                          ...levers,
                          depositDelta: Math.min(maxDeposit, levers.depositDelta + 1000),
                        });
                      }}
                      className="h-8 w-20 cursor-pointer rounded-xl border border-[#DFCBB1] bg-white text-xs font-extrabold text-[#2B1B12] hover:border-[#D46A28]"
                    >
                      Deposit
                    </button>
                  </div>
                </div>
              </div>

              {state.cash < 5000 && (
                <div className="flex items-center gap-2 rounded-xl border border-[#E69F35] bg-[#FFF7E6] px-3 py-2 text-xs font-bold text-[#8C5427]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    Cash below $5,000 lowers Parents Trust (-5/mo). Negative cash at month end =
                    immediate bankruptcy!
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end border-t border-[#E7D8C3] bg-[#FAF2E6] px-5 py-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="cursor-pointer rounded-xl bg-[#D46A28] px-5 py-2 text-xs font-extrabold text-white transition hover:bg-[#B8571C]"
            >
              Done Editing ✓
            </button>
          </div>
        </div>
      </AutoFitBox>
    </div>
  );
};
