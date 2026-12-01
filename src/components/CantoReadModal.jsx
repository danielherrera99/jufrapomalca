import React, { useState } from 'react';

const CATEGORY_LABELS = {
  franciscano: 'Franciscano',
  mariano: 'Mariano',
  entrada: 'Entrada',
  animacion: 'Animación',
  adoracion: 'Adoración',
  ofertorio: 'Ofertorio',
  comunion: 'Comunión',
  salida: 'Salida',
  otro: 'Otro',
};

const CopyIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const PrintIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
);

const EditIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

const CantoReadModal = ({ canto, onClose, onEdit, canModify, fratMap }) => {
  const [copied, setCopied] = useState(false);

  if (!canto) return null;

  const catKey = (canto.categoria || 'otro').toLowerCase();
  const catLabel = CATEGORY_LABELS[catKey] || canto.categoria || 'Canto';
  const tonalidad = (canto.tonalidad || '').trim();
  const isNacional = Boolean(canto.esNacional || canto.es_nacional);
  const fratId = canto.fraternidadId || canto.fraternidad_id;
  const scopeLabel = isNacional ? 'Todo el Perú' : fratMap?.[fratId] || 'JUFRA Pomalca';
  const autorText = canto.autor || canto.artista || 'Tradicional / Fraterno';
  const letra = canto.letra || canto.contenido || 'Sin letra registrada.';
  const fileUrl = canto.archivoUrl || canto.archivo_url;
  const fileName = canto.archivoNombre || canto.archivo_nombre;

  const handleCopy = async () => {
    const textToCopy = `${canto.titulo}\nAutor: ${autorText}\n\n${letra}`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content animate-fade"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '640px',
          width: '94%',
          borderRadius: '18px',
          padding: 0,
          overflow: 'hidden',
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '88vh',
        }}
      >
        {/* Top meta bar */}
        <div
          style={{
            padding: '1.15rem 1.5rem 0.6rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span style={{ color: '#c2410c', fontWeight: 700 }}>{catLabel}</span>
            {tonalidad && (
              <>
                <span style={{ color: '#c9bdb2' }}>·</span>
                <span style={{ color: '#7a6f67', fontWeight: 500 }}>{tonalidad}</span>
              </>
            )}
            <span style={{ color: '#c9bdb2' }}>·</span>
            <span style={{ color: '#8a7e75' }}>{scopeLabel}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={handleCopy}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 11px',
                borderRadius: '8px',
                border: '1px solid #e5dcd3',
                backgroundColor: copied ? '#ecfdf5' : '#ffffff',
                color: copied ? '#15803d' : '#3b3029',
                fontSize: '0.79rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <CopyIcon />
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 11px',
                borderRadius: '8px',
                border: '1px solid #e5dcd3',
                backgroundColor: '#ffffff',
                color: '#3b3029',
                fontSize: '0.79rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <PrintIcon />
              <span>Imprimir</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: 'transparent',
                color: '#6b5e54',
                fontSize: '1.25rem',
                lineHeight: 1,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              ×
            </button>
          </div>
        </div>

        {/* Title and author */}
        <div style={{ padding: '0.25rem 1.5rem 1rem', borderBottom: '1px solid #efe7de' }}>
          <h2
            style={{
              margin: '0 0 4px 0',
              fontSize: '1.42rem',
              fontWeight: 800,
              color: '#1e1610',
              letterSpacing: '-0.02em',
            }}
          >
            {canto.titulo}
          </h2>
          <div style={{ fontSize: '0.85rem', color: '#7a6f67' }}>Autor: {autorText}</div>
        </div>

        {/* Lyrics body */}
        <div style={{ padding: '1.35rem 1.5rem', overflowY: 'auto', flex: 1 }}>
          <div
            style={{
              fontFamily: 'Georgia, Cambria, "Times New Roman", serif',
              fontSize: '1.03rem',
              lineHeight: 1.78,
              color: '#292019',
              whiteSpace: 'pre-line',
            }}
          >
            {letra}
          </div>

          {fileUrl && (
            <div
              style={{
                marginTop: '1.35rem',
                padding: '0.85rem 1rem',
                borderRadius: '11px',
                border: '1px solid #dbeafe',
                backgroundColor: '#f8fbff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ fontSize: '0.83rem', color: '#1e3a8a', fontWeight: 600 }}>
                📄 {fileName || 'Acordes PDF / Audio adjunto'}
              </div>
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: '#2563eb',
                  textDecoration: 'none',
                }}
              >
                Abrir archivo ↗
              </a>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '0.95rem 1.5rem',
            borderTop: '1px solid #efe7de',
            backgroundColor: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: canModify ? 'space-between' : 'flex-end',
            gap: '10px',
          }}
        >
          {canModify && (
            <button
              type="button"
              onClick={() => onEdit(canto)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0.55rem 1rem',
                borderRadius: '9px',
                border: '1px solid #ebe1d6',
                backgroundColor: '#f7f2ec',
                color: '#3b3029',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <EditIcon />
              <span>Editar canto</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '0.58rem 1.25rem',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#2c1e16',
              color: '#ffffff',
              fontSize: '0.86rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Cerrar cancionero
          </button>
        </div>
      </div>
    </div>
  );
};

export default CantoReadModal;
