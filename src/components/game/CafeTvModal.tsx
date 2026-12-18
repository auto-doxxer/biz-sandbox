import React from 'react';
import { HelpCircle, MessageCircleQuestion, Tv, X } from 'lucide-react';
import { soundEngine } from '../../engine/soundEngine.ts';
import type { MacroMonth } from '../../types/game.ts';
import { AutoFitBox } from './AutoFitBox.tsx';

interface CafeTvModalProps {
  macro: MacroMonth;
  tvHeadline: string;
  onAskTerm: (termId: string) => void;
  onClose: () => void;
}

/**
 * Screen 03 — Cafe TV Broadcast Overlay.
 * Clicking any underlined FRED indicator closes the TV and triggers a live
 * Boss -> Hale Q&A exchange right inside the Visual Novel dialogue box!
 */
export const CafeTvModal: React.FC<CafeTvModalProps> = ({
  macro,
  tvHeadline,
  onAskTerm,
  onClose,
}) => {
  const indicators: Array<{
    termId: string;
    label: string;
    value: string;
    sub: string;
  }> = [
    {
      termId: 'arabica',
      label: 'Arabica Coffee',
      value: `$${(macro.arabicaCentsPerLb / 100).toFixed(2)}/lb`,
      sub: `${macro.arabicaChangeMoM >= 0 ? '+' : ''}${macro.arabicaChangeMoM.toFixed(1)}% MoM`,
    },
    {
      termId: 'inflation',
      label: 'Inflation (CPI)',
      value: `${macro.inflationYoY.toFixed(1)}% YoY`,
      sub: `${macro.inflationMoM >= 0 ? '+' : ''}${macro.inflationMoM.toFixed(2)}% MoM`,
    },
    {
      termId: 'primeRate',
      label: 'Prime Rate',
      value: `${macro.primeRate.toFixed(2)}%`,
      sub: 'Bank loan baseline',
    },
    {
      termId: 'unemployment',
      label: 'Unemployment',
      value: `${macro.unemploymentRate.toFixed(1)}%`,
      sub: 'US labor market',
    },
    {
      termId: 'sentiment',
      label: 'Consumer Sentiment',
      value: `${macro.consumerSentiment.toFixed(1)}`,
      sub: 'UMich index',
    },
    {
      termId: 'cdRate',
      label: '12-Month CD',
      value: `${macro.cdRate12mNational.toFixed(2)}%`,
      sub: 'National bank rate',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C120C]/76 p-2 sm:p-4 backdrop-blur-sm">
      <AutoFitBox padding={10} className="w-[min(96vw,760px)]">
      <div className="animate-modal-pop w-full overflow-hidden rounded-3xl border-[4px] border-[#4A3222] bg-[#FFFBF5] shadow-2xl">
        {/* Retro TV Broadcast Header */}
        <div className="flex items-center justify-between bg-[#1B3137] px-6 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#C44536] px-2.5 py-1 text-xs font-extrabold tracking-wider">
              <Tv className="h-3.5 w-3.5" />
              CAFÉ TV NEWS
            </span>
            <span className="font-mono-cozy text-xs font-semibold text-[#A9D6DF]">
              {macro.dateLabel} · Official FRED Economic Feed
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white/10 p-1.5 text-white transition hover:bg-white/20"
            aria-label="Close Cafe TV"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Breaking News Banner */}
        <div className="border-b border-[#E7D8C3] bg-[#132429] px-6 py-4 text-[#F3FAFB]">
          <p className="text-[11px] font-bold tracking-widest text-[#F5C16C] uppercase">
            Today’s Broadcast Headline
          </p>
          <h2 className="font-serif-cozy mt-1 text-xl sm:text-2xl font-bold leading-snug">
            “{tvHeadline}”
          </h2>
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#9CC7D0]">
            <MessageCircleQuestion className="h-4 w-4 text-[#F5C16C]" />
            <span>
              Tap any underlined term below to ask Hale out loud at the counter —{' '}
              <strong className="text-[#F5C16C]">always FREE</strong>.
            </span>
          </p>
        </div>

        {/* Tappable Underlined FRED Indicators */}
        <div className="grid grid-cols-2 gap-3 bg-[#FAF3E8] p-5 sm:grid-cols-3">
          {indicators.map((item) => (
            <button
              key={item.termId}
              type="button"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                onAskTerm(item.termId);
              }}
              className="group rounded-2xl border-2 border-[#E3D1B9] bg-[#FFFBF5] p-3.5 text-left transition duration-200 hover:-translate-y-1 hover:border-[#D46A28] hover:shadow-lg"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-[#2B1B12] underline decoration-[#D46A28] decoration-dotted underline-offset-4 group-hover:text-[#B85418]">
                  {item.label}
                </span>
                <HelpCircle className="h-3.5 w-3.5 shrink-0 text-[#D46A28] transition-transform group-hover:scale-110" />
              </div>
              <p className="font-mono-cozy mt-1.5 text-lg font-bold text-[#2B1B12]">
                {item.value}
              </p>
              <div className="mt-1 flex items-center justify-between gap-1">
                <p className="text-[11px] font-medium text-[#7A614F]">{item.sub}</p>
                <span className="text-[10px] font-extrabold text-[#D46A28] opacity-0 transition-opacity group-hover:opacity-100">
                  Ask Hale ▸
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#EADBC7] bg-[#FFFBF5] px-6 py-3.5">
          <p className="text-[11px] text-[#7A614F]">
            Dairy CPI MoM:{' '}
            <strong className="font-mono-cozy">
              {macro.dairyCpiMoM >= 0 ? '+' : ''}
              {macro.dairyCpiMoM.toFixed(2)}%
            </strong>{' '}
            · Real GDP QoQ:{' '}
            <strong className="font-mono-cozy">
              {macro.realGdpGrowthQoQAnnualized >= 0 ? '+' : ''}
              {macro.realGdpGrowthQoQAnnualized.toFixed(1)}%
            </strong>
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#2B1B12] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#472D1E]"
          >
            Back to Shop Floor
          </button>
        </div>
      </div>
      </AutoFitBox>
    </div>
  );
};
