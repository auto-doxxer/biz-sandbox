import React from 'react';
import { soundEngine } from '../../engine/soundEngine.ts';
import type { CharacterId } from '../../types/story.ts';

export interface CharacterMeta {
  name: string;
  role: string;
  bg: string;
  border: string;
  badgeBg: string;
  badgeText: string;
}

export const CHARACTER_META: Record<CharacterId, CharacterMeta> = {
  maya: {
    name: 'Maya',
    role: 'Head Barista',
    bg: '#DFECE3',
    border: '#2F7D57',
    badgeBg: '#E6F4EC',
    badgeText: '#1F5C3F',
  },
  hale: {
    name: 'Hale',
    role: 'Retired Econ Professor',
    bg: '#E8DCC8',
    border: '#6B442A',
    badgeBg: '#EFE5D6',
    badgeText: '#5A3820',
  },
  jake: {
    name: 'Jake',
    role: 'Hype Regular & Podcaster',
    bg: '#FBE8D3',
    border: '#D46A28',
    badgeBg: '#FDECD8',
    badgeText: '#A84E17',
  },
  rosa: {
    name: 'Rosa',
    role: 'ER Nurse · Regular',
    bg: '#D9EEF2',
    border: '#2C7A8C',
    badgeBg: '#E1F2F6',
    badgeText: '#1F5B69',
  },
  dev: {
    name: 'Dev',
    role: 'Software Engineer · Regular',
    bg: '#EAE2F0',
    border: '#6D4C7D',
    badgeBg: '#F0E8F6',
    badgeText: '#533862',
  },
  boss: {
    name: 'You',
    role: 'Shop Owner',
    bg: '#F5E8D5',
    border: '#B86E2B',
    badgeBg: '#F9EEDB',
    badgeText: '#7D4715',
  },
  sam: {
    name: 'Sam',
    role: 'Barista',
    bg: '#EFE4D6',
    border: '#8B5E3C',
    badgeBg: '#F4EBE0',
    badgeText: '#664329',
  },
  mom: {
    name: 'Mom',
    role: 'Family Investor',
    bg: '#F8E3DC',
    border: '#B85A4A',
    badgeBg: '#FCEBE6',
    badgeText: '#8E3E31',
  },
  dad: {
    name: 'Dad',
    role: 'Family Investor',
    bg: '#E2E9EE',
    border: '#4D6A7D',
    badgeBg: '#EAF0F4',
    badgeText: '#334C5C',
  },
};

/**
 * Shared v2 Character Cast SVG artwork used across both compact boxed avatars
 * and large frameless Visual Novel stage sprites so characters stay 100% consistent.
 */
