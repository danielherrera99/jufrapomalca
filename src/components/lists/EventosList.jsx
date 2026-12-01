import React from 'react';
import EventoArtwork from '../EventoArtwork';

const TIPO_CONFIG = {
  misa: { label: 'Misa', dot: '#c2410c' },
  reunion: { label: 'Reunión', dot: '#4a3d33' },
  formacion: { label: 'Formación', dot: '#15803d' },
  retiro: { label: 'Retiro', dot: '#d97706' },
  fraternidad: { label: 'Fraternidad', dot: '#0284c7' },
  otro: { label: 'Otro', dot: '#78695e' },
};

function formatEventDate(raw) {
  if (!raw) return 'Sin fecha';
  try {
    const match = String(raw).match(/^(\d{4}-\d{2}-\d{2})/);
    const dt = match ? new Date(`${match[1]}T12:00:00`) : new Date(raw);
    if (isNaN(dt.getTime())) return String(raw);
    const str = dt.toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    return str.charAt(0).toUpperCase() + str.slice(1);
  } catch {
    return String(raw);
  }
}

const EventosList = ({
  filteredData,
  setReadItem,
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
        <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: 0.45 }}>📅</div>
        <h3 style={{ color: '#1c140f', margin: '0 0 0.4rem 0', fontSize: '1.08rem' }}>
          No hay eventos programados
        </h3>
        <p style={{ color: '#6b5e54', fontSize: '0.86rem', margin: 0 }}>
          No encontramos eventos para el filtro seleccionado. Agenda el primero con &ldquo;+
          Nuevo evento&rdquo;.
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
        gap: '1.25rem',
      }}
    >
      {filteredData.map((item, idx) => {
        const id = item._id || item.id || idx;
        const tipoKey = (item.tipo || 'reunion').toLowerCase();
        const tipoInfo = TIPO_CONFIG[tipoKey] || TIPO_CONFIG.otro;
        const isNacional = Boolean(item.esNacional || item.es_nacional);
        const formattedDate = formatEventDate(item.fecha);
        const editable = typeof canModifyItem === 'function' ? canModifyItem(item) : true;

        return (
          <div
            key={id}
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e8dfd6',
              borderRadius: '14px',
              overflow: 'hidden',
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
              {/* Banner superior: Imagen real o ilustración minimalista franciscana */}
              <div
                onClick={() => setReadItem(item)}
                style={{ cursor: 'pointer', borderBottom: '1px solid #f2ebe3' }}
              >
                {item.imagenUrl ? (
                  <div style={{ height: '140px', overflow: 'hidden' }}>
                    <img
                      src={String(item.imagenUrl).replace('http://', 'https://')}
                      alt={item.titulo}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  </div>
                ) : (
                  <EventoArtwork tipo={item.tipo} height={140} />
                )}
              </div>

              {/* Contenido */}
              <div
                onClick={() => setReadItem(item)}
                style={{ padding: '16px 18px', cursor: 'pointer' }}
              >
                {/* Meta superior */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    marginBottom: '6px',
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
                  <span style={{ color: '#c4b8ac' }}>·</span>
                  <span style={{ color: '#1c140f', fontWeight: 700 }}>
                    {item.hora || 'Todo el día'}
                  </span>
                  {isNacional && (
                    <>
                      <span style={{ color: '#c4b8ac' }}>·</span>
                      <span style={{ color: '#0284c7' }}>Nacional</span>
                    </>
                  )}
                  {item.publicar_web && (
                    <>
                      <span style={{ color: '#c4b8ac' }}>·</span>
                      <span style={{ color: '#0d9488' }}>Web pública</span>
                    </>
                  )}
                </div>

                {/* Título */}
                <h3
                  style={{
                    margin: '0 0 6px 0',
                    fontSize: '1.06rem',
                    fontWeight: 700,
                    color: '#1c140f',
                    lineHeight: 1.35,
                  }}
                >
                  {item.titulo}
                </h3>

                {/* Lugar */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '0.8rem',
                    color: '#78695e',
                    marginBottom: '10px',
                  }}
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#8a7a6e"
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
                    {item.lugar || 'Sede JUFRA'}
                  </span>
                </div>

                {/* Descripción */}
                {item.descripcion && (
                  <p
                    style={{
                      margin: '0 0 12px 0',
                      fontSize: '0.83rem',
                      color: '#6b5e54',
                      lineHeight: 1.55,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {item.descripcion}
                  </p>
                )}

                {/* Fecha */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.78rem',
                    color: '#6b5e54',
                    fontWeight: 500,
                  }}
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#8a7a6e"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ flexShrink: 0 }}
                  >
                    <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                    <line x1="16" x2="16" y1="2" y2="6" />
                    <line x1="8" x2="8" y1="2" y2="6" />
                    <line x1="3" x2="21" y1="10" y2="10" />
                  </svg>
                  <span>{formattedDate}</span>
                </div>
              </div>
            </div>

            {/* Acciones */}
            <div
              style={{
                padding: '12px 18px',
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

export default EventosList;
