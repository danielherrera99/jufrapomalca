import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import {
  ExternalLink,
  Globe,
  RotateCcw,
  Save,
  Smartphone,
  Upload,
} from 'lucide-react';
import api, { getImageUrl } from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import HeroSlidesManager from '../HeroSlidesManager';

const WebConfigView = () => {
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const headerFratTitle = useMemo(() => {
    if (selectedFraternidadId === 'all-peru' || selectedFraternidadId === 'all') {
      return 'JUFRA Perú';
    }
    if (activeFraternidad?.nombre) return activeFraternidad.nombre;
    const found = (fraternidades || []).find(
      (f) => f.id === (selectedFraternidadId || storedUser?.fraternidadId)
    );
    return found?.nombre || (selectedFraternidadId === POMALCA_ID ? 'JUFRA Pomalca' : 'JUFRA');
  }, [selectedFraternidadId, activeFraternidad, fraternidades, storedUser]);

  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState({
    heroTitle: '',
    heroSubtitle: '',
    mision: '',
    vision: '',
    valores: '',
    fraseInspiradora: '',
    autorFrase: '',
    emailContacto: '',
    telefonoContacto: '',
    mapQuery: '',
    familiaTitulo: '',
    familiaDescripcion: '',
    ofsHeroTitle: '',
    ofsHeroSubtitle: '',
    ofsMapQuery: '',
    facebookUrl: '',
    instagramUrl: '',
    whatsappUrl: '',
    tiktokUrl: '',
    youtubeUrl: '',
    promoActiva: false,
    promoTitulo: '',
    promoDescripcion: '',
    promoImagenUrl: '',
    promoBotonTexto: '',
    promoBotonLink: '',
    appApkUrl: '',
    appVersion: 'v1.0.0',
    heroEstilo: 'carrusel',
  });
  const [selectedPromoFile, setSelectedPromoFile] = useState(null);
  const [promoPreviewUrl, setPromoPreviewUrl] = useState('');

  const convertToDirectDownloadLink = (url) => {
    if (!url) return '';
    const trimmed = url.trim();
    const driveMatch =
      trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/id=([a-zA-Z0-9_-]+)/);
    if (driveMatch && driveMatch[1]) {
      return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}&confirm=t`;
    }
    if (trimmed.includes('dropbox.com') && trimmed.includes('dl=0')) {
      return trimmed.replace('dl=0', 'dl=1');
    }
    return trimmed;
  };

  const handleApkUrlChange = (e) => {
    const converted = convertToDirectDownloadLink(e.target.value);
    setConfig((prev) => ({ ...prev, appApkUrl: converted }));
  };

  const fetchConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/web-config');
      if (res.data?.success) {
        const data = res.data.data || {};
        setConfig((prev) => ({
          ...prev,
          ...data,
          promoActiva: Boolean(data.promoActiva),
        }));
        if (data.promoImagenUrl) {
          setPromoPreviewUrl(data.promoImagenUrl);
        }
      }
    } catch (err) {
      console.error('Error al cargar config web:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const handleRestoreBase = async () => {
    const confirm = await Swal.fire({
      title: '¿Recargar últimos datos guardados?',
      text: 'Se descartarán cambios no guardados en el formulario.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#c2410c',
      cancelButtonColor: '#6b5e54',
      confirmButtonText: 'Recargar',
      cancelButtonText: 'Cancelar',
    });
    if (!confirm.isConfirmed) return;
    setSelectedPromoFile(null);
    await fetchConfig();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedPromoFile(file);
      setPromoPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      Object.keys(config).forEach((key) => {
        if (config[key] !== undefined && config[key] !== null) {
          formData.append(key, config[key]);
        }
      });

      if (selectedPromoFile) {
        formData.append('promoFile', selectedPromoFile);
      }

      const res = await api.put('/web-config', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.success) {
        setSelectedPromoFile(null);
        await fetchConfig();
        Swal.fire({
          icon: 'success',
          title: 'Configuración guardada',
          text: 'Los cambios ya son visibles en la web pública.',
          timer: 1800,
          showConfirmButton: false,
        });
      }
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setLoading(false);
    }
  };

  const resolvedPromoImg = promoPreviewUrl
    ? promoPreviewUrl.startsWith('blob:') || promoPreviewUrl.startsWith('/')
      ? promoPreviewUrl
      : getImageUrl(promoPreviewUrl)
    : '';

  return (
    <div style={{ width: '100%', maxWidth: '960px', margin: '0 auto' }}>
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e8dfd6',
          borderRadius: '18px',
          padding: '28px 30px',
          display: 'flex',
          flexDirection: 'column',
          gap: '22px',
        }}
      >
        {/* ── CABECERA ── */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '999px',
                backgroundColor: '#eff6ff',
                color: '#0369a1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: '2px',
              }}
            >
              <Globe size={19} />
            </div>
            <div>
              <h1
                style={{
                  margin: 0,
                  fontSize: '1.5rem',
                  fontWeight: 800,
                  color: '#1c140f',
                  letterSpacing: '-0.02em',
                }}
              >
                Control de Contenido Web
              </h1>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#6b5e54' }}>
                Desde aquí puedes cambiar el diseño de la portada, los slides del carrusel y los textos públicos de {headerFratTitle}.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRestoreBase}
            disabled={loading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '8px 14px',
              borderRadius: '10px',
              border: '1px solid #e4dbd2',
              backgroundColor: '#ffffff',
              color: '#3f342c',
              fontSize: '0.79rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={14} />
            <span>Restaurar base</span>
          </button>
        </div>

        {/* ── GESTOR DE SLIDES DEL CARRUSEL PRINCIPAL ── */}
        <HeroSlidesManager />

        {/* ── FORMULARIO DE CONFIGURACIÓN GENERAL ── */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          {/* Estilo de Portada Principal */}
          <section>
            <h3 style={sectionHeadingStyle}>Estilo de Portada Principal</h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '12px',
              }}
            >
              {[
                {
                  id: 'carrusel',
                  title: 'Carrusel Pantalla Completa',
                  desc: 'Imágenes a alto completo con menú transparente arriba (Nuevo).',
                },
                {
                  id: 'editorial',
                  title: 'Editorial Clásico',
                  desc: 'Cabecera crema de 2 columnas con tarjeta franciscana.',
                },
              ].map((opt) => {
                const selected = (config.heroEstilo || 'carrusel') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setConfig((p) => ({ ...p, heroEstilo: opt.id }))}
                    style={{
                      textAlign: 'left',
                      padding: '14px 16px',
                      borderRadius: '12px',
                      border: selected ? '1.5px solid #c2410c' : '1px solid #e4dbd2',
                      backgroundColor: selected ? '#fffaf6' : '#ffffff',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontWeight: 700,
                        fontSize: '0.9rem',
                        color: '#1c140f',
                      }}
                    >
                      <span
                        style={{
                          width: '14px',
                          height: '14px',
                          borderRadius: '999px',
                          border: selected ? '4px solid #c2410c' : '1.5px solid #9a8d82',
                          boxSizing: 'border-box',
                          flexShrink: 0,
                        }}
                      />
                      <span>{opt.title}</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#6b5e54', marginTop: '5px', paddingLeft: '22px' }}>
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Cabecera Principal */}
          <section style={sectionStackStyle}>
            <h3 style={sectionHeadingStyle}>Cabecera Principal (Hero)</h3>
            <div>
              <label style={labelStyle}>Título de Bienvenida:</label>
              <input
                type="text"
                style={inputStyle}
                value={config.heroTitle || ''}
                onChange={(e) => setConfig((p) => ({ ...p, heroTitle: e.target.value }))}
                placeholder="Ej: Juventud Franciscana - Pomalca"
              />
            </div>
            <div>
              <label style={labelStyle}>Subtítulo / Lema:</label>
              <textarea
                rows={2}
                style={{ ...inputStyle, minHeight: '72px', resize: 'vertical' }}
                value={config.heroSubtitle || ''}
                onChange={(e) => setConfig((p) => ({ ...p, heroSubtitle: e.target.value }))}
              />
            </div>
          </section>

          {/* Misión, Visión y Valores */}
          <section style={sectionStackStyle}>
            <h3 style={sectionHeadingStyle}>Misión, Visión y Valores</h3>
            <div>
              <label style={labelStyle}>Misión (Espiritualidad):</label>
              <textarea
                rows={3}
                style={{ ...inputStyle, minHeight: '84px', resize: 'vertical' }}
                value={config.mision || ''}
                onChange={(e) => setConfig((p) => ({ ...p, mision: e.target.value }))}
              />
            </div>
            <div>
              <label style={labelStyle}>Visión (Formación):</label>
              <textarea
                rows={3}
                style={{ ...inputStyle, minHeight: '84px', resize: 'vertical' }}
                value={config.vision || ''}
                onChange={(e) => setConfig((p) => ({ ...p, vision: e.target.value }))}
              />
            </div>
            <div>
              <label style={labelStyle}>Valores (Fraternidad):</label>
              <textarea
                rows={3}
                style={{ ...inputStyle, minHeight: '84px', resize: 'vertical' }}
                value={config.valores || ''}
                onChange={(e) => setConfig((p) => ({ ...p, valores: e.target.value }))}
              />
            </div>
          </section>

          {/* Familia Franciscana */}
          <section style={sectionStackStyle}>
            <h3 style={sectionHeadingStyle}>Familia Franciscana (Sección en Inicio)</h3>
            <div>
              <label style={labelStyle}>Título (Sección JUFRA):</label>
              <input
                type="text"
                style={inputStyle}
                value={config.familiaTitulo || ''}
                onChange={(e) => setConfig((p) => ({ ...p, familiaTitulo: e.target.value }))}
                placeholder="Ej: Las Tres Ramas de la Familia Franciscana"
              />
            </div>
            <div>
              <label style={labelStyle}>Descripción corta:</label>
              <textarea
                rows={3}
                style={{ ...inputStyle, minHeight: '78px', resize: 'vertical' }}
                value={config.familiaDescripcion || ''}
                onChange={(e) => setConfig((p) => ({ ...p, familiaDescripcion: e.target.value }))}
                placeholder="Describe la relación con la OFS..."
              />
            </div>
          </section>

          {/* Cita Inspiradora */}
          <section style={sectionStackStyle}>
            <h3 style={sectionHeadingStyle}>Cita Inspiradora</h3>
            <div>
              <label style={labelStyle}>Frase destacada:</label>
              <textarea
                rows={2}
                style={{ ...inputStyle, minHeight: '66px', resize: 'vertical' }}
                value={config.fraseInspiradora || ''}
                onChange={(e) => setConfig((p) => ({ ...p, fraseInspiradora: e.target.value }))}
              />
            </div>
            <div>
              <label style={labelStyle}>Autor de la frase:</label>
              <input
                type="text"
                style={inputStyle}
                value={config.autorFrase || ''}
                onChange={(e) => setConfig((p) => ({ ...p, autorFrase: e.target.value }))}
              />
            </div>
          </section>

          {/* Información de Contacto */}
          <section style={sectionStackStyle}>
            <h3 style={sectionHeadingStyle}>Información de Contacto</h3>
            <div style={twoColGridStyle}>
              <div>
                <label style={labelStyle}>Email:</label>
                <input
                  type="email"
                  style={inputStyle}
                  value={config.emailContacto || ''}
                  onChange={(e) => setConfig((p) => ({ ...p, emailContacto: e.target.value }))}
                />
              </div>
              <div>
                <label style={labelStyle}>WhatsApp:</label>
                <input
                  type="text"
                  style={inputStyle}
                  value={config.telefonoContacto || ''}
                  onChange={(e) => setConfig((p) => ({ ...p, telefonoContacto: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label style={labelStyle}>Ubicación exacta en Mapa (Pin):</label>
              <input
                type="text"
                style={inputStyle}
                value={config.mapQuery || ''}
                onChange={(e) => setConfig((p) => ({ ...p, mapQuery: e.target.value }))}
                placeholder="Ej: Parroquia María del Perpetuo Socorro, Pomalca, Chiclayo"
              />
              <span style={{ display: 'block', marginTop: '5px', fontSize: '0.74rem', color: '#78716c' }}>
                Tip: Escribe el nombre del lugar o coordenadas para mover el pin.
              </span>
            </div>
          </section>

          {/* Banner Promocional (Popup Flotante) */}
          <section style={sectionStackStyle}>
            <h3 style={sectionHeadingStyle}>Banner Promocional (Popup Flotante)</h3>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#6b5e54' }}>
              Configura el anuncio que aparece al entrar a la página (solo se muestra 1 vez por sesión).
            </p>

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '9px',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '0.86rem',
                color: '#1c140f',
              }}
            >
              <input
                type="checkbox"
                checked={Boolean(config.promoActiva)}
                onChange={(e) => setConfig((p) => ({ ...p, promoActiva: e.target.checked }))}
                style={{ width: '16px', height: '16px', accentColor: '#c2410c' }}
              />
              <span>Activar Banner Promocional</span>
            </label>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '18px',
                alignItems: 'start',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Título del Anuncio:</label>
                  <input
                    type="text"
                    style={inputStyle}
                    value={config.promoTitulo || ''}
                    onChange={(e) => setConfig((p) => ({ ...p, promoTitulo: e.target.value }))}
                    placeholder="Ej: ¡ACCEDE A TU CERTIFICADO!"
                  />
                </div>

                <div>
                  <label style={labelStyle}>Descripción corta:</label>
                  <textarea
                    rows={3}
                    style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }}
                    value={config.promoDescripcion || ''}
                    onChange={(e) => setConfig((p) => ({ ...p, promoDescripcion: e.target.value }))}
                    placeholder="Describe la actividad..."
                  />
                </div>

                <div style={twoColGridStyle}>
                  <div>
                    <label style={labelStyle}>Texto del Botón:</label>
                    <input
                      type="text"
                      style={inputStyle}
                      value={config.promoBotonTexto || ''}
                      onChange={(e) => setConfig((p) => ({ ...p, promoBotonTexto: e.target.value }))}
                      placeholder="Ej: ¡Inscríbete!"
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Enlace del Botón:</label>
                    <input
                      type="text"
                      style={inputStyle}
                      value={config.promoBotonLink || ''}
                      onChange={(e) => setConfig((p) => ({ ...p, promoBotonLink: e.target.value }))}
                      placeholder="Ej: /campana"
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>
                  Imagen del Flyer (Recomendado: Cuadrada o Vertical):
                </label>

                <div
                  style={{
                    borderRadius: '14px',
                    border: '1px solid #ece3da',
                    backgroundColor: '#faf7f4',
                    padding: '14px',
                    display: 'flex',
                    justifyContent: 'center',
                  }}
                >
                  {resolvedPromoImg ? (
                    <img
                      src={resolvedPromoImg}
                      alt="Flyer promocional"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      style={{
                        maxWidth: '100%',
                        maxHeight: '210px',
                        borderRadius: '12px',
                        objectFit: 'contain',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '180px',
                        borderRadius: '14px',
                        backgroundColor: '#f3ede4',
                        border: '1px solid #e4dbd2',
                        overflow: 'hidden',
                        textAlign: 'center',
                        paddingBottom: '12px',
                      }}
                    >
                      <svg viewBox="0 0 200 85" style={{ width: '100%', display: 'block', backgroundColor: '#f8f4ee' }}>
                        <circle cx="155" cy="30" r="22" fill="#f59e0b" />
                        <path d="M0 70 Q70 50 140 72 T200 66 L200 85 L0 85 Z" fill="#d97706" fillOpacity="0.85" />
                        <rect x="42" y="20" width="28" height="6" rx="1.5" fill="#4a2b17" />
                        <rect x="53" y="20" width="6" height="32" rx="1.5" fill="#4a2b17" />
                      </svg>
                      <div style={{ padding: '8px 10px 0' }}>
                        <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#9a3412', letterSpacing: '0.05em' }}>
                          SAN FRANCISCO DE ASÍS
                        </div>
                        <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#1c140f', marginTop: '3px' }}>
                          {config.promoTitulo || '¡NOVEDADES JUFRA!'}
                        </div>
                        <div style={{ fontSize: '0.66rem', color: '#6b5e54', marginTop: '3px' }}>
                          {config.promoDescripcion || 'Vista previa del anuncio.'}
                        </div>
                        <div
                          style={{
                            marginTop: '8px',
                            padding: '5px 10px',
                            borderRadius: '7px',
                            backgroundColor: '#c2410c',
                            color: '#ffffff',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                          }}
                        >
                          {config.promoBotonTexto || 'Ver más'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 12px',
                    borderRadius: '10px',
                    border: '1px solid #e4dbd2',
                    backgroundColor: '#ffffff',
                  }}
                >
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #e4dbd2',
                      backgroundColor: '#f6f2ed',
                      color: '#2c1e16',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Upload size={13} />
                    <span>Seleccionar archivo</span>
                    <input type="file" accept="image/*" hidden onChange={handleFileChange} />
                  </label>
                  <span style={{ fontSize: '0.77rem', color: '#6b5e54' }}>
                    {selectedPromoFile?.name || 'Sin archivos seleccionados'}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Redes Sociales */}
          <section style={sectionStackStyle}>
            <h3 style={sectionHeadingStyle}>Redes Sociales de la JUFRA</h3>
            <div style={twoColGridStyle}>
              <div>
                <label style={labelStyle}>Enlace de Facebook:</label>
                <input
                  type="url"
                  style={inputStyle}
                  value={config.facebookUrl || ''}
                  onChange={(e) => setConfig((p) => ({ ...p, facebookUrl: e.target.value }))}
                  placeholder="Ej: https://facebook.com/jufra.pomalca"
                />
              </div>
              <div>
                <label style={labelStyle}>Enlace de Instagram:</label>
                <input
                  type="url"
                  style={inputStyle}
                  value={config.instagramUrl || ''}
                  onChange={(e) => setConfig((p) => ({ ...p, instagramUrl: e.target.value }))}
                  placeholder="Ej: https://instagram.com/jufra_pomalca"
                />
              </div>
              <div>
                <label style={labelStyle}>Enlace de WhatsApp (wa.me o chat):</label>
                <input
                  type="url"
                  style={inputStyle}
                  value={config.whatsappUrl || ''}
                  onChange={(e) => setConfig((p) => ({ ...p, whatsappUrl: e.target.value }))}
                  placeholder="Ej: https://wa.me/51..."
                />
              </div>
              <div>
                <label style={labelStyle}>Enlace de TikTok:</label>
                <input
                  type="url"
                  style={inputStyle}
                  value={config.tiktokUrl || ''}
                  onChange={(e) => setConfig((p) => ({ ...p, tiktokUrl: e.target.value }))}
                  placeholder="Ej: https://tiktok.com/@jufra.pomalca"
                />
              </div>
              <div>
                <label style={labelStyle}>Enlace de YouTube:</label>
                <input
                  type="url"
                  style={inputStyle}
                  value={config.youtubeUrl || ''}
                  onChange={(e) => setConfig((p) => ({ ...p, youtubeUrl: e.target.value }))}
                  placeholder="Ej: https://youtube.com/@jufrapomalca"
                />
              </div>
            </div>
          </section>

          {/* Aplicación Móvil (APK Android) */}
          <section style={sectionStackStyle}>
            <h3 style={{ ...sectionHeadingStyle, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Smartphone size={17} color="#c2410c" />
              <span>Aplicación Móvil (APK Android)</span>
            </h3>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#6b5e54', lineHeight: 1.5 }}>
              Configura el enlace de descarga oficial de la app móvil para que los jóvenes puedan instalarla en sus celulares desde la Landing Page.
            </p>

            <div>
              <label style={labelStyle}>Enlace de Descarga Directa del APK:</label>
              <input
                type="url"
                style={inputStyle}
                value={config.appApkUrl || ''}
                onChange={handleApkUrlChange}
                placeholder="Ej: https://drive.google.com/file/d/... o enlace directo al archivo .apk"
              />
              <div
                style={{
                  marginTop: '10px',
                  fontSize: '0.78rem',
                  color: '#5a4d43',
                  backgroundColor: '#faf7f4',
                  border: '1px solid #ece3da',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  lineHeight: 1.5,
                }}
              >
                <strong>Consejo Google Drive:</strong> Puedes copiar el enlace de compartir de Drive (ej.{' '}
                <code>https://drive.google.com/file/d/.../view</code>) y pegarlo aquí; el sistema lo detectará y convertirá automáticamente en enlace de descarga directa para que el celular lo baje como{' '}
                <strong>Jufra-Pomalca.apk</strong>.
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '16px' }}>
              <div style={{ flex: '0 1 360px', width: '100%' }}>
                <label style={labelStyle}>Versión de la App (Opcional):</label>
                <input
                  type="text"
                  style={inputStyle}
                  value={config.appVersion || ''}
                  onChange={(e) => setConfig((p) => ({ ...p, appVersion: e.target.value }))}
                  placeholder="Ej: v3.0.0"
                />
              </div>

              {config.appApkUrl && (
                <a
                  href={config.appApkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '10px 14px',
                    color: '#5b21b6',
                    fontSize: '0.83rem',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  <ExternalLink size={15} />
                  <span>Probar Descarga</span>
                </a>
              )}
            </div>
          </section>

          {/* ── PIE DE GUARDADO ── */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              paddingTop: '18px',
              borderTop: '1px solid #efe7de',
            }}
          >
            <span style={{ fontSize: '0.78rem', color: '#78716c' }}>
              Los cambios se aplican a la vista pública de {headerFratTitle}.
            </span>

            <button
              type="submit"
              disabled={loading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '11px 22px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#9a3412',
                color: '#ffffff',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
              }}
            >
              <Save size={15} />
              <span>{loading ? 'Guardando...' : 'Guardar Cambios Públicos'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const sectionHeadingStyle = {
  margin: '0 0 14px',
  paddingBottom: '8px',
  borderBottom: '1px solid #efe7de',
  fontSize: '1.02rem',
  fontWeight: 700,
  color: '#9a3412',
};

const sectionStackStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '14px',
};

const twoColGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
  gap: '12px',
};

const labelStyle = {
  display: 'block',
  fontSize: '0.78rem',
  fontWeight: 600,
  color: '#4a3d33',
  marginBottom: '6px',
};

const inputStyle = {
  width: '100%',
  padding: '10px 13px',
  borderRadius: '10px',
  border: '1px solid #e4dbd2',
  backgroundColor: '#ffffff',
  color: '#1c140f',
  fontSize: '0.85rem',
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};

export default WebConfigView;
