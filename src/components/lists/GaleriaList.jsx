import React from 'react';
import { Eye, Pencil, Play, Trash2 } from 'lucide-react';
import { getImageUrl } from '../../config/api';
import GaleriaCoverArt, { getGaleriaCategoryLabel } from '../GaleriaCoverArt';

function formatLongDate(raw) {
  if (!raw) return 'Sin fecha';
  const match = String(raw).match(/^(\d{4}-\d{2}-\d{2})/);
  const d = match ? new Date(`${match[1]}T12:00:00`) : new Date(raw);
  if (isNaN(d.getTime())) return 'Sin fecha';
  return d.toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const GaleriaList = ({
  filteredData,
  SafeImage,
  esConsejo,
  esSuperAdmin,
  onOpenItem,
  onEditItem,
  onDeleteItem,
}) => {
  if (!filteredData || filteredData.length === 0) {
    return (
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e8dfd6',
          borderRadius: '14px',
          padding: '54px 24px',
          textAlign: 'center',
        }}
      >
        <p style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#1c140f' }}>
          La galería está esperando tus recuerdos
        </p>
        <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#6b5e54' }}>
          No hay fotos o videos que coincidan con tu búsqueda o categoría seleccionada.
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: '18px',
        paddingBottom: '1.5rem',
      }}
    >
      {filteredData.map((item) => {
        const id = item.id || item._id;
        const catLabel = getGaleriaCategoryLabel(item.categoria);
        const isNacional = Boolean(item.esNacional ?? item.es_nacional);
        const canModify = esConsejo && (esSuperAdmin || !isNacional);
        const hasMedia = Boolean(item.archivoUrl);
        const isVideo = item.tipoArchivo === 'video';

        return (
          <article
            key={id}
            onClick={() => onOpenItem?.(item)}
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e8dfd6',
              borderRadius: '14px',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              cursor: 'pointer',
              transition: 'transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.borderColor = '#d8cabc';
              e.currentTarget.style.boxShadow = '0 10px 24px rgba(44, 30, 22, 0.06)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'none';
              e.currentTarget.style.borderColor = '#e8dfd6';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <div>
              {/* Portada o Multimedia */}
              <div
                style={{
                  position: 'relative',
                  height: '190px',
                  backgroundColor: '#faf6f0',
                  overflow: 'hidden',
                }}
              >
                {hasMedia ? (
                  isVideo ? (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        backgroundColor: '#1a110b',
                        position: 'relative',
                      }}
                    >
                      <video
                        src={getImageUrl(item.archivoUrl)}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.78 }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          top: '50%',
                          left: '50%',
                          transform: 'translate(-50%, -50%)',
                          width: '44px',
                          height: '44px',
                          borderRadius: '999px',
                          backgroundColor: 'rgba(194, 65, 12, 0.9)',
                          color: '#ffffff',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Play size={18} fill="currentColor" />
                      </span>
                    </div>
                  ) : (
                    <SafeImage
                      src={getImageUrl(item.archivoUrl)}
                      alt={item.titulo}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  )
                ) : (
                  <GaleriaCoverArt categoria={item.categoria} height="190px" />
                )}
              </div>

              {/* Cuerpo de tarjeta */}
              <div style={{ padding: '14px 16px 12px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.75rem',
                    marginBottom: '6px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontWeight: 700, color: '#c2410c' }}>{catLabel}</span>
                  <span style={{ color: '#b5a89d' }}>·</span>
                  <span style={{ color: '#78716c' }}>{formatLongDate(item.fecha)}</span>
                  {isNacional && (
                    <span
                      style={{
                        marginLeft: 'auto',
                        padding: '1px 7px',
                        borderRadius: '999px',
                        backgroundColor: '#e0f2fe',
                        color: '#0369a1',
                        fontSize: '0.68rem',
                        fontWeight: 600,
                      }}
                    >
                      🌐 Nacional
                    </span>
                  )}
                </div>

                <h3
                  style={{
                    margin: '0 0 6px',
                    fontSize: '0.99rem',
                    fontWeight: 700,
                    color: '#1c140f',
                    lineHeight: 1.32,
                  }}
                >
                  {item.titulo}
                </h3>

                {item.descripcion && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.8rem',
                      color: '#6b5e54',
                      lineHeight: 1.45,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {item.descripcion}
                  </p>
                )}
              </div>
            </div>

            {/* Pie de acciones */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 16px',
                borderTop: '1px solid #f2ebe4',
                marginTop: '4px',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.75rem',
                  color: '#78716c',
                }}
              >
                <Eye size={14} />
                <span>{item.vistas ?? 0} vistas</span>
              </span>

              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenItem?.(item);
                  }}
                  title="Ver recuerdo"
                  aria-label="Ver recuerdo"
                  style={actionIconBtn}
                >
                  <Eye size={15} />
                </button>

                {canModify && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditItem?.(item);
                      }}
                      title="Editar recuerdo"
                      aria-label="Editar recuerdo"
                      style={actionIconBtn}
                    >
                      <Pencil size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteItem?.(item);
                      }}
                      title="Eliminar recuerdo"
                      aria-label="Eliminar recuerdo"
                      style={{ ...actionIconBtn, color: '#b91c1c' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};

const actionIconBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '28px',
  height: '28px',
  borderRadius: '7px',
  border: 'none',
  background: 'transparent',
  color: '#5a4d43',
  cursor: 'pointer',
};

export default GaleriaList;
