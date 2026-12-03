import React from 'react';
import ServicioArtwork from '../ServicioArtwork';

const ServiciosList = ({
  filteredData,
  setReadItem,
  openEditModal,
  handleDelete,
  handleParticipar,
  esConsejo: esConsejoProp,
  currentUserId: currentUserIdProp,
}) => {
  let loggedUser = null;
  try {
    loggedUser = JSON.parse(localStorage.getItem('user'));
  } catch {
    loggedUser = null;
  }

  const currentUserId = currentUserIdProp || loggedUser?._id || loggedUser?.id;
  const esConsejo =
    typeof esConsejoProp === 'boolean'
      ? esConsejoProp
      : ['superadmin', 'admin_nacional', 'admin', 'consejo'].includes(loggedUser?.rol) ||
        ['coordinador', 'vice-coordinador', 'secretario', 'tesorero', 'formador', 'animador'].includes(
          loggedUser?.cargo
        );

  if (filteredData.length === 0) {
    return (
      <div
        style={{
          textAlign: 'center',
          padding: '60px 20px',
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #e8dfd6',
          color: '#78695e',
        }}
      >
        <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>🤝</div>
        <p style={{ fontWeight: 700, color: '#2c1e16', fontSize: '1.05rem', margin: 0 }}>
          No hay actividades de servicio para mostrar
        </p>
        <p style={{ fontSize: '0.85rem', color: '#8a7a6e', marginTop: '6px' }}>
          Ajusta los filtros o registra una nueva jornada de voluntariado.
        </p>
      </div>
    );
  }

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
        const participantes = Array.isArray(item.participantes) ? item.participantes : [];
        const estaInscrito = participantes.some((p) => {
          const pid = typeof p === 'object' ? p._id || p.id : p;
          return pid && currentUserId && String(pid) === String(currentUserId);
        });
        const cupoMax = Number(item.cupoMaximo) || 0;
        const cupoLleno = cupoMax > 0 && participantes.length >= cupoMax;

        const fecha = new Date(item.fecha);
        const dia = isNaN(fecha.getTime())
          ? '--'
          : String(fecha.getDate()).padStart(2, '0');
        const mes = isNaN(fecha.getTime())
          ? ''
          : fecha.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '').toUpperCase();

        const isNational = Boolean(item.esNacional || item.es_nacional);

        return (
          <article
            key={itemId}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e8dfd6',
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
            {/* Banner / Ilustración superior */}
            {item.imagen ? (
              <div style={{ width: '100%', height: '156px', overflow: 'hidden', backgroundColor: '#faf7f4' }}>
                <img
                  src={String(item.imagen).replace('http://', 'https://')}
                  alt={item.titulo}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>
            ) : (
              <ServicioArtwork index={idx} height={156} />
            )}

            {/* Cuerpo */}
            <div style={{ padding: '16px 18px', flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '10px' }}>
                {/* Fecha cuadrada */}
                <div
                  style={{
                    width: '46px',
                    minWidth: '46px',
                    height: '48px',
                    borderRadius: '10px',
                    border: '1px solid #e8dfd6',
                    backgroundColor: '#faf7f4',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#c2410c', lineHeight: 1.05 }}>
                    {dia}
                  </span>
                  <span style={{ fontSize: '0.64rem', fontWeight: 700, color: '#8a7a6e', letterSpacing: '0.4px' }}>
                    {mes}
                  </span>
                </div>

                {/* Título y lugar */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: '0.96rem',
                      fontWeight: 700,
                      color: '#1e1610',
                      lineHeight: 1.3,
                    }}
                  >
                    {item.titulo}
                  </h3>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      marginTop: '4px',
                      fontSize: '0.77rem',
                      color: '#78695e',
                    }}
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#9a8d82"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ flexShrink: 0 }}
                    >
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.lugar || 'Sede JUFRA'}
                    </span>
                  </div>

                  {isNational && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        marginTop: '5px',
                        backgroundColor: '#e0f2fe',
                        color: '#0369a1',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: '999px',
                      }}
                    >
                      🌐 Todo el Perú
                    </span>
                  )}
                </div>
              </div>

              {/* Descripción */}
              <p
                style={{
                  margin: '0 0 14px 0',
                  fontSize: '0.83rem',
                  color: '#574a40',
                  lineHeight: 1.55,
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {item.descripcion || 'Sin descripción registrada.'}
              </p>

              {/* Cupos y Participar */}
              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: '12px',
                  borderTop: '1px solid #f2ebe3',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: cupoLleno ? '#b91c1c' : '#574a40',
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
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                  <span>
                    {cupoMax > 0
                      ? `${participantes.length} / ${cupoMax} cupos`
                      : `${participantes.length} inscritos`}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={(e) => handleParticipar(itemId, e)}
                  disabled={!estaInscrito && cupoLleno}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    borderRadius: '9px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: !estaInscrito && cupoLleno ? 'not-allowed' : 'pointer',
                    backgroundColor: estaInscrito
                      ? '#ecfdf5'
                      : cupoLleno
                        ? '#e5e7eb'
                        : '#15803d',
                    color: estaInscrito ? '#15803d' : cupoLleno ? '#9ca3af' : '#ffffff',
                    border: estaInscrito ? '1px solid #bbf7d0' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {estaInscrito ? (
                    <>
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="m9 12 2 2 4-4" />
                      </svg>
                      <span>Participando</span>
                    </>
                  ) : cupoLleno ? (
                    <span>Cupo lleno</span>
                  ) : (
                    <>
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                      </svg>
                      <span>Participar</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Footer de acciones */}
            <div
              style={{
                backgroundColor: '#fcfaf8',
                borderTop: '1px solid #f2ebe3',
                padding: '10px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <button
                type="button"
                onClick={() => setReadItem({ ...item, _artworkIndex: idx })}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'none',
                  border: 'none',
                  padding: '4px 2px',
                  color: '#4a3d33',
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
                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <span>Ver detalle</span>
              </button>

              {esConsejo && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      backgroundColor: '#faf7f4',
                      color: '#2c1e16',
                      border: '1px solid #e5dcd3',
                      borderRadius: '8px',
                      padding: '5px 10px',
                      fontSize: '0.78rem',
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
                      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                    </svg>
                    <span>Editar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(itemId)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      backgroundColor: '#fff5f5',
                      color: '#dc2626',
                      border: '1px solid #fecaca',
                      borderRadius: '8px',
                      padding: '5px 10px',
                      fontSize: '0.78rem',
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
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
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

export default ServiciosList;
