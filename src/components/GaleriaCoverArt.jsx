import React from 'react';

export const GALERIA_CATEGORIAS = [
  { id: 'general', label: 'General' },
  { id: 'eventos', label: 'Eventos' },
  { id: 'retiro', label: 'Retiros' },
  { id: 'apostolado', label: 'Apostolado' },
  { id: 'espiritualidad', label: 'Espiritualidad' },
  { id: 'recuerdos', label: 'Recuerdos' },
];

const LEGACY_CATEGORY_MAP = {
  social: 'eventos',
  evento: 'eventos',
  mision: 'apostolado',
  servicio: 'apostolado',
  liturgia: 'espiritualidad',
  formacion: 'recuerdos',
  retiros: 'retiro',
};

export function normalizeGaleriaCategory(raw) {
  const key = String(raw || 'general').toLowerCase().trim();
  if (GALERIA_CATEGORIAS.some((c) => c.id === key)) return key;
  return LEGACY_CATEGORY_MAP[key] || 'general';
}

export function getGaleriaCategoryLabel(raw) {
  const norm = normalizeGaleriaCategory(raw);
  return GALERIA_CATEGORIAS.find((c) => c.id === norm)?.label || 'General';
}

const GaleriaCoverArt = ({ categoria = 'general', height = '100%' }) => {
  const cat = normalizeGaleriaCategory(categoria);

  if (cat === 'espiritualidad') {
    return (
      <div
        style={{
          width: '100%',
          height,
          backgroundColor: '#1f1008',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg viewBox="0 0 320 200" style={{ width: '100%', height: '100%' }}>
          <circle cx="160" cy="100" r="64" fill="#3b1d0d" />
          <path d="M160 44 C190 76 196 122 160 144 C124 122 130 76 160 44 Z" fill="#c2410c" />
          <path d="M160 72 C177 94 180 120 160 135 C140 120 143 94 160 72 Z" fill="#f59e0b" />
        </svg>
      </div>
    );
  }

  if (cat === 'eventos') {
    return (
      <div
        style={{
          width: '100%',
          height,
          backgroundColor: '#f8f4ee',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg viewBox="0 0 320 200" style={{ width: '100%', height: '100%' }} preserveAspectRatio="xMidYMid slice">
          <rect width="320" height="200" fill="#f8f4ee" />
          <circle cx="250" cy="54" r="44" fill="none" stroke="#e9dccb" strokeWidth="1.5" />
          <circle cx="250" cy="54" r="28" fill="#f59e0b" />
          <path d="M0 155 Q110 128 205 162 T320 148 L320 200 L0 200 Z" fill="#efe4d4" />
          <path d="M0 170 Q130 140 245 178 T320 172 L320 200 L0 200 Z" fill="#d97706" fillOpacity="0.85" />
          <rect x="64" y="42" width="46" height="10" rx="2" fill="#4a2b17" />
          <rect x="82" y="42" width="10" height="52" rx="2" fill="#4a2b17" />
        </svg>
      </div>
    );
  }

  if (cat === 'apostolado') {
    return (
      <div
        style={{
          width: '100%',
          height,
          backgroundColor: '#faf6f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg viewBox="0 0 320 200" style={{ width: '100%', height: '100%' }}>
          <circle cx="102" cy="100" r="48" fill="#432818" />
          <circle cx="160" cy="100" r="48" fill="#1b7f46" fillOpacity="0.92" />
          <circle cx="160" cy="100" r="19" fill="#ffffff" />
          <circle cx="218" cy="100" r="48" fill="#f59e0b" fillOpacity="0.88" />
        </svg>
      </div>
    );
  }

  if (cat === 'retiro') {
    return (
      <div
        style={{
          width: '100%',
          height,
          backgroundColor: '#eef6f3',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg viewBox="0 0 320 200" style={{ width: '100%', height: '100%' }}>
          <circle cx="96" cy="96" r="56" fill="#218c53" />
          <line x1="96" y1="62" x2="96" y2="148" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
          <line x1="96" y1="86" x2="78" y2="70" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="96" y1="98" x2="114" y2="82" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="172" y="42" width="118" height="58" rx="29" fill="#1d70b8" />
          <circle cx="264" cy="146" r="24" fill="#f59e0b" />
        </svg>
      </div>
    );
  }

  if (cat === 'recuerdos') {
    return (
      <div
        style={{
          width: '100%',
          height,
          backgroundColor: '#faf6f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg viewBox="0 0 320 200" style={{ width: '100%', height: '100%' }}>
          <rect x="44" y="96" width="16" height="62" rx="8" fill="#c2410c" />
          <rect x="74" y="76" width="16" height="82" rx="8" fill="#432818" />
          <rect x="104" y="54" width="16" height="104" rx="8" fill="#f59e0b" />
          <rect x="134" y="38" width="16" height="120" rx="8" fill="#1d70b8" />
          <rect x="164" y="64" width="16" height="94" rx="8" fill="#218c53" />
          <rect x="194" y="88" width="16" height="70" rx="8" fill="#432818" />
          <circle cx="256" cy="126" r="28" fill="#c2410c" />
        </svg>
      </div>
    );
  }

  return (
    <div
      style={{
        width: '100%',
        height,
        backgroundColor: '#fbf9f6',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <svg viewBox="0 0 320 200" style={{ width: '100%', height: '100%' }}>
        <circle cx="160" cy="100" r="66" fill="none" stroke="#432818" strokeWidth="2.5" strokeDasharray="6 6" />
        <polygon points="160,52 178,100 142,100" fill="#c2410c" />
        <polygon points="160,148 178,100 142,100" fill="#1d70b8" />
        <circle cx="160" cy="100" r="6" fill="#ffffff" />
      </svg>
    </div>
  );
};

export default GaleriaCoverArt;
