import React, { useState, useEffect, useCallback } from 'react';
import {
  RotateCcw,
  Megaphone,
  Upload,
  Eye,
  Save,
} from 'lucide-react';
import Swal from 'sweetalert2';
import api, { getImageUrl } from '../../config/api';

const BASE_OFS_CONFIG = {
  heroTitle: 'Fraternidad OFS Santa Isabel de Hungría',
  heroSubtitle: 'Orden Franciscana Seglar: Viviendo el Evangelio en medio del mundo.',
  mapQuery: 'Convento San Antonio de Padua, Chiclayo, Perú',
  quienesSomos:
    'Caminamos junto a nuestros hermanos mayores de la Orden Franciscana Seglar, quienes nos acompañan y guían en nuestro camino de fe y servicio.',
  footerDireccion: 'Convento San Antonio de Padua, Chiclayo, Perú',
  footerEmail: 'santaisabeldehungriacix@gmail.com',
  footerTelefono: '+51 979 948 528',
  bannerTitle: 'Encuentro Fraterno de la Familia Franciscana',
  bannerDescription:
    'Invitación abierta a nuestros hermanos de la Orden Franciscana Seglar y Juventud Franciscana para compartir la jornada fraterna.',
  bannerImage: '',
  bannerLink: '',
  bannerActive: false,
};

const LABEL_STYLE = {
  display: 'block',
  fontSize: '0.8rem',
  fontWeight: 600,
  color: '#3c2e24',
  marginBottom: '6px',
};

const INPUT_STYLE = {
  width: '100%',
  padding: '10px 13px',
  borderRadius: '10px',
  border: '1px solid #e2d7cc',
  fontSize: '0.86rem',
  color: '#1c140f',
  backgroundColor: '#ffffff',
  outline: 'none',
  boxSizing: 'border-box',
};

function OfsBannerFallbackArt() {
  return (
    <svg viewBox="0 0 180 180" style={{ width: '100%', height: '100%', display: 'block' }}>
      <rect width="180" height="180" fill="#f8f4ee" />
      <circle cx="132" cy="56" r="34" fill="none" stroke="#eadbcb" strokeWidth="1.5" />
      <circle cx="132" cy="56" r="24" fill="#f59e0b" />
      <path d="M0 132 Q62 110 112 135 T180 128 L180 180 L0 180 Z" fill="#efe4d4" />
      <path d="M0 148 Q75 118 140 150 T180 144 L180 180 L0 180 Z" fill="#b91c1c" />
      <rect x="34" y="48" width="28" height="7" rx="1.5" fill="#4a2b17" />
      <rect x="44.5" y="48" width="7" height="32" rx="1.5" fill="#4a2b17" />
    </svg>
  );
}

