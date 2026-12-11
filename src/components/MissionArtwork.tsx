import type { MissionId } from '../shared/gameData';

export function MissionIllustration({ missionId, className = '' }: { missionId: MissionId; className?: string }) {
  switch (missionId) {
    case 'mission_01':
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="m1-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0C1F3D" />
              <stop offset="100%" stopColor="#082F49" />
            </linearGradient>
          </defs>
          <rect width="320" height="140" fill="url(#m1-bg)" rx="10" />
          {/* Rain streaks */}
          <g stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1.5" strokeLinecap="round">
            <line x1="40" y1="12" x2="32" y2="38" />
            <line x1="88" y1="18" x2="80" y2="46" />
            <line x1="146" y1="8" x2="138" y2="34" />
            <line x1="205" y1="16" x2="197" y2="44" />
            <line x1="264" y1="10" x2="256" y2="38" />
          </g>
          {/* Mumbai Gateway / skyline silhouette */}
          <path d="M24 94 V56 H48 V44 H64 V94 H94 V48 H114 V38 H134 V48 H154 V94 H192 V54 H222 V94 H254 V42 H286 V94 Z" fill="#11294B" />
          <path d="M114 94 V72 C114 62 134 62 134 72 V94 Z" fill="#0C1F3D" />
          {/* Rising floodwater waves */}
          <path d="M0 100 Q40 88 80 100 T160 100 T240 100 T320 100 V140 H0 Z" fill="#0284C7" fillOpacity="0.45" />
          <path d="M0 112 Q45 102 90 112 T180 112 T270 112 T320 112 V140 H0 Z" fill="#38BDF8" fillOpacity="0.55" />
          {/* Debris blocks */}
          <rect x="64" y="96" width="26" height="12" rx="2" transform="rotate(-8 77 102)" fill="#F97316" fillOpacity="0.85" />
          <rect x="218" y="99" width="32" height="11" rx="2" transform="rotate(6 234 104)" fill="#F97316" fillOpacity="0.75" />
        </svg>
      );

    case 'mission_02':
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="m2-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#171A30" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
          </defs>
          <rect width="320" height="140" fill="url(#m2-bg)" rx="10" />
          {/* Bandra-Worli cable bridge lines */}
          <path d="M180 24 L180 96" stroke="#475569" strokeWidth="4" />
          <g stroke="#A855F7" strokeOpacity="0.45" strokeWidth="1.2">
            <line x1="180" y1="26" x2="90" y2="92" />
            <line x1="180" y1="26" x2="120" y2="92" />
            <line x1="180" y1="26" x2="150" y2="92" />
            <line x1="180" y1="26" x2="215" y2="92" />
            <line x1="180" y1="26" x2="250" y2="92" />
            <line x1="180" y1="26" x2="285" y2="92" />
          </g>
          {/* Highway deck */}
          <rect x="0" y="92" width="320" height="48" fill="#0F172A" />
          <line x1="12" y1="115" x2="308" y2="115" stroke="#475569" strokeDasharray="10 8" strokeWidth="2" />
          {/* Gridlocked vehicles */}
          <rect x="28" y="98" width="28" height="11" rx="3" fill="#F59E0B" />
          <rect x="66" y="98" width="26" height="11" rx="3" fill="#94A3B8" />
          <rect x="102" y="98" width="34" height="12" rx="3" fill="#EF4444" />
          <rect x="148" y="97" width="38" height="13" rx="3" transform="rotate(-7 167 103)" fill="#F97316" />
          {/* Traffic signal tower */}
          <rect x="266" y="42" width="16" height="44" rx="4" fill="#1E293B" stroke="#64748B" />
          <circle cx="274" cy="52" r="4" fill="#EF4444" />
          <circle cx="274" cy="64" r="4" fill="#F59E0B" />
          <circle cx="274" cy="76" r="4" fill="#334155" />
        </svg>
      );

    case 'mission_03':
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="m3-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#14221F" />
              <stop offset="100%" stopColor="#1E242B" />
            </linearGradient>
          </defs>
          <rect width="320" height="140" fill="url(#m3-bg)" rx="10" />
          {/* Haze clouds */}
          <ellipse cx="95" cy="40" rx="56" ry="18" fill="#64748B" fillOpacity="0.22" />
          <ellipse cx="220" cy="34" rx="64" ry="20" fill="#64748B" fillOpacity="0.18" />
          {/* Urban towers */}
          <rect x="34" y="54" width="26" height="58" fill="#1E293B" />
          <rect x="68" y="42" width="32" height="70" fill="#243244" />
          <rect x="110" y="64" width="24" height="48" fill="#1E293B" />
          {/* Air sensor network */}
          <g stroke="#A855F7" strokeWidth="1.5" fill="none">
            <circle cx="215" cy="54" r="14" strokeOpacity="0.6" />
            <circle cx="215" cy="54" r="24" strokeOpacity="0.3" strokeDasharray="4 4" />
            <line x1="215" y1="54" x2="215" y2="112" stroke="#64748B" strokeWidth="2" />
          </g>
          <circle cx="215" cy="54" r="4" fill="#A855F7" />
          {/* Restoring greenery */}
          <path d="M0 112 Q80 98 160 110 T320 106 V140 H0 Z" fill="#064E3B" />
          <circle cx="155" cy="100" r="16" fill="#10B981" fillOpacity="0.75" />
          <circle cx="268" cy="96" r="20" fill="#10B981" fillOpacity="0.85" />
          <circle cx="290" cy="104" r="14" fill="#059669" />
        </svg>
      );

    case 'mission_04':
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="m4-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1F161D" />
              <stop offset="100%" stopColor="#111827" />
            </linearGradient>
          </defs>
          <rect width="320" height="140" fill="url(#m4-bg)" rx="10" />
          {/* Tilted structure */}
          <polygon points="56,112 72,32 126,38 112,112" fill="#273244" />
          <rect x="80" y="48" width="12" height="10" fill="#0F172A" />
          <rect x="98" y="50" width="12" height="10" fill="#0F172A" />
          <rect x="76" y="70" width="12" height="10" fill="#0F172A" />
          {/* Heavy fallen beams */}
          <rect x="108" y="88" width="68" height="14" rx="2" transform="rotate(-14 142 95)" fill="#F97316" fillOpacity="0.85" />
          <rect x="132" y="102" width="64" height="12" rx="2" transform="rotate(9 164 108)" fill="#94A3B8" fillOpacity="0.6" />
          {/* Medical healing beacon */}
          <circle cx="246" cy="76" r="26" fill="#14B8A6" fillOpacity="0.16" />
          <rect x="242" y="64" width="8" height="24" rx="2" fill="#14B8A6" />
          <rect x="234" y="72" width="24" height="8" rx="2" fill="#14B8A6" />
          <rect x="0" y="112" width="320" height="28" fill="#0B1120" />
        </svg>
      );

    case 'mission_05':
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="m5-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#111B33" />
              <stop offset="100%" stopColor="#1E1B38" />
            </linearGradient>
          </defs>
          <rect width="320" height="140" fill="url(#m5-bg)" rx="10" />
          {/* Network route lines */}
          <path d="M52 88 C110 34, 200 34, 266 78" stroke="#EAB308" strokeWidth="2.5" strokeDasharray="6 4" fill="none" />
          <path d="M52 88 C120 104, 195 104, 266 78" stroke="#A855F7" strokeWidth="1.8" fill="none" strokeOpacity="0.7" />
          {/* Hospital nodes */}
          <rect x="28" y="66" width="44" height="44" rx="6" fill="#1E293B" stroke="#334155" />
          <rect x="47" y="76" width="6" height="18" rx="1" fill="#F43F5E" />
          <rect x="41" y="82" width="18" height="6" rx="1" fill="#F43F5E" />

          <rect x="246" y="56" width="46" height="48" rx="6" fill="#1E293B" stroke="#334155" />
          <rect x="266" y="68" width="6" height="18" rx="1" fill="#14B8A6" />
          <rect x="260" y="74" width="18" height="6" rx="1" fill="#14B8A6" />

          {/* Speed streaks */}
          <line x1="115" y1="48" x2="185" y2="48" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
          <line x1="130" y1="58" x2="176" y2="58" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.7" />
        </svg>
      );

    case 'mission_06':
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="m6-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0C2229" />
              <stop offset="100%" stopColor="#132238" />
            </linearGradient>
          </defs>
          <rect width="320" height="140" fill="url(#m6-bg)" rx="10" />
          {/* Pulse waveform */}
          <polyline
            points="16,74 78,74 96,42 114,104 132,56 148,74 304,74"
            fill="none"
            stroke="#14B8A6"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Clinic emblem */}
          <circle cx="242" cy="72" r="28" fill="#0F2E36" stroke="#14B8A6" strokeOpacity="0.5" strokeWidth="2" />
          <rect x="238" y="58" width="8" height="28" rx="2" fill="#14B8A6" />
          <rect x="228" y="68" width="28" height="8" rx="2" fill="#14B8A6" />
          {/* Rapid supply streaks */}
          <line x1="28" y1="36" x2="94" y2="36" stroke="#EAB308" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="42" y1="46" x2="84" y2="46" stroke="#EAB308" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.7" />
        </svg>
      );
  }
}

