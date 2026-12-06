import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { getImageUrl } from '../config/api';

const AVATAR_PALETTE = [
  '#c2410c', // Terracota
  '#d97706', // Ámbar
  '#0369a1', // Azul seráfico
  '#15803d', // Verde esperanza
  '#5c3317', // Marrón franciscano
];

function getMemberInitials(nombre = '') {
  const parts = String(nombre).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'JF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function sortByOrden(list = []) {
  return [...list].sort((a, b) => Number(a.orden ?? 0) - Number(b.orden ?? 0));
}

function MemberPhotoOrInitials({
  fotoUrl,
  nombre,
  accentColor,
  size = 46,
  fontSize = '0.92rem',
  rounded = '50%',
  fillContainer = false,
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [fotoUrl]);

  const resolvedUrl = fotoUrl ? getImageUrl(fotoUrl) : '';
  const hasRealPhoto = Boolean(resolvedUrl && !imgFailed);

  if (hasRealPhoto) {
    return (
      <img
        src={resolvedUrl}
        alt={nombre}
        onError={() => setImgFailed(true)}
        style={{
          width: fillContainer ? '100%' : `${size}px`,
          height: fillContainer ? '100%' : `${size}px`,
          borderRadius: rounded,
          objectFit: 'cover',
          display: 'block',
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: fillContainer ? '100%' : `${size}px`,
        height: fillContainer ? '100%' : `${size}px`,
        borderRadius: rounded,
        backgroundColor: accentColor,
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 800,
        fontSize,
        letterSpacing: '0.03em',
        flexShrink: 0,
      }}
    >
      {getMemberInitials(nombre)}
    </div>
  );
}

function LightboxMedia({ miembro, accentColor }) {
  const [imgFailed, setImgFailed] = useState(false);
  const rawUrl = miembro?.foto_url || miembro?.fotoUrl || '';
  const resolvedUrl = rawUrl ? getImageUrl(rawUrl) : '';

  useEffect(() => {
    setImgFailed(false);
  }, [rawUrl, miembro?.id]);

  if (resolvedUrl && !imgFailed) {
    return (
      <img
        src={resolvedUrl}
        alt={miembro.nombre}
        onError={() => setImgFailed(true)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
        }}
      />
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '14px',
        padding: '24px',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          width: '112px',
          height: '112px',
          borderRadius: '50%',
          backgroundColor: accentColor,
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '2.2rem',
          fontWeight: 800,
          letterSpacing: '0.03em',
        }}
      >
        {getMemberInitials(miembro?.nombre)}
      </div>
      <span style={{ fontSize: '0.82rem', color: '#8a7a6e' }}>
        Aún sin fotografía cargada en Quiénes Somos
      </span>
    </div>
  );
}

