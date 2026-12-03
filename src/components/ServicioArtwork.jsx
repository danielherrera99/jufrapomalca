import React from 'react';

const ServicioArtwork = ({ index = 0, height = 156 }) => {
  const variant = ((Number(index) || 0) % 3 + 3) % 3;

  if (variant === 1) {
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
        <svg viewBox="0 0 320 156" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
          <rect width="320" height="156" fill="#eef8f3" />
          <circle cx="88" cy="76" r="46" fill="#2e7d47" />
          <path d="M88 46 V106 M88 74 L70 58 M88 84 L106 68" stroke="#eef8f3" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="158" y="34" width="118" height="44" rx="22" fill="#1d70b8" />
          <circle cx="242" cy="108" r="22" fill="#f59e0b" />
        </svg>
      </div>
    );
  }

  if (variant === 2) {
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
        <svg viewBox="0 0 320 156" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
          <rect width="320" height="156" fill="#faf6f0" />
          <path d="M0 124 Q105 94 215 118 T320 112 L320 156 L0 156 Z" fill="#cde1d1" />
          <path d="M0 135 Q125 108 245 134 T320 132 L320 156 L0 156 Z" fill="#1f7a3f" />
          <circle cx="235" cy="52" r="44" fill="none" stroke="#eadcc8" strokeWidth="1.5" />
          <circle cx="235" cy="52" r="26" fill="#f59e0b" />
          <path d="M74 34 H104 V44 H94 V80 H84 V44 H74 Z" fill="#4a2c18" />
        </svg>
      </div>
    );
  }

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
      <svg viewBox="0 0 320 156" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <rect width="320" height="156" fill="#faf5ef" />
        <circle cx="100" cy="78" r="36" fill="#3a2314" />
        <circle cx="160" cy="78" r="36" fill="#15803d" />
        <circle cx="160" cy="78" r="12" fill="#ffffff" />
        <circle cx="220" cy="78" r="36" fill="#f59e0b" />
      </svg>
    </div>
  );
};

export default ServicioArtwork;
