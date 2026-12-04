import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import { Pencil, Trash2, X } from 'lucide-react';
import api, { getImageUrl } from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import GaleriaCoverArt from '../GaleriaCoverArt';

const COVER_CYCLE = ['espiritualidad', 'eventos', 'apostolado', 'retiro', 'general', 'recuerdos'];

function isVideoUrl(url) {
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(url || ''));
}

const GaleriaWebCardMedia = ({ item, index }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const rawUrl = item.archivo_url || item.archivoUrl || '';
  const hasUrl = Boolean(String(rawUrl).trim()) && !imgFailed;
  const fallbackVariant = COVER_CYCLE[index % COVER_CYCLE.length];

  if (!hasUrl) {
    return <GaleriaCoverArt categoria={fallbackVariant} height="185px" />;
  }

  const resolvedUrl = rawUrl.startsWith('/') ? rawUrl : getImageUrl(rawUrl);

  if (isVideoUrl(resolvedUrl)) {
    return (
      <video
        src={resolvedUrl}
        muted
        style={{ width: '100%', height: '185px', objectFit: 'cover', display: 'block', backgroundColor: '#120b08' }}
      />
    );
  }

  return (
    <img
      src={resolvedUrl}
      alt={item.titulo}
      onError={() => setImgFailed(true)}
      style={{ width: '100%', height: '185px', objectFit: 'cover', display: 'block' }}
    />
  );
};

