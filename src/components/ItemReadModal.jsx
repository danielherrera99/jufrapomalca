import { getImageUrl } from '../config/api';
import React, { useState } from 'react';
import api from '../config/api';
import DefaultSafeImage from './SafeImage';
import EventoArtwork from './EventoArtwork';
import ServicioArtwork from './ServicioArtwork';
import { FORMACION_ETAPAS, resolveFormacionCategoria, getFormacionAutor, getFormacionTags } from './lists/FormacionList';
import { ACTA_TIPOS } from './lists/ActasList';
import { resolveDocumentoCategory } from './lists/DocumentosList';

const defaultGetTipoIcon = (tipo) => {
  switch (tipo) {
    case 'urgente': return '🚨';
    case 'evento': return '📅';
    case 'formacion': return '📖';
    case 'apostolado': return '🙏';
    default: return '📢';
  }
};

const defaultFormatSafeDate = (d) => {
  if (!d) return 'Sin fecha';
  try {
    return new Date(d).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return String(d);
  }
};

const ItemReadModal = ({ 
  readItem, 
  setReadItem, 
  activeTab, 
  formatSafeDate, 
  getTipoIcon, 
  SafeImage, 
  ActivityIndicator,
  onEditItem
}) => {
  const [ticketLoading, setTicketLoading] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  if (!readItem) return null;

  const handleCopyFormacion = async () => {
    const isActa = activeTab === 'Actas';
    const acuerdosList = isActa && Array.isArray(readItem.acuerdos) && readItem.acuerdos.length > 0
      ? `\n\nAcuerdos tomados:\n${readItem.acuerdos.map((a) => `• ${a.descripcion}`).join('\n')}`
      : '';
    const parts = [
      readItem.titulo || '',
      !isActa && readItem.descripcion ? `\n${readItem.descripcion}` : '',
      readItem.contenido ? `\n\n${readItem.contenido}` : '',
      acuerdosList,
    ];
    try {
      await navigator.clipboard.writeText(parts.join('').trim());
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 1800);
    } catch {
      // Ignorar si clipboard no está disponible
    }
  };

  const handleOpenEventTicket = async () => {
    const eventoId = readItem._id || readItem.id;
    if (!eventoId || ticketLoading) return;
    setTicketLoading(true);
    try {
      const resp = await api.get(`/eventos/${eventoId}/wallet-ticket`);
      if (resp.data?.isConfigured && resp.data?.saveUrl) {
        window.open(resp.data.saveUrl, '_blank', 'noopener,noreferrer');
      } else {
        alert(resp.data?.message || 'No se pudo generar la entrada de Google Wallet.');
      }
    } catch (err) {
      alert('Error al generar entrada: ' + (err.response?.data?.message || err.message));
    } finally {
      setTicketLoading(false);
    }
  };

  const safeGetTipoIcon = typeof getTipoIcon === 'function' ? getTipoIcon : defaultGetTipoIcon;
  const safeFormatDate = typeof formatSafeDate === 'function' ? formatSafeDate : defaultFormatSafeDate;
  const SafeImg = SafeImage || DefaultSafeImage;

  return (
    <div className="modal-overlay" onClick={() => setReadItem(null)}>
      <div 
        className="modal-content animate-fade" 
        style={{ 
          maxWidth: activeTab === 'Actas' ? '660px' : (activeTab === 'Eventos' ? '680px' : '640px'), 
          cursor: 'default', 
          padding: '0', 
          overflow: 'hidden', 
          maxHeight: '92vh', 
          display: 'flex', 
          flexDirection: 'column',
          borderRadius: '20px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          background: 'white',
          border: '1px solid #e2e8f0'
        }} 
        onClick={e => e.stopPropagation()}
      >
        {activeTab === 'Actas' ? (
          (() => {
            const tipoKey = String(readItem.tipoReunion || 'consejo').toLowerCase();
            const tipoInfo = ACTA_TIPOS[tipoKey] || { label: readItem.tipoReunion || 'General', color: '#c2410c' };
            const dateStr = readItem.fecha ? String(readItem.fecha).slice(0, 10) : safeFormatDate(readItem.fecha);
            const isNational = Boolean(readItem.esNacional || readItem.es_nacional);
            const scopeLabel = isNational ? 'Todo el Perú' : (readItem._fraternidadTitle || 'JUFRA Pomalca');
            const autorObj = readItem.creadoPor;
            const autorStr = typeof autorObj === 'object' && autorObj !== null
              ? `${autorObj.nombre || ''} ${autorObj.apellido || ''}`.trim()
              : 'Secretaría';
            const cargoStr = typeof autorObj === 'object' && autorObj?.cargo && autorObj.cargo !== 'ninguno'
              ? autorObj.cargo.charAt(0).toUpperCase() + autorObj.cargo.slice(1)
              : 'Consejo Local';
            const lecturasCount = Number(readItem.lecturas || 0);
            const acuerdos = Array.isArray(readItem.acuerdos) ? readItem.acuerdos : [];

            return (
              <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '92vh', overflow: 'hidden' }}>
                <div style={{ height: '5px', width: '100%', backgroundColor: '#c2410c', flexShrink: 0 }} />

                <div style={{ padding: '22px 26px', overflowY: 'auto', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
                        <span style={{ color: '#c2410c' }}>{tipoInfo.label}</span>
                        <span style={{ color: '#c4b8ad' }}>·</span>
                        <span style={{ color: '#78695e' }}>{dateStr}</span>
                        <span style={{ color: '#c4b8ad' }}>·</span>
                        <span style={{ color: '#78695e' }}>{scopeLabel}</span>
                      </div>

                      <h2 style={{ margin: '0 0 8px 0', fontSize: '1.32rem', fontWeight: 700, color: '#1c140f', lineHeight: 1.25 }}>
                        {readItem.titulo || 'Acta sin título'}
                      </h2>

                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '0.8rem', color: '#78695e', paddingBottom: '14px', borderBottom: '1px solid #f0e8e0' }}>
                        <span>
                          De: <strong style={{ color: '#1c140f' }}>{autorStr}</strong>
                        </span>
                        <span style={{ color: '#c4b8ad' }}>·</span>
                        <span>{cargoStr}</span>
                        <span style={{ color: '#c4b8ad' }}>·</span>
                        <span>{lecturasCount} {lecturasCount === 1 ? 'lectura' : 'lecturas'}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setReadItem(null)}
                      aria-label="Cerrar"
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#f7f3ee',
                        color: '#574a40',
                        fontSize: '1.1rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      ×
                    </button>
                  </div>

                  {/* Contenido del acta */}
                  <div
                    style={{
                      marginTop: '16px',
                      fontSize: '0.9rem',
                      color: '#2c1e16',
                      lineHeight: 1.7,
                      whiteSpace: 'pre-line',
                    }}
                  >
                    {readItem.contenido || 'Sin contenido redactado.'}
                  </div>

                  {/* Acuerdos tomados */}
                  {acuerdos.length > 0 && (
                    <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #f0e8e0' }}>
                      <div
                        style={{
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          letterSpacing: '0.04em',
                          textTransform: 'uppercase',
                          color: '#6b5e54',
                          marginBottom: '10px',
                        }}
                      >
                        ACUERDOS TOMADOS ({acuerdos.length})
                      </div>
                      <div
                        style={{
                          border: '1px solid #e8dfd6',
                          borderRadius: '12px',
                          backgroundColor: '#ffffff',
                          padding: '12px 16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '9px',
                        }}
                      >
                        {acuerdos.map((acuerdo, idx) => (
                          <div
                            key={acuerdo._id || idx}
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '9px',
                              fontSize: '0.86rem',
                              color: '#2c1e16',
                              lineHeight: 1.45,
                            }}
                          >
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#15803d"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              style={{ marginTop: '2px', flexShrink: 0 }}
                            >
                              <circle cx="12" cy="12" r="9" />
                              <path d="m9 12 2 2 4-4" />
                            </svg>
                            <span>
                              {acuerdo.descripcion}
                              {acuerdo.responsable && (
                                <span style={{ fontSize: '0.78rem', color: '#78695e', marginLeft: '8px' }}>
                                  (Resp: {acuerdo.responsable.nombre})
                                </span>
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {readItem.archivoPDF && (
                    <div style={{ marginTop: '14px' }}>
                      <a
                        href={readItem.archivoPDF}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          color: '#0369a1',
                          textDecoration: 'none',
                        }}
                      >
                        📄 Abrir PDF oficial en Google Drive ↗
                      </a>
                    </div>
                  )}
                </div>

                {/* Pie del lector */}
                <div
                  style={{
                    padding: '14px 26px',
                    backgroundColor: '#fcfaf8',
                    borderTop: '1px solid #f0e8e0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexShrink: 0,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 13px',
                        borderRadius: '9px',
                        border: '1px solid #e4dbd2',
                        backgroundColor: '#ffffff',
                        color: '#2c1e16',
                        fontSize: '0.81rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 6 2 18 2 18 9" />
                        <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                        <rect width="12" height="8" x="6" y="14" />
                      </svg>
                      <span>Imprimir</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyFormacion}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 13px',
                        borderRadius: '9px',
                        border: '1px solid #e4dbd2',
                        backgroundColor: '#ffffff',
                        color: copiedText ? '#15803d' : '#2c1e16',
                        fontSize: '0.81rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                      </svg>
                      <span>{copiedText ? '¡Acta copiada!' : 'Copiar acta'}</span>
                    </button>

                    {onEditItem && (
                      <button
                        type="button"
                        onClick={() => {
                          const target = readItem;
                          setReadItem(null);
                          onEditItem(target);
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '8px 13px',
                          borderRadius: '9px',
                          border: '1px solid #e4dbd2',
                          backgroundColor: '#ffffff',
                          color: '#2c1e16',
                          fontSize: '0.81rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6b5e54" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                        </svg>
                        <span>Editar</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setReadItem(null)}
                    style={{
                      backgroundColor: '#c2410c',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '9px',
                      padding: '9px 20px',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Entendido
                  </button>
                </div>
              </div>
            );
          })()
        ) : activeTab === 'Eventos' ? (
          <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '92vh', overflow: 'hidden' }}>
            {/* Header */}
            <div
              style={{
                padding: '20px 26px 16px',
                borderBottom: '1px solid #f0e8e0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '14px',
                flexShrink: 0,
              }}
            >
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '6px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                >
                  <span style={{ color: '#c2410c' }}>
                    Detalle del evento ·{' '}
                    {readItem.tipo === 'misa'
                      ? 'Misa'
                      : readItem.tipo === 'reunion'
                      ? 'Reunión'
                      : readItem.tipo === 'formacion'
                      ? 'Formación'
                      : readItem.tipo === 'retiro'
                      ? 'Retiro'
                      : readItem.tipo === 'fraternidad'
                      ? 'Fraternidad'
                      : 'Evento'}
                  </span>
                  <span style={{ color: '#b8aba0' }}>·</span>
                  <span style={{ color: '#78695e' }}>
                    {readItem.visibilidad === 'app'
                      ? 'Solo App (Interno)'
                      : readItem.visibilidad === 'web'
                      ? 'Solo Web (Público)'
                      : readItem.visibilidad === 'consejo'
                      ? 'Solo Consejo'
                      : 'Ambos (App y Web)'}
                  </span>
                </div>

                <h2
                  style={{
                    margin: 0,
                    fontSize: '1.32rem',
                    fontWeight: 700,
                    color: '#1c140f',
                    lineHeight: 1.25,
                  }}
                >
                  {readItem.titulo}
                </h2>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 13px',
                    borderRadius: '8px',
                    border: '1px solid #e4dbd2',
                    backgroundColor: '#f7f3ee',
                    color: '#2c1e16',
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
                    <polyline points="6 9 6 2 18 2 18 9" />
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                    <rect width="12" height="8" x="6" y="14" />
                  </svg>
                  <span>Imprimir</span>
                </button>

                <button
                  type="button"
                  onClick={() => setReadItem(null)}
                  aria-label="Cerrar"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#f7f3ee',
                    color: '#574a40',
                    fontSize: '1.1rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  ×
                </button>
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: '20px 26px', overflowY: 'auto', flex: 1 }}>
              {/* Fecha, Hora, Lugar */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px', fontSize: '0.85rem', color: '#4a3d33' }}>
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                      <line x1="16" x2="16" y1="2" y2="6" />
                      <line x1="8" x2="8" y1="2" y2="6" />
                      <line x1="3" x2="21" y1="10" y2="10" />
                    </svg>
                    <span>
                      {readItem.fecha
                        ? (() => {
                            const m = String(readItem.fecha).match(/^(\d{4}-\d{2}-\d{2})/);
                            const dt = m ? new Date(`${m[1]}T12:00:00`) : new Date(readItem.fecha);
                            const str = dt.toLocaleDateString('es-ES', {
                              weekday: 'long',
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            });
                            return str.charAt(0).toUpperCase() + str.slice(1);
                          })()
                        : 'Sin fecha'}
                    </span>
                  </span>

                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    <span>{readItem.hora ? `${readItem.hora} hrs` : 'Todo el día'}</span>
                  </span>
                </div>

                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#15803d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>{readItem.lugar || 'Sede JUFRA'}</span>
                </div>
              </div>

              {/* Portada o Ilustración */}
              <div
                style={{
                  borderRadius: '12px',
                  overflow: 'hidden',
                  border: '1px solid #ece4dc',
                  marginBottom: '16px',
                  backgroundColor: '#faf7f4',
                }}
              >
                {readItem.imagenUrl ? (
                  <img
                    src={String(readItem.imagenUrl).replace('http://', 'https://')}
                    alt={readItem.titulo}
                    style={{ width: '100%', height: '210px', objectFit: 'cover', display: 'block' }}
                  />
                ) : (
                  <EventoArtwork tipo={readItem.tipo} height={190} />
                )}
              </div>

              {/* Acerca de este evento */}
              <div
                style={{
                  padding: '15px 18px',
                  borderRadius: '12px',
                  border: '1px solid #ece4dc',
                  backgroundColor: '#ffffff',
                  marginBottom: '14px',
                }}
              >
                <h4
                  style={{
                    margin: '0 0 6px 0',
                    color: '#c2410c',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                  }}
                >
                  Acerca de este evento
                </h4>
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.88rem',
                    color: '#3d3128',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-line',
                  }}
                >
                  {readItem.descripcion || 'Sin descripción detallada.'}
                </p>
              </div>

              {/* Ubicación en mapa */}
              {readItem.ubicacion && readItem.ubicacion.lat && readItem.ubicacion.lng && (
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: '1px solid #e8dfd6',
                    backgroundColor: '#faf7f4',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '0.86rem',
                        fontWeight: 700,
                        color: '#1c140f',
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                      <span>Ubicación en mapa</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#6b5e54', marginTop: '3px' }}>
                      {readItem.lugar || 'Punto geográfico'}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#8a7a6e', marginTop: '2px', fontFamily: 'monospace' }}>
                      {Number(readItem.ubicacion.lat).toFixed(4)}, {Number(readItem.ubicacion.lng).toFixed(4)}
                    </div>
                  </div>

                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${readItem.ubicacion.lat},${readItem.ubicacion.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: '#c2410c',
                      color: '#ffffff',
                      padding: '9px 16px',
                      borderRadius: '9px',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      textDecoration: 'none',
                      flexShrink: 0,
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" x2="21" y1="14" y2="3" />
                    </svg>
                    <span>Abrir en Google Maps</span>
                  </a>
                </div>
              )}
            </div>

            {/* Footer */}
            <div
              style={{
                padding: '14px 26px',
                backgroundColor: '#fcfaf8',
                borderTop: '1px solid #f0e8e0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {onEditItem && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = readItem;
                      setReadItem(null);
                      onEditItem(target);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 15px',
                      borderRadius: '9px',
                      border: '1px solid #e4dbd2',
                      backgroundColor: '#ffffff',
                      color: '#2c1e16',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6b5e54" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                    </svg>
                    <span>Editar evento</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleOpenEventTicket}
                  disabled={ticketLoading}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '8px 14px',
                    borderRadius: '9px',
                    border: '1px solid #1e1610',
                    backgroundColor: '#111827',
                    color: '#ffffff',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: ticketLoading ? 'wait' : 'pointer',
                    opacity: ticketLoading ? 0.7 : 1,
                  }}
                >
                  <span>🎟️</span>
                  <span>{ticketLoading ? 'Generando...' : 'Entrada Google Wallet'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setReadItem(null)}
                style={{
                  backgroundColor: '#2c1e16',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '9px',
                  padding: '9px 20px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : activeTab === 'Formacion' ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid var(--border)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ flex: 1 }}>
                <span style={{ fontSize: '0.8rem', background: '#673AB7', color: 'white', padding: '4px 10px', borderRadius: '12px', fontWeight: 'bold' }}>FORMACIÓN</span>
                <h2 style={{ margin: '0.5rem 0 0 0', color: 'var(--text-main)', fontSize: '2rem' }}>{readItem.titulo}</h2>
                <p style={{ margin: '0.2rem 0 0 0', color: 'var(--text-muted)' }}>Módulo redactado por: <b>{typeof readItem.autor === 'object' && readItem.autor !== null ? (readItem.autor.nombre + ' ' + readItem.autor.apellido) : 'Sistema / Admin'}</b></p>
              </div>
              <button className="btn" style={{ background: '#ECEFF1', color: 'var(--text-main)' }} onClick={() => window.print()}>🖨️ Imprimir</button>
            </div>
            
            <div style={{ padding: '1.5rem 2rem', overflowY: 'auto', flex: 1, background: 'var(--surface)', borderRadius: '12px', fontFamily: 'serif', whiteSpace: 'pre-line', fontSize: '1.1rem', lineHeight: '2.0', border: '1px solid var(--border)' }}>
               {readItem.contenido}
            </div>

            {readItem.archivoUrl && (
              <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'center' }}>
                <button className="btn zoom-hover" style={{ background: '#673AB7', padding: '1rem 2rem', fontSize: '1.1rem', borderRadius: '12px', color: 'white', fontWeight: 'bold', boxShadow: '0 4px 15px rgba(103,58,183,0.4)', border: 'none', cursor: 'pointer' }} onClick={() => window.open(readItem.archivoUrl, '_blank')}>
                  📎 Abrir Documento Adjunto ({readItem.archivoNombre || 'Descargar'})
                </button>
              </div>
            )}

            <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
               {(readItem.etiquetas || []).map((etq, i) => (
                 <span key={i} style={{ background: '#ECEFF1', padding: '4px 10px', borderRadius: '12px', fontSize: '0.8rem', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>#{etq}</span>
               ))}
            </div>

            <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
               <button className="btn btn-primary" style={{ width: 'auto', background: '#673AB7', borderColor: '#673AB7' }} onClick={() => setReadItem(null)}>Cerrar Tema</button>
            </div>
          </>
        ) : activeTab === 'Cantos' ? (
          <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '90vh', overflowY: 'auto' }}>
            {/* Header */}
            <div style={{
              padding: '24px 28px 16px',
              borderBottom: '1px solid #f1f5f9',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '16px'
            }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span style={{
                    fontSize: '0.75rem',
                    background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em'
                  }}>
                    🎵 {(readItem.categoria || 'Otro').toUpperCase()}
                  </span>
                </div>
                <h2 style={{
                  margin: '0 0 4px 0',
                  color: '#1e293b',
                  fontSize: '1.5rem',
                  fontWeight: 800,
                  lineHeight: 1.25
                }}>
                  {readItem.titulo}
                </h2>
                <p style={{ margin: 0, color: '#64748b', fontSize: '0.88rem' }}>
                  Autor: <b>{typeof readItem.autor === 'object' && readItem.autor !== null ? (`${readItem.autor.nombre || ''} ${readItem.autor.apellido || ''}`).trim() : (readItem.autor || readItem.artista || 'Desconocido')}</b>
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  className="btn"
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    color: '#475569',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                  onClick={() => window.print()}
                >
                  🖨️ Imprimir
                </button>
                <button
                  onClick={() => setReadItem(null)}
                  style={{
                    background: '#f1f5f9',
                    border: 'none',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    fontSize: '1rem',
                    cursor: 'pointer',
                    color: '#64748b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Lyrics Content */}
            <div style={{ padding: '24px 28px', flex: 1 }}>
              <div style={{
                padding: '24px',
                background: '#fafaf9',
                borderRadius: '14px',
                fontFamily: 'serif',
                whiteSpace: 'pre-wrap',
                fontSize: '1.08rem',
                lineHeight: '2.1',
                border: '1px solid #e7e5e4',
                color: '#292524',
                boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.02)'
              }}>
                {readItem.letra || readItem.contenido || 'Sin letra registrada.'}
              </div>

              {readItem.archivoUrl && (
                <div style={{
                  marginTop: '20px',
                  padding: '16px 20px',
                  background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
                  borderRadius: '14px',
                  border: '1px solid #ddd6fe',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '1.6rem' }}>📎</span>
                    <div>
                      <p style={{ margin: 0, fontWeight: 700, color: '#6d28d9', fontSize: '0.92rem' }}>
                        Archivo de Audio / Acordes
                      </p>
                      <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b' }}>
                        {readItem.archivoNombre || 'Descargar material adjunto'}
                      </p>
                    </div>
                  </div>
                  <a
                    href={readItem.archivoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      textDecoration: 'none',
                      background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
                      color: 'white',
                      fontWeight: 600,
                      fontSize: '0.85rem',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      boxShadow: '0 2px 8px rgba(109,40,217,0.25)'
                    }}
                  >
                    📥 Abrir / Descargar
                  </a>
                </div>
              )}
            </div>

            {/* Footer */}
            <div style={{
              padding: '16px 28px 24px',
              borderTop: '1px solid #f1f5f9',
              display: 'flex',
              justifyContent: 'flex-end',
              background: '#fcfcfd'
            }}>
              <button
                onClick={() => setReadItem(null)}
                style={{
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  color: '#334155',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  padding: '10px 24px',
                  borderRadius: '10px',
                  cursor: 'pointer'
                }}
              >
                Cerrar Cancionero
              </button>
            </div>
          </div>
        ) : activeTab === 'Documentos' ? (
          (() => {
            const cat = resolveDocumentoCategory(readItem);
            const isNational = Boolean(readItem.esNacional || readItem.es_nacional);
            const scopeLabel = isNational ? 'Todo el Perú' : (readItem._fraternidadTitle || 'JUFRA Pomalca');
            const autorObj = readItem.creadoPor;
            const autorStr = typeof autorObj === 'object' && autorObj !== null
              ? `${autorObj.nombre || ''} ${autorObj.apellido || ''}`.trim()
              : 'Consejo Local';
            const consultasCount = Number(readItem.lecturas || 0);
            const rawUrl = readItem.archivoUrl || '';
            const safeDocUrl = /^https?:\/\//i.test(rawUrl)
              ? rawUrl
              : rawUrl
                ? `${api.defaults.baseURL.replace('/api', '')}${rawUrl}`
                : '';

            return (
              <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '92vh', overflow: 'hidden' }}>
                <div style={{ height: '5px', width: '100%', backgroundColor: '#c2410c', flexShrink: 0 }} />

                <div style={{ padding: '22px 26px', overflowY: 'auto', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
                        <span style={{ color: '#c2410c' }}>{cat.label}</span>
                        <span style={{ color: '#c4b8ad' }}>·</span>
                        <span style={{ color: '#78695e' }}>{scopeLabel}</span>
                      </div>

                      <h2 style={{ margin: '0 0 8px 0', fontSize: '1.32rem', fontWeight: 700, color: '#1c140f', lineHeight: 1.25 }}>
                        {readItem.titulo}
                      </h2>

                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '0.8rem', color: '#78695e', paddingBottom: '14px', borderBottom: '1px solid #f0e8e0' }}>
                        <span>
                          De: <strong style={{ color: '#1c140f' }}>{autorStr}</strong>
                        </span>
                        <span style={{ color: '#c4b8ad' }}>·</span>
                        <span>{consultasCount} {consultasCount === 1 ? 'consulta' : 'consultas'}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setReadItem(null)}
                      aria-label="Cerrar"
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#f7f3ee',
                        color: '#574a40',
                        fontSize: '1.1rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      ×
                    </button>
                  </div>

                  {/* Descripción y contenido */}
                  {(readItem.descripcion || readItem.contenido) && (
                    <div
                      style={{
                        marginTop: '16px',
                        fontSize: '0.89rem',
                        color: '#2c1e16',
                        lineHeight: 1.65,
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {readItem.descripcion || readItem.contenido}
                    </div>
                  )}

                  {readItem.contenido && readItem.descripcion && readItem.contenido !== readItem.descripcion && (
                    <div
                      style={{
                        marginTop: '12px',
                        fontSize: '0.86rem',
                        color: '#4a3d33',
                        lineHeight: 1.65,
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {readItem.contenido}
                    </div>
                  )}

                  {/* Caja de archivo oficial adjunto */}
                  {safeDocUrl && (
                    <div
                      style={{
                        marginTop: '18px',
                        padding: '12px 16px',
                        borderRadius: '11px',
                        border: '1px solid #e8dfd6',
                        backgroundColor: '#faf7f4',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#0369a1"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          style={{ flexShrink: 0 }}
                        >
                          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: '0.83rem',
                              fontWeight: 600,
                              color: '#1c140f',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {readItem.archivoNombre || 'documento_oficial.pdf'}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#78695e' }}>
                            Archivo oficial adjunto
                          </div>
                        </div>
                      </div>

                      <a
                        href={safeDocUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          color: '#0369a1',
                          textDecoration: 'none',
                          flexShrink: 0,
                        }}
                      >
                        Abrir / Descargar ↗
                      </a>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div
                  style={{
                    padding: '14px 26px',
                    backgroundColor: '#fcfaf8',
                    borderTop: '1px solid #f0e8e0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: onEditItem ? 'space-between' : 'flex-end',
                    gap: '10px',
                    flexShrink: 0,
                  }}
                >
                  {onEditItem && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = readItem;
                        setReadItem(null);
                        onEditItem(target);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        borderRadius: '9px',
                        border: '1px solid #e4dbd2',
                        backgroundColor: '#ffffff',
                        color: '#2c1e16',
                        fontSize: '0.82rem',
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
                        <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                      </svg>
                      <span>Editar</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setReadItem(null)}
                    style={{
                      backgroundColor: '#c2410c',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '9px',
                      padding: '9px 20px',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Entendido
                  </button>
                </div>
              </div>
            );
          })()
        ) : activeTab === 'Galeria' ? (
          <>
            <div style={{ padding: '0', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '400px', position: 'relative' }}>
              {readItem.tipoArchivo === 'video' ? (
                <video src={getImageUrl(readItem.archivoUrl)} controls autoPlay style={{ maxWidth: '100%', maxHeight: '70vh' }} />
              ) : (
                <img src={getImageUrl(readItem.archivoUrl)} alt={readItem.titulo} style={{ maxWidth: '100%', maxHeight: '75vh', objectFit: 'contain' }} />
              )}
              <button 
                onClick={() => setReadItem(null)}
                style={{ position: 'absolute', top: '20px', right: '20px', background: 'rgba(0,0,0,0.5)', color: 'white', border: 'none', width: '40px', height: '40px', borderRadius: '50%', cursor: 'pointer', fontSize: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                ✕
              </button>
            </div>
            <div style={{ padding: '1.5rem 2rem', background: 'var(--surface)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                 <h2 style={{ margin: 0, color: 'var(--primary)', fontSize: '1.5rem' }}>{readItem.titulo}</h2>
                 <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>📅 {safeFormatDate(readItem.fecha)}</span>
              </div>
              {readItem.descripcion && (
                <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-main)', fontSize: '1.05rem', lineHeight: '1.5' }}>{readItem.descripcion}</p>
              )}
              <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                 <a 
                  href={readItem.archivoUrl} 
                  download={readItem.titulo || 'archivo_jufra'} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="btn zoom-hover" 
                  style={{ padding: '0.6rem 1.2rem', background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-main)', textDecoration: 'none', fontWeight: 'bold' }}
                 >
                   📥 Descargar Archivo
                 </a>
                 <button className="btn btn-primary" style={{ width: 'auto' }} onClick={() => setReadItem(null)}>Cerrar</button>
              </div>
            </div>
          </>
        ) : activeTab === 'Formacion' ? (
          (() => {
            const catKey = resolveFormacionCategoria(readItem);
            const catInfo = FORMACION_ETAPAS[catKey] || FORMACION_ETAPAS.carisma;
            const autorStr = getFormacionAutor(readItem);
            const tagsList = getFormacionTags(readItem);
            const lecturasCount = Number(readItem.lecturas || readItem.vistas || 0);
            const isNational = Boolean(readItem.esNacional || readItem.es_nacional);
            const scopeLabel = isNational
              ? 'Todo el Perú'
              : readItem._fraternidadTitle || 'JUFRA Pomalca';

            return (
              <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '92vh', overflow: 'hidden' }}>
                <div style={{ height: '5px', width: '100%', backgroundColor: '#c2410c', flexShrink: 0 }} />

                <div style={{ padding: '22px 26px', overflowY: 'auto', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
                        <span style={{ color: '#c2410c' }}>{catInfo.label}</span>
                        <span style={{ color: '#c4b8ad' }}>·</span>
                        <span style={{ color: '#78695e' }}>{scopeLabel}</span>
                      </div>

                      <h2 style={{ margin: '0 0 8px 0', fontSize: '1.35rem', fontWeight: 700, color: '#1c140f', lineHeight: 1.25 }}>
                        {readItem.titulo}
                      </h2>

                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '0.8rem', color: '#78695e', paddingBottom: '14px', borderBottom: '1px solid #f0e8e0' }}>
                        <span>
                          De: <strong style={{ color: '#1c140f' }}>{autorStr}</strong>
                        </span>
                        <span style={{ color: '#c4b8ad' }}>·</span>
                        <span>{lecturasCount} {lecturasCount === 1 ? 'lectura' : 'lecturas'}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setReadItem(null)}
                      aria-label="Cerrar"
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#f7f3ee',
                        color: '#574a40',
                        fontSize: '1.1rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      ×
                    </button>
                  </div>

                  {/* Resumen corto */}
                  {readItem.descripcion && (
                    <div
                      style={{
                        marginTop: '14px',
                        padding: '12px 15px',
                        borderRadius: '11px',
                        border: '1px solid #ece4dc',
                        backgroundColor: '#ffffff',
                        fontSize: '0.85rem',
                        color: '#4a3d33',
                        lineHeight: 1.55,
                      }}
                    >
                      {readItem.descripcion}
                    </div>
                  )}

                  {/* Documento adjunto */}
                  {readItem.archivoUrl && (
                    <div
                      style={{
                        marginTop: '12px',
                        padding: '11px 15px',
                        borderRadius: '11px',
                        border: '1px solid #e8dfd6',
                        backgroundColor: '#faf7f4',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <svg
                          width="17"
                          height="17"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#0369a1"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          style={{ flexShrink: 0 }}
                        >
                          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: '0.83rem',
                              fontWeight: 600,
                              color: '#1c140f',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {readItem.archivoNombre || 'Documento adjunto'}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#78695e' }}>
                            Documento o guía adjunta
                          </div>
                        </div>
                      </div>

                      <a
                        href={readItem.archivoUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          fontSize: '0.79rem',
                          fontWeight: 600,
                          color: '#0369a1',
                          textDecoration: 'none',
                          flexShrink: 0,
                        }}
                      >
                        Abrir adjunto ↗
                      </a>
                    </div>
                  )}

                  {/* Contenido extenso */}
                  <div
                    style={{
                      marginTop: '16px',
                      fontSize: '0.9rem',
                      color: '#2c1e16',
                      lineHeight: 1.7,
                      whiteSpace: 'pre-line',
                    }}
                  >
                    {readItem.contenido || readItem.descripcion || 'Sin contenido redactado.'}
                  </div>

                  {/* Etiquetas */}
                  {tagsList.length > 0 && (
                    <div style={{ marginTop: '18px', fontSize: '0.78rem', color: '#8a7a6e' }}>
                      Etiquetas: {tagsList.join(' · ')}
                    </div>
                  )}
                </div>

                {/* Pie del lector */}
                <div
                  style={{
                    padding: '14px 26px',
                    backgroundColor: '#fcfaf8',
                    borderTop: '1px solid #f0e8e0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexShrink: 0,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={handleCopyFormacion}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        borderRadius: '9px',
                        border: '1px solid #e4dbd2',
                        backgroundColor: '#ffffff',
                        color: copiedText ? '#15803d' : '#2c1e16',
                        fontSize: '0.82rem',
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
                        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                      </svg>
                      <span>{copiedText ? '¡Texto copiado!' : 'Copiar texto'}</span>
                    </button>

                    {onEditItem && (
                      <button
                        type="button"
                        onClick={() => {
                          const target = readItem;
                          setReadItem(null);
                          onEditItem(target);
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '8px 14px',
                          borderRadius: '9px',
                          border: '1px solid #e4dbd2',
                          backgroundColor: '#ffffff',
                          color: '#2c1e16',
                          fontSize: '0.82rem',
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
                          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                        </svg>
                        <span>Editar</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setReadItem(null)}
                    style={{
                      backgroundColor: '#c2410c',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '9px',
                      padding: '9px 20px',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Entendido
                  </button>
                </div>
              </div>
            );
          })()
        ) : activeTab === 'Servicios' ? (
          <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '92vh', overflow: 'hidden' }}>
            {/* Portada o Ilustración */}
            {readItem.imagen ? (
              <div style={{ maxHeight: '210px', overflow: 'hidden', borderBottom: '1px solid #f0e8e0', flexShrink: 0 }}>
                <img
                  src={String(readItem.imagen).replace('http://', 'https://')}
                  alt={readItem.titulo}
                  style={{ width: '100%', height: '210px', objectFit: 'cover', display: 'block' }}
                />
              </div>
            ) : (
              <div style={{ borderBottom: '1px solid #f0e8e0', flexShrink: 0 }}>
                <ServicioArtwork index={readItem._artworkIndex ?? 0} height={165} />
              </div>
            )}

            {/* Contenido */}
            <div style={{ padding: '22px 26px', overflowY: 'auto', flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '14px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#c2410c' }}>
                      Servicio y Voluntariado
                    </span>
                    <span style={{ color: '#c4b8ad' }}>·</span>
                    <span style={{ fontSize: '0.8rem', color: '#78695e' }}>
                      📅 {safeFormatDate(readItem.fecha, 'dd MMMM yyyy')}
                    </span>
                    {(readItem.esNacional || readItem.es_nacional) && (
                      <span
                        style={{
                          backgroundColor: '#e0f2fe',
                          color: '#0369a1',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '999px',
                        }}
                      >
                        🌐 Todo el Perú
                      </span>
                    )}
                  </div>
                  <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 700, color: '#1c140f', lineHeight: 1.25 }}>
                    {readItem.titulo}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setReadItem(null)}
                  aria-label="Cerrar"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#f7f3ee',
                    color: '#574a40',
                    fontSize: '1.1rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  ×
                </button>
              </div>

              {/* Descripción */}
              <div
                style={{
                  padding: '15px 18px',
                  borderRadius: '12px',
                  border: '1px solid #ece4dc',
                  backgroundColor: '#ffffff',
                  marginBottom: '14px',
                }}
              >
                <h4 style={{ margin: '0 0 6px 0', color: '#c2410c', fontSize: '0.84rem', fontWeight: 700 }}>
                  Detalles de la jornada
                </h4>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#3d3128', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                  {readItem.descripcion || readItem.contenido || 'Sin descripción detallada.'}
                </p>
              </div>

              {/* Ubicación */}
              {(readItem.lugar || (readItem.ubicacion?.lat && readItem.ubicacion?.lng)) && (
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: '1px solid #e8dfd6',
                    backgroundColor: '#faf7f4',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '12px',
                    marginBottom: '14px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#1c140f' }}>
                      📍 {readItem.lugar || 'Punto de encuentro'}
                    </div>
                    {readItem.ubicacion?.lat && readItem.ubicacion?.lng && (
                      <div style={{ fontSize: '0.76rem', color: '#8a7a6e', marginTop: '3px', fontFamily: 'monospace' }}>
                        {Number(readItem.ubicacion.lat).toFixed(4)}, {Number(readItem.ubicacion.lng).toFixed(4)}
                      </div>
                    )}
                  </div>

                  {readItem.ubicacion?.lat && readItem.ubicacion?.lng && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${readItem.ubicacion.lat},${readItem.ubicacion.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#c2410c',
                        color: '#ffffff',
                        padding: '8px 14px',
                        borderRadius: '9px',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        textDecoration: 'none',
                      }}
                    >
                      Abrir en Google Maps ↗
                    </a>
                  )}
                </div>
              )}

              {/* Hermanos inscritos */}
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: '12px',
                  border: '1px solid #ece4dc',
                  backgroundColor: '#ffffff',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <h4 style={{ margin: 0, fontSize: '0.84rem', fontWeight: 700, color: '#1c140f' }}>
                    👥 Voluntarios inscritos
                  </h4>
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#78695e' }}>
                    {Array.isArray(readItem.participantes) ? readItem.participantes.length : 0}
                    {Number(readItem.cupoMaximo) > 0 ? ` / ${readItem.cupoMaximo} cupos` : ' inscritos'}
                  </span>
                </div>

                {Array.isArray(readItem.participantes) && readItem.participantes.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {readItem.participantes.map((p, i) => {
                      const nombreCompleto =
                        typeof p === 'object'
                          ? `${p.nombre || ''} ${p.apellido || ''}`.trim() || 'Hermano(a)'
                          : 'Hermano(a) inscrito';
                      return (
                        <span
                          key={typeof p === 'object' ? p._id || p.id || i : i}
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: '#2c1e16',
                            backgroundColor: '#faf7f4',
                            border: '1px solid #e8dfd6',
                            borderRadius: '8px',
                            padding: '5px 10px',
                          }}
                        >
                          {nombreCompleto}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#8a7a6e' }}>
                    Aún no hay hermanos inscritos en esta jornada.
                  </p>
                )}
              </div>
            </div>

            {/* Footer */}
            <div
              style={{
                padding: '14px 26px',
                backgroundColor: '#fcfaf8',
                borderTop: '1px solid #f0e8e0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: onEditItem ? 'space-between' : 'flex-end',
                gap: '10px',
                flexShrink: 0,
              }}
            >
              {onEditItem && (
                <button
                  type="button"
                  onClick={() => {
                    const target = readItem;
                    setReadItem(null);
                    onEditItem(target);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 15px',
                    borderRadius: '9px',
                    border: '1px solid #e4dbd2',
                    backgroundColor: '#ffffff',
                    color: '#2c1e16',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  ✏️ Editar servicio
                </button>
              )}

              <button
                type="button"
                onClick={() => setReadItem(null)}
                style={{
                  backgroundColor: '#c2410c',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '9px',
                  padding: '9px 20px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Entendido
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '92vh', overflow: 'hidden' }}>
            {/* Barra superior fina o imagen de portada */}
            {readItem.imagen ? (
              <div style={{ maxHeight: '220px', overflow: 'hidden', borderBottom: '1px solid #f0e8e0', flexShrink: 0 }}>
                <SafeImg
                  src={String(readItem.imagen).replace('http://', 'https://')}
                  style={{ width: '100%', height: '220px', objectFit: 'cover', display: 'block' }}
                  fallbackIcon="🖼️"
                />
              </div>
            ) : (
              <div
                style={{
                  height: '6px',
                  width: '100%',
                  background: 'linear-gradient(90deg, #c2410c 0%, #ea580c 50%, #78350f 100%)',
                  flexShrink: 0,
                }}
              />
            )}

            {/* Contenido del detalle */}
            <div style={{ padding: '22px 26px', overflowY: 'auto', flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
                    <span style={{ color: '#c2410c', textTransform: 'capitalize' }}>
                      {readItem.tipo === 'formacion' ? 'Formación' : readItem.tipo === 'evento' ? 'Eventos' : (readItem.tipo || 'General')}
                    </span>
                    <span style={{ color: '#b8aba0' }}>·</span>
                    <span style={{ color: '#78695e' }}>
                      Prioridad {readItem.prioridad === 'alta' ? 'Alta' : 'Normal'}
                    </span>
                    {readItem.destacado && (
                      <>
                        <span style={{ color: '#b8aba0' }}>·</span>
                        <span style={{ color: '#d97706' }}>Destacado</span>
                      </>
                    )}
                  </div>

                  <h2 style={{ margin: '0 0 8px 0', fontSize: '1.35rem', fontWeight: 700, color: '#1c140f', lineHeight: 1.25 }}>
                    {readItem.titulo}
                  </h2>

                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '0.82rem', color: '#78695e', paddingBottom: '14px', borderBottom: '1px solid #f0e8e0' }}>
                    <span>
                      De:{' '}
                      <strong style={{ color: '#1c140f' }}>
                        {readItem.autor
                          ? `${readItem.autor.nombre || ''} ${readItem.autor.apellido || ''}`.trim()
                          : 'Administrador JUFRA'}
                      </strong>
                    </span>
                    <span style={{ color: '#b8aba0' }}>·</span>
                    <span>
                      {readItem.esNacional || readItem.es_nacional
                        ? 'Todo el Perú (Nacional)'
                        : readItem.destinatarios === 'consejo'
                        ? 'Solo Consejo'
                        : readItem.destinatarios === 'formacion'
                        ? 'Equipo Formación'
                        : readItem.destinatarios === 'promesados'
                        ? 'Promesados'
                        : 'Toda la Fraternidad'}
                    </span>
                    <span style={{ color: '#b8aba0' }}>·</span>
                    <span>{readItem.vistas || 0} vistas</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setReadItem(null)}
                  aria-label="Cerrar"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#f7f3ee',
                    color: '#574a40',
                    fontSize: '1.1rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  ×
                </button>
              </div>

              <div
                style={{
                  marginTop: '16px',
                  fontSize: '0.92rem',
                  color: '#3d3128',
                  lineHeight: 1.65,
                  whiteSpace: 'pre-line',
                }}
              >
                {readItem.contenido}
              </div>

              {(readItem.lugar || (readItem.ubicacion?.lat && readItem.ubicacion?.lng)) && (
                <div
                  style={{
                    marginTop: '18px',
                    padding: '12px 15px',
                    borderRadius: '12px',
                    border: '1px solid #e8dfd6',
                    backgroundColor: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <svg
                      width="18"
                      height="18"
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
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#1c140f' }}>
                        {readItem.lugar || 'Ubicación del encuentro'}
                      </div>
                      {readItem.ubicacion?.lat && readItem.ubicacion?.lng && (
                        <div style={{ fontSize: '0.77rem', color: '#8a7a6e', marginTop: '2px', fontFamily: 'monospace' }}>
                          {Number(readItem.ubicacion.lat).toFixed(4)}, {Number(readItem.ubicacion.lng).toFixed(4)}
                        </div>
                      )}
                    </div>
                  </div>

                  {readItem.ubicacion?.lat && readItem.ubicacion?.lng && (
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${readItem.ubicacion.lat}&mlon=${readItem.ubicacion.lng}#map=16/${readItem.ubicacion.lat}/${readItem.ubicacion.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: '1px solid #e4dbd2',
                        backgroundColor: '#faf7f4',
                        color: '#2c1e16',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        textDecoration: 'none',
                        flexShrink: 0,
                      }}
                    >
                      Abrir mapa ↗
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Pie del modal */}
            <div
              style={{
                padding: '14px 26px',
                backgroundColor: '#fcfaf8',
                borderTop: '1px solid #f0e8e0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: onEditItem ? 'space-between' : 'flex-end',
                gap: '10px',
                flexShrink: 0,
              }}
            >
              {onEditItem && (
                <button
                  type="button"
                  onClick={() => {
                    const target = readItem;
                    setReadItem(null);
                    onEditItem(target);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 15px',
                    borderRadius: '9px',
                    border: '1px solid #e4dbd2',
                    backgroundColor: '#ffffff',
                    color: '#2c1e16',
                    fontSize: '0.84rem',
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
                    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                  </svg>
                  <span>Editar anuncio</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setReadItem(null)}
                style={{
                  backgroundColor: '#c2410c',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '9px',
                  padding: '9px 20px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ItemReadModal;
