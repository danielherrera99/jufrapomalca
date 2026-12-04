import React from 'react';
import { Eye, Pencil, X } from 'lucide-react';
import { getImageUrl } from '../config/api';
import SafeImage from './SafeImage';
import GaleriaCoverArt, { getGaleriaCategoryLabel } from './GaleriaCoverArt';

function formatYmd(raw) {
  if (!raw) return '—';
  const match = String(raw).match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  try {
    const d = new Date(raw);
    return isNaN(d.getTime()) ? '—' : d.toISOString().split('T')[0];
  } catch {
    return '—';
  }
}

const GaleriaReadModal = ({ item, canModify, onClose, onEdit }) => {
  if (!item) return null;

  const catLabel = getGaleriaCategoryLabel(item.categoria);
  const isNacional = Boolean(item.esNacional ?? item.es_nacional);
  const authorName =
    item.subidoPor?.nombreCompleto ||
    [item.subidoPor?.nombre, item.subidoPor?.apellido].filter(Boolean).join(' ') ||
    'Fraternidad Local';
  const hasMedia = Boolean(item.archivoUrl);
  const isVideo = item.tipoArchivo === 'video';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1250,
        backgroundColor: 'rgba(28, 20, 15, 0.55)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '640px',
          maxHeight: '92vh',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e8dfd6',
          boxShadow: '0 24px 55px rgba(28, 20, 15, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Barra superior */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid #f0e8e0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, color: '#c2410c' }}>{catLabel}</span>
            <span style={{ color: '#a89a8e' }}>·</span>
            <span style={{ color: '#6b5e54', fontWeight: 500 }}>{formatYmd(item.fecha)}</span>
            {isNacional && (
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: '999px',
                  backgroundColor: '#e0f2fe',
                  color: '#0369a1',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                }}
              >
                🌐 Nacional
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar recuerdo"
            style={{
              background: 'none',
              border: 'none',
              color: '#6b5e54',
              cursor: 'pointer',
              padding: '4px',
              display: 'inline-flex',
            }}
          >
            <X size={19} />
          </button>
        </div>

        {/* Marco oscuro multimedia */}
        <div
          style={{
            backgroundColor: '#1a110b',
            width: '100%',
            height: '330px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {hasMedia ? (
            isVideo ? (
              <video
                src={getImageUrl(item.archivoUrl)}
                controls
                style={{ maxWidth: '100%', maxHeight: '100%' }}
              />
            ) : (
              <SafeImage
                src={getImageUrl(item.archivoUrl)}
                alt={item.titulo}
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
              />
            )
          ) : (
            <div style={{ width: '100%', height: '280px' }}>
              <GaleriaCoverArt categoria={item.categoria} height="280px" />
            </div>
          )}
        </div>

        {/* Contenido */}
        <div style={{ padding: '20px 24px 18px', overflowY: 'auto' }}>
          <h3 style={{ margin: '0 0 8px', fontSize: '1.18rem', fontWeight: 800, color: '#1c140f' }}>
            {item.titulo}
          </h3>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '0.79rem',
              color: '#6b5e54',
              paddingBottom: '12px',
              marginBottom: '12px',
              borderBottom: '1px solid #f2ebe4',
              flexWrap: 'wrap',
            }}
          >
            <span>
              Publicado por <strong style={{ color: '#1c140f' }}>{authorName}</strong>
            </span>
            <span style={{ color: '#b5a89d' }}>·</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Eye size={14} />
              <span>{item.vistas ?? 0} vistas</span>
            </span>
          </div>

          {item.descripcion && (
            <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.6, color: '#3f342c' }}>
              {item.descripcion}
            </p>
          )}
        </div>

        {/* Pie */}
        <div
          style={{
            display: 'flex',
            justifyContent: canModify ? 'space-between' : 'flex-end',
            alignItems: 'center',
            padding: '13px 24px',
            borderTop: '1px solid #f0e8e0',
            backgroundColor: '#fcfaf8',
          }}
        >
          {canModify && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit?.(item);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '9px',
                border: '1px solid #e4dbd2',
                backgroundColor: '#ffffff',
                color: '#2c1e16',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Pencil size={14} />
              <span>Editar</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 20px',
              borderRadius: '9px',
              border: 'none',
              backgroundColor: '#c2410c',
              color: '#ffffff',
              fontSize: '0.83rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default GaleriaReadModal;
