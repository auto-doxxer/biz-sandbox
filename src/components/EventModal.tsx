import { useId } from 'react';

export type EventOptionId = 'A' | 'B' | 'C';

export type EventSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface EventOption {
  /** Decision identifier ("A", "B", or "C"). */
  id: EventOptionId;
  /** Short title describing the executive decision. */
  title: string;
  /** Explanatory description of the action and strategic context. */
  description: string;
  /** Optional display-only note summarizing the qualitative trade-off. */
  tradeoffHint?: string;
}

export interface ShockEventData {
  /** Optional event identifier from events.json. */
  id?: string;
  /** Headline title of the shock event. */
  title: string;
  /** Detailed description of the event confronting the business. */
  description: string;
  /** Optional event category (e.g., "Supply Chain", "Macroeconomic", "Credit"). */
  category?: string;
  /** Optional severity level controlling the restrained warning accent. */
  severity?: EventSeverity;
  /** Three executive decision choices (A, B, C). */
  options: [EventOption, EventOption, EventOption] | EventOption[];
}

export interface EventModalProps {
  /** Controls modal visibility. */
  isOpen: boolean;
  /** Shock event details to display. Uses mock preview data when omitted. */
  event?: ShockEventData;
  /** Callback fired with the selected option when the user makes a choice. */
  onSelectOption?: (option: EventOption) => void;
  /** Disables selection actions to prevent duplicate submissions. */
  disabled?: boolean;
  /** Optional current simulation month shown in the header metadata. */
  currentMonth?: number;
}

const DEFAULT_MOCK_EVENT: ShockEventData = {
  id: 'mock-supplier-surcharge',
  title: 'Primary Supplier Announces Emergency Freight Surcharge',
  description:
    'Port congestion and elevated diesel costs have forced your primary wholesale supplier to impose an immediate surcharge on incoming shipments. You must choose how to protect margins, stock continuity, and customer trust this month.',
  category: 'Supply Chain',
  severity: 'high',
  options: [
    {
      id: 'A',
      title: 'Absorb Surcharge Internally',
      description:
        'Keep retail pricing unchanged and absorb the added wholesale freight cost from operating cash reserves to protect customer loyalty.',
      tradeoffHint: 'Protects reputation • Pressures monthly cash flow',
    },
    {
      id: 'B',
      title: 'Pass Costs to Retail Pricing',
      description:
        'Raise unit selling prices immediately to preserve gross margins, accepting potential pushback from price-sensitive customers.',
      tradeoffHint: 'Preserves unit margin • Risks softer customer demand',
    },
    {
      id: 'C',
      title: 'Switch to Secondary Regional Supplier',
      description:
        'Cancel part of the primary shipment and source from a lower-cost regional vendor with tighter capacity and inconsistent fulfillment.',
      tradeoffHint: 'Limits immediate cash outlay • Raises stockout risk',
    },
  ],
};

function getSeverityStyles(severity?: EventSeverity): {
  topBar: string;
  badge: string;
  label: string;
} {
  switch (severity) {
    case 'critical':
      return {
        topBar: 'bg-rose-500',
        badge: 'border-rose-500/50 bg-rose-950/40 text-rose-400',
        label: 'Critical Severity',
      };
    case 'high':
      return {
        topBar: 'bg-rose-500',
        badge: 'border-rose-500/40 bg-rose-950/30 text-rose-400',
        label: 'High Severity',
      };
    case 'low':
      return {
        topBar: 'bg-cyan-400',
        badge: 'border-cyan-500/40 bg-cyan-950/30 text-cyan-400',
        label: 'Low Severity',
      };
    case 'medium':
    default:
      return {
        topBar: 'bg-amber-400',
        badge: 'border-amber-500/40 bg-amber-950/30 text-amber-400',
        label: 'Moderate Severity',
      };
  }
}

