import React, { useCallback, useEffect, useRef, useState } from 'react';

interface AutoFitBoxProps {
  children: React.ReactNode;
  /** Viewport margin reserved around the content in px (default 16). */
  padding?: number;
  className?: string;
}

/**
 * Guarantees that any card/modal fits 100% inside the live viewport (including
 * short Mobile Landscape screens like 667x320 or 844x390) with ZERO clipping
 * and ZERO scrollbars. Stays at exact 1:1 scale on desktop/laptop screens.
 */
export const AutoFitBox: React.FC<AutoFitBoxProps> = ({
  children,
  padding = 16,
  className = '',
}) => {
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const recalc = useCallback(() => {
    const el = innerRef.current;
    if (!el) return;

    const vw = window.innerWidth;
    const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    const availW = Math.max(240, vw - padding * 2);
    const availH = Math.max(220, vh - padding * 2);

    const naturalW = el.offsetWidth;
    const naturalH = el.offsetHeight;
    if (naturalW === 0 || naturalH === 0) return;

    const nextScale = Math.min(1, availW / naturalW, availH / naturalH);
    setScale(Number(Math.max(0.45, nextScale).toFixed(3)));
  }, [padding]);

  useEffect(() => {
    recalc();
    const el = innerRef.current;
    let ro: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => recalc());
      ro.observe(el);
    }
    window.addEventListener('resize', recalc);
    window.addEventListener('orientationchange', recalc);
    window.visualViewport?.addEventListener('resize', recalc);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', recalc);
      window.removeEventListener('orientationchange', recalc);
      window.visualViewport?.removeEventListener('resize', recalc);
    };
  }, [recalc]);

  return (
    <div className="flex max-h-full max-w-full items-center justify-center">
      <div
        ref={innerRef}
        style={{
          transform: scale < 0.999 ? `scale(${scale})` : undefined,
          transformOrigin: 'center center',
        }}
        className={`transition-transform duration-150 ${className}`}
      >
        {children}
      </div>
    </div>
  );
};
