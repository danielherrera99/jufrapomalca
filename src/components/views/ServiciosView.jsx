import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import ServiciosList from '../lists/ServiciosList';
import ServiciosNewModal from '../ServiciosNewModal';
import ServiciosEditModal from '../ServiciosEditModal';
import ItemReadModal from '../ItemReadModal';
import MapPicker from '../MapPicker';

const EMPTY_SERVICIO = {
  titulo: '',
  contenido: '',
  descripcion: '',
  fecha: new Date().toISOString().split('T')[0],
  lugar: 'Comedor Parroquial · Pomalca',
  cupoMaximo: 0,
  lat: -6.7714,
  lng: -79.7728,
  imagenFile: null,
  previewImagen: '',
  esNacional: false,
};

function toDatePayload(raw) {
  if (!raw) return new Date().toISOString();
  const str = String(raw);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return new Date(`${str}T12:00:00`).toISOString();
  }
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

const ServiciosView = () => {
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

  const currentUserId = storedUser?._id || storedUser?.id;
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
  const [tabFilter, setTabFilter] = useState('todos'); // 'todos' | 'con_cupos' | 'mis_inscripciones'

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newItem, setNewItem] = useState(EMPTY_SERVICIO);
  const [selectedItem, setSelectedItem] = useState(null);
  const [readItem, setReadItem] = useState(null);

  const headerFratTitle = useMemo(() => {
    if (selectedFraternidadId === 'all-peru' || selectedFraternidadId === 'all') {
      return 'Todo el Perú';
    }
    if (activeFraternidad?.nombre) return activeFraternidad.nombre;
    const found = (fraternidades || []).find(
      (f) => f.id === (selectedFraternidadId || storedUser?.fraternidadId)
    );
    return found?.nombre || (selectedFraternidadId === POMALCA_ID ? 'JUFRA Pomalca' : 'JUFRA');
  }, [selectedFraternidadId, activeFraternidad, fraternidades, storedUser]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/servicios');
      const resData = response.data;
      setData(resData.servicios || (Array.isArray(resData) ? resData : []));
    } catch (err) {
      console.error('Error fetching servicios:', err);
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

  const counts = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    const conCupos = list.filter((item) => {
      const max = Number(item.cupoMaximo) || 0;
      const inscritos = Array.isArray(item.participantes) ? item.participantes.length : 0;
      return max === 0 || inscritos < max;
    }).length;
    const misInscripciones = list.filter((item) =>
      (item.participantes || []).some((p) => {
        const pid = typeof p === 'object' ? p._id || p.id : p;
        return pid && currentUserId && String(pid) === String(currentUserId);
      })
    ).length;

    return {
      todos: list.length,
      conCupos,
      misInscripciones,
    };
  }, [data, currentUserId]);

  const filteredData = useMemo(() => {
    let filtered = Array.isArray(data) ? data : [];

    if (tabFilter === 'con_cupos') {
      filtered = filtered.filter((item) => {
        const max = Number(item.cupoMaximo) || 0;
        const inscritos = Array.isArray(item.participantes) ? item.participantes.length : 0;
        return max === 0 || inscritos < max;
      });
    } else if (tabFilter === 'mis_inscripciones') {
      filtered = filtered.filter((item) =>
        (item.participantes || []).some((p) => {
          const pid = typeof p === 'object' ? p._id || p.id : p;
          return pid && currentUserId && String(pid) === String(currentUserId);
        })
      );
    }

    if (!searchTerm.trim()) return filtered;

    const normalize = (str) =>
      typeof str === 'string'
        ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        : '';
    const term = normalize(searchTerm).trim();

    return filtered.filter((item) => {
      if (!item) return false;
      const fallback = normalize(`${item.titulo || ''} ${item.descripcion || ''} ${item.lugar || ''}`);
      return fallback.includes(term);
    });
  }, [data, tabFilter, searchTerm, currentUserId]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('titulo', newItem.titulo || '');
      formData.append('descripcion', newItem.descripcion || newItem.contenido || '');
      formData.append('fecha', toDatePayload(newItem.fecha));
      formData.append('lugar', newItem.lugar || 'Sede JUFRA');
      formData.append('cupoMaximo', newItem.cupoMaximo || 0);
      if (newItem.lat) formData.append('lat', newItem.lat);
      if (newItem.lng) formData.append('lng', newItem.lng);
      if (newItem.esNacional) formData.append('esNacional', 'true');
      if (newItem.imagenFile) formData.append('imagen', newItem.imagenFile);

      await api.post('/servicios', formData);
      setIsModalOpen(false);
      setNewItem(EMPTY_SERVICIO);
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: '¡Servicio publicado!',
        text: 'La actividad solidaria ha sido registrada exitosamente.',
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al registrar servicio',
        text: error.response?.data?.message || error.message,
        confirmButtonColor: '#c2410c',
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
      formData.append('descripcion', selectedItem.descripcion ?? selectedItem.contenido ?? '');
      if (selectedItem.fecha) formData.append('fecha', toDatePayload(selectedItem.fecha));
      formData.append('lugar', selectedItem.lugar || '');
      formData.append('cupoMaximo', selectedItem.cupoMaximo ?? 0);

      const lat = selectedItem.ubicacion?.lat ?? selectedItem.lat;
      const lng = selectedItem.ubicacion?.lng ?? selectedItem.lng;
      if (lat !== undefined && lat !== null && lat !== '') formData.append('lat', lat);
      if (lng !== undefined && lng !== null && lng !== '') formData.append('lng', lng);

      formData.append('esNacional', Boolean(selectedItem.esNacional ?? selectedItem.es_nacional) ? 'true' : 'false');
      if (selectedItem.nuevaImagenFile) formData.append('imagen', selectedItem.nuevaImagenFile);

      await api.put(`/servicios/${selectedItem._id || selectedItem.id}`, formData);
      setIsEditModalOpen(false);
      setSelectedItem(null);
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: '¡Servicio actualizado!',
        text: 'Los datos del voluntariado han sido guardados.',
        timer: 1700,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al actualizar',
        text: error.response?.data?.message || error.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: '¿Eliminar servicio?',
      text: 'Esta acción no se puede deshacer y el voluntariado dejará de mostrarse.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#78716c',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      focusCancel: true,
    });

    if (result.isConfirmed) {
      try {
        await api.delete(`/servicios/${id}`);
        await fetchData();
        Swal.fire({
          icon: 'success',
          title: '¡Eliminado!',
          text: 'La actividad ha sido eliminada con éxito.',
          timer: 1500,
          showConfirmButton: false,
        });
      } catch (err) {
        Swal.fire({
          icon: 'error',
          title: 'Error al eliminar',
          text: err.response?.data?.message || err.message,
          confirmButtonColor: '#c2410c',
        });
      }
    }
  };

  const handleParticipar = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      const { data: res } = await api.put(`/servicios/${id}/participar`);
      await fetchData();
      Swal.fire({
        icon: 'success',
        title: res.message || '¡Actualizado!',
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo procesar',
        text: error.response?.data?.message || 'Error al procesar inscripción',
        confirmButtonColor: '#c2410c',
      });
    }
  };

  const openEditModal = (item) => {
    setSelectedItem({
      ...item,
      esNacional: Boolean(item.esNacional ?? item.es_nacional),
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
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.15rem',
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: '1.55rem',
              fontWeight: 800,
              color: '#1e1610',
              letterSpacing: '-0.02em',
            }}
          >
            Servicios y Voluntariado · {headerFratTitle}
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#7a6f67' }}>
            Coordina actividades solidarias, apostolados y jornadas de servicio comunitario.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <svg
              width="15"
              height="15"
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
              placeholder="Buscar servicios o lugares..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                padding: '8px 14px 8px 36px',
                borderRadius: '10px',
                border: '1px solid #e4dbd2',
                backgroundColor: '#ffffff',
                color: '#1c140f',
                fontSize: '0.85rem',
                width: '235px',
                outline: 'none',
              }}
            />
          </div>

          {esConsejo && (
            <button
              type="button"
              onClick={() => {
                setNewItem(EMPTY_SERVICIO);
                setIsModalOpen(true);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 16px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#c2410c',
                color: '#ffffff',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(194, 65, 12, 0.22)',
              }}
            >
              <span>+ Nuevo servicio</span>
            </button>
          )}
        </div>
      </div>

      {/* Barra de filtros */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.25rem',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '11px',
            padding: '4px',
          }}
        >
          {[
            { id: 'todos', label: `Todos (${counts.todos})` },
            { id: 'con_cupos', label: `Con cupos (${counts.conCupos})` },
            { id: 'mis_inscripciones', label: `Mis inscripciones (${counts.misInscripciones})` },
          ].map((tab) => {
            const active = tabFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTabFilter(tab.id)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: active ? '#2c1e16' : 'transparent',
                  color: active ? '#ffffff' : '#574a40',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span style={{ fontSize: '0.82rem', color: '#78695e', fontWeight: 500 }}>
          Mostrando <strong style={{ color: '#2c1e16' }}>{filteredData.length}</strong> actividades
        </span>
      </div>

      {/* Lista de tarjetas */}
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
        <ServiciosList
          filteredData={filteredData}
          setReadItem={setReadItem}
          openEditModal={openEditModal}
          handleDelete={(id) => handleDelete(id)}
          handleParticipar={handleParticipar}
          esConsejo={esConsejo}
          currentUserId={currentUserId}
        />
      )}

      {/* Modal Crear */}
      {isModalOpen && (
        <div
          className="modal-overlay"
          style={{ zIndex: 1100, alignItems: 'center' }}
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="animate-fade"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '18px',
              width: '100%',
              maxWidth: '640px',
              maxHeight: '92vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 24px 50px rgba(28, 20, 15, 0.25)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 24px',
                borderBottom: '1px solid #f0e8e0',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#c2410c"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                  <path d="M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66" />
                </svg>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1c140f' }}>
                  Crear nueva actividad de servicio
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.2rem',
                  color: '#6b5e54',
                  cursor: 'pointer',
                  padding: '4px 8px',
                }}
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleCreate}
              style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}
            >
              <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
                <ServiciosNewModal
                  newItem={newItem}
                  setNewItem={setNewItem}
                  MapPicker={MapPicker}
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  padding: '14px 24px',
                  borderTop: '1px solid #f0e8e0',
                  backgroundColor: '#fcfaf8',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '9px',
                    border: '1px solid #e4dbd2',
                    backgroundColor: '#ffffff',
                    color: '#4a3d33',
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
                    padding: '9px 20px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: '#c2410c',
                    color: '#ffffff',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {saving ? 'Publicando...' : 'Publicar servicio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Editar */}
      {isEditModalOpen && selectedItem && (
        <div
          className="modal-overlay"
          style={{ zIndex: 1100, alignItems: 'center' }}
          onClick={() => setIsEditModalOpen(false)}
        >
          <div
            className="animate-fade"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '18px',
              width: '100%',
              maxWidth: '640px',
              maxHeight: '92vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 24px 50px rgba(28, 20, 15, 0.25)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 24px',
                borderBottom: '1px solid #f0e8e0',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#c2410c"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                  <path d="M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66" />
                </svg>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1c140f' }}>
                  Editar actividad de servicio
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.2rem',
                  color: '#6b5e54',
                  cursor: 'pointer',
                  padding: '4px 8px',
                }}
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleUpdate}
              style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}
            >
              <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
                <ServiciosEditModal
                  selectedItem={selectedItem}
                  setSelectedItem={setSelectedItem}
                  MapPicker={MapPicker}
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  padding: '14px 24px',
                  borderTop: '1px solid #f0e8e0',
                  backgroundColor: '#fcfaf8',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '9px',
                    border: '1px solid #e4dbd2',
                    backgroundColor: '#ffffff',
                    color: '#4a3d33',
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
                    padding: '9px 20px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: '#c2410c',
                    color: '#ffffff',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {saving ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ver Detalle */}
      {readItem && (
        <ItemReadModal
          readItem={readItem}
          setReadItem={setReadItem}
          activeTab="Servicios"
          onEditItem={esConsejo ? openEditModal : undefined}
        />
      )}
    </div>
  );
};

export default ServiciosView;
