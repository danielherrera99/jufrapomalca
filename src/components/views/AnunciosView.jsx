import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import AnunciosList from '../lists/AnunciosList';
import AnunciosNewModal from '../AnunciosNewModal';
import AnunciosEditModal from '../AnunciosEditModal';
import ItemReadModal from '../ItemReadModal';
import MapPicker from '../MapPicker';
import SafeImage from '../SafeImage';

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'urgente', label: 'Urgentes' },
  { id: 'evento', label: 'Eventos' },
  { id: 'formacion', label: 'Formación' },
  { id: 'apostolado', label: 'Apostolado' },
  { id: 'general', label: 'General' },
];

const EMPTY_ANUNCIO = {
  titulo: '',
  contenido: '',
  tipo: 'general',
  prioridad: 'normal',
  destinatarios: 'todos',
  fechaExpiracion: '',
  lugar: '',
  lat: '',
  lng: '',
  ubicacion: null,
  destacado: false,
  publicado: true,
  esNacional: false,
};

const AnunciosView = ({ user }) => {
  const storedUser = useMemo(() => {
    if (user) return user;
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, [user]);

  const esSuperAdmin = ['superadmin', 'admin_nacional'].includes(storedUser?.rol);
  const esConsejo =
    esSuperAdmin ||
    ['admin', 'consejo'].includes(storedUser?.rol) ||
    ['coordinador', 'vice-coordinador', 'secretario', 'tesorero', 'formador', 'animador'].includes(
      storedUser?.cargo
    );

  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [anunciosFilter, setAnunciosFilter] = useState('todos');
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newItem, setNewItem] = useState(EMPTY_ANUNCIO);
  const [selectedItem, setSelectedItem] = useState(null);
  const [readItem, setReadItem] = useState(null);

  const fratMap = useMemo(() => {
    const map = {};
    (fraternidades || []).forEach((f) => {
      map[f.id] = f.nombre;
    });
    map[POMALCA_ID] = map[POMALCA_ID] || 'JUFRA Pomalca';
    return map;
  }, [fraternidades]);

  const headerFratTitle = useMemo(() => {
    if (selectedFraternidadId === 'all-peru' || selectedFraternidadId === 'all') {
      return 'todo el Perú';
    }
    return (
      activeFraternidad?.nombre ||
      fratMap[selectedFraternidadId] ||
      fratMap[storedUser?.fraternidadId] ||
      'JUFRA Pomalca'
    );
  }, [selectedFraternidadId, activeFraternidad, fratMap, storedUser]);

  const getTipoIcon = (tipo) => {
    switch (tipo) {
      case 'urgente':
        return '🚨';
      case 'evento':
        return '📅';
      case 'formacion':
        return '📖';
      case 'apostolado':
        return '🙏';
      default:
        return '📢';
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get(esConsejo ? '/anuncios?todos=true' : '/anuncios');
      const resData = response.data;
      setData(resData.anuncios || (Array.isArray(resData) ? resData : []));
    } catch (err) {
      console.error('Error fetching anuncios:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedFraternidadId, esConsejo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const handleFratChange = () => fetchData();
    window.addEventListener('fraternidad_changed', handleFratChange);
    return () => window.removeEventListener('fraternidad_changed', handleFratChange);
  }, [fetchData]);

  const canModifyItem = useCallback(
    (item) => {
      if (!esConsejo) return false;
      if (esSuperAdmin) return true;
      return !(item.esNacional || item.es_nacional);
    },
    [esConsejo, esSuperAdmin]
  );

  const filteredData = useMemo(() => {
    let filtered = Array.isArray(data) ? data : [];

    if (anunciosFilter !== 'todos') {
      filtered = filtered.filter((item) => (item.tipo || 'general') === anunciosFilter);
    }

    if (!searchTerm.trim()) return filtered;

    const normalize = (str) =>
      typeof str === 'string'
        ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        : '';
    const term = normalize(searchTerm).trim();

    return filtered.filter((item) => {
      if (!item) return false;
      const haystack = normalize(
        `${item.titulo || ''} ${item.contenido || ''} ${item.lugar || ''}`
      );
      return haystack.includes(term);
    });
  }, [data, anunciosFilter, searchTerm]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('titulo', newItem.titulo || '');
      formData.append('contenido', newItem.contenido || '');
      formData.append('tipo', newItem.tipo || 'general');
      formData.append('prioridad', newItem.prioridad || 'normal');
      formData.append('destinatarios', newItem.destinatarios || 'todos');
      formData.append('destacado', newItem.destacado ? 'true' : 'false');
      formData.append('publicado', newItem.publicado === false ? 'false' : 'true');
      if (newItem.lugar) formData.append('lugar', newItem.lugar);
      if (newItem.fechaExpiracion) formData.append('fechaExpiracion', newItem.fechaExpiracion);
      if (newItem.esNacional) formData.append('esNacional', 'true');

      const fileToUpload = newItem.imagenFile || newItem.archivoFile;
      if (fileToUpload) {
        formData.append('imagen', fileToUpload);
      }

      const lat = newItem.ubicacion?.lat ?? newItem.lat;
      const lng = newItem.ubicacion?.lng ?? newItem.lng;
      if (lat !== '' && lat !== undefined && lat !== null) formData.append('lat', lat);
      if (lng !== '' && lng !== undefined && lng !== null) formData.append('lng', lng);

      await api.post('/anuncios', formData);
      setIsModalOpen(false);
      setNewItem(EMPTY_ANUNCIO);
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: newItem.publicado === false ? 'Borrador guardado' : '¡Anuncio publicado!',
        text: 'El comunicado se ha registrado exitosamente.',
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al publicar',
        text: error.response?.data?.message || error.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('titulo', selectedItem.titulo || '');
      formData.append('contenido', selectedItem.contenido || '');
      formData.append('tipo', selectedItem.tipo || 'general');
      formData.append('prioridad', selectedItem.prioridad || 'normal');
      formData.append('destinatarios', selectedItem.destinatarios || 'todos');
      formData.append('destacado', selectedItem.destacado ? 'true' : 'false');
      formData.append('publicado', selectedItem.publicado === false ? 'false' : 'true');
      formData.append('lugar', selectedItem.lugar || '');
      formData.append('fechaExpiracion', selectedItem.fechaExpiracion || '');
      formData.append(
        'esNacional',
        selectedItem.esNacional || selectedItem.es_nacional ? 'true' : 'false'
      );

      if (selectedItem.nuevaImagenFile) {
        formData.append('imagen', selectedItem.nuevaImagenFile);
      }
      const lat = selectedItem.ubicacion?.lat ?? selectedItem.lat;
      const lng = selectedItem.ubicacion?.lng ?? selectedItem.lng;
      if (lat !== '' && lat !== undefined && lat !== null) formData.append('lat', lat);
      if (lng !== '' && lng !== undefined && lng !== null) formData.append('lng', lng);

      await api.put(`/anuncios/${selectedItem._id || selectedItem.id}`, formData);
      setIsEditModalOpen(false);
      setSelectedItem(null);
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: '¡Cambios guardados!',
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al actualizar',
        text: error.response?.data?.message || error.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: '¿Eliminar anuncio?',
      text: 'Esta acción no se puede deshacer y el anuncio será eliminado.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      focusCancel: true,
    });

    if (result.isConfirmed) {
      try {
        await api.delete(`/anuncios/${id}`);
        await fetchData();
        Swal.fire({
          icon: 'success',
          title: '¡Eliminado!',
          timer: 1500,
          showConfirmButton: false,
        });
      } catch (err) {
        Swal.fire({
          icon: 'error',
          title: 'Error al eliminar',
          text: err.response?.data?.message || err.message,
        });
      }
    }
  };

  const openEditModal = (item) => {
    setSelectedItem({
      ...item,
      lat: item.ubicacion?.lat ?? '',
      lng: item.ubicacion?.lng ?? '',
    });
    setIsEditModalOpen(true);
  };

  return (
    <div className="fade-in" style={{ paddingBottom: '2rem' }}>
      {/* Cabecera */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: '1.55rem',
              fontWeight: 700,
              color: '#1c140f',
              letterSpacing: '-0.02em',
            }}
          >
            Anuncios Fraternos
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#6b5e54' }}>
            Gestiona comunicados, convocatorias y avisos oficiales para {headerFratTitle}.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#8c7d70"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }}
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              placeholder="Buscar anuncios..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                padding: '9px 14px 9px 35px',
                borderRadius: '10px',
                border: '1px solid #e4dbd2',
                backgroundColor: '#ffffff',
                color: '#1c140f',
                fontSize: '0.85rem',
                width: '220px',
                outline: 'none',
              }}
            />
          </div>

          {esConsejo && (
            <button
              type="button"
              onClick={() => {
                setNewItem(EMPTY_ANUNCIO);
                setIsModalOpen(true);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: '#c2410c',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 18px',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 1px 2px rgba(194, 65, 12, 0.25)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#9a3412')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#c2410c')}
            >
              <span style={{ fontSize: '1.05rem', lineHeight: 1 }}>+</span>
              <span>Nuevo anuncio</span>
            </button>
          )}
        </div>
      </div>

      {/* Pestañas de filtro */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          backgroundColor: '#ffffff',
          border: '1px solid #e7dfd6',
          borderRadius: '11px',
          padding: '4px',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          maxWidth: '100%',
        }}
      >
        {FILTROS.map((filtro) => {
          const isActive = anunciosFilter === filtro.id;
          const count =
            filtro.id === 'todos'
              ? data.length
              : data.filter((item) => (item.tipo || 'general') === filtro.id).length;

          return (
            <button
              key={filtro.id}
              type="button"
              onClick={() => setAnunciosFilter(filtro.id)}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '0.83rem',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: isActive ? '#2c1e16' : 'transparent',
                color: isActive ? '#ffffff' : '#574a40',
                transition: 'all 0.15s ease',
              }}
            >
              {filtro.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Listado */}
      {loading ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '14px',
            padding: '4rem 2rem',
            textAlign: 'center',
          }}
        >
          <div className="spinner" style={{ margin: '0 auto' }} />
        </div>
      ) : (
        <AnunciosList
          filteredData={filteredData}
          setReadItem={setReadItem}
          getTipoIcon={getTipoIcon}
          SafeImage={SafeImage}
          openEditModal={openEditModal}
          handleDelete={handleDelete}
          canModifyItem={canModifyItem}
        />
      )}

      {/* Modal Nuevo Anuncio */}
      {isModalOpen && (
        <div onClick={() => !saving && setIsModalOpen(false)} style={overlayStyle}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade"
            style={modalCardStyle}
          >
            <div style={modalHeaderStyle}>
              <div>
                <h2 style={modalTitleStyle}>Nuevo anuncio</h2>
                <p style={modalSubtitleStyle}>
                  Redacta el comunicado, define el público destino y agrega ubicación opcional.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !saving && setIsModalOpen(false)}
                style={closeSquareBtnStyle}
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleCreate}
              style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}
            >
              <div style={{ padding: '20px 26px', overflowY: 'auto', flex: 1 }}>
                <AnunciosNewModal
                  newItem={newItem}
                  setNewItem={setNewItem}
                  MapPicker={MapPicker}
                />
              </div>
              <div style={modalFooterStyle}>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setIsModalOpen(false)}
                  style={cancelBtnStyle}
                >
                  Cancelar
                </button>
                <button type="submit" disabled={saving} style={submitBtnStyle}>
                  {saving ? 'Publicando...' : 'Publicar anuncio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Editar Anuncio */}
      {isEditModalOpen && selectedItem && (
        <div onClick={() => !saving && setIsEditModalOpen(false)} style={overlayStyle}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade"
            style={modalCardStyle}
          >
            <div style={modalHeaderStyle}>
              <div>
                <h2 style={modalTitleStyle}>Editar anuncio</h2>
                <p style={modalSubtitleStyle}>
                  Actualiza el comunicado, el público destino o su ubicación en el mapa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !saving && setIsEditModalOpen(false)}
                style={closeSquareBtnStyle}
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleUpdate}
              style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}
            >
              <div style={{ padding: '20px 26px', overflowY: 'auto', flex: 1 }}>
                <AnunciosEditModal
                  selectedItem={selectedItem}
                  setSelectedItem={setSelectedItem}
                  MapPicker={MapPicker}
                />
              </div>
              <div style={modalFooterStyle}>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setIsEditModalOpen(false)}
                  style={cancelBtnStyle}
                >
                  Cancelar
                </button>
                <button type="submit" disabled={saving} style={submitBtnStyle}>
                  {saving ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detalle */}
      {readItem && (
        <ItemReadModal
          readItem={readItem}
          setReadItem={setReadItem}
          activeTab="Anuncios"
          getTipoIcon={getTipoIcon}
          SafeImage={SafeImage}
          onEditItem={canModifyItem(readItem) ? openEditModal : undefined}
        />
      )}
    </div>
  );
};

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  backgroundColor: 'rgba(24, 16, 11, 0.48)',
  backdropFilter: 'blur(3px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
  padding: '16px',
};