function MemberCarouselRow({
  title,
  subtitle,
  emptyText,
  members,
  startGlobalIdx,
  hoveredKey,
  onHoverMember,
  onLeaveMember,
  onSelectMember,
}) {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollArrows();
    window.addEventListener('resize', updateScrollArrows);
    return () => window.removeEventListener('resize', updateScrollArrows);
  }, [members.length, updateScrollArrows]);

  const scrollTrack = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.72, 240);
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '1.1rem',
        }}
      >
        <div>
          <h3
            style={{
              margin: 0,
              fontSize: '1.05rem',
              fontWeight: 700,
              color: '#1c140f',
            }}
          >
            {title}
          </h3>
          {subtitle && (
            <p
              style={{
                margin: '0.35rem 0 0 0',
                fontSize: '0.84rem',
                color: '#7a6c60',
              }}
            >
              {subtitle}
            </p>
          )}
        </div>

        {members.length > 0 && (canScrollLeft || canScrollRight) && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => scrollTrack(-1)}
              disabled={!canScrollLeft}
              aria-label={`Desplazar ${title} a la izquierda`}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                border: '1px solid #e2d7cc',
                backgroundColor: '#ffffff',
                color: canScrollLeft ? '#1c140f' : '#c7bbb0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: canScrollLeft ? 'pointer' : 'default',
                transition: 'all 0.15s ease',
              }}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack(1)}
              disabled={!canScrollRight}
              aria-label={`Desplazar ${title} a la derecha`}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                border: '1px solid #e2d7cc',
                backgroundColor: '#ffffff',
                color: canScrollRight ? '#1c140f' : '#c7bbb0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: canScrollRight ? 'pointer' : 'default',
                transition: 'all 0.15s ease',
              }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {members.length === 0 ? (
        <p style={{ color: '#8a7a6e', fontSize: '0.88rem', margin: 0 }}>{emptyText}</p>
      ) : (
        <div
          ref={trackRef}
          onScroll={() => {
            updateScrollArrows();
            onLeaveMember();
          }}
          className="jufra-members-carousel"
          style={{
            display: 'flex',
            gap: '14px',
            overflowX: 'auto',
            scrollSnapType: 'x mandatory',
            paddingBottom: '6px',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {members.map((member, idx) => {
            const globalIdx = startGlobalIdx + idx;
            const isHovered = hoveredKey === member._globalKey;
            const fotoUrl = member.foto_url || member.fotoUrl;

            return (
              <div
                key={member._globalKey}
                role="button"
                tabIndex={0}
                onMouseEnter={(e) => onHoverMember(member, e.currentTarget)}
                onMouseLeave={onLeaveMember}
                onClick={() => onSelectMember(globalIdx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectMember(globalIdx);
                  }
                }}
                style={{
                  flex: '0 0 188px',
                  scrollSnapAlign: 'start',
                  backgroundColor: '#ffffff',
                  border: `1px solid ${isHovered ? '#c2410c' : '#e8dfd6'}`,
                  borderRadius: '14px',
                  padding: '18px 12px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'border-color 0.18s ease, box-shadow 0.18s ease',
                  boxShadow: isHovered
                    ? '0 8px 22px rgba(194, 65, 12, 0.10)'
                    : '0 1px 3px rgba(28, 20, 15, 0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-start',
                  alignItems: 'center',
                }}
              >
                <div style={{ marginBottom: '10px' }}>
                  <MemberPhotoOrInitials
                    fotoUrl={fotoUrl}
                    nombre={member.nombre}
                    accentColor={member._accent}
                    size={46}
                    fontSize="0.88rem"
                  />
                </div>

                <div
                  style={{
                    fontSize: '0.83rem',
                    fontWeight: 700,
                    color: '#1c140f',
                    lineHeight: 1.28,
                    marginBottom: '4px',
                  }}
                >
                  {member.nombre}
                </div>
                <div
                  style={{
                    fontSize: '0.73rem',
                    fontWeight: 600,
                    color: '#b4532a',
                  }}
                >
                  {member.rol}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function QuienesSomosPublicSection({ miembros = [] }) {
  const [hoveredPreview, setHoveredPreview] = useState(null);
  const [activeIndex, setActiveIndex] = useState(null);

  const consejoLocal = useMemo(
    () =>
      sortByOrden(miembros.filter((m) => m.categoria === 'Consejo Local')).map(
        (m, i) => ({
          ...m,
          _accent: AVATAR_PALETTE[i % AVATAR_PALETTE.length],
          _globalKey: `consejo-${m.id || i}`,
        })
      ),
    [miembros]
  );

  const nuestrosHermanos = useMemo(
    () =>
      sortByOrden(miembros.filter((m) => m.categoria === 'Hermanos')).map((m, i) => ({
        ...m,
        _accent: AVATAR_PALETTE[(consejoLocal.length + i) % AVATAR_PALETTE.length],
        _globalKey: `hermano-${m.id || i}`,
      })),
    [miembros, consejoLocal.length]
  );

  const orderedMembers = useMemo(
    () => [...consejoLocal, ...nuestrosHermanos],
    [consejoLocal, nuestrosHermanos]
  );

  const handleHoverMember = useCallback((member, cardEl) => {
    if (!cardEl) return;
    const rect = cardEl.getBoundingClientRect();
    const clampedX = Math.min(
      Math.max(rect.left + rect.width / 2, 120),
      window.innerWidth - 120
    );
    setHoveredPreview({
      member,
      left: clampedX,
      top: rect.top - 10,
      placeBelow: rect.top < 250,
      bottomTop: rect.bottom + 10,
    });
  }, []);

  const handleLeaveMember = useCallback(() => {
    setHoveredPreview(null);
  }, []);

  useEffect(() => {
    const clearHover = () => setHoveredPreview(null);
    window.addEventListener('scroll', clearHover, { passive: true });
    return () => window.removeEventListener('scroll', clearHover);
  }, []);

  useEffect(() => {
    if (activeIndex === null) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveIndex(null);
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % orderedMembers.length
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + orderedMembers.length) % orderedMembers.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, orderedMembers.length]);

  const activeMember =
    activeIndex !== null && orderedMembers[activeIndex]
      ? orderedMembers[activeIndex]
      : null;

  return (
    <section
      id="quienes-somos"
      style={{
        backgroundColor: '#ffffff',
        padding: '4.5rem 1.5rem',
        position: 'relative',
      }}
    >
      <style>{`
        .jufra-members-carousel::-webkit-scrollbar {
          display: none;
        }
      `}</style>

      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Cabecera */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '2.2rem',
          }}
        >
          <div>
            <span
              style={{
                display: 'block',
                color: '#0284c7',
                fontSize: '0.88rem',
                fontWeight: 600,
                marginBottom: '0.4rem',
              }}
            >
              Nuestra Fraternidad · Quiénes Somos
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
              Consejo Local y hermanos en camino
            </h2>
          </div>

          <span style={{ fontSize: '0.78rem', color: '#8a7a6e' }}>
            Pasa el cursor o haz clic en un hermano para ampliar su foto
          </span>
        </div>

        {/* Carrusel: Consejo Local */}
        <div style={{ marginBottom: '2.2rem' }}>
          <MemberCarouselRow
            title="Consejo Local"
            emptyText="No hay miembros registrados en el Consejo Local."
            members={consejoLocal}
            startGlobalIdx={0}
            hoveredKey={hoveredPreview?.member?._globalKey || null}
            onHoverMember={handleHoverMember}
            onLeaveMember={handleLeaveMember}
            onSelectMember={(idx) => {
              setHoveredPreview(null);
              setActiveIndex(idx);
            }}
          />
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid #efe6dc', margin: '0 0 2.2rem 0' }} />

        {/* Carrusel: Nuestros Hermanos */}
        <MemberCarouselRow
          title="Nuestros Hermanos"
          subtitle="Conoce a los jóvenes que actualmente forman parte de la JUFRA Pomalca, viviendo su compromiso en diferentes etapas de formación."
          emptyText="No hay hermanos registrados aún."
          members={nuestrosHermanos}
          startGlobalIdx={consejoLocal.length}
          hoveredKey={hoveredPreview?.member?._globalKey || null}
          onHoverMember={handleHoverMember}
          onLeaveMember={handleLeaveMember}
          onSelectMember={(idx) => {
            setHoveredPreview(null);
            setActiveIndex(idx);
          }}
        />
      </div>

      {/* Popover flotante fijo en document.body para posicionamiento exacto sobre el viewport */}
      {hoveredPreview &&
        activeIndex === null &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              left: `${hoveredPreview.left}px`,
              top: hoveredPreview.placeBelow
                ? `${hoveredPreview.bottomTop}px`
                : `${hoveredPreview.top}px`,
              transform: hoveredPreview.placeBelow
                ? 'translate(-50%, 0)'
                : 'translate(-50%, -100%)',
              width: '215px',
              backgroundColor: '#ffffff',
              border: '1px solid #e2d7cc',
              borderRadius: '14px',
              padding: '10px',
              boxShadow: '0 16px 38px rgba(28, 20, 15, 0.18)',
              zIndex: 9500,
              pointerEvents: 'none',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '100%',
                height: '165px',
                borderRadius: '10px',
                overflow: 'hidden',
                marginBottom: '10px',
              }}
            >
              <MemberPhotoOrInitials
                fotoUrl={
                  hoveredPreview.member.foto_url || hoveredPreview.member.fotoUrl
                }
                nombre={hoveredPreview.member.nombre}
                accentColor={hoveredPreview.member._accent}
                fillContainer
                rounded="10px"
                fontSize="2rem"
              />
            </div>
            <div
              style={{
                fontSize: '0.84rem',
                fontWeight: 700,
                color: '#1c140f',
                lineHeight: 1.25,
                marginBottom: '2px',
              }}
            >
              {hoveredPreview.member.nombre}
            </div>
            <div
              style={{
                fontSize: '0.74rem',
                fontWeight: 600,
                color: '#b4532a',
              }}
            >
              {hoveredPreview.member.rol ||
                (hoveredPreview.member.categoria === 'Hermanos'
                  ? 'Hermano'
                  : 'Consejo Local')}
            </div>
          </div>,
          document.body
        )}

      {/* Modal Lightbox montado en document.body para centrarse siempre en la pantalla visible */}
      {activeMember &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setActiveIndex(null);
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
                maxWidth: '460px',
                backgroundColor: '#ffffff',
                borderRadius: '18px',
                border: '1px solid #e8dfd6',
                boxShadow: '0 24px 60px rgba(28, 20, 15, 0.34)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  height: '380px',
                  backgroundColor: '#faf6f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <LightboxMedia miembro={activeMember} accentColor={activeMember._accent} />

                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label="Cerrar vista ampliada"
                  style={{
                    position: 'absolute',
                    top: '14px',
                    right: '14px',
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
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
                  <X size={16} />
                </button>

                {orderedMembers.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex(
                          (activeIndex - 1 + orderedMembers.length) % orderedMembers.length
                        )
                      }
                      aria-label="Hermano anterior"
                      style={{
                        position: 'absolute',
                        left: '14px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: '34px',
                        height: '34px',
                        borderRadius: '50%',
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
                      <ChevronLeft size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((activeIndex + 1) % orderedMembers.length)
                      }
                      aria-label="Siguiente hermano"
                      style={{
                        position: 'absolute',
                        right: '14px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: '34px',
                        height: '34px',
                        borderRadius: '50%',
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
                      <ChevronRight size={16} />
                    </button>
                  </>
                )}
              </div>

              <div
                style={{
                  padding: '16px 20px',
                  backgroundColor: '#ffffff',
                  borderTop: '1px solid #efe6dc',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    marginBottom: '4px',
                    fontSize: '0.73rem',
                    color: '#786b60',
                  }}
                >
                  <span>{activeMember.categoria || 'Consejo Local'} · JUFRA Pomalca</span>
                  <span style={{ color: '#8a7a6e', fontWeight: 600 }}>
                    {activeIndex + 1} / {orderedMembers.length}
                  </span>
                </div>

                <h3
                  style={{
                    margin: '0 0 2px 0',
                    fontSize: '1.1rem',
                    fontWeight: 800,
                    color: '#1c140f',
                  }}
                >
                  {activeMember.nombre}
                </h3>

                <div
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    color: '#c2410c',
                  }}
                >
                  {activeMember.rol}
                </div>

                {activeMember.descripcion && (
                  <p
                    style={{
                      margin: '8px 0 0 0',
                      fontSize: '0.82rem',
                      color: '#5c4d42',
                      fontStyle: 'italic',
                      lineHeight: 1.45,
                    }}
                  >
                    &quot;{activeMember.descripcion}&quot;
                  </p>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