const CharacterSvgArtwork: React.FC<{ character: CharacterId; extended?: boolean }> = ({
  character,
  extended = false,
}) => {
  const bottomY = extended ? 132 : 120;

  return (
    <svg
      viewBox={`0 0 120 ${bottomY}`}
      className="h-full w-full overflow-visible"
      fill="none"
    >
      {character === 'maya' && (
        <>
          {/* Dark bob hair back */}
          <path d="M26 56 C24 22, 96 22, 94 56 L96 76 C88 80, 32 80, 24 76 Z" fill="#2A1C16" />
          {/* White tee & green barista apron */}
          <path
            d={`M14 ${bottomY} C17 94, 36 86, 60 86 C84 86, 103 94, 106 ${bottomY} Z`}
            fill="#FFFBF5"
          />
          <path
            d={`M36 90 L44 90 L44 ${bottomY} L76 ${bottomY} L76 90 L84 90 L88 ${bottomY} L32 ${bottomY} Z`}
            fill="#2F7D57"
          />
          <rect x="40" y="96" width="40" height={bottomY - 96} rx="2" fill="#2F7D57" />
          <rect x="51" y="105" width="18" height="11" rx="2" fill="#246244" />
          {/* Neck & head */}
          <rect x="52" y="75" width="16" height="14" rx="5" fill="#F0C7A8" />
          <ellipse cx="60" cy="56" rx="24" ry="25" fill="#F5D0B5" />
          {/* Hair bangs + gold hairclip */}
          <path d="M34 50 C36 28, 84 28, 86 50 C76 42, 46 42, 34 50 Z" fill="#2A1C16" />
          <rect x="70" y="38" width="13" height="4" rx="2" transform="rotate(14 70 38)" fill="#E69F35" />
          {/* Deadpan flat eyelids */}
          <circle cx="50" cy="56" r="3" fill="#2B1B12" />
          <circle cx="70" cy="56" r="3" fill="#2B1B12" />
          <line x1="45" y1="53" x2="55" y2="53" stroke="#2A1C16" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="65" y1="53" x2="75" y2="53" stroke="#2A1C16" strokeWidth="2.6" strokeLinecap="round" />
          {/* Subtle knowing smirk */}
          <path d="M55 67 Q62 70 67 65" stroke="#7A4435" strokeWidth="2.3" strokeLinecap="round" fill="none" />
        </>
      )}

      {character === 'hale' && (
        <>
          {/* Crisp shirt, espresso vest, burgundy tie */}
          <path
            d={`M12 ${bottomY} C16 92, 36 85, 60 85 C84 85, 104 92, 108 ${bottomY} Z`}
            fill="#472D1E"
          />
          <path d="M46 86 L60 112 L74 86 Z" fill="#FFFBF5" />
          <path d="M57 90 L63 90 L64 116 L60 123 L56 116 Z" fill="#9E3B2B" />
          {/* Neck & head */}
          <rect x="52" y="75" width="16" height="14" rx="5" fill="#E8BFA0" />
          <ellipse cx="60" cy="55" rx="24" ry="25" fill="#EFC9AC" />
          {/* Silver parted hair */}
          <path d="M35 50 C34 26, 86 26, 85 50 C78 39, 64 36, 54 41 C46 37, 39 42, 35 50 Z" fill="#CBD5E1" />
          <path d="M35 48 C34 56, 36 60, 38 62 L39 48 Z" fill="#CBD5E1" />
          <path d="M85 48 C86 56, 84 60, 82 62 L81 48 Z" fill="#CBD5E1" />
          {/* Round glasses */}
          <circle cx="50" cy="56" r="8" stroke="#3B261A" strokeWidth="2.2" fill="#FFFFFF" fillOpacity="0.35" />
          <circle cx="70" cy="56" r="8" stroke="#3B261A" strokeWidth="2.2" fill="#FFFFFF" fillOpacity="0.35" />
          <line x1="58" y1="56" x2="62" y2="56" stroke="#3B261A" strokeWidth="2.2" />
          <circle cx="50" cy="56" r="2.3" fill="#2B1B12" />
          <circle cx="70" cy="56" r="2.3" fill="#2B1B12" />
          {/* Stern silver mustache */}
          <path d="M47 67 Q60 61 73 67 Q66 71 60 68 Q54 71 47 67 Z" fill="#CBD5E1" />
          <line x1="55" y1="71" x2="65" y2="71" stroke="#7A4B3A" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {character === 'jake' && (
        <>
          {/* Caramel hoodie with white drawstrings */}
          <path
            d={`M12 ${bottomY} C16 92, 36 85, 60 85 C84 85, 104 92, 108 ${bottomY} Z`}
            fill="#D46A28"
          />
          <path d="M42 86 Q60 100 78 86 L74 96 Q60 104 46 96 Z" fill="#B6551B" />
          <line x1="52" y1="95" x2="50" y2="117" stroke="#FFFBF5" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="68" y1="95" x2="70" y2="117" stroke="#FFFBF5" strokeWidth="2.5" strokeLinecap="round" />
          {/* Neck & head */}
          <rect x="52" y="75" width="16" height="14" rx="5" fill="#E8BA94" />
          <ellipse cx="60" cy="56" rx="24" ry="25" fill="#F2C8A4" />
          {/* Tousled brown hair */}
          <path
            d="M34 52 C30 30, 48 20, 62 24 C74 18, 92 30, 86 52 C80 42, 70 38, 60 41 C50 37, 40 42, 34 52 Z"
            fill="#5C3A21"
          />
          {/* Enthusiastic eyes + big white grin */}
          <circle cx="50" cy="55" r="3" fill="#2B1B12" />
          <circle cx="70" cy="55" r="3" fill="#2B1B12" />
          <path d="M45 49 Q50 46 55 49" stroke="#5C3A21" strokeWidth="2" strokeLinecap="round" />
          <path d="M65 49 Q70 46 75 49" stroke="#5C3A21" strokeWidth="2" strokeLinecap="round" />
          <path d="M48 64 Q60 76 72 64 Z" fill="#FFFFFF" stroke="#8C4832" strokeWidth="1.8" />
        </>
      )}

      {character === 'rosa' && (
        <>
          <circle cx="60" cy="24" r="12" fill="#241915" />
          <path
            d={`M12 ${bottomY} C16 92, 36 85, 60 85 C84 85, 104 92, 108 ${bottomY} Z`}
            fill="#2C7A8C"
          />
          <path d="M48 86 L60 100 L72 86 Z" fill="#205C6B" />
          <path d="M42 89 C42 106, 78 106, 78 89" stroke="#E2E8F0" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <circle cx="78" cy="107" r="4.5" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
          <line x1="78" y1="96" x2="78" y2="103" stroke="#E2E8F0" strokeWidth="2.5" />
          <rect x="52" y="75" width="16" height="14" rx="5" fill="#C9916B" />
          <ellipse cx="60" cy="56" rx="23" ry="24" fill="#D8A07A" />
          <path d="M36 52 C36 28, 84 28, 84 52 C74 41, 46 41, 36 52 Z" fill="#241915" />
          <circle cx="50" cy="56" r="2.8" fill="#241915" />
          <circle cx="70" cy="56" r="2.8" fill="#241915" />
          <path d="M53 67 Q60 72 67 67" stroke="#6E3B2E" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </>
      )}

      {character === 'dev' && (
        <>
          <path
            d={`M12 ${bottomY} C16 92, 36 85, 60 85 C84 85, 104 92, 108 ${bottomY} Z`}
            fill="#3B3347"
          />
          <path d="M48 86 L60 106 L72 86" stroke="#A78BFA" strokeWidth="2.5" fill="none" />
          <rect x="54" y="105" width="12" height="14" rx="2" fill="#FFFBF5" stroke="#6D4C7D" strokeWidth="1.5" />
          <line x1="57" y1="110" x2="63" y2="110" stroke="#6D4C7D" strokeWidth="1.5" />
          <rect x="52" y="75" width="16" height="14" rx="5" fill="#B57B54" />
          <ellipse cx="60" cy="56" rx="23" ry="24" fill="#C58B63" />
          <path d="M36 50 C36 28, 84 28, 84 50 C76 40, 44 40, 36 50 Z" fill="#1F1824" />
          <rect x="42" y="50" width="15" height="10" rx="2.5" stroke="#1F1824" strokeWidth="2.2" fill="#FFFFFF" fillOpacity="0.3" />
          <rect x="63" y="50" width="15" height="10" rx="2.5" stroke="#1F1824" strokeWidth="2.2" fill="#FFFFFF" fillOpacity="0.3" />
          <line x1="57" y1="55" x2="63" y2="55" stroke="#1F1824" strokeWidth="2.2" />
          <circle cx="49.5" cy="55" r="2.2" fill="#1F1824" />
          <circle cx="70.5" cy="55" r="2.2" fill="#1F1824" />
          <path d="M53 67 Q60 70 67 67" stroke="#5A3326" strokeWidth="2.1" strokeLinecap="round" fill="none" />
        </>
      )}

      {character === 'boss' && (
        <>
          {/* Warm oatmeal knit crewneck sweater over crisp white collared shirt */}
          <path
            d={`M12 ${bottomY} C16 92, 36 85, 60 85 C84 85, 104 92, 108 ${bottomY} Z`}
            fill="#DEC7A6"
          />
          <path d="M44 86 L60 102 L76 86 Z" fill="#FFFBF5" />
          <path d="M44 86 L53 96 L60 92 L67 96 L76 86" stroke="#B88E60" strokeWidth="2.2" fill="none" />
          {/* Subtle coffee lapel pin */}
          <circle cx="76" cy="108" r="3.5" fill="#D46A28" />
          {/* Neck & head */}
          <rect x="52" y="75" width="16" height="14" rx="5" fill="#E8BEA0" />
          <ellipse cx="60" cy="56" rx="23" ry="24" fill="#F2CAAE" />
          {/* Modern side-swept dark espresso hair */}
          <path
            d="M35 52 C33 28, 52 21, 68 24 C81 26, 87 38, 85 52 C77 41, 64 38, 52 43 C44 45, 39 48, 35 52 Z"
            fill="#342016"
          />
          <path d="M48 25 Q60 19 72 25" stroke="#4D3224" strokeWidth="2.2" strokeLinecap="round" />
          {/* Friendly bright eyes & confident smile */}
          <circle cx="50" cy="56" r="2.9" fill="#2B1B12" />
          <circle cx="70" cy="56" r="2.9" fill="#2B1B12" />
          <path d="M45 50 Q50 48 55 50" stroke="#342016" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M65 50 Q70 48 75 50" stroke="#342016" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M51 66 Q60 73 69 66" stroke="#7A4435" strokeWidth="2.3" strokeLinecap="round" fill="none" />
        </>
      )}

      {character === 'sam' && (
        <>
          {/* Charcoal-olive barista tee + espresso canvas apron with brass clips */}
          <path
            d={`M12 ${bottomY} C16 92, 36 85, 60 85 C84 85, 104 92, 108 ${bottomY} Z`}
            fill="#3F4D42"
          />
          <path
            d={`M37 89 L45 89 L45 ${bottomY} L75 ${bottomY} L75 89 L83 89 L86 ${bottomY} L34 ${bottomY} Z`}
            fill="#5C3B24"
          />
          <rect x="41" y="96" width="38" height={bottomY - 96} rx="2" fill="#5C3B24" />
          <circle cx="44" cy="98" r="2.3" fill="#E69F35" />
          <circle cx="76" cy="98" r="2.3" fill="#E69F35" />
          <rect x="52" y="106" width="16" height="9" rx="2" fill="#462B19" />
          {/* Neck & head (warmer skin tone) */}
          <rect x="52" y="75" width="16" height="14" rx="5" fill="#CE9A76" />
          <ellipse cx="60" cy="57" rx="22.5" ry="23.5" fill="#DCA782" />
          {/* Hair peeking under cozy rust-caramel knit beanie */}
          <path d="M37 51 C36 44, 84 44, 83 51 L83 56 C76 49, 44 49, 37 56 Z" fill="#2A1D17" />
          <path d="M35 45 C36 22, 84 22, 85 45 Z" fill="#C86D3B" />
          <rect x="33" y="39" width="54" height="9" rx="4.5" fill="#AE592B" />
          <line x1="45" y1="40" x2="45" y2="47" stroke="#964920" strokeWidth="1.5" />
          <line x1="60" y1="40" x2="60" y2="47" stroke="#964920" strokeWidth="1.5" />
          <line x1="75" y1="40" x2="75" y2="47" stroke="#964920" strokeWidth="1.5" />
          {/* Warm energetic eyes + friendly grin */}
          <circle cx="50" cy="57" r="2.8" fill="#2B1B12" />
          <circle cx="70" cy="57" r="2.8" fill="#2B1B12" />
          <path d="M52 67 Q60 73 68 67" stroke="#6E3B2E" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </>
      )}

      {character === 'mom' && (
        <>
          <path d="M26 56 C24 24, 96 24, 94 56 L92 78 C84 82, 36 82, 28 78 Z" fill="#5D4037" />
          <path
            d={`M12 ${bottomY} C16 92, 36 85, 60 85 C84 85, 104 92, 108 ${bottomY} Z`}
            fill="#B85A4A"
          />
          <rect x="52" y="75" width="16" height="14" rx="5" fill="#E8BFA0" />
          <ellipse cx="60" cy="56" rx="23" ry="24" fill="#F2CAAE" />
          <path d="M36 50 C38 28, 82 28, 84 50 C74 42, 46 42, 36 50 Z" fill="#5D4037" />
          <circle cx="50" cy="56" r="2.7" fill="#2B1B12" />
          <circle cx="70" cy="56" r="2.7" fill="#2B1B12" />
          <path d="M52 66 Q60 73 68 66" stroke="#7A4435" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </>
      )}

      {character === 'dad' && (
        <>
          <path
            d={`M12 ${bottomY} C16 92, 36 85, 60 85 C84 85, 104 92, 108 ${bottomY} Z`}
            fill="#4D6A7D"
          />
          <path d="M50 86 L60 98 L70 86 Z" fill="#FFFBF5" />
          <rect x="52" y="75" width="16" height="14" rx="5" fill="#E5BA9A" />
          <ellipse cx="60" cy="56" rx="23" ry="24" fill="#EFC5A7" />
          <path d="M37 49 C38 29, 82 29, 83 49 C74 40, 46 40, 37 49 Z" fill="#64748B" />
          <circle cx="50" cy="56" r="2.7" fill="#2B1B12" />
          <circle cx="70" cy="56" r="2.7" fill="#2B1B12" />
          <path d="M52 67 Q60 71 68 67" stroke="#7A4435" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </>
      )}
    </svg>
  );
};

interface CharacterAvatarProps {
  character: CharacterId;
  size?: number;
  className?: string;
}

/**
 * Compact boxed character avatar used inside Phone Chat, Napkin Math, Opening Letter & Ending.
 */
export const CharacterAvatar: React.FC<CharacterAvatarProps> = ({
  character,
  size = 112,
  className = '',
}) => {
  const meta = CHARACTER_META[character];

  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: meta.bg,
        borderColor: meta.border,
      }}
      className={`relative shrink-0 overflow-hidden rounded-2xl border-[3px] shadow-md select-none ${className}`}
      aria-label={`${meta.name} — ${meta.role}`}
    >
      <CharacterSvgArtwork character={character} />
    </div>
  );
};

