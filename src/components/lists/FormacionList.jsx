import React from 'react';

export const FORMACION_ETAPAS = {
  iniciacion: { label: 'Iniciación', color: '#15803d' },
  aceptacion: { label: 'Aceptación', color: '#b45309' },
  compromiso: { label: 'Compromiso', color: '#c2410c' },
  carisma: { label: 'Carisma', color: '#0369a1' },
};

export function resolveFormacionCategoria(item) {
  if (!item) return 'carisma';
  const cat = String(item.categoria || '').toLowerCase().trim();
  if (FORMACION_ETAPAS[cat]) return cat;

  const tagsText = Array.isArray(item.etiquetas)
    ? item.etiquetas.join(' ')
    : String(item.etiquetas || '');
  const text = `${item.titulo || ''} ${tagsText} ${item.descripcion || ''}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (text.includes('iniciacion') || text.includes('aspirant') || text.includes('san damian')) {
    return 'iniciacion';
  }
  if (text.includes('aceptacion') || text.includes('tres nudos') || text.includes('cordon')) {
    return 'aceptacion';
  }
  if (text.includes('compromiso') || text.includes('estatuto') || text.includes('promesa') || text.includes('regla')) {
    return 'compromiso';
  }
  return 'carisma';
}

export function getFormacionAutor(item) {
  if (!item) return 'Consejo JUFRA';
  if (item.autorNombre && String(item.autorNombre).trim()) {
    return item.autorNombre.trim();
  }
  if (typeof item.autor === 'object' && item.autor !== null) {
    const full = `${item.autor.nombre || ''} ${item.autor.apellido || ''}`.trim();
    if (full) return full;
  }
  return 'Consejo JUFRA';
}

export function getFormacionTags(item) {
  if (!item?.etiquetas) return [];
  if (Array.isArray(item.etiquetas)) {
    return item.etiquetas.map((t) => String(t).trim()).filter(Boolean);
  }
  return String(item.etiquetas)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

const FormacionList = ({
  filteredData,
  setReadItem,
  openEditModal,
  handleDelete,
  esConsejo,
  onOpenTopic,
}) => {
  if (filteredData.length === 0) {
    return (
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e8dfd6',
          borderRadius: '14px',
          padding: '3.5rem 1.5rem',
          textAlign: 'center',
          color: '#78695e',
        }}
      >
        <div style={{ fontSize: '2.4rem', marginBottom: '10px' }}>📖</div>
        <p style={{ margin: 0, fontWeight: 700, color: '#2c1e16', fontSize: '1.02rem' }}>
          No hay materiales formativos para mostrar
        </p>
        <p style={{ margin: '6px 0 0 0', fontSize: '0.85rem', color: '#8a7a6e' }}>
          Ajusta el buscador o registra un nuevo tema para tu fraternidad.
        </p>
      </div>
    );
  }

  const handleRead = (item) => {
    if (typeof onOpenTopic === 'function') {
      onOpenTopic(item);
    } else {
      setReadItem(item);
    }
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(315px, 1fr))',
        gap: '20px',
      }}
    >
      {filteredData.map((item, idx) => {
        const itemId = item._id || item.id || idx;
        const catKey = resolveFormacionCategoria(item);
        const catInfo = FORMACION_ETAPAS[catKey] || FORMACION_ETAPAS.carisma;
        const autorText = getFormacionAutor(item);
        const tags = getFormacionTags(item);
        const isNational = Boolean(item.esNacional || item.es_nacional);

        return (
          <article
            key={itemId}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e8dfd6',
              padding: '18px 20px 14px',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 1px 3px rgba(44, 30, 22, 0.04)',
              transition: 'transform 0.18s ease, box-shadow 0.18s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 10px 22px rgba(44, 30, 22, 0.08)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'none';
              e.currentTarget.style.boxShadow = '0 1px 3px rgba(44, 30, 22, 0.04)';
            }}
          >
            {/* Cabecera de tarjeta */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                marginBottom: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: catInfo.color }}>
                  {catInfo.label}
                </span>
                {isNational && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '0.73rem',
                      fontWeight: 600,
                      color: '#0369a1',
                    }}
                  >
                    🌐 Todo el Perú
                  </span>
                )}
              </div>

              {item.archivoUrl && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: '#574a40',
                  }}
                >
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
                    <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                  </svg>
                  <span>Adjunto</span>
                </span>
              )}
            </div>

            {/* Título */}
            <h3
              style={{
                margin: 0,
                fontSize: '1.02rem',
                fontWeight: 700,
                color: '#1e1610',
                lineHeight: 1.32,
              }}
            >
              {item.titulo}
            </h3>

            {/* Autor */}
            <div
              style={{
                fontSize: '0.77rem',
                color: '#78695e',
                marginTop: '5px',
                marginBottom: '10px',
              }}
            >
              Autor: <strong style={{ fontWeight: 600, color: '#4a3d33' }}>{autorText}</strong>
            </div>

            {/* Resumen o extracto */}
            <p
              style={{
                margin: '0 0 12px 0',
                fontSize: '0.83rem',
                color: '#574a40',
                lineHeight: 1.55,
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {item.descripcion || item.contenido || 'Sin descripción registrada.'}
            </p>

            {/* Etiquetas */}
            {tags.length > 0 && (
              <div
                style={{
                  fontSize: '0.74rem',
                  color: '#8a7a6e',
                  marginBottom: '12px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {tags.join(' · ')}
              </div>
            )}

            {/* Footer de acciones */}
            <div
              style={{
                marginTop: 'auto',
                paddingTop: '12px',
                borderTop: '1px solid #f2ebe3',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <button
                type="button"
                onClick={() => handleRead(item)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid #e5dcd3',
                  backgroundColor: '#faf7f4',
                  color: '#2c1e16',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#c2410c"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
                <span>Leer tema</span>
              </button>

              {esConsejo && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      background: 'none',
                      border: 'none',
                      padding: '5px 8px',
                      color: '#4a3d33',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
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
                      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                    </svg>
                    <span>Editar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(itemId)}
                    title="Eliminar material"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'none',
                      border: 'none',
                      color: '#dc2626',
                      padding: '5px 6px',
                      cursor: 'pointer',
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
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

export default FormacionList;