export function AchievementShieldSvg({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 200" className={className} aria-label="AI Agent Debugger Shield Emblem">
      <defs>
        <linearGradient id="shield-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="shield-navy" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#132242" />
          <stop offset="100%" stopColor="#070D19" />
        </linearGradient>
      </defs>
      {/* Outer shield */}
      <path
        d="M90 12 L162 40 V98 C162 145 128 176 90 190 C52 176 18 145 18 98 V40 Z"
        fill="url(#shield-navy)"
        stroke="url(#shield-gold)"
        strokeWidth="5"
      />
      {/* Inner circuit border */}
      <path
        d="M90 26 L148 49 V97 C148 136 120 162 90 175 C60 162 32 136 32 97 V49 Z"
        fill="none"
        stroke="#F59E0B"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      {/* Circuit nodes */}
      <g stroke="#38BDF8" strokeWidth="2" strokeOpacity="0.7" fill="none">
        <polyline points="56,74 72,74 82,84" />
        <polyline points="124,74 108,74 98,84" />
        <polyline points="62,126 78,126 85,116" />
        <polyline points="118,126 102,126 95,116" />
      </g>
      <circle cx="54" cy="74" r="3.5" fill="#38BDF8" />
      <circle cx="126" cy="74" r="3.5" fill="#38BDF8" />
      <circle cx="60" cy="126" r="3.5" fill="#38BDF8" />
      <circle cx="120" cy="126" r="3.5" fill="#38BDF8" />
      {/* Center star / core emblem */}
      <polygon
        points="90,62 99,84 122,86 104,101 110,124 90,111 70,124 76,101 58,86 81,84"
        fill="url(#shield-gold)"
      />
    </svg>
  );
}
