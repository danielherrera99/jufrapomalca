import React from 'react';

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

const EyeIcon = () => (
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
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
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

const TrashIcon = () => (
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
    <path d="M3 6h18" />
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
  </svg>
);

const FilePdfIcon = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);

function getLyricExcerpt(letra = '') {
  const lines = String(letra || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return '"Sin letra registrada"';
  const joined = lines.slice(0, 2).join(' · ');
  const clipped = joined.length > 98 ? `${joined.slice(0, 96).trim()}...` : joined;
  return `"${clipped}"`;
}

const CantosList = ({ filteredData, setReadItem, openEditModal, handleDelete, canModifyItem, fratMap }) => {
  if (!filteredData || filteredData.length === 0) {
    return (
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e8dfd6',
          borderRadius: '14px',
          padding: '3rem 1.5rem',
          textAlign: 'center',
          color: '#7a6f67',
          fontSize: '0.95rem',
        }}
      >
        No hay cantos registrados con los filtros actuales.
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
        gap: '1.1rem',
      }}
    >
      {filteredData.map((item) => {
        const id = item._id || item.id;
        const catKey = (item.categoria || 'otro').toLowerCase();
        const catLabel = CATEGORY_LABELS[catKey] || item.categoria || 'Otro';
        const tonalidad = (item.tonalidad || '').trim();
        const isNacional = Boolean(item.esNacional || item.es_nacional);
        const fratId = item.fraternidadId || item.fraternidad_id;
        const scopeLabel = isNacional ? 'Todo el Perú' : fratMap?.[fratId] || 'JUFRA Pomalca';
        const autorText = item.autor || item.artista || 'Tradicional';
        const fileUrl = item.archivoUrl || item.archivo_url;
        const fileName = item.archivoNombre || item.archivo_nombre || '';
        const isAudio = /\.(mp3|wav|ogg|m4a)$/i.test(fileName);
        const canModify = canModifyItem ? canModifyItem(item) : false;

        return (
          <article
            key={id}
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e8dfd6',
              borderRadius: '14px',
              padding: '1.15rem 1.25rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 1px 2px rgba(44, 30, 22, 0.03)',
            }}
          >
            <div>
              {/* Meta top row */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  marginBottom: '0.45rem',
                  fontSize: '0.78rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                  <span style={{ color: '#c2410c', fontWeight: 600 }}>{catLabel}</span>
                  {tonalidad && (
                    <>
                      <span style={{ color: '#c9bdb2' }}>·</span>
                      <span style={{ color: '#8a7e75' }}>{tonalidad}</span>
                    </>
                  )}
                </div>

                {fileUrl && (
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      color: '#2563eb',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      textDecoration: 'none',
                      flexShrink: 0,
                    }}
                  >
                    <FilePdfIcon />
                    <span>{isAudio ? 'Audio MP3' : 'Acordes PDF'}</span>
                  </a>
                )}
              </div>

              {/* Título */}
              <h3
                style={{
                  margin: '0 0 3px 0',
                  fontSize: '1.04rem',
                  fontWeight: 800,
                  color: '#1e1610',
                  lineHeight: 1.3,
                }}
              >
                {item.titulo}
              </h3>

              {/* Autor y fraternidad */}
              <div style={{ fontSize: '0.79rem', color: '#8a7e75', marginBottom: '0.75rem' }}>
                {autorText} · {scopeLabel}
              </div>

              {/* Extracto letra */}
              <p
                style={{
                  margin: '0 0 1.05rem 0',
                  fontSize: '0.84rem',
                  fontStyle: 'italic',
                  color: '#5c5047',
                  lineHeight: 1.5,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {getLyricExcerpt(item.letra || item.contenido)}
              </p>
            </div>

            {/* Footer acciones */}
            <div
              style={{
                borderTop: '1px solid #f1eae2',
                paddingTop: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                onClick={() => setReadItem(item)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid #ebe1d6',
                  backgroundColor: '#f7f2ec',
                  color: '#3b3029',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <EyeIcon />
                <span>Ver letra</span>
              </button>

              {canModify && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '6px 11px',
                      borderRadius: '8px',
                      border: '1px solid #ebe1d6',
                      backgroundColor: '#f7f2ec',
                      color: '#3b3029',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <EditIcon />
                    <span>Editar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '6px 11px',
                      borderRadius: '8px',
                      border: '1px solid #fecaca',
                      backgroundColor: '#fff5f5',
                      color: '#dc2626',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <TrashIcon />
                    <span>Eliminar</span>
                  </button>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
};

export default CantosList;
