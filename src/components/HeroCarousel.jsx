import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Info,
  MapPin,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { getImageUrl } from '../config/api';
import './HeroCarousel.css';

const FALLBACK_SLIDE = {
  id: 'default-1',
  brandKicker: 'JUFRA POMALCA · ENCUENTRO FRATERNO',
  title: 'Juventud Franciscana en Camino',
  statusHighlight: 'Encuentro Semanal Fraterno · Domingos 5:00 PM',
  description:
    'Siguiendo los pasos de San Francisco de Asís y Santa Clara, viviendo el Evangelio en fraternidad, alegría y servicio desde nuestra comunidad.',
  primaryLabel: 'Únete a la fraternidad',
  primaryAction: 'modal-unete',
  secondaryNote: 'Salones de la Parroquia de Pomalca',
  footerNote: 'Domingos 5:00 PM · Pomalca',
  infoTarget: '#mision',
  imageUrl: '/hero_jufra_background.png',
  imageAlt: 'Encuentro juvenil franciscano en Pomalca',
};

const HeroCarousel = ({
  slides = [],
  onPrimaryAction,
  onQuickAction,
  onInfoAction,
}) => {
  const activeSlides = slides.length > 0 ? slides : [FALLBACK_SLIDE];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [portraitMap, setPortraitMap] = useState({});

  const safeIndex = activeIndex >= activeSlides.length ? 0 : activeIndex;
  const activeSlide = activeSlides[safeIndex];

  useEffect(() => {
    if (isPaused || activeSlides.length <= 1) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % activeSlides.length);
    }, 6500);

    return () => window.clearInterval(timer);
  }, [isPaused, activeSlides.length]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % activeSlides.length);
  };

  const formatBadge = (idx, total) => {
    const a = String(idx + 1).padStart(2, '0');
    const b = String(total).padStart(2, '0');
    return `${a}/${b}`;
  };

  return (
    <header
      id="inicio"
      className="hero-carousel-root"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') handlePrev();
        if (e.key === 'ArrowRight') handleNext();
      }}
      role="region"
      aria-roledescription="carousel"
      aria-label="Historias y actividades destacadas"
    >
      {/* Capas de imágenes a pantalla completa */}
      {activeSlides.map((slide, idx) => {
        const isCurrent = idx === safeIndex;
        const slideKey = slide.id || idx;
        const isPortrait = portraitMap[slideKey] === true;
        const imgSrc = slide.imageUrl?.startsWith('/')
          ? slide.imageUrl
          : getImageUrl(slide.imageUrl);

        return (
          <div
            key={slideKey}
            aria-hidden={!isCurrent}
            className={`hero-carousel-slide ${isCurrent ? 'is-active' : ''}`}
          >
            {isPortrait ? (
              <>
                <img src={imgSrc} alt="" aria-hidden="true" className="hero-carousel-bg-blur" />
                <div className="hero-carousel-portrait-wrap">
                  <img
                    src={imgSrc}
                    alt={slide.imageAlt || slide.title}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalHeight > img.naturalWidth) {
                        setPortraitMap((prev) => ({ ...prev, [slideKey]: true }));
                      }
                    }}
                    className="hero-carousel-portrait-img"
                  />
                </div>
              </>
            ) : (
              <img
                src={imgSrc}
                alt={slide.imageAlt || slide.title}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalHeight > img.naturalWidth) {
                    setPortraitMap((prev) => ({ ...prev, [slideKey]: true }));
                  }
                }}
                className="hero-carousel-cover-img"
              />
            )}

            <div className="hero-carousel-grad-x" />
            <div className="hero-carousel-grad-y" />
          </div>
        );
      })}

      {/* Contenido superpuesto */}
      <div className="hero-carousel-content">
        <div className="hero-carousel-stack">
          {activeSlide.brandKicker && (
            <p className="hero-carousel-kicker">{activeSlide.brandKicker}</p>
          )}

          <h1 className="hero-carousel-title">{activeSlide.title}</h1>

          {activeSlide.statusHighlight && (
            <p className="hero-carousel-highlight">
              <TrendingUp size={16} color="#4ADE80" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{activeSlide.statusHighlight}</span>
            </p>
          )}

          {activeSlide.description && (
            <p className="hero-carousel-desc">{activeSlide.description}</p>
          )}

          <div className="hero-carousel-actions">
            <button
              type="button"
              onClick={() => onPrimaryAction?.(activeSlide)}
              className="hero-carousel-btn-primary"
            >
              <span>{activeSlide.primaryLabel || 'Únete a la fraternidad'}</span>
              <ArrowRight size={16} />
            </button>

            <button
              type="button"
              onClick={() => onQuickAction?.(activeSlide)}
              aria-label="Ver detalles rápidos"
              title="Ver detalles rápidos"
              className="hero-carousel-btn-circle"
            >
              <Plus size={19} />
            </button>

            <button
              type="button"
              onClick={() => onInfoAction?.(activeSlide)}
              aria-label="Ir a la sección"
              title="Ir a más información"
              className="hero-carousel-btn-circle"
            >
              <Info size={19} />
            </button>
          </div>

          {activeSlide.secondaryNote && (
            <p className="hero-carousel-note">
              <MapPin size={14} color="#FBBF24" style={{ flexShrink: 0 }} />
              <span>{activeSlide.secondaryNote}</span>
            </p>
          )}
        </div>

        {/* Barra inferior */}
        <div className="hero-carousel-bottom">
          <div className="hero-carousel-footer-meta">
            <Calendar size={14} color="#FBBF24" />
            <span>{activeSlide.footerNote || 'Domingos 5:00 PM · Pomalca'}</span>
          </div>

          {activeSlides.length > 1 && (
            <div className="hero-carousel-dots" role="tablist" aria-label="Seleccionar diapositiva">
              {activeSlides.map((slide, idx) => {
                const selected = idx === safeIndex;
                return (
                  <button
                    key={slide.id || idx}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={`Ir a la diapositiva ${idx + 1}: ${slide.title}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`hero-carousel-dot ${selected ? 'is-active' : ''}`}
                  />
                );
              })}
            </div>
          )}

          <div className="hero-carousel-footer-meta">
            <span>Paz y Bien</span>
            <span className="hero-carousel-counter">
              {formatBadge(safeIndex, activeSlides.length)}
            </span>
          </div>
        </div>
      </div>

      {/* Flechas laterales */}
      {activeSlides.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Diapositiva anterior"
            className="hero-carousel-arrow hero-carousel-arrow--left"
          >
            <ChevronLeft size={20} />
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Siguiente diapositiva"
            className="hero-carousel-arrow hero-carousel-arrow--right"
          >
            <ChevronRight size={20} />
          </button>
        </>
      )}
    </header>
  );
};

export default HeroCarousel;
