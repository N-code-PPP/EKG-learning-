import React from 'react';

/** Bespoke inline SVG Title Lockup for CardioTrace */
export function CardioTraceEmblem({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 380 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="CardioTrace"
      role="img"
    >
      {/* Clinical pulse crest emblem */}
      <rect
        x="2"
        y="10"
        width="56"
        height="56"
        rx="12"
        fill="#0F1C22"
        stroke="#22E584"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      {/* Subtle 5mm ECG grid lines inside emblem */}
      <path
        d="M16 11V65M30 11V65M44 11V65M3 24H57M3 38H57M3 52H57"
        stroke="#22E584"
        strokeOpacity="0.12"
        strokeWidth="1"
      />
      {/* Precision QRS-T waveform trace */}
      <path
        d="M8 40H17L21 35L24 40H27L30 21L34 54L38 38H42C44 33 47 33 49 40H54"
        stroke="#22E584"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* R-peak phosphor highlight dot */}
      <circle cx="30" cy="21" r="2.2" fill="#E6EDF3" />

      {/* Wordmark */}
      <text
        x="72"
        y="46"
        fill="#F0F6FC"
        fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
        fontWeight="700"
        fontSize="38"
        letterSpacing="-0.03em"
      >
        Cardio
        <tspan fill="#22E584">Trace</tspan>
      </text>
      <text
        x="74"
        y="64"
        fill="#8B9EB0"
        fontFamily="'IBM Plex Mono', monospace"
        fontWeight="500"
        fontSize="11.5"
        letterSpacing="0.14em"
      >
        CLINICAL ELECTROCARDIOGRAPHY
      </text>
    </svg>
  );
}

/** 3-State Vitality Socket (Full / Cracked / Empty Hollow) matching telemetry palette */
export function VitalityHeartPip({
  state,
  index,
}: {
  state: 'full' | 'cracked' | 'empty';
  index: number;
}) {
  const isFull = state === 'full';
  const isCracked = state === 'cracked';

  return (
    <svg
      viewBox="0 0 28 28"
      className="w-6 h-6 shrink-0 transition-transform duration-150"
      aria-label={`Patient stability ${index + 1}: ${state}`}
    >
      {/* Outer dark silhouette socket */}
      <path
        d="M14 24.2C13.5 24.2 4.5 18.2 4.5 11.1C4.5 7.4 7.3 4.8 10.4 4.8C12.2 4.8 13.4 5.7 14 6.8C14.6 5.7 15.8 4.8 17.6 4.8C20.7 4.8 23.5 7.4 23.5 11.1C23.5 18.2 14.5 24.2 14 24.2Z"
        fill={isFull ? '#10B981' : isCracked ? '#451A1A' : '#121B22'}
        stroke={isFull ? '#34D399' : isCracked ? '#EF4444' : '#334155'}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Top specular highlight on full heart */}
      {isFull && (
        <path
          d="M8.2 9.4C8.6 8.1 9.8 7.3 11.1 7.4"
          stroke="#A7F3D0"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      )}
      {/* Interior pulse line when full */}
      {isFull && (
        <path
          d="M8.5 14H11.2L12.7 10.6L14.5 17.2L16.1 13.4H19.5"
          stroke="#052E1E"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {/* Fracture line when cracked/lost */}
      {isCracked && (
        <path
          d="M14.2 7.5L12.4 12.2L15.4 14.6L13.1 20.5"
          stroke="#F87171"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