export default function OfsConfigView() {
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState(BASE_OFS_CONFIG);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);

  const fetchConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/ofs-config');
      if (res.data?.success && res.data.data) {
        const data = res.data.data;
        setConfig((prev) => ({
          ...prev,
          ...data,
          bannerActive: Boolean(data.bannerActive),
        }));
        setPreviewUrl(data.bannerImage || '');
        setPreviewFailed(false);
      }
    } catch (err) {
      console.error('Error al cargar config OFS:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setPreviewFailed(false);
    }
  };

  const handleRestoreBase = async () => {
    const res = await Swal.fire({
      title: '¿Restaurar textos base?',
      text: 'Se cargarán los valores institucionales por defecto en el formulario. Recuerda guardar para aplicarlos.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#c2410c',
      cancelButtonColor: '#6b5e53',
      confirmButtonText: 'Restaurar',
      cancelButtonText: 'Cancelar',
    });

    if (!res.isConfirmed) return;

    setConfig((prev) => ({
      ...BASE_OFS_CONFIG,
      bannerImage: prev.bannerImage || '',
    }));
    setSelectedFile(null);
    setPreviewFailed(false);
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

      if (selectedFile) {
        formData.append('bannerFile', selectedFile);
      }

      const res = await api.put('/ofs-config', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data?.success) {
        setSelectedFile(null);
        await fetchConfig();
        Swal.fire({
          icon: 'success',
          title: '¡Guardado!',
          text: 'Configuración OFS actualizada correctamente.',
          timer: 1700,
          showConfirmButton: false,
        });
      }
    } catch (err) {
      console.error('Error al guardar config OFS:', err);
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar',
        text: err.response?.data?.message || err.message || 'No se pudo actualizar la configuración.',
      });
    } finally {
      setLoading(false);
    }
  };

  const resolvedBannerSrc = previewUrl
    ? previewUrl.startsWith('blob:')
      ? previewUrl
      : getImageUrl(previewUrl)
    : '';
  const showImagePreview = Boolean(resolvedBannerSrc && !previewFailed);

  return (
    <div style={{ padding: '6px 2px 36px 2px', color: '#1c140f' }}>
      <div
        style={{
          maxWidth: '760px',
          margin: '0 auto',
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          border: '1px solid #e8dfd6',
          padding: '26px 28px',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            marginBottom: '22px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                backgroundColor: '#efeafd',
                color: '#4f46e5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '1.15rem',
                flexShrink: 0,
              }}
            >
              T
            </div>
            <div>
              <h1
                style={{
                  margin: '0 0 2px 0',
                  fontSize: '1.42rem',
                  fontWeight: 700,
                  color: '#1c140f',
                  letterSpacing: '-0.02em',
                }}
              >
                Gestión de Página OFS
              </h1>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#7a6c60' }}>
                Control exclusivo de la landing page de la Familia Franciscana.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRestoreBase}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '8px 14px',
              borderRadius: '10px',
              border: '1px solid #e2d7cc',
              backgroundColor: '#ffffff',
              color: '#3c2e24',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={14} /> Restaurar base
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Sección 1: Cabecera (Hero) */}
          <section
            style={{
              marginBottom: '20px',
              padding: '18px 20px',
              backgroundColor: '#fdfaf7',
              borderRadius: '14px',
              border: '1px solid #ece3da',
            }}
          >
            <h2
              style={{
                margin: '0 0 16px 0',
                paddingBottom: '10px',
                borderBottom: '1px solid #efe6dc',
                fontSize: '0.98rem',
                fontWeight: 700,
                color: '#9a5318',
              }}
            >
              Cabecera (Hero)
            </h2>

            <div style={{ marginBottom: '14px' }}>
              <label style={LABEL_STYLE}>Título de Bienvenida:</label>
              <input
                type="text"
                required
                value={config.heroTitle || ''}
                onChange={(e) => setConfig((p) => ({ ...p, heroTitle: e.target.value }))}
                style={INPUT_STYLE}
              />
            </div>

            <div>
              <label style={LABEL_STYLE}>Subtítulo / Lema Espiritual:</label>
              <textarea
                required
                rows={3}
                value={config.heroSubtitle || ''}
                onChange={(e) => setConfig((p) => ({ ...p, heroSubtitle: e.target.value }))}
                style={{ ...INPUT_STYLE, resize: 'vertical', fontFamily: 'inherit' }}
              />
            </div>
          </section>

          {/* Sección 2: Banner de Anuncio Especial */}
          <section
            style={{
              marginBottom: '20px',
              padding: '18px 20px',
              backgroundColor: '#fff5f5',
              borderRadius: '14px',
              border: '1px solid #fecaca',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                margin: '0 0 16px 0',
                paddingBottom: '10px',
                borderBottom: '1px solid #fee2e2',
              }}
            >
              <Megaphone size={16} color="#b91c1c" />
              <h2
                style={{
                  margin: 0,
                  fontSize: '0.98rem',
                  fontWeight: 700,
                  color: '#b91c1c',
                }}
              >
                Banner de Anuncio Especial
              </h2>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                backgroundColor: '#ffffff',
                border: '1px solid #fecaca',
                borderRadius: '10px',
                padding: '10px 14px',
                marginBottom: '16px',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={Boolean(config.bannerActive)}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, bannerActive: e.target.checked }))
                }
                style={{ width: '16px', height: '16px', accentColor: '#b91c1c' }}
              />
              <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#b91c1c' }}>
                Activar este banner en la web
              </span>
            </label>

            <div style={{ marginBottom: '14px' }}>
              <label style={LABEL_STYLE}>Título del Banner:</label>
              <input
                type="text"
                value={config.bannerTitle || ''}
                onChange={(e) => setConfig((p) => ({ ...p, bannerTitle: e.target.value }))}
                style={INPUT_STYLE}
              />
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={LABEL_STYLE}>Descripción del Banner:</label>
              <textarea
                rows={3}
                value={config.bannerDescription || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, bannerDescription: e.target.value }))
                }
                style={{ ...INPUT_STYLE, resize: 'vertical', fontFamily: 'inherit' }}
              />
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={LABEL_STYLE}>Imagen del Banner:</label>

              {/* Vista previa del banner */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid #fecaca',
                  backgroundColor: '#ffffff',
                  marginBottom: '12px',
                }}
              >
                <div
                  style={{
                    width: '104px',
                    height: '104px',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    border: '1px solid #e8dfd6',
                    flexShrink: 0,
                    backgroundColor: '#f8f4ee',
                  }}
                >
                  {showImagePreview ? (
                    <img
                      src={resolvedBannerSrc}
                      alt="Vista previa banner OFS"
                      onError={() => setPreviewFailed(true)}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  ) : (
                    <OfsBannerFallbackArt />
                  )}
                </div>

                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '0.67rem',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      color: '#b91c1c',
                      textTransform: 'uppercase',
                      marginBottom: '4px',
                    }}
                  >
                    VISTA PREVIA DEL BANNER
                  </div>
                  <div
                    style={{
                      fontSize: '0.9rem',
                      fontWeight: 700,
                      color: '#1c140f',
                      marginBottom: '4px',
                    }}
                  >
                    {config.bannerTitle || 'Sin título asignado'}
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.79rem',
                      color: '#6b5e53',
                      lineHeight: 1.4,
                    }}
                  >
                    {config.bannerDescription || 'Agrega una descripción breve para el anuncio.'}
                  </p>
                </div>
              </div>

              {/* File Upload dashed box */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: '1px dashed #f87171',
                  backgroundColor: '#ffffff',
                  marginBottom: '8px',
                }}
              >
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    backgroundColor: '#f3ece4',
                    border: '1px solid #e2d7cc',
                    color: '#3c2e24',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Upload size={13} /> Seleccionar archivo
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                  />
                </label>
                <span
                  style={{
                    fontSize: '0.8rem',
                    color: '#8a7a6e',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {selectedFile ? selectedFile.name : 'Sin archivos seleccionados'}
                </span>
              </div>

              <small style={{ display: 'block', fontSize: '0.74rem', color: '#8a7a6e', marginBottom: '8px' }}>
                Puedes subir una foto desde tu PC o pegar una URL abajo.
              </small>

              <input
                type="text"
                value={config.bannerImage || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setConfig((p) => ({ ...p, bannerImage: val }));
                  if (!selectedFile) {
                    setPreviewUrl(val);
                    setPreviewFailed(false);
                  }
                }}
                placeholder="https://..."
                style={INPUT_STYLE}
              />
            </div>

            <div>
              <label style={LABEL_STYLE}>Enlace del Banner (Opcional):</label>
              <input
                type="text"
                value={config.bannerLink || ''}
                onChange={(e) => setConfig((p) => ({ ...p, bannerLink: e.target.value }))}
                placeholder="https://..."
                style={INPUT_STYLE}
              />
              <small style={{ display: 'block', marginTop: '5px', fontSize: '0.74rem', color: '#8a7a6e' }}>
                Si pones un link, la gente podrá hacer clic en el banner para ir a esa página.
              </small>
            </div>
          </section>

          {/* Sección 3: Identidad */}
          <section
            style={{
              marginBottom: '20px',
              padding: '18px 20px',
              backgroundColor: '#fdfaf7',
              borderRadius: '14px',
              border: '1px solid #ece3da',
            }}
          >
            <h2
              style={{
                margin: '0 0 16px 0',
                paddingBottom: '10px',
                borderBottom: '1px solid #efe6dc',
                fontSize: '0.98rem',
                fontWeight: 700,
                color: '#9a5318',
              }}
            >
              Identidad (¿Quiénes somos?)
            </h2>

            <div>
              <label style={LABEL_STYLE}>Descripción de Identidad:</label>
              <textarea
                required
                rows={3}
                value={config.quienesSomos || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, quienesSomos: e.target.value }))
                }
                style={{ ...INPUT_STYLE, resize: 'vertical', fontFamily: 'inherit' }}
              />
            </div>
          </section>

          {/* Sección 4: Información de Contacto */}
          <section
            style={{
              marginBottom: '24px',
              padding: '18px 20px',
              backgroundColor: '#f5f1ec',
              borderRadius: '14px',
              border: '1px solid #e6ddd4',
            }}
          >
            <h2
              style={{
                margin: '0 0 16px 0',
                paddingBottom: '10px',
                borderBottom: '1px solid #e6ddd4',
                fontSize: '0.98rem',
                fontWeight: 700,
                color: '#1c140f',
              }}
            >
              Información de Contacto
            </h2>

            <div style={{ marginBottom: '14px' }}>
              <label style={LABEL_STYLE}>Dirección física:</label>
              <input
                type="text"
                value={config.footerDireccion || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, footerDireccion: e.target.value }))
                }
                style={INPUT_STYLE}
              />
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={LABEL_STYLE}>Email:</label>
              <input
                type="email"
                value={config.footerEmail || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, footerEmail: e.target.value }))
                }
                style={INPUT_STYLE}
              />
            </div>

            <div>
              <label style={LABEL_STYLE}>WhatsApp:</label>
              <input
                type="text"
                value={config.footerTelefono || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, footerTelefono: e.target.value }))
                }
                style={INPUT_STYLE}
              />
            </div>
          </section>

          {/* Footer Buttons */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              onClick={() => window.open('/familia', '_blank')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '10px 16px',
                borderRadius: '10px',
                border: '1px solid #e2d7cc',
                backgroundColor: '#ffffff',
                color: '#3c2e24',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Eye size={15} color="#6b5e53" /> Ver Página
            </button>

            <button
              type="submit"
              disabled={loading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '10px 20px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#c2410c',
                color: '#ffffff',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.75 : 1,
                boxShadow: '0 2px 8px rgba(194, 65, 12, 0.24)',
              }}
            >
              <Save size={15} />
              {loading ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