interface CharacterStagePortraitProps {
  character: CharacterId;
  isTalking: boolean;
  stageDirection?: string;
}

/**
 * Frameless large Visual Novel half-body character sprite standing directly above
 * the dialogue bar (NO square box, NO border) with animated entrance, talking bounce,
 * and idle breathing.
 */
export const CharacterStagePortrait: React.FC<CharacterStagePortraitProps> = ({
  character,
  isTalking,
}) => {
  const meta = CHARACTER_META[character];

  return (
    <div
      key={character}
      className="animate-vn-enter pointer-events-none relative flex flex-col items-center justify-end select-none"
      aria-label={`${meta.name} — ${meta.role}`}
    >
      {/* Subtle warm radial glow behind the character silhouette */}
      <div
        className={`absolute bottom-4 h-56 w-56 rounded-full blur-3xl transition-opacity duration-300 ${
          isTalking ? 'opacity-45' : 'opacity-20'
        }`}
        style={{ backgroundColor: meta.border }}
      />

      {/* Frameless large character sprite sitting directly atop the dialogue bar */}
      <div
        className={`compact-stage-char relative h-[250px] w-[228px] sm:h-[296px] sm:w-[268px] md:h-[320px] md:w-[290px] drop-shadow-[0_14px_22px_rgba(43,27,18,0.28)] ${
          isTalking ? 'animate-vn-talk' : 'animate-vn-idle'
        }`}
      >
        <CharacterSvgArtwork character={character} extended />

        {/* Subtle live speaking soundwave pill beside shoulder while typing */}
        {isTalking && (
          <div
            style={{ backgroundColor: meta.border }}
            className="absolute top-[52%] right-3 flex items-end gap-0.5 rounded-full px-2.5 py-1.5 shadow-md"
          >
            <span className="h-2.5 w-1 animate-bounce rounded-full bg-white [animation-delay:0ms]" />
            <span className="h-3.5 w-1 animate-bounce rounded-full bg-white [animation-delay:120ms]" />
            <span className="h-2 w-1 animate-bounce rounded-full bg-white [animation-delay:240ms]" />
          </div>
        )}
      </div>
    </div>
  );
};

