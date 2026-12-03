import React from 'react';

export const ACTA_TIPOS = {
  consejo: { label: 'Consejo', color: '#0369a1' },
  fraternidad: { label: 'Fraternidad', color: '#15803d' },
  formacion: { label: 'Formación', color: '#d97706' },
  extraordinaria: { label: 'Extraordinarias', color: '#c2410c' },
};

const ActasList = ({
  filteredData,
  formatSafeDate,
  setReadItem,
  openEditModal,
  handleDelete,
  esConsejo,
  onOpenActa,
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
        <div style={{ fontSize: '2.4rem', marginBottom: '10px' }}>📝</div>
        <p style={{ margin: 0, fontWeight: 700, color: '#2c1e16', fontSize: '1.02rem' }}>
          No hay actas registradas con estos filtros
        </p>
        <p style={{ margin: '6px 0 0 0', fontSize: '0.85rem', color: '#8a7a6e' }}>
          Registra una nueva acta para documentar reuniones y acuerdos fraternos.
        </p>
      </div>
    );
  }

  const handleRead = (item) => {
    if (typeof onOpenActa === 'function') {
      onOpenActa(item);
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
        const itemId = item?._id || item?.id || idx;
        const tipoKey = String(item?.tipoReunion || 'consejo').toLowerCase();
        const tipoInfo = ACTA_TIPOS[tipoKey] || { label: item?.tipoReunion || 'General', color: '#78695e' };
        const acuerdos = Array.isArray(item?.acuerdos) ? item.acuerdos : [];
        const isNational = Boolean(item?.esNacional || item?.es_nacional);

        return (
          <article
            key={itemId}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e8dfd6',
              borderTop: `3.5px solid ${tipoInfo.color}`,
              overflow: 'hidden',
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
            {/* Cuerpo */}
            <div style={{ padding: '16px 20px 14px', flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: tipoInfo.color }}>
                    {tipoInfo.label}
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

                <span style={{ fontSize: '0.76rem', color: '#8a7a6e', fontWeight: 500, flexShrink: 0 }}>
                  {formatSafeDate(item.fecha)}
                </span>
              </div>

              <h3
                style={{
                  margin: '0 0 8px 0',
                  fontSize: '1.02rem',
                  fontWeight: 700,
                  color: '#1e1610',
                  lineHeight: 1.32,
                }}
              >
                {item.titulo}
              </h3>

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
                {item.contenido || 'Sin contenido registrado.'}
              </p>

              {acuerdos.length > 0 && (
                <div
                  style={{
                    marginTop: 'auto',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: '#15803d',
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
                    <circle cx="12" cy="12" r="9" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  <span>
                    {acuerdos.length} {acuerdos.length === 1 ? 'acuerdo tomado' : 'acuerdos tomados'}
                  </span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div
              style={{
                borderTop: '1px solid #f2ebe3',
                padding: '10px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                backgroundColor: '#ffffff',
              }}
            >
              <button
                type="button"
                onClick={() => handleRead(item)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'none',
                  border: 'none',
                  padding: '4px 0',
                  color: '#9a3412',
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
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" x2="8" y1="13" y2="13" />
                  <line x1="16" x2="8" y1="17" y2="17" />
                </svg>
                <span>Leer acta</span>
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
                      padding: '4px 6px',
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
                    title="Eliminar acta"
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

export default ActasList;
