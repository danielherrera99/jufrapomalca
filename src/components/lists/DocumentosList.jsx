import React from 'react';

export const DOC_CATEGORIES = {
  ccgg: {
    key: 'ccgg',
    label: 'Constituciones Generales',
    color: '#d97706',
    iconBg: '#fef3c7',
  },
  regla_estatuto: {
    key: 'regla_estatuto',
    label: 'Regla y Estatuto',
    color: '#c2410c',
    iconBg: '#ffedd5',
  },
  cartas: {
    key: 'cartas',
    label: 'Cartas Pastorales',
    color: '#15803d',
    iconBg: '#dcfce7',
  },
  otro: {
    key: 'otro',
    label: 'Otro Documento',
    color: '#4b5563',
    iconBg: '#f1f5f9',
  },
};

export function resolveDocumentoCategory(item) {
  const t = String(item?.tipo || 'otro').toLowerCase().trim();
  if (t === 'ccgg') return DOC_CATEGORIES.ccgg;
  if (t === 'regla' || t === 'estatuto' || t === 'regla_estatuto') return DOC_CATEGORIES.regla_estatuto;
  if (t === 'formacion' || t === 'carta_pastoral' || t === 'cartas') return DOC_CATEGORIES.cartas;
  return DOC_CATEGORIES.otro;
}

const CategoryIcon = ({ categoryKey, color }) => {
  if (categoryKey === 'ccgg') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
        <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
        <path d="M7 21h10" />
        <path d="M12 3v18" />
        <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
      </svg>
    );
  }
  if (categoryKey === 'regla_estatuto') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      </svg>
    );
  }
  if (categoryKey === 'cartas') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
};

const DocumentosList = ({
  filteredData,
  setReadItem,
  openEditModal,
  handleDelete,
  esConsejo,
  onOpenDoc,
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
        <div style={{ fontSize: '2.4rem', marginBottom: '10px' }}>📂</div>
        <p style={{ margin: 0, fontWeight: 700, color: '#2c1e16', fontSize: '1.02rem' }}>
          No hay documentos en la biblioteca con estos filtros
        </p>
        <p style={{ margin: '6px 0 0 0', fontSize: '0.85rem', color: '#8a7a6e' }}>
          Ajusta el buscador o registra un nuevo documento oficial.
        </p>
      </div>
    );
  }

  const handleRead = (item) => {
    if (typeof onOpenDoc === 'function') {
      onOpenDoc(item);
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
        const cat = resolveDocumentoCategory(item);
        const isNational = Boolean(item.esNacional || item.es_nacional);
        const attachLabel = item.archivoNombre || (item.archivoUrl ? 'documento_oficial.pdf' : '');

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
            {/* Contenido superior con icono a la izquierda */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', marginBottom: '14px' }}>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '11px',
                  backgroundColor: cat.iconBg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <CategoryIcon categoryKey={cat.key} color={cat.color} />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: cat.color }}>
                    {cat.label}
                  </span>
                  {isNational && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        color: '#0369a1',
                      }}
                    >
                      🌐 Todo el Perú
                    </span>
                  )}
                </div>

                <h3
                  style={{
                    margin: '0 0 6px 0',
                    fontSize: '0.98rem',
                    fontWeight: 700,
                    color: '#1e1610',
                    lineHeight: 1.32,
                  }}
                >
                  {item.titulo}
                </h3>

                <p
                  style={{
                    margin: '0 0 8px 0',
                    fontSize: '0.82rem',
                    color: '#574a40',
                    lineHeight: 1.5,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {item.descripcion || item.contenido || 'Sin descripción disponible.'}
                </p>

                {attachLabel && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                      color: '#0369a1',
                      maxWidth: '100%',
                    }}
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ flexShrink: 0 }}
                    >
                      <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                    </svg>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {attachLabel}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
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
                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <span>Ver documento</span>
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
                      padding: '4px 8px',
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
                    title="Eliminar documento"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'none',
                      border: 'none',
                      padding: '4px 6px',
                      color: '#dc2626',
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

export default DocumentosList;
