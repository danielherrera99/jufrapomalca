import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Calendar,
  Clock,
  MapPin,
  User,
  X,
} from 'lucide-react';
import { getImageUrl } from '../config/api';
import GaleriaCoverArt from './GaleriaCoverArt';

const FALLBACK_COVERS = [
  'apostolado',
  'eventos',
  'espiritualidad',
  'general',
  'recuerdos',
  'retiro',
];

const GALLERY_TABS = [
  { id: 'todas', label: 'Todas' },
  { id: 'encuentros', label: 'Encuentros' },
  { id: 'apostolado', label: 'Apostolado' },
  { id: 'fraternidad', label: 'Fraternidad' },
];

function mapToFilterGroup(rawCat) {
  const key = String(rawCat || '').toLowerCase().trim();
  if (key === 'encuentros' || key === 'eventos' || key === 'evento' || key === 'retiro' || key === 'retiros') {
    return 'encuentros';
  }
  if (key === 'apostolado' || key === 'mision' || key === 'servicio') {
    return 'apostolado';
  }
  return 'fraternidad';
}

function getCategoryMeta(rawCat) {
  const group = mapToFilterGroup(rawCat);
  if (group === 'encuentros') {
    return { label: 'Encuentros', color: '#c2410c' };
  }
  if (group === 'apostolado') {
    return { label: 'Apostolado', color: '#b45309' };
  }
  return { label: 'Fraternidad', color: '#0284c7' };
}