export function EventModal({
  isOpen,
  event = DEFAULT_MOCK_EVENT,
  onSelectOption,
  disabled = false,
  currentMonth,
}: EventModalProps) {
  const titleId = useId();
  const descriptionId = useId();

  if (!isOpen) return null;

  const severityStyles = getSeverityStyles(event.severity);
  const displayedOptions = event.options.slice(0, 3);

  const handleSelect = (option: EventOption) => {
    if (disabled) return;
    onSelectOption?.(option);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden border border-slate-700/90 bg-[#0b1120] text-left text-slate-100">
        {/* Restrained Top Severity Hairline */}
        <div
          className={`h-[2px] w-full shrink-0 ${severityStyles.topBar}`}
          aria-hidden="true"
        />

        {/* Modal Header */}
        <div className="shrink-0 border-b border-slate-800 bg-[#070b14] px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-amber-400 uppercase">
                Shock Event
              </span>

              {event.category && (
                <>
                  <span
                    className="font-mono text-[10px] text-slate-600"
                    aria-hidden="true"
                  >
                    /
                  </span>
                  <span className="font-mono text-[10px] font-medium tracking-[0.12em] text-slate-300 uppercase">
                    {event.category}
                  </span>
                </>
              )}

              {event.severity && (
                <span
                  className={`border px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${severityStyles.badge}`}
                >
                  {severityStyles.label}
                </span>
              )}
            </div>

            {currentMonth !== undefined && (
              <span className="font-mono text-[11px] font-medium tracking-wider text-slate-400 uppercase tabular-nums">
                Month {String(currentMonth).padStart(2, '0')}
              </span>
            )}
          </div>

          <div
            id={titleId}
            role="heading"
            aria-level={2}
            className="mt-2.5 text-base leading-snug font-semibold tracking-tight text-slate-100 sm:text-lg"
          >
            {event.title}
          </div>

          <p
            id={descriptionId}
            className="mt-2 text-xs leading-5 text-slate-300 sm:text-[13px] sm:leading-relaxed"
          >
            {event.description}
          </p>
        </div>

        {/* Decision Options */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
              Executive Response — Select One Directive
            </span>
            <span className="font-mono text-[10px] tracking-wider text-slate-500 uppercase">
              Options A / B / C
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {displayedOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                disabled={disabled}
                onClick={() => handleSelect(option)}
                className="group flex w-full cursor-pointer flex-col gap-3 border border-slate-800 bg-[#070b14] p-3.5 text-left transition-colors hover:border-amber-400/70 hover:bg-[#0e172a] focus:outline-none focus-visible:border-cyan-400 focus-visible:ring-1 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border border-slate-700 bg-[#0b1120] font-mono text-xs font-bold text-amber-400 transition-colors group-hover:border-amber-400/70 group-hover:text-amber-300">
                    {option.id}
                  </span>

                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-100 transition-colors group-hover:text-white">
                      {option.title}
                    </div>
                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      {option.description}
                    </p>
                    {option.tradeoffHint && (
                      <div className="mt-1.5 font-mono text-[10px] tracking-wide text-slate-500">
                        {option.tradeoffHint}
                      </div>
                    )}
                  </div>
                </div>

                <span className="shrink-0 self-end border border-slate-700 bg-[#0b1120] px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-slate-300 uppercase transition-colors group-hover:border-amber-400 group-hover:bg-amber-400 group-hover:text-[#070b14] sm:self-center">
                  Select {option.id}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Footer Status Strip */}
        <div className="flex shrink-0 items-center justify-between border-t border-slate-800 bg-[#070b14] px-5 py-2.5 font-mono text-[10px] tracking-wider uppercase">
          <span className="text-slate-500">
            {disabled
              ? 'Applying executive directive...'
              : 'Decision required to resume monthly operations'}
          </span>
          <span className="text-amber-400/90">Action Pending</span>
        </div>
      </div>
    </div>
  );
}

export default EventModal;