interface CafeSceneBackgroundProps {
  menuPrices: {
    latte: number;
    drip: number;
    muffin: number;
  };
  tvHeadline: string;
  tvUnread: boolean;
  tvJustDocked?: boolean;
  onOpenTv: () => void;
  /** Optional Expert Mode interactive chalkboard handler */
  onOpenChalkboard?: () => void;
  activeMenuCount?: number;
  highlightTv?: boolean;
  highlightChalkboard?: boolean;
}

/**
 * Enriched Cozy Morning Pour Cafe Interior:
 * Warm plaster wall, wood wainscoting, golden sunbeams, vintage coffee posters,
 * stocked wooden shelves with bean jars & gooseneck kettle + trailing pothos,
 * live MORNING POUR MENU chalkboard, sunlit window with OPEN sign, detailed espresso bar
 * with animated steam, pastry display dome, tip jar, and clickable z-30 Wall TV.
 */
export const CafeSceneBackground: React.FC<CafeSceneBackgroundProps> = ({
  menuPrices,
  tvHeadline,
  tvUnread,
  tvJustDocked = false,
  onOpenTv,
  onOpenChalkboard,
  activeMenuCount,
  highlightTv = false,
  highlightChalkboard = false,
}) => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#F4E7D3]">
      {/* Warm plaster wall + morning sunlight glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 84% 22%, rgba(255, 240, 198, 0.85) 0%, rgba(244, 231, 211, 0.25) 45%, rgba(226, 204, 174, 0.72) 100%)',
        }}
      />

      {/* Diagonal warm morning sunbeams streaming from right window */}
      <div
        className="hidden md:block absolute -top-10 right-16 h-[520px] w-72 -rotate-18 opacity-25"
        style={{
          background:
            'linear-gradient(180deg, rgba(255, 244, 204, 0.9) 0%, rgba(255, 232, 168, 0.05) 100%)',
        }}
      />

      {/* Subtle wood wainscoting along lower half of back wall */}
      <div className="absolute inset-x-0 bottom-36 h-40 border-t-4 border-[#C7A680]/65 bg-[#E6D2B7]/65">
        <div
          className="h-full w-full opacity-25"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, transparent, transparent 54px, #8C6442 54px, #8C6442 56px)',
          }}
        />
      </div>

      {/* 3 Glowing Edison Pendant Lamps */}
      <div className="absolute top-0 left-[29%] flex flex-col items-center opacity-90">
        <div className="h-12 w-[2px] bg-[#5C3A21]" />
        <div className="h-3.5 w-7 rounded-t-full bg-[#3A2416]" />
        <div className="h-4.5 w-4.5 -mt-1 rounded-full bg-[#FBE5A2] shadow-[0_0_24px_8px_rgba(246,195,90,0.45)]" />
      </div>
      <div className="hidden sm:flex absolute top-0 left-[50%] -translate-x-1/2 flex-col items-center opacity-90">
        <div className="h-10 w-[2px] bg-[#5C3A21]" />
        <div className="h-3.5 w-7 rounded-t-full bg-[#3A2416]" />
        <div className="h-4.5 w-4.5 -mt-1 rounded-full bg-[#FBE5A2] shadow-[0_0_24px_8px_rgba(246,195,90,0.45)]" />
      </div>
      <div className="hidden md:flex absolute top-0 left-[69%] flex-col items-center opacity-90">
        <div className="h-12 w-[2px] bg-[#5C3A21]" />
        <div className="h-3.5 w-7 rounded-t-full bg-[#3A2416]" />
        <div className="h-4.5 w-4.5 -mt-1 rounded-full bg-[#FBE5A2] shadow-[0_0_24px_8px_rgba(246,195,90,0.45)]" />
      </div>

      {/* Vintage Framed Coffee Posters on Left Wall (below TV) */}
      <div className="hidden md:flex absolute top-40 left-8 gap-3 opacity-85">
        <div className="flex h-24 w-20 flex-col items-center justify-center rounded-md border-[3px] border-[#6B442A] bg-[#FAF3E6] p-1.5 shadow">
          <div className="h-8 w-8 rounded-full border-2 border-[#D46A28] bg-[#F5E1C8] flex items-center justify-center">
            <div className="h-4 w-3 rounded-full bg-[#6B442A]" />
          </div>
          <span className="mt-1.5 font-serif-cozy text-[7px] font-bold tracking-wider text-[#5C3A21]">
            ROASTED DAILY
          </span>
        </div>
        <div className="mt-3 flex h-20 w-18 flex-col items-center justify-center rounded-md border-[3px] border-[#7D5538] bg-[#EAF2EC] p-1.5 shadow">
          <div className="flex gap-0.5">
            <div className="h-5 w-2.5 -rotate-20 rounded-full bg-[#2F7D57]" />
            <div className="h-6 w-2.5 rotate-20 rounded-full bg-[#3D996B]" />
          </div>
          <span className="mt-1.5 font-mono-cozy text-[6px] font-bold text-[#1F5C3F]">
            EST. 2001
          </span>
        </div>
      </div>

      {/* Stocked Double Wooden Shelves (Left-Center Back Wall) */}
      <div className="hidden lg:flex absolute top-24 left-[34%] -translate-x-1/2 flex-col gap-7 opacity-90">
        {/* Top Shelf: Coffee bean jars + trailing green vine */}
        <div className="relative flex flex-col items-center">
          <div className="flex items-end gap-2.5 px-3">
            <div className="flex h-10 w-7 flex-col items-center justify-center rounded-t-md border-2 border-[#5C3A21] bg-[#7D4B28]/90">
              <div className="h-2.5 w-4 rounded-sm bg-[#F7ECD9]" />
            </div>
            <div className="flex h-12 w-8 flex-col items-center justify-center rounded-t-md border-2 border-[#5C3A21] bg-[#4E2F1B]/90">
              <div className="h-3 w-5 rounded-sm bg-[#E69F35]/90" />
            </div>
            <div className="flex h-9 w-7 flex-col items-center justify-center rounded-t-md border-2 border-[#5C3A21] bg-[#A66A38]/90">
              <div className="h-2.5 w-4 rounded-sm bg-[#F7ECD9]" />
            </div>
            {/* Potted trailing vine */}
            <div className="relative ml-1 flex flex-col items-center">
              <div className="flex -mb-1">
                <div className="h-4 w-3 -rotate-25 rounded-full bg-[#2F7D57]" />
                <div className="h-5 w-3 rounded-full bg-[#3D996B]" />
                <div className="h-4 w-3 rotate-25 rounded-full bg-[#246244]" />
              </div>
              <div className="h-6 w-7 rounded-b-md bg-[#C86E44]" />
              {/* Hanging vine leaves */}
              <div className="absolute -right-2 top-5 flex flex-col gap-0.5">
                <div className="h-2.5 w-2 rounded-full bg-[#2F7D57]" />
                <div className="h-2.5 w-2 translate-x-1 rounded-full bg-[#3D996B]" />
                <div className="h-2 w-2 rounded-full bg-[#246244]" />
              </div>
            </div>
          </div>
          <div className="h-2.5 w-48 rounded bg-[#7A4E31] shadow-md" />
        </div>

        {/* Lower Shelf: Stacked ceramic mugs + copper pour-over kettle */}
        <div className="flex flex-col items-center">
          <div className="flex items-end gap-4 px-3">
            {/* Stacked ceramic mugs */}
            <div className="flex flex-col items-center">
              <div className="h-4 w-5 rounded-b-sm border border-[#BFA890] bg-[#FFFBF5]" />
              <div className="h-4 w-5 rounded-b-sm border border-[#246244] bg-[#2F7D57]" />
            </div>
            <div className="flex flex-col items-center">
              <div className="h-4 w-5 rounded-b-sm border border-[#BFA890] bg-[#F5E1C8]" />
              <div className="h-4 w-5 rounded-b-sm border border-[#BFA890] bg-[#FFFBF5]" />
            </div>
            {/* Copper Gooseneck Kettle */}
            <div className="relative ml-2 flex items-end">
              <div className="h-5 w-2.5 -mr-0.5 -rotate-25 rounded-t-full border-l-2 border-[#B35D2E]" />
              <div className="h-8 w-8 rounded-t-lg rounded-b-sm border-2 border-[#8C431B] bg-gradient-to-br from-[#DF8B55] to-[#B35D2E]" />
            </div>
          </div>
          <div className="h-2.5 w-44 rounded bg-[#7A4E31] shadow-md" />
        </div>
      </div>

      {/* Sunlit Window on the Right + Street Silhouettes + Cozy OPEN Sign */}
      <div className="hidden lg:block absolute top-10 right-6 h-64 w-52 rounded-t-2xl border-[6px] border-[#7D5538] bg-gradient-to-b from-[#FFF3D1] via-[#FADFA8] to-[#F3CA80] shadow-inner opacity-95 overflow-hidden">
        {/* Soft exterior neighborhood trees silhouette */}
        <div className="absolute bottom-0 left-2 h-16 w-16 rounded-full bg-[#C9A86C]/45" />
        <div className="absolute bottom-0 right-3 h-20 w-20 rounded-full bg-[#BFA065]/45" />
        <div className="absolute inset-y-0 left-1/2 w-[5px] -translate-x-1/2 bg-[#7D5538]" />
        <div className="absolute inset-x-0 top-1/2 h-[5px] -translate-y-1/2 bg-[#7D5538]" />
        {/* Hanging Wooden OPEN Sign */}
        <div className="absolute top-[54%] left-1/2 -translate-x-1/2 flex flex-col items-center">
          <div className="h-3 w-0.5 bg-[#5C3A21]" />
          <div className="rounded-md border-2 border-[#5C3A21] bg-[#2F7D57] px-3 py-0.5 shadow">
            <span className="font-mono-cozy text-[9px] font-extrabold tracking-widest text-[#FFFBF5]">
              OPEN
            </span>
          </div>
        </div>
      </div>

      {/* Prominent BREW 2022 · CAFÉ MENU Chalkboard — Clickable in Expert Mode */}
      {onOpenChalkboard ? (
        <button
          type="button"
          onMouseEnter={() => soundEngine.playHover()}
          onClick={onOpenChalkboard}
          className={`compact-menu-board pointer-events-auto group absolute top-4 right-4 lg:right-64 z-30 w-52 sm:w-58 cursor-pointer rounded-xl border-[5px] bg-[#24302A] px-4 py-3 text-left text-[#F7F1E3] shadow-xl transition-transform hover:-translate-y-0.5 hover:border-[#F5C16C] focus:outline-none ${
            highlightChalkboard
              ? 'border-[#F5C16C] ring-4 ring-[#F5C16C]/70 animate-pulse'
              : 'border-[#6B442A]'
          }`}
          aria-label="Edit Chalkboard Menu"
        >
          <div className="flex items-center justify-between border-b border-[#465B50] pb-1.5">
            <p className="font-serif-cozy text-[11px] font-bold tracking-[0.09em] text-[#E69F35]">
              CAFÉ MENU {activeMenuCount !== undefined ? `(${activeMenuCount}/8)` : ''}
            </p>
            <span className="rounded bg-[#D46A28] px-1.5 py-0.5 text-[9px] font-extrabold text-white group-hover:bg-[#E69F35] group-hover:text-[#2B1B12]">
              EDIT ✎
            </span>
          </div>
          <div className="mt-2 space-y-1 font-mono-cozy text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#E5DFD2]">House Latte</span>
              <span className="font-bold text-[#FFFBF5]">${menuPrices.latte.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#E5DFD2]">Drip Coffee</span>
              <span className="font-bold text-[#FFFBF5]">${menuPrices.drip.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#E5DFD2]">Bakery Muffin</span>
              <span className="font-bold text-[#FFFBF5]">${menuPrices.muffin.toFixed(2)}</span>
            </div>
          </div>
          {highlightChalkboard && (
            <span className="absolute -top-3 -left-2 rounded-full bg-[#F5C16C] px-2.5 py-0.5 text-[10px] font-extrabold text-[#2B1B12] shadow-md">
              CLICK ME!
            </span>
          )}
        </button>
      ) : (
        <div className="compact-menu-board absolute top-4 right-4 lg:right-64 w-52 sm:w-56 rounded-xl border-[5px] border-[#6B442A] bg-[#24302A] px-4 py-3 text-[#F7F1E3] shadow-lg">
          <div className="border-b border-[#465B50] pb-1.5 text-center">
            <p className="font-serif-cozy text-[11px] font-bold tracking-[0.11em] text-[#E69F35]">
              BREW 2022 · CAFÉ MENU
            </p>
          </div>
          <div className="mt-2 space-y-1 font-mono-cozy text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#E5DFD2]">House Latte</span>
              <span className="font-bold text-[#FFFBF5]">${menuPrices.latte.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#E5DFD2]">Drip Coffee</span>
              <span className="font-bold text-[#FFFBF5]">${menuPrices.drip.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#E5DFD2]">Bakery Muffin</span>
              <span className="font-bold text-[#FFFBF5]">${menuPrices.muffin.toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Clickable Retro Wall TV (Top-Left) — z-30 so always clickable during dialogue! */}
      <button
        type="button"
        onMouseEnter={() => soundEngine.playHover()}
        onClick={onOpenTv}
        className={`compact-wall-tv pointer-events-auto group absolute top-4 left-4 sm:left-6 z-30 w-56 sm:w-64 cursor-pointer rounded-2xl border-[4px] bg-[#2C2019] p-2.5 text-left shadow-xl transition-transform hover:-translate-y-0.5 hover:border-[#D46A28] focus:outline-none focus:ring-2 focus:ring-[#E69F35] ${
          highlightTv
            ? 'border-[#F5C16C] ring-4 ring-[#F5C16C]/70 animate-pulse'
            : tvJustDocked
              ? 'animate-tv-flash border-[#E69F35]'
              : 'border-[#4A3222]'
        }`}
        aria-label="Open Cafe TV News Broadcast"
      >
        {highlightTv && (
          <span className="absolute -top-3 -right-2 z-40 rounded-full bg-[#F5C16C] px-2.5 py-0.5 text-[10px] font-extrabold text-[#2B1B12] shadow-md">
            CLICK ME!
          </span>
        )}
        <div className="absolute -top-3 left-8 flex gap-3">
          <div className="h-3 w-0.5 -rotate-25 bg-[#4A3222]" />
          <div className="h-3 w-0.5 rotate-25 bg-[#4A3222]" />
        </div>
        <div className="relative overflow-hidden rounded-lg border border-[#3E5C5E] bg-gradient-to-br from-[#1C353B] to-[#112226] px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded bg-[#C44536] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
              CAFÉ TV
            </span>
            <span className="text-[10px] font-semibold text-[#9FD6DF] group-hover:text-[#F6C86E]">
              Click to watch ▸
            </span>
          </div>
          <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug font-medium text-[#EBF6F8]">
            {tvHeadline}
          </p>
        </div>
        {tvUnread && (
          <span className="absolute -top-2 -right-2 rounded-full bg-[#D46A28] px-2 py-0.5 text-[10px] font-bold text-white shadow">
            NEW
          </span>
        )}
      </button>

      {/* Cozy Wooden Cafe Counter + Props */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#53331D] via-[#74492C] to-[#98643E] border-t-[6px] border-[#472D1E]">
        {/* Espresso Machine on Left Counter with Animated Steam */}
        <div className="hidden sm:block absolute -top-22 left-7 h-22 w-32 rounded-t-xl border-2 border-[#3A2416] bg-gradient-to-b from-[#DDD4C7] to-[#BDB2A3] shadow-lg">
          {/* Rising steam wisps */}
          <div className="animate-steam absolute -top-5 left-9 h-4 w-1.5 rounded-full bg-white/70 blur-[1px]" />
          <div className="animate-steam absolute -top-7 left-14 h-5 w-1.5 rounded-full bg-white/60 blur-[1px] [animation-delay:900ms]" />
          <div className="mx-3 mt-3 h-4 rounded bg-[#3A2416]" />
          <div className="mx-4 mt-2 flex items-center justify-between">
            <div className="h-3 w-3 rounded-full bg-[#C44536]" />
            <div className="h-3 w-3 rounded-full bg-[#2F7D57]" />
            <div className="h-3 w-9 rounded bg-[#472D1E]" />
          </div>
          <div className="mx-auto mt-3 flex justify-center gap-3">
            <div className="h-5 w-5 rounded-b-md bg-[#FFFBF5] border border-[#8A7565]" />
            <div className="h-5 w-5 rounded-b-md bg-[#2F7D57] border border-[#1E4F37]" />
          </div>
        </div>

        {/* Stacked To-Go Cups + Wooden Tip Jar beside Espresso Machine */}
        <div className="hidden md:flex absolute -top-12 left-44 items-end gap-3">
          <div className="flex flex-col items-center">
            <div className="h-2 w-7 rounded-t bg-[#2B1B12]" />
            <div className="h-9 w-6 rounded-b-sm border border-[#C7B39B] bg-[#FFFBF5] flex items-center justify-center">
              <div className="h-3 w-6 bg-[#D46A28]/75" />
            </div>
          </div>
          <div className="flex h-10 w-10 flex-col items-center justify-center rounded-md border-2 border-[#8C6442] bg-[#FAF1E2]/85 shadow">
            <span className="font-hand-cozy text-[10px] font-bold text-[#6B442A]">TIPS</span>
          </div>
        </div>

        {/* Glass Pastry Display Dome with Croissants & Muffins on Right Counter */}
        <div className="hidden md:flex absolute -top-16 right-28 flex-col items-center">
          <div className="relative flex h-13 w-28 items-end justify-center gap-2 rounded-t-full border-2 border-white/75 bg-white/30 px-3 pb-1.5 backdrop-blur-[1px] shadow-inner">
            <div className="flex flex-col items-center">
              <div className="h-3.5 w-5 rounded-t-full bg-[#B56532]" />
              <div className="h-2.5 w-4 rounded-b-sm bg-[#E5C9A1]" />
            </div>
            <div className="h-4 w-7 rounded-full bg-[#D9883A] border border-[#9E5A1B]" />
            <div className="flex flex-col items-center">
              <div className="h-3.5 w-5 rounded-t-full bg-[#8C4A27]" />
              <div className="h-2.5 w-4 rounded-b-sm bg-[#E5C9A1]" />
            </div>
          </div>
          <div className="h-2.5 w-32 rounded-full bg-[#6B442A] shadow" />
        </div>

        {/* Potted Plant on Far Right Counter */}
        <div className="hidden sm:flex absolute -top-18 right-7 flex-col items-center">
          <div className="flex -mb-1 justify-center">
            <div className="h-9 w-5 -rotate-22 rounded-full bg-[#2F7D57]" />
            <div className="h-11 w-5 rounded-full bg-[#3A9669]" />
            <div className="h-9 w-5 rotate-22 rounded-full bg-[#246244]" />
          </div>
          <div className="mx-auto h-9 w-11 rounded-b-lg bg-[#C96B42] border-t-4 border-[#A65330]" />
        </div>
      </div>
    </div>
  );
};
