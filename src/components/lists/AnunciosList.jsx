import React from 'react';

const TIPO_CONFIG = {
  urgente: { label: 'Urgente', dot: '#dc2626' },
  evento: { label: 'Eventos', dot: '#0284c7' },
  formacion: { label: 'Formación', dot: '#15803d' },
  apostolado: { label: 'Apostolado', dot: '#d97706' },
  general: { label: 'General', dot: '#c2410c' },
};

const DEST_LABELS = {
  todos: 'Toda la Fraternidad',
  consejo: 'Solo Consejo',
  formacion: 'Equipo Formación',
  promesados: 'Promesados',
  app: 'App Móvil',
  web: 'Portal Web',
};

const AnunciosList = ({
  filteredData,
  setReadItem,
  getTipoIcon,
  SafeImage,
  openEditModal,
  handleDelete,
  canModifyItem,
}) => {
  if (!filteredData || filteredData.length === 0) {
    return (
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e8dfd6',
          borderRadius: '14px',
          padding: '4rem 2rem',
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: 0.45 }}>📢</div>
        <h3 style={{ color: '#1c140f', margin: '0 0 0.4rem 0', fontSize: '1.08rem' }}>
          No se encontraron anuncios
        </h3>
        <p style={{ color: '#6b5e54', fontSize: '0.86rem', margin: 0 }}>
          Intenta con otro filtro o publica un nuevo comunicado para tu fraternidad.
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'grid',
        gap: '1.25rem',
        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
      }}
    >
      {filteredData.map((item, index) => {
        const id = item?._id || item?.id || index;
        const tipoKey = (item.tipo || 'general').toLowerCase();
        const tipoInfo = TIPO_CONFIG[tipoKey] || TIPO_CONFIG.general;
        const isPublicado = item.publicado !== false;
        const isNacional = Boolean(item.esNacional || item.es_nacional);
        const targetLabel = isNacional
          ? 'Todo el Perú (Nacional)'
          : DEST_LABELS[item.destinatarios] || item.destinatarios || 'Toda la Fraternidad';
        const hasCoords = Boolean(item.ubicacion?.lat && item.ubicacion?.lng);
        const locationLabel =
          item.lugar ||
          (hasCoords
            ? `${Number(item.ubicacion.lat).toFixed(4)}, ${Number(item.ubicacion.lng).toFixed(4)}`
            : '');
        const editable = typeof canModifyItem === 'function' ? canModifyItem(item) : true;

        return (
          <div
            key={id}
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e8dfd6',
              borderRadius: '14px',
              padding: '1.35rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 1px 3px rgba(44, 30, 22, 0.04)',
              transition: 'box-shadow 0.15s ease, border-color 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#dcd0c4';
              e.currentTarget.style.boxShadow = '0 6px 18px rgba(44, 30, 22, 0.06)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#e8dfd6';
              e.currentTarget.style.boxShadow = '0 1px 3px rgba(44, 30, 22, 0.04)';
            }}
          >
            <div>
              {/* Imagen opcional */}
              {item.imagen && (
                <div
                  onClick={() => setReadItem(item)}
                  style={{
                    height: '140px',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    marginBottom: '12px',
                    cursor: 'pointer',
                    border: '1px solid #f0e8e0',
                  }}
                >
                  <SafeImage
                    src={String(item.imagen).replace('http://', 'https://')}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    fallbackIcon={getTipoIcon ? getTipoIcon(item.tipo) : '📢'}
                  />
                </div>
              )}

              {/* Cabecera de metadatos */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  marginBottom: '8px',
                }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    flexWrap: 'wrap',
                  }}
                >
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '2px',
                      backgroundColor: tipoInfo.dot,
                      display: 'inline-block',
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ color: tipoInfo.dot }}>{tipoInfo.label}</span>
                  {item.destacado && (
                    <>
                      <span style={{ color: '#c4b8ac' }}>·</span>
                      <span style={{ color: '#d97706' }}>★ Destacado</span>
                    </>
                  )}
                </div>

                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: isPublicado ? '#15803d' : '#78695e',
                    flexShrink: 0,
                  }}
                >
                  {isPublicado ? 'Publicado' : 'Borrador'}
                </span>
              </div>

              {/* Título */}
              <h3
                onClick={() => setReadItem(item)}
                style={{
                  margin: '0 0 8px 0',
                  fontSize: '1.08rem',
                  fontWeight: 700,
                  color: '#1c140f',
                  lineHeight: 1.35,
                  cursor: 'pointer',
                }}
              >
                {item.titulo}
              </h3>

              {/* Resumen */}
              <p
                onClick={() => setReadItem(item)}
                style={{
                  margin: 0,
                  fontSize: '0.84rem',
                  color: '#6b5e54',
                  lineHeight: 1.55,
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  cursor: 'pointer',
                }}
              >
                {item.contenido}
              </p>

              {/* Pie de información: Público, Vistas, Ubicación */}
              <div style={{ marginTop: '14px', fontSize: '0.75rem', color: '#8a7a6e' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span>{targetLabel}</span>
                  <span>·</span>
                  <span>{item.vistas || 0} vistas</span>
                </div>
                {locationLabel && (
                  <div
                    style={{
                      marginTop: '3px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      color: '#8a7a6e',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#c2410c"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ flexShrink: 0 }}
                    >
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {locationLabel}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Acciones inferiores */}
            <div
              style={{
                marginTop: '14px',
                paddingTop: '12px',
                borderTop: '1px solid #f2ebe3',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setReadItem(item);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid #e5dcd3',
                  backgroundColor: '#faf7f4',
                  color: '#2c1e16',
                  fontSize: '0.79rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#6b5e54"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <span>Ver detalle</span>
              </button>

              {editable && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditModal(item);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #e5dcd3',
                      backgroundColor: '#faf7f4',
                      color: '#2c1e16',
                      fontSize: '0.79rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#6b5e54"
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
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(id);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #fecaca',
                      backgroundColor: '#fef2f2',
                      color: '#dc2626',
                      fontSize: '0.79rem',
                      fontWeight: 600,
                      cursor: 'pointer',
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
                    >
                      <path d="M3 6h18" />
                      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    </svg>
                    <span>Eliminar</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default AnunciosList;
