import React from 'react';
import { Calendar, Clock, MapPin, User, X } from 'lucide-react';

const HeroQuickModal = ({ slide, onClose, onCta }) => {
  if (!slide) return null;

  const titulo = slide.modalTitulo || slide.title;
  const descripcion = slide.modalDescripcion || slide.description;
  const categoria = slide.modalCategoria || 'Fraternidad';
  const subtitulo = slide.modalSubtitulo || '';
  const fecha = slide.modalFecha || 'Todos los domingos';
  const horario = slide.modalHorario || '17:00 - 19:00';
  const lugar = slide.modalLugar || slide.secondaryNote || 'Parroquia de Pomalca';
  const responsable = slide.modalResponsable || 'Consejo Local · JUFRA Pomalca';
  const ctaLabel = slide.modalCtaLabel || 'Confirmar asistencia';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        backgroundColor: 'rgba(18, 11, 8, 0.58)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '470px',
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          overflow: 'hidden',
          boxShadow: '0 26px 60px rgba(0, 0, 0, 0.3)',
          border: '1px solid #ece3da',
        }}
      >
        {/* Cabecera artística franciscana (3 círculos entrelazados) */}
        <div
          style={{
            position: 'relative',
            backgroundColor: '#faf5ee',
            height: '185px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width="250" height="120" viewBox="0 0 250 120" aria-hidden="true">
            <circle cx="72" cy="60" r="46" fill="#432818" />
            <circle cx="125" cy="60" r="46" fill="#C2410C" fillOpacity="0.88" />
            <circle cx="125" cy="60" r="18" fill="#ffffff" />
            <circle cx="178" cy="60" r="46" fill="#F59E0B" fillOpacity="0.86" />
          </svg>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            style={{
              position: 'absolute',
              top: '12px',
              right: '12px',
              width: '32px',
              height: '32px',
              borderRadius: '10px',
              border: '1px solid #e4dbd2',
              backgroundColor: '#ffffff',
              color: '#3f342c',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.08)',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Cuerpo del modal */}
        <div style={{ padding: '22px 24px 20px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              fontSize: '0.78rem',
              marginBottom: '6px',
            }}
          >
            <span style={{ fontWeight: 700, color: '#c2410c' }}>{categoria}</span>
            {subtitulo && (
              <>
                <span style={{ color: '#a89a8e' }}>·</span>
                <span style={{ color: '#6b5e54' }}>{subtitulo}</span>
              </>
            )}
          </div>

          <h3
            style={{
              margin: '0 0 10px',
              fontSize: '1.3rem',
              fontWeight: 800,
              color: '#1c140f',
              letterSpacing: '-0.02em',
            }}
          >
            {titulo}
          </h3>

          <p
            style={{
              margin: '0 0 16px',
              fontSize: '0.86rem',
              lineHeight: 1.55,
              color: '#5a4d43',
            }}
          >
            {descripcion}
          </p>

          {/* Bloque de detalles */}
          <div
            style={{
              backgroundColor: '#faf7f4',
              border: '1px solid #f0e8e0',
              borderRadius: '12px',
              padding: '13px 15px',
              display: 'flex',
              flexDirection: 'column',
              gap: '9px',
              fontSize: '0.82rem',
              color: '#3f342c',
            }}
          >
            {fecha && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <Calendar size={15} color="#c2410c" style={{ flexShrink: 0 }} />
                <span>{fecha}</span>
              </div>
            )}
            {horario && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <Clock size={15} color="#d97706" style={{ flexShrink: 0 }} />
                <span>{horario}</span>
              </div>
            )}
            {lugar && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <MapPin size={15} color="#16a34a" style={{ flexShrink: 0 }} />
                <span>{lugar}</span>
              </div>
            )}
            {responsable && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <User size={15} color="#0284c7" style={{ flexShrink: 0 }} />
                <span>{responsable}</span>
              </div>
            )}
          </div>

          {/* Botonera inferior */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: '12px',
              marginTop: '18px',
            }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                padding: '9px 14px',
                fontSize: '0.84rem',
                fontWeight: 600,
                color: '#5a4d43',
                cursor: 'pointer',
              }}
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onCta?.(slide);
              }}
              style={{
                padding: '10px 20px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#c2410c',
                color: '#ffffff',
                fontSize: '0.84rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {ctaLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeroQuickModal;