const GaleriaWebAdminView = () => {
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);

  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    categoria: 'todas',
    archivoUrl: '',
    imagen_file: null,
  });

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

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/galeria-web');
      if (data?.success) {
        setItems(data.galeria || []);
      }
    } catch (error) {
      console.error('Error fetching galeria web:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleOpenModal = (item = null) => {
    if (item) {
      setIsEditing(true);
      setCurrentId(item.id);
      setFormData({
        titulo: item.titulo || '',
        descripcion: item.descripcion || '',
        categoria: item.categoria || 'todas',
        archivoUrl: item.archivo_url || item.archivoUrl || '',
        imagen_file: null,
      });
    } else {
      setIsEditing(false);
      setCurrentId(null);
      setFormData({
        titulo: '',
        descripcion: '',
        categoria: 'todas',
        archivoUrl: '',
        imagen_file: null,
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.titulo.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Falta título',
        text: 'Ingresa el título del elemento.',
        confirmButtonColor: '#c2410c',
      });
      return;
    }

    setSaving(true);
    try {
      const data = new FormData();
      data.append('titulo', formData.titulo.trim());
      data.append('descripcion', formData.descripcion || '');
      data.append('categoria', formData.categoria || 'todas');
      data.append('archivoUrl', formData.archivoUrl || '');
      if (formData.imagen_file) {
        data.append('imagen_file', formData.imagen_file);
      }

      if (isEditing) {
        await api.put(`/galeria-web/${currentId}`, data, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/galeria-web', data, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      setIsModalOpen(false);
      await fetchItems();
      Swal.fire({
        icon: 'success',
        title: isEditing ? 'Elemento actualizado' : 'Elemento publicado',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error('Error saving item:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar',
        text: error.response?.data?.message || 'Por favor, revisa los datos e intenta nuevamente.',
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const result = await Swal.fire({
      title: '¿Eliminar elemento?',
      text: `Se quitará "${item.titulo}" de la galería pública.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: '#6b5e54',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (!result.isConfirmed) return;
    try {
      await api.delete(`/galeria-web/${item.id}`);
      await fetchItems();
      Swal.fire({
        icon: 'success',
        title: 'Elemento eliminado',
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al eliminar',
        text: error.response?.data?.message || error.message,
        confirmButtonColor: '#c2410c',
      });
    }
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '1280px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '18px',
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
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: '1.55rem',
              fontWeight: 800,
              color: '#1c140f',
              letterSpacing: '-0.02em',
            }}
          >
            Administración de Galería Web
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#6b5e54' }}>
            Elementos fotográficos y testimonios publicados en la galería del portal público · {headerFratTitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenModal(null)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '10px 18px',
            borderRadius: '10px',
            border: 'none',
            backgroundColor: '#c2410c',
            color: '#ffffff',
            fontSize: '0.84rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <span>+</span>
          <span>Nuevo Elemento</span>
        </button>
      </div>

      {/* ── GRID DE ELEMENTOS ── */}
      {loading ? (
        <div style={{ padding: '48px', textAlign: 'center', color: '#6b5e54' }}>
          Cargando galería web...
        </div>
      ) : items.length === 0 ? (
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
            No hay elementos en la galería web aún
          </p>
          <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#6b5e54' }}>
            Presiona &ldquo;+ Nuevo Elemento&rdquo; para publicar recuerdos en el portal público.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(305px, 1fr))',
            gap: '18px',
            paddingBottom: '1rem',
          }}
        >
          {items.map((item, idx) => (
            <article
              key={item.id}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e8dfd6',
                borderRadius: '14px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                transition: 'transform 0.16s ease, box-shadow 0.16s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 10px 24px rgba(44, 30, 22, 0.06)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div>
                <div style={{ height: '185px', backgroundColor: '#faf6f0', overflow: 'hidden' }}>
                  <GaleriaWebCardMedia item={item} index={idx} />
                </div>

                <div style={{ padding: '16px 18px 14px' }}>
                  <h3
                    style={{
                      margin: '0 0 8px',
                      fontSize: '0.96rem',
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
                        margin: '0 0 12px',
                        fontSize: '0.8rem',
                        color: '#6b5e54',
                        lineHeight: 1.5,
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {item.descripcion}
                    </p>
                  )}

                  <span
                    style={{
                      display: 'inline-block',
                      padding: '3px 10px',
                      borderRadius: '7px',
                      backgroundColor: '#f6f2ed',
                      border: '1px solid #e4dbd2',
                      color: '#5a4d43',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                    }}
                  >
                    {item.categoria || 'todas'}
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '10px',
                  padding: '0 18px 16px',
                }}
              >
                <button
                  type="button"
                  onClick={() => handleOpenModal(item)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '9px 12px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: '#d97706',
                    color: '#ffffff',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Pencil size={14} />
                  <span>Editar</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '9px 12px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: '#b91c1c',
                    color: '#ffffff',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Trash2 size={14} />
                  <span>Eliminar</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* ── MODAL CREAR / EDITAR ── */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1250,
            backgroundColor: 'rgba(28, 20, 15, 0.48)',
            backdropFilter: 'blur(2px)',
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
              maxWidth: '510px',
              maxHeight: '92vh',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e8dfd6',
              boxShadow: '0 24px 55px rgba(28, 20, 15, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 22px',
                borderBottom: '1px solid #f0e8e0',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700, color: '#1c140f' }}>
                {isEditing ? 'Editar Elemento' : 'Nuevo Elemento'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#6b5e54',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'inline-flex',
                }}
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}
            >
              <div
                style={{
                  padding: '18px 22px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div>
                  <label style={labelStyle}>Título</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. PRIMER DÍA DE TRIDUO"
                    value={formData.titulo}
                    onChange={(e) => setFormData((p) => ({ ...p, titulo: e.target.value }))}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Descripción</label>
                  <textarea
                    rows={3}
                    placeholder="Describe la actividad, lugar o familia visitada..."
                    value={formData.descripcion}
                    onChange={(e) => setFormData((p) => ({ ...p, descripcion: e.target.value }))}
                    style={{ ...inputStyle, minHeight: '86px', resize: 'vertical' }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Categoría</label>
                  <select
                    value={formData.categoria}
                    onChange={(e) => setFormData((p) => ({ ...p, categoria: e.target.value }))}
                    style={inputStyle}
                  >
                    <option value="todas">Todas</option>
                    <option value="encuentros">Encuentros</option>
                    <option value="apostolado">Apostolado</option>
                    <option value="fraternidad">Fraternidad</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Subir Imagen/Video (Opcional, reemplaza URL)</label>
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
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: '1px solid #e4dbd2',
                        backgroundColor: '#f6f2ed',
                        color: '#2c1e16',
                        fontSize: '0.79rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Seleccionar archivo
                      <input
                        type="file"
                        accept="image/*,video/*"
                        hidden
                        onChange={(e) => {
                          const f = e.target.files?.[0] || null;
                          setFormData((p) => ({ ...p, imagen_file: f }));
                        }}
                      />
                    </label>
                    <span style={{ fontSize: '0.79rem', color: '#6b5e54' }}>
                      {formData.imagen_file?.name || 'Sin archivos seleccionados'}
                    </span>
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>URL de la Imagen/Archivo</label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={formData.archivoUrl}
                    onChange={(e) => setFormData((p) => ({ ...p, archivoUrl: e.target.value }))}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '10px',
                  padding: '14px 22px',
                  borderTop: '1px solid #f0e8e0',
                  backgroundColor: '#ffffff',
                }}
              >
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    padding: '10px 16px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#8c3b14',
                    color: '#ffffff',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '10px 16px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#efeae3',
                    color: '#3f342c',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const labelStyle = {
  display: 'block',
  fontSize: '0.8rem',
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

export default GaleriaWebAdminView;
