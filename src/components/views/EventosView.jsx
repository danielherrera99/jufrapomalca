import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import EventosList from '../lists/EventosList';
import EventosNewModal from '../EventosNewModal';
import EventosEditModal from '../EventosEditModal';
import ItemReadModal from '../ItemReadModal';
import MapPicker from '../MapPicker';

const FILTROS_EVENTOS = [
  { id: 'todos', label: 'Todos' },
  { id: 'misa', label: 'Misas' },
  { id: 'reunion', label: 'Reuniones' },
  { id: 'formacion', label: 'Formación' },
  { id: 'retiro', label: 'Retiros' },
  { id: 'fraternidad', label: 'Fraternidad' },
];

const EMPTY_EVENTO = {
  titulo: '',
  descripcion: '',
  contenido: '',
  fecha: new Date().toISOString().split('T')[0],
  hora: '18:00',
  lugar: '',
  tipo: 'reunion',
  visibilidad: 'todos',
  lat: -6.769728,
  lng: -79.773052,
  imagenFile: null,
  previewImagen: '',
  publicar_web: false,
  esNacional: false,
};

function getSafeDateForInput(raw) {
  if (!raw) return '';
  const match = String(raw).match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  try {
    return new Date(raw).toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

const EventosView = ({ user, formatSafeDate, SafeImage }) => {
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
  const [searchTerm, setSearchTerm] = useState('');
  const [tipoFilter, setTipoFilter] = useState('todos');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newItem, setNewItem] = useState(EMPTY_EVENTO);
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

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/eventos?todos=true');
      const resData = response.data;
      setData(resData.eventos || (Array.isArray(resData) ? resData : []));
    } catch (err) {
      console.error('Error fetching eventos:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedFraternidadId]);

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

    if (tipoFilter !== 'todos') {
      filtered = filtered.filter((item) => (item.tipo || 'reunion') === tipoFilter);
    }

    if (!searchTerm.trim()) return filtered;

    const normalize = (str) =>
      typeof str === 'string'
        ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        : '';
    const term = normalize(searchTerm).trim();

    return filtered.filter((item) => {
      if (!item) return false;
      const fallback = normalize(
        `${item.titulo || ''} ${item.descripcion || ''} ${item.lugar || ''}`
      );
      return fallback.includes(term);
    });
  }, [data, searchTerm, tipoFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('titulo', newItem.titulo || '');
      formData.append('descripcion', newItem.descripcion || newItem.contenido || '');
      const dateIso = getSafeDateForInput(newItem.fecha);
      formData.append(
        'fecha',
        dateIso ? new Date(`${dateIso}T12:00:00`).toISOString() : new Date().toISOString()
      );
      formData.append('hora', newItem.hora || '18:00');
      formData.append('lugar', newItem.lugar || 'Sede JUFRA');
      formData.append('tipo', newItem.tipo || 'reunion');
      formData.append('visibilidad', newItem.visibilidad || 'todos');
      formData.append('lat', newItem.ubicacion?.lat ?? newItem.lat ?? -6.7714);
      formData.append('lng', newItem.ubicacion?.lng ?? newItem.lng ?? -79.7728);
      formData.append('publicar_web', newItem.publicar_web ? 'true' : 'false');
      if (newItem.esNacional) formData.append('esNacional', 'true');
      if (newItem.imagenFile) formData.append('imagen', newItem.imagenFile);

      await api.post('/eventos', formData);
      setIsModalOpen(false);
      setNewItem(EMPTY_EVENTO);
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: '¡Evento creado!',
        text: 'El evento se ha programado exitosamente en el calendario.',
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al crear evento',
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
      formData.append('descripcion', selectedItem.descripcion || selectedItem.contenido || '');
      const dateIso = getSafeDateForInput(selectedItem.fecha);
      if (dateIso) formData.append('fecha', new Date(`${dateIso}T12:00:00`).toISOString());
      formData.append('hora', selectedItem.hora || '');
      formData.append('lugar', selectedItem.lugar || '');
      formData.append('tipo', selectedItem.tipo || 'reunion');
      formData.append('visibilidad', selectedItem.visibilidad || 'todos');

      const lat = selectedItem.ubicacion?.lat ?? selectedItem.lat;
      const lng = selectedItem.ubicacion?.lng ?? selectedItem.lng;
      if (lat !== undefined && lat !== null && lat !== '') formData.append('lat', lat);
      if (lng !== undefined && lng !== null && lng !== '') formData.append('lng', lng);

      formData.append('publicar_web', selectedItem.publicar_web ? 'true' : 'false');
      formData.append(
        'esNacional',
        selectedItem.esNacional || selectedItem.es_nacional ? 'true' : 'false'
      );
      if (selectedItem.nuevaImagenFile) formData.append('imagen', selectedItem.nuevaImagenFile);

      await api.put(`/eventos/${selectedItem._id || selectedItem.id}`, formData);
      setIsEditModalOpen(false);
      setSelectedItem(null);
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: '¡Evento actualizado!',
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
      title: '¿Eliminar evento?',
      text: 'Esta acción no se puede deshacer y el evento se quitará del calendario.',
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
        await api.delete(`/eventos/${id}`);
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
      lat: item.ubicacion?.lat ?? -6.7714,
      lng: item.ubicacion?.lng ?? -79.7728,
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
            Calendario de Eventos
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#6b5e54' }}>
            Planifica y consulta misas, retiros, reuniones y celebraciones de {headerFratTitle}.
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
              placeholder="Buscar eventos o lugares..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                padding: '9px 14px 9px 35px',
                borderRadius: '10px',
                border: '1px solid #e4dbd2',
                backgroundColor: '#ffffff',
                color: '#1c140f',
                fontSize: '0.85rem',
                width: '230px',
                outline: 'none',
              }}
            />
          </div>

          {esConsejo && (
            <button
              type="button"
              onClick={() => {
                setNewItem(EMPTY_EVENTO);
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
              <span>Nuevo evento</span>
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
        {FILTROS_EVENTOS.map((filtro) => {
          const isActive = tipoFilter === filtro.id;
          const count =
            filtro.id === 'todos'
              ? data.length
              : data.filter((item) => (item.tipo || 'reunion') === filtro.id).length;

          return (
            <button
              key={filtro.id}
              type="button"
              onClick={() => setTipoFilter(filtro.id)}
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

      {/* Lista */}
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
        <EventosList
          filteredData={filteredData}
          setReadItem={setReadItem}
          openEditModal={openEditModal}
          handleDelete={handleDelete}
          canModifyItem={canModifyItem}
        />
      )}

      {/* Modal Crear Evento */}
      {isModalOpen && (
        <div onClick={() => !saving && setIsModalOpen(false)} style={overlayStyle}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade"
            style={modalCardStyle}
          >
            <div style={modalHeaderStyle}>
              <div>
                <h2 style={modalTitleStyle}>Nuevo evento</h2>
                <p style={modalSubtitleStyle}>
                  Configura fecha, visibilidad en la web pública, imagen y punto en el mapa.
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
                <EventosNewModal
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
                  {saving ? 'Programando...' : 'Programar evento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Editar Evento */}
      {isEditModalOpen && selectedItem && (
        <div onClick={() => !saving && setIsEditModalOpen(false)} style={overlayStyle}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade"
            style={modalCardStyle}
          >
            <div style={modalHeaderStyle}>
              <div>
                <h2 style={modalTitleStyle}>Editar evento</h2>
                <p style={modalSubtitleStyle}>
                  Configura fecha, visibilidad en la web pública, imagen y punto en el mapa.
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
                <EventosEditModal
                  selectedItem={selectedItem}
                  setSelectedItem={setSelectedItem}
                  MapPicker={MapPicker}
                  getSafeDateForInput={getSafeDateForInput}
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
          activeTab="Eventos"
          formatSafeDate={formatSafeDate}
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

export default EventosView;
