import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { UserPlus, X, CheckCircle2 } from 'lucide-react';
import Swal from 'sweetalert2';
import api, { getImageUrl } from '../../config/api';
import { useFraternidad } from '../../context/FraternidadContext';

const CARD_SURFACE = {
  backgroundColor: '#ffffff',
  borderRadius: '14px',
  border: '1px solid #e8dfd6',
};

const FIELD_LABEL_STYLE = {
  display: 'block',
  fontSize: '0.8rem',
  fontWeight: 600,
  color: '#3c2e24',
  marginBottom: '6px',
};

const FIELD_INPUT_STYLE = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '10px',
  border: '1px solid #e2d7cc',
  fontSize: '0.86rem',
  color: '#1c140f',
  backgroundColor: '#ffffff',
  outline: 'none',
  boxSizing: 'border-box',
};

function getInitials(name = '') {
  const parts = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'JF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function compressImageIfNeeded(file) {
  return new Promise((resolve) => {
    if (!file || !file.type?.startsWith('image/') || file.size <= 1.5 * 1024 * 1024) {
      resolve(file);
      return;
    }
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1200;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return resolve(file);
          resolve(new File([blob], file.name || 'foto.jpg', { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.85
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

function MemberAvatar({ fotoUrl, nombre }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [fotoUrl]);

  const resolvedUrl = fotoUrl ? getImageUrl(fotoUrl) : '';
  const showImage = Boolean(resolvedUrl && !imgError);

  return (
    <div
      style={{
        width: '68px',
        height: '68px',
        borderRadius: '50%',
        backgroundColor: '#f5f0e8',
        border: '1px solid #ece3da',
        margin: '0 auto 12px auto',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#4a3728',
        fontSize: '1rem',
        fontWeight: 700,
        letterSpacing: '0.02em',
      }}
    >
      {showImage ? (
        <img
          src={resolvedUrl}
          alt={nombre}
          onError={() => setImgError(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        <span>{getInitials(nombre)}</span>
      )}
    </div>
  );
}

export default function QuienesSomosView() {
  const { activeFraternidad } = useFraternidad();
  const fratTitle = activeFraternidad?.nombre || 'JUFRA Pomalca';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroCategoria, setFiltroCategoria] = useState('Todas');
  const [bannerMessage, setBannerMessage] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    nombre: '',
    rol: '',
    descripcion: '',
    categoria: 'Hermanos',
    orden: 10,
    fotoUrl: '',
    foto: null,
  });

  const fetchItems = useCallback(async () => {
    try {
      const { data } = await api.get('/quienes-somos');
      if (data?.success && Array.isArray(data.data)) {
        setItems(data.data);
      }
    } catch (error) {
      console.error('Error fetching quienes somos:', error);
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
        nombre: item.nombre || '',
        rol: item.rol || '',
        descripcion: item.descripcion || '',
        categoria: item.categoria || 'Consejo Local',
        orden: item.orden ?? 0,
        fotoUrl: item.foto_url || item.fotoUrl || '',
        foto: null,
      });
    } else {
      setIsEditing(false);
      setCurrentId(null);
      setFormData({
        nombre: '',
        rol: '',
        descripcion: '',
        categoria: 'Hermanos',
        orden: 10,
        fotoUrl: '',
        foto: null,
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = new FormData();
      data.append('nombre', formData.nombre || '');
      data.append('rol', formData.rol || '');
      data.append('descripcion', formData.descripcion || '');
      data.append('categoria', formData.categoria || 'Hermanos');
      data.append('orden', String(formData.orden ?? 0));

      if (formData.foto instanceof File) {
        const optimized = await compressImageIfNeeded(formData.foto);
        data.append('foto', optimized);
      }

      if (isEditing) {
        await api.put(`/quienes-somos/${currentId}`, data);
        setBannerMessage('Información del miembro actualizada correctamente.');
      } else {
        await api.post('/quienes-somos', data);
        setBannerMessage('Miembro agregado a la vista pública "Quiénes Somos".');
      }

      setModalOpen(false);
      await fetchItems();
    } catch (error) {
      console.error('Error saving item:', error);
      const detalle =
        error.response?.status === 413
          ? 'La imagen es demasiado pesada (máx. 4 MB).'
          : error.response?.data?.error ||
            error.response?.data?.message ||
            'Error al guardar. Por favor, revisa los datos.';
      Swal.fire('Error', detalle, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const res = await Swal.fire({
      title: '¿Retirar miembro?',
      text: `Se quitará a ${item.nombre} de la vista pública "Quiénes Somos".`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: '#6b5e53',
      confirmButtonText: 'Sí, retirar',
      cancelButtonText: 'Cancelar',
    });

    if (!res.isConfirmed) return;

    try {
      await api.delete(`/quienes-somos/${item.id}`);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      setBannerMessage('Miembro retirado de la vista pública "Quiénes Somos".');
    } catch (error) {
      console.error('Error deleting item:', error);
      Swal.fire('Error', 'No se pudo retirar el miembro.', 'error');
    }
  };

  const filteredItems = useMemo(() => {
    const list =
      filtroCategoria === 'Todas'
        ? items
        : items.filter((item) => item.categoria === filtroCategoria);

    return [...list].sort((a, b) => Number(a.orden || 0) - Number(b.orden || 0));
  }, [items, filtroCategoria]);

  return (
    <div style={{ padding: '4px 2px 32px 2px', color: '#1c140f' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '18px',
        }}
      >
        <div>
          <h1
            style={{
              margin: '0 0 4px 0',
              fontSize: '1.52rem',
              fontWeight: 700,
              color: '#1c140f',
              letterSpacing: '-0.02em',
            }}
          >
            Gestión de &quot;Quiénes Somos&quot;
          </h1>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#7a6c60' }}>
            Integrantes del Consejo Local y hermanos visibles en el portal público · {fratTitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenModal(null)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#c2410c',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            padding: '10px 18px',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(194, 65, 12, 0.24)',
          }}
        >
          <UserPlus size={16} /> Agregar Miembro
        </button>
      </div>

      {/* Dismissible Status Banner */}
      {bannerMessage && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '10px 14px',
            borderRadius: '10px',
            backgroundColor: '#eef9f2',
            border: '1px solid #ccebd7',
            color: '#166534',
            fontSize: '0.84rem',
            fontWeight: 500,
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={16} color="#16a34a" />
            <span>{bannerMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMessage('')}
            aria-label="Cerrar notificación"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#166534',
              cursor: 'pointer',
              padding: '2px',
              display: 'flex',
            }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Filter Card */}
      <div style={{ ...CARD_SURFACE, padding: '14px 18px', marginBottom: '20px' }}>
        <label
          htmlFor="quienes-somos-filter"
          style={{
            display: 'block',
            fontSize: '0.8rem',
            fontWeight: 600,
            color: '#5e5045',
            marginBottom: '8px',
          }}
        >
          Filtrar por categoría:
        </label>
        <select
          id="quienes-somos-filter"
          value={filtroCategoria}
          onChange={(e) => setFiltroCategoria(e.target.value)}
          style={{
            ...FIELD_INPUT_STYLE,
            fontSize: '0.86rem',
            cursor: 'pointer',
          }}
        >
          <option value="Todas">Todas</option>
          <option value="Consejo Local">Consejo Local</option>
          <option value="Hermanos">Hermanos</option>
        </select>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div
          style={{
            ...CARD_SURFACE,
            padding: '48px 20px',
            textAlign: 'center',
            color: '#8a7a6e',
            fontSize: '0.88rem',
          }}
        >
          Cargando miembros de la fraternidad...
        </div>
      ) : filteredItems.length === 0 ? (
        <div
          style={{
            ...CARD_SURFACE,
            padding: '48px 20px',
            textAlign: 'center',
            color: '#8a7a6e',
            fontSize: '0.88rem',
          }}
        >
          No se encontraron miembros en esta categoría.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))',
            gap: '14px',
          }}
        >
          {filteredItems.map((item) => {
            const isConsejo = item.categoria === 'Consejo Local';
            return (
              <div
                key={item.id}
                style={{
                  ...CARD_SURFACE,
                  padding: '18px 14px 14px 14px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <MemberAvatar
                    fotoUrl={item.foto_url || item.fotoUrl}
                    nombre={item.nombre}
                  />

                  <h3
                    style={{
                      margin: '0 0 3px 0',
                      fontSize: '0.88rem',
                      fontWeight: 700,
                      color: '#1c140f',
                      lineHeight: 1.3,
                    }}
                  >
                    {item.nombre}
                  </h3>

                  <p
                    style={{
                      margin: '0 0 10px 0',
                      fontSize: '0.77rem',
                      fontWeight: 600,
                      color: '#9a5b32',
                      minHeight: '18px',
                    }}
                  >
                    {item.rol || 'Hermano'}
                  </p>

                  <div style={{ marginBottom: '8px' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '3px 10px',
                        borderRadius: '6px',
                        fontSize: '0.71rem',
                        fontWeight: 600,
                        backgroundColor: isConsejo ? '#eef6ff' : '#fff2eb',
                        border: `1px solid ${isConsejo ? '#cde2fb' : '#f7d9c8'}`,
                        color: isConsejo ? '#2c6ea3' : '#b4532a',
                      }}
                    >
                      {item.categoria}
                    </span>
                  </div>

                  <p
                    style={{
                      margin: '0 0 14px 0',
                      fontSize: '0.73rem',
                      color: '#9c8c80',
                    }}
                  >
                    Orden: {item.orden ?? 0}
                  </p>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '8px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenModal(item)}
                    style={{
                      padding: '7px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#d97706',
                      color: '#ffffff',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    style={{
                      padding: '7px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#b91c1c',
                      color: '#ffffff',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Agregar / Editar Miembro */}
      {modalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(28, 20, 15, 0.55)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '470px',
              maxHeight: '90vh',
              overflowY: 'auto',
              backgroundColor: '#ffffff',
              borderRadius: '18px',
              border: '1px solid #e8dfd6',
              boxShadow: '0 24px 60px rgba(28, 20, 15, 0.28)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 24px',
                borderBottom: '1px solid #f0e8df',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#1c140f' }}>
                {isEditing ? 'Editar Miembro' : 'Agregar Miembro'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Cerrar modal"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#7c6f65',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: '20px 24px' }}>
              <div style={{ marginBottom: '14px' }}>
                <label style={FIELD_LABEL_STYLE}>Nombre Completo</label>
                <input
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData((p) => ({ ...p, nombre: e.target.value }))}
                  placeholder="Ej. Marianella Herrera Sandoval"
                  style={FIELD_INPUT_STYLE}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={FIELD_LABEL_STYLE}>Rol / Cargo / Etapa</label>
                <input
                  type="text"
                  value={formData.rol}
                  onChange={(e) => setFormData((p) => ({ ...p, rol: e.target.value }))}
                  placeholder="Ej. Aceptada, Coordinador, Secretaria..."
                  style={FIELD_INPUT_STYLE}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={FIELD_LABEL_STYLE}>Descripción (Opcional)</label>
                <textarea
                  rows={3}
                  value={formData.descripcion}
                  onChange={(e) => setFormData((p) => ({ ...p, descripcion: e.target.value }))}
                  placeholder="Pequeña descripción, frase o reseña del hermano..."
                  style={{ ...FIELD_INPUT_STYLE, resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={FIELD_LABEL_STYLE}>Categoría</label>
                <select
                  value={formData.categoria}
                  onChange={(e) => setFormData((p) => ({ ...p, categoria: e.target.value }))}
                  style={FIELD_INPUT_STYLE}
                >
                  <option value="Hermanos">Hermanos</option>
                  <option value="Consejo Local">Consejo Local</option>
                </select>
                <small style={{ display: 'block', marginTop: '5px', fontSize: '0.73rem', color: '#8a7a6e' }}>
                  Define en qué sección de la página se mostrará.
                </small>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={FIELD_LABEL_STYLE}>Orden (Prioridad)</label>
                <input
                  type="number"
                  value={formData.orden}
                  onChange={(e) => setFormData((p) => ({ ...p, orden: e.target.value }))}
                  style={FIELD_INPUT_STYLE}
                />
                <small style={{ display: 'block', marginTop: '5px', fontSize: '0.73rem', color: '#8a7a6e' }}>
                  Menor número = se muestra primero (ej: Coordinador = 1, Vice coordinadora = 2).
                </small>
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={FIELD_LABEL_STYLE}>Foto (Opcional)</label>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '7px 10px',
                    borderRadius: '10px',
                    border: '1px solid #e2d7cc',
                    backgroundColor: '#ffffff',
                  }}
                >
                  <label
                    style={{
                      padding: '6px 12px',
                      borderRadius: '7px',
                      backgroundColor: '#f3ece4',
                      border: '1px solid #e2d7cc',
                      color: '#3c2e24',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Seleccionar archivo
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, foto: e.target.files?.[0] || null }))
                      }
                    />
                  </label>
                  <span
                    style={{
                      fontSize: '0.79rem',
                      color: '#8a7a6e',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {formData.foto ? formData.foto.name : 'Sin archivos seleccionados'}
                  </span>
                </div>
                {isEditing && formData.fotoUrl && (
                  <small style={{ display: 'block', marginTop: '5px', fontSize: '0.73rem', color: '#8a7a6e' }}>
                    Deja vacío para mantener la imagen actual.
                  </small>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  paddingTop: '14px',
                  borderTop: '1px solid #f3ece4',
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: '#f4eee8',
                    color: '#5e5045',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: '#8c4a19',
                    color: '#ffffff',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.75 : 1,
                  }}
                >
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