const modalCardStyle = {
  backgroundColor: '#ffffff',
  borderRadius: '16px',
  width: '100%',
  maxWidth: '660px',
  maxHeight: '92vh',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  boxShadow: '0 24px 48px rgba(0, 0, 0, 0.18)',
  border: '1px solid #ece4dc',
};

const modalHeaderStyle = {
  padding: '20px 26px 16px',
  borderBottom: '1px solid #f0e8e0',
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: '12px',
};

const modalTitleStyle = {
  margin: 0,
  fontSize: '1.22rem',
  fontWeight: 700,
  color: '#1c140f',
};

const modalSubtitleStyle = {
  margin: '3px 0 0 0',
  fontSize: '0.82rem',
  color: '#78695e',
};

const closeSquareBtnStyle = {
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
};

const modalFooterStyle = {
  padding: '15px 26px',
  backgroundColor: '#fcfaf8',
  borderTop: '1px solid #f0e8e0',
  display: 'flex',
  justifyContent: 'flex-end',
  gap: '10px',
};

const cancelBtnStyle = {
  backgroundColor: '#ffffff',
  color: '#2c1e16',
  border: '1px solid #e4dbd2',
  borderRadius: '9px',
  padding: '9px 18px',
  fontSize: '0.86rem',
  fontWeight: 500,
  cursor: 'pointer',
};

const submitBtnStyle = {
  backgroundColor: '#c2410c',
  color: '#ffffff',
  border: 'none',
  borderRadius: '9px',
  padding: '9px 20px',
  fontSize: '0.86rem',
  fontWeight: 600,
  cursor: 'pointer',
};

export default AnunciosView;