function formatItemDate(item) {
  if (item.fechaTexto) return item.fechaTexto;
  const raw = item.created_at || item.createdAt;
  if (!raw) return 'Fraternidad local';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 'Fraternidad local';
  return d.toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatItemTime(item) {
  if (item.horaTexto) return item.horaTexto;
  const raw = item.created_at || item.createdAt;
  if (!raw) return '17:00 - 19:00';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 'Horario fraterno';
  return d.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function GalleryCardMedia({ item, index, height = 195 }) {
  const [imgFailed, setImgFailed] = useState(false);
  const rawUrl = item?.archivoUrl || item?.archivo_url || '';
  const resolvedUrl = rawUrl ? getImageUrl(rawUrl) : '';

  useEffect(() => {
    setImgFailed(false);
  }, [rawUrl, item?.id]);

  if (resolvedUrl && !imgFailed) {
    return (
      <img
        src={resolvedUrl}
        alt={item.titulo || 'Momento compartido JUFRA'}
        onError={() => setImgFailed(true)}
        style={{
          width: '100%',
          height: `${height}px`,
          objectFit: 'cover',
          display: 'block',
        }}
      />
    );
  }

  const artCat = item?.categoria || FALLBACK_COVERS[index % FALLBACK_COVERS.length];
  return <GaleriaCoverArt categoria={artCat} height={`${height}px`} />;
}

export default function GaleriaPublicSection({
  galleryItems = [],
  activeCategory = 'todas',
  onSelectCategory,
}) {
  const [selectedItem, setSelectedItem] = useState(null);

  const filteredItems = useMemo(() => {
    if (activeCategory === 'todas') return galleryItems;
    return galleryItems.filter((item) => mapToFilterGroup(item.categoria) === activeCategory);
  }, [galleryItems, activeCategory]);

  useEffect(() => {
    if (!selectedItem) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem]);

  const handleParticipate = () => {
    setSelectedItem(null);
    const contactEl = document.getElementById('contacto');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="galeria"
      style={{
        backgroundColor: '#ffffff',
        padding: '4.5rem 1.5rem',
        position: 'relative',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Encabezado editorial */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '2.2rem',
          }}
        >
          <div>
            <span
              style={{
                display: 'block',
                color: '#c2410c',
                fontSize: '0.86rem',
                fontWeight: 600,
                marginBottom: '0.4rem',
              }}
            >
              Experiencias · Galería
            </span>
            <h2
              style={{
                margin: 0,
                fontSize: 'clamp(1.85rem, 3.4vw, 2.55rem)',
                fontWeight: 800,
                color: '#1c140f',
                lineHeight: 1.15,
                letterSpacing: '-0.025em',
              }}
            >
              Momentos compartidos
              <br />
              en fraternidad
            </h2>
          </div>

          {/* Pestañas segmentadas */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              backgroundColor: '#ffffff',
              border: '1px solid #e8dfd6',
              borderRadius: '11px',
              padding: '4px',
              flexWrap: 'wrap',
            }}
          >
            {GALLERY_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectCategory(tab.id)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: isActive ? '#3f1d0b' : 'transparent',
                    color: isActive ? '#ffffff' : '#5c4d42',
                    fontSize: '0.78rem',
                    fontWeight: isActive ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cuadrícula de tarjetas */}
        {filteredItems.length === 0 ? (
          <div
            style={{
              padding: '48px 20px',
              textAlign: 'center',
              borderRadius: '16px',
              border: '1px dashed #e2d7cc',
              backgroundColor: '#faf7f3',
              color: '#8a7a6e',
              fontSize: '0.9rem',
            }}
          >
            Aún no hay experiencias publicadas en esta categoría.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
              gap: '1.35rem',
            }}
          >
            {filteredItems.map((item, idx) => {
              const meta = getCategoryMeta(item.categoria);
              return (
                <div
                  key={item.id || idx}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedItem({ item, index: idx })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedItem({ item, index: idx });
                    }
                  }}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e8dfd6',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    transition: 'transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease',
                    boxShadow: '0 2px 10px rgba(28, 20, 15, 0.03)',
                  }}
                >
                  <div>
                    <div style={{ overflow: 'hidden', backgroundColor: '#faf6f0' }}>
                      <GalleryCardMedia item={item} index={idx} height={195} />
                    </div>

                    <div style={{ padding: '16px 18px 14px 18px' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap',
                          fontSize: '0.74rem',
                          marginBottom: '6px',
                        }}
                      >
                        <span style={{ color: meta.color, fontWeight: 700 }}>
                          {meta.label}
                        </span>
                        <span style={{ color: '#9c8c80' }}>
                          {formatItemDate(item)} · {formatItemTime(item)}
                        </span>
                      </div>

                      <h3
                        style={{
                          margin: '0 0 6px 0',
                          fontSize: '0.98rem',
                          fontWeight: 700,
                          color: '#1c140f',
                          lineHeight: 1.35,
                        }}
                      >
                        {item.titulo}
                      </h3>

                      {item.descripcion && (
                        <p
                          style={{
                            margin: 0,
                            fontSize: '0.82rem',
                            lineHeight: 1.5,
                            color: '#5c4d42',
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {item.descripcion}
                        </p>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '10px 18px 14px 18px',
                      borderTop: '1px solid #f2ebe3',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.74rem',
                        color: '#8a7a6e',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.lugar || 'Parroquia María del Perpetuo Socorro'}
                    </span>

                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: '#1c140f',
                        flexShrink: 0,
                      }}
                    >
                      Participar <ArrowUpRight size={13} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de Detalle montado en document.body */}
      {selectedItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedItem(null);
            }}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(28, 20, 15, 0.65)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '20px',
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '455px',
                backgroundColor: '#ffffff',
                borderRadius: '20px',
                border: '1px solid #e8dfd6',
                boxShadow: '0 24px 60px rgba(28, 20, 15, 0.34)',
                overflow: 'hidden',
              }}
            >
              <div style={{ position: 'relative', backgroundColor: '#faf6f0' }}>
                <GalleryCardMedia
                  item={selectedItem.item}
                  index={selectedItem.index}
                  height={205}
                />
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  aria-label="Cerrar detalle"
                  style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    width: '32px',
                    height: '32px',
                    borderRadius: '10px',
                    border: '1px solid #e8dfd6',
                    backgroundColor: '#ffffff',
                    color: '#1c140f',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                  }}
                >
                  <X size={15} />
                </button>
              </div>

              <div style={{ padding: '20px 22px' }}>
                <div
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    color: getCategoryMeta(selectedItem.item.categoria).color,
                    marginBottom: '4px',
                  }}
                >
                  {getCategoryMeta(selectedItem.item.categoria).label} · JUFRA Pomalca
                </div>

                <h3
                  style={{
                    margin: '0 0 10px 0',
                    fontSize: '1.2rem',
                    fontWeight: 800,
                    color: '#1c140f',
                    lineHeight: 1.28,
                  }}
                >
                  {selectedItem.item.titulo}
                </h3>

                {selectedItem.item.descripcion && (
                  <p
                    style={{
                      margin: '0 0 16px 0',
                      fontSize: '0.85rem',
                      lineHeight: 1.58,
                      color: '#4a3b30',
                    }}
                  >
                    {selectedItem.item.descripcion}
                  </p>
                )}

                <div
                  style={{
                    backgroundColor: '#faf6f1',
                    border: '1px solid #efe6dc',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    fontSize: '0.81rem',
                    color: '#3c2e24',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Calendar size={14} color="#c2410c" style={{ flexShrink: 0 }} />
                    <span>{formatItemDate(selectedItem.item)}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Clock size={14} color="#d97706" style={{ flexShrink: 0 }} />
                    <span>{formatItemTime(selectedItem.item)}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <MapPin size={14} color="#15803d" style={{ flexShrink: 0 }} />
                    <span>
                      {selectedItem.item.lugar ||
                        'Parroquia María del Perpetuo Socorro · Pomalca'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <User size={14} color="#0284c7" style={{ flexShrink: 0 }} />
                    <span>{selectedItem.item.autor || 'JUFRA Pomalca · Fraternidad Local'}</span>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: '14px',
                    marginTop: '18px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#5c4d42',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: '8px 10px',
                    }}
                  >
                    Cerrar
                  </button>
                  <button
                    type="button"
                    onClick={handleParticipate}
                    style={{
                      backgroundColor: '#c2410c',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      padding: '9px 18px',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      boxShadow: '0 2px 8px rgba(194, 65, 12, 0.24)',
                    }}
                  >
                    Confirmar asistencia
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
