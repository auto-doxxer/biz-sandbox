import React from 'react';
import { AlertTriangle, Minus, Plus, X } from 'lucide-react';
import { PRODUCT_CATALOG, PRODUCT_ORDER } from '../../engine/expert/config.ts';
import type { ProductId, ProductLever } from '../../engine/expert/types.ts';
import { soundEngine } from '../../engine/soundEngine.ts';
import { AutoFitBox } from '../game/AutoFitBox.tsx';

interface ChalkboardModalProps {
  products: Record<ProductId, ProductLever>;
  onChange: (next: Record<ProductId, ProductLever>) => void;
  onClose: () => void;
}

/**
 * Diegetic Chalkboard Menu Board (B3):
 * Allows toggling any of the 8 catalog products on/off and editing prices.
 * Per spec B3, deliberately does NOT display cost-per-cup (invoices live in the Cash Drawer).
 */
export const ChalkboardModal: React.FC<ChalkboardModalProps> = ({
  products,
  onChange,
  onClose,
}) => {
  const activeIds = PRODUCT_ORDER.filter((id) => products[id].active);
  const hasDrink = activeIds.some((id) => PRODUCT_CATALOG[id].category === 'drink');
  const hasFood = activeIds.some((id) => PRODUCT_CATALOG[id].category === 'food');

  const updateItem = (id: ProductId, patch: Partial<ProductLever>) => {
    onChange({
      ...products,
      [id]: { ...products[id], ...patch },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C120C]/75 p-2 sm:p-4 backdrop-blur-sm">
      <AutoFitBox padding={10} className="w-[min(96vw,840px)]">
        <div className="animate-modal-pop overflow-hidden rounded-3xl border-[6px] border-[#5C3A21] bg-[#1D2D26] text-[#F5EFE4] shadow-2xl">
          {/* Chalkboard Header */}
          <div className="flex items-center justify-between border-b border-white/15 bg-[#15221C] px-5 py-3.5">
            <div>
              <p className="font-mono-cozy text-[10px] font-bold tracking-[0.2em] text-[#E6B87A] uppercase">
                Chalkboard Menu · Click to Edit Prices &amp; Items
              </p>
              <h2 className="font-serif-cozy text-xl font-bold text-[#FFFBF5]">
                Brew 2022 Daily Menu Board
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="cursor-pointer rounded-xl bg-white/10 p-1.5 text-white transition hover:bg-white/20"
              aria-label="Close Chalkboard"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Basket Warning if All Food or All Drinks Disabled */}
          {(!hasFood || !hasDrink) && (
            <div className="flex items-center gap-2 border-b border-[#E69F35]/30 bg-[#3B2A14] px-5 py-2 text-xs font-bold text-[#FBE5A2]">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#F5C16C]" />
              <span>
                {!hasDrink
                  ? 'No drinks active—food traffic drops 50% without coffee or tea!'
                  : 'No pastries/food active—drink demand dips 8% without food pairings.'}
              </span>
            </div>
          )}

          {/* 8-Product Catalog Grid */}
          <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2">
            {PRODUCT_ORDER.map((id) => {
              const spec = PRODUCT_CATALOG[id];
              const item = products[id];
              return (
                <div
                  key={id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition ${
                    item.active
                      ? 'border-white/18 bg-white/7'
                      : 'border-white/8 bg-black/25 opacity-55'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          updateItem(id, { active: !item.active });
                        }}
                        className={`cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase transition ${
                          item.active
                            ? 'bg-[#2F7D57] text-white'
                            : 'bg-white/15 text-[#C9C2B6]'
                        }`}
                      >
                        {item.active ? 'ON' : 'OFF'}
                      </button>
                      <span className="truncate font-serif-cozy text-sm font-bold text-[#FFFBF5]">
                        {spec.name}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] font-medium text-[#B8C9BE]">
                      {spec.seasonNote} · {spec.category}
                    </p>
                  </div>

                  {/* Price Controls */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!item.active}
                      onClick={() => {
                        soundEngine.playClick();
                        updateItem(id, {
                          price: Math.max(0.5, Math.round((item.price - 0.25) * 100) / 100),
                        });
                      }}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 disabled:opacity-35"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>

                    <span className="w-15 text-center font-mono-cozy text-sm font-extrabold text-[#F5C16C]">
                      ${item.price.toFixed(2)}
                    </span>

                    <button
                      type="button"
                      disabled={!item.active}
                      onClick={() => {
                        soundEngine.playClick();
                        updateItem(id, {
                          price: Math.min(35, Math.round((item.price + 0.25) * 100) / 100),
                        });
                      }}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 disabled:opacity-35"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-white/15 bg-[#15221C] px-5 py-3 text-xs">
            <span className="text-[#A8BDB0]">
              Tip: Check raw ingredient invoices in the Cash Drawer to judge your own margins.
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="cursor-pointer rounded-xl bg-[#D46A28] px-4 py-1.5 font-extrabold text-white transition hover:bg-[#B8571C]"
            >
              Save Board ✓
            </button>
          </div>
        </div>
      </AutoFitBox>
    </div>
  );
};
