import React from 'react';

const EventoArtwork = ({ tipo = 'reunion', height = 140 }) => {
  const t = String(tipo || 'reunion').toLowerCase();

  if (t === 'misa') {
    return (
      <div
        style={{
          width: '100%',
          height,
          backgroundColor: '#faf6f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <svg viewBox="0 0 320 140" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
          <rect width="320" height="140" fill="#faf6f0" />
          <path d="M0 112 Q100 84 210 105 T320 98 L320 140 L0 140 Z" fill="#ecd9cc" />
          <path d="M0 122 Q115 95 235 120 T320 118 L320 140 L0 140 Z" fill="#c2521e" />
          <circle cx="220" cy="48" r="42" fill="none" stroke="#eadcc8" strokeWidth="1.5" />
          <circle cx="220" cy="48" r="24" fill="#f59e0b" />
          <path d="M74 34 H102 V43 H93 V76 H83 V43 H74 Z" fill="#4a2c18" />
        </svg>
      </div>
    );
  }

  if (t === 'formacion') {
    return (
      <div
        style={{
          width: '100%',
          height,
          backgroundColor: '#eef8f3',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <svg viewBox="0 0 320 140" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
          <rect width="320" height="140" fill="#eef8f3" />
          <circle cx="96" cy="70" r="42" fill="#2e7d47" />
          <path d="M96 42 V98 M96 68 L80 54 M96 76 L112 62" stroke="#eef8f3" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="166" y="34" width="96" height="36" rx="18" fill="#1d70b8" />
          <circle cx="224" cy="96" r="18" fill="#f59e0b" />
        </svg>
      </div>
    );
  }

  if (t === 'retiro') {
    return (
      <div
        style={{
          width: '100%',
          height,
          backgroundColor: '#1e1610',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <svg viewBox="0 0 320 140" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
          <rect width="320" height="140" fill="#1e1610" />
          <circle cx="160" cy="72" r="48" fill="#3a2818" />
          <circle cx="160" cy="72" r="34" fill="#5c3a18" />
          <path d="M160 32 C178 52 184 68 184 82 C184 96 173 106 160 106 C147 106 136 96 136 82 C136 68 142 52 160 32 Z" fill="#d97706" />
          <path d="M160 54 C169 65 172 74 172 82 C172 90 166.5 96 160 96 C153.5 96 148 90 148 82 C148 74 151 65 160 54 Z" fill="#fbbf24" />
        </svg>
      </div>
    );
  }

  if (t === 'fraternidad') {
    return (
      <div
        style={{
          width: '100%',
          height,
          backgroundColor: '#faf6f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <svg viewBox="0 0 320 140" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
          <rect width="320" height="140" fill="#faf6f0" />
          <rect x="64" y="56" width="10" height="28" rx="5" fill="#452715" />
          <rect x="84" y="42" width="10" height="56" rx="5" fill="#c2410c" />
          <rect x="104" y="52" width="10" height="36" rx="5" fill="#452715" />
          <rect x="124" y="34" width="10" height="72" rx="5" fill="#0284c7" />
          <rect x="144" y="52" width="10" height="36" rx="5" fill="#452715" />
          <rect x="164" y="42" width="10" height="56" rx="5" fill="#15803d" />
          <rect x="184" y="56" width="10" height="28" rx="5" fill="#452715" />
          <circle cx="228" cy="70" r="18" fill="#c2410c" />
        </svg>
      </div>
    );
  }

  // Default: 'reunion' / 'otro'
  return (
    <div
      style={{
        width: '100%',
        height,
        backgroundColor: '#faf5ef',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <svg viewBox="0 0 320 140" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <rect width="320" height="140" fill="#faf5ef" />
        <circle cx="104" cy="70" r="34" fill="#3a2314" />
        <circle cx="160" cy="70" r="34" fill="#5b3a24" />
        <circle cx="160" cy="70" r="11" fill="#ffffff" />
        <circle cx="216" cy="70" r="34" fill="#f59e0b" />
      </svg>
    </div>
  );
};

export default EventoArtwork;
