import React from 'react';

const HeartHandsIcon = ({ active }) => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill={active ? '#c2410c' : 'none'}
    stroke="#c2410c"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0 }}
  >
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </svg>
);

const CheckCircleIcon = ({ active }) => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke={active ? '#15803d' : '#5c5047'}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0 }}
  >
    <circle cx="12" cy="12" r="9" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const TrashIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#dc2626"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 6h18" />
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    <line x1="10" y1="11" x2="10" y2="17" />
    <line x1="14" y1="11" x2="14" y2="17" />
  </svg>
);

function getInitials(autor) {
  if (!autor) return 'JF';
  const nombre = (autor.nombre || '').trim();
  const apellido = (autor.apellido || '').trim();
  if (nombre && apellido) {
    return `${nombre.charAt(0)}${apellido.charAt(0)}`.toUpperCase();
  }
  const full = `${nombre} ${apellido}`.trim();
  if (!full) return 'JF';
  const parts = full.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
  }
  return full.slice(0, 2).toUpperCase();
}

function formatPeticionDate(rawDate) {
  if (!rawDate) return 'Reciente';
  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) return 'Reciente';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday - startOfDate) / (1000 * 60 * 60 * 24));

  const timeStr = date.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  if (diffDays === 0) return `Hoy · ${timeStr}`;
  if (diffDays === 1) return `Ayer · ${timeStr}`;
  if (diffDays > 1 && diffDays <= 5) return `Hace ${diffDays} días`;

  const day = String(date.getDate()).padStart(2, '0');
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return `${day} ${months[date.getMonth()]} · ${timeStr}`;
}

const PeticionesList = ({
  filteredData,
  loggedUserId,
  canModifyItem,
  fratMap,
  handleOrar,
  handleToggleAtender,
  handleDelete,
}) => {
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
        No hay peticiones de oración para mostrar en esta vista.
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
        const oraciones = Array.isArray(item.oraciones) ? item.oraciones : [];
        const yaOro = oraciones.some((o) => {
          const uId = typeof o.usuario === 'object' ? (o.usuario?._id || o.usuario?.id) : o.usuario;
          return uId && loggedUserId && String(uId) === String(loggedUserId);
        });

        const isAnon = Boolean(item.anonimo);
        const isAtendida = Boolean(item.atendida);
        const isNacional = Boolean(item.esNacional || item.es_nacional);
        const canModify = canModifyItem(item);

        const autorNombre = item.autor
          ? `${item.autor.nombre || ''} ${item.autor.apellido || ''}`.trim() || 'Hermano(a)'
          : 'Hermano(a)';

        const fratId = item.fraternidadId || item.fraternidad_id;
        const scopeLabel = isNacional
          ? 'Alcance nacional'
          : fratMap[fratId] || 'JUFRA Pomalca';

        const motivoLabel = (item.motivo || 'General').trim() || 'General';
        const fechaLabel = formatPeticionDate(item.createdAt || item.created_at);

        return (
          <article
            key={id}
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e8dfd6',
              borderRadius: '14px',
              padding: '1.2rem 1.25rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 1px 2px rgba(44, 30, 22, 0.03)',
              transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
            }}
          >
            <div>
              {/* Cabecera autor y fecha */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '9px',
                    backgroundColor: isAnon ? '#f4efe9' : '#523522',
                    color: isAnon ? '#6b5e54' : '#ffffff',
                    border: isAnon ? '1px solid #e5dcd3' : '1px solid #523522',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    letterSpacing: '0.02em',
                    flexShrink: 0,
                  }}
                >
                  {isAnon ? '?' : getInitials(item.autor)}
                </div>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <h4
                    style={{
                      margin: 0,
                      fontSize: '0.94rem',
                      fontWeight: 700,
                      color: '#1e1610',
                      lineHeight: 1.25,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {isAnon ? 'Hermano(a) Anónimo' : autorNombre}
                  </h4>
                  <div
                    style={{
                      fontSize: '0.77rem',
                      color: '#8a7e75',
                      marginTop: '2px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {fechaLabel} · {scopeLabel}
                  </div>
                </div>
              </div>

              {/* Meta: Motivo · Estado · Confidencial */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '6px',
                  marginTop: '0.8rem',
                  marginBottom: '0.55rem',
                  fontSize: '0.78rem',
                }}
              >
                <span style={{ color: '#c2410c', fontWeight: 600 }}>{motivoLabel}</span>
                <span style={{ color: '#c9bdb2' }}>·</span>
                <span
                  style={{
                    color: isAtendida ? '#15803d' : '#8a7e75',
                    fontWeight: isAtendida ? 600 : 500,
                  }}
                >
                  {isAtendida ? 'Atendida' : 'En oración'}
                </span>
                {isAnon && (
                  <>
                    <span style={{ color: '#c9bdb2' }}>·</span>
                    <span style={{ color: '#8a7e75', fontWeight: 500 }}>Confidencial</span>
                  </>
                )}
              </div>

              {/* Contenido */}
              <p
                style={{
                  margin: 0,
                  marginBottom: '1.1rem',
                  fontSize: '0.9rem',
                  lineHeight: 1.55,
                  color: '#3b3029',
                  whiteSpace: 'pre-line',
                }}
              >
                {item.contenido}
              </p>
            </div>

            {/* Footer acciones */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                paddingTop: '0.25rem',
              }}
            >
              <button
                type="button"
                onClick={(e) => handleOrar(id, e)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  backgroundColor: yaOro ? '#ffedd5' : '#fbf6f2',
                  border: yaOro ? '1px solid #f5b996' : '1px solid #f0dfd1',
                  color: yaOro ? '#9a3412' : '#c2410c',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <HeartHandsIcon active={yaOro} />
                <span>Unirme ({oraciones.length})</span>
              </button>

              {canModify && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={(e) => handleToggleAtender(item, e)}
                    title={isAtendida ? 'Marcar en oración' : 'Marcar como atendida'}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '6px 11px',
                      borderRadius: '8px',
                      backgroundColor: isAtendida ? '#ecfdf5' : '#ffffff',
                      border: isAtendida ? '1px solid #bbf7d0' : '1px solid #e5dcd3',
                      color: isAtendida ? '#15803d' : '#4a3f37',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <CheckCircleIcon active={isAtendida} />
                    <span>{isAtendida ? 'Atendida' : 'Atender'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(id);
                    }}
                    title="Eliminar petición"
                    aria-label="Eliminar petición"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: '#fff5f5',
                      border: '1px solid #fecaca',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <TrashIcon />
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

export default PeticionesList;
