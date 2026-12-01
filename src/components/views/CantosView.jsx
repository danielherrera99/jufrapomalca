import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import CantosList from '../lists/CantosList';
import CantosNewModal from '../CantosNewModal';
import CantosEditModal from '../CantosEditModal';
import CantoReadModal from '../CantoReadModal';

const PRIMARY_FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'franciscano', label: 'Franciscanos' },
  { id: 'mariano', label: 'Marianos' },
  { id: 'entrada', label: 'Entrada' },
  { id: 'animacion', label: 'Animación' },
  { id: 'adoracion', label: 'Adoración' },
];

const SECONDARY_FILTERS = [
  { id: 'ofertorio', label: 'Ofertorio' },
  { id: 'comunion', label: 'Comunión' },
  { id: 'salida', label: 'Salida' },
  { id: 'otro', label: 'Otros' },
];

const EMPTY_CANTO = {
  titulo: '',
  contenido: '',
  letra: '',
  autor: '',
  artista: '',
  categoria: 'franciscano',
  tonalidad: 'Do Mayor (C)',
  archivoFile: null,
  esNacional: false,
};

const SearchIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#9a8d82"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0 }}
  >
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const MusicNoteIcon = () => (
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
    <path d="M9 18V5l12-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="18" cy="16" r="3" />
  </svg>
);

const CantosView = ({ user }) => {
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
    ['admin', 'consejo', 'animador', 'coordinador'].includes(storedUser?.rol) ||
    ['coordinador', 'vice-coordinador', 'secretario', 'tesorero', 'formador', 'animador'].includes(
      storedUser?.cargo
    );

  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cantosFilter, setCantosFilter] = useState('todos');
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newItem, setNewItem] = useState(EMPTY_CANTO);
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
      const response = await api.get('/cantos');
      const resData = response.data;
      setData(resData.cantos || (Array.isArray(resData) ? resData : []));
    } catch (err) {
      console.error('Error fetching cantos:', err);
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

  const visibleTabs = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    const secondaryWithItems = SECONDARY_FILTERS.filter((tab) =>
      list.some((item) => (item.categoria || 'otro').toLowerCase() === tab.id)
    );
    return [...PRIMARY_FILTERS, ...secondaryWithItems];
  }, [data]);

  const filteredData = useMemo(() => {
    let filtered = Array.isArray(data) ? data : [];

    if (cantosFilter !== 'todos') {
      filtered = filtered.filter(
        (item) => (item.categoria || 'otro').toLowerCase() === cantosFilter.toLowerCase()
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
      return normalize(
        `${item.titulo || ''} ${item.letra || ''} ${item.autor || ''} ${item.artista || ''} ${item.categoria || ''} ${item.tonalidad || ''}`
      ).includes(term);
    });
  }, [data, cantosFilter, searchTerm]);

  const canModifyItem = useCallback(
    (item) => {
      if (!esConsejo) return false;
      if (esSuperAdmin) return true;
      return !(item.esNacional || item.es_nacional);
    },
    [esConsejo, esSuperAdmin]
  );

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('titulo', newItem.titulo || '');
      formData.append('letra', newItem.letra || newItem.contenido || '');
      formData.append('autor', newItem.autor || newItem.artista || '');
      formData.append('categoria', newItem.categoria || 'franciscano');
      formData.append('tonalidad', newItem.tonalidad || '');
      if (newItem.esNacional) formData.append('esNacional', 'true');
      if (newItem.archivoFile) formData.append('archivo', newItem.archivoFile);

      await api.post('/cantos', formData);
      setIsModalOpen(false);
      setNewItem(EMPTY_CANTO);
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: '¡Canto agregado!',
        text: 'El canto ha sido incorporado al cancionero con éxito.',
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al crear canto',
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
      formData.append('letra', selectedItem.letra || selectedItem.contenido || '');
      formData.append('autor', selectedItem.autor || selectedItem.artista || '');
      formData.append('categoria', selectedItem.categoria || 'franciscano');
      formData.append('tonalidad', selectedItem.tonalidad || '');
      formData.append('esNacional', selectedItem.esNacional ? 'true' : 'false');
      if (selectedItem.nuevaImagenFile) formData.append('archivo', selectedItem.nuevaImagenFile);

      await api.put(`/cantos/${selectedItem._id || selectedItem.id}`, formData);
      setIsEditModalOpen(false);
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: '¡Canto actualizado!',
        text: 'Los cambios se han guardado exitosamente.',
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
      title: '¿Eliminar canto?',
      text: 'Esta acción no se puede deshacer y el canto será eliminado del cancionero.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#c2410c',
      cancelButtonColor: '#78716c',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (result.isConfirmed) {
      try {
        await api.delete(`/cantos/${id}`);
        await fetchData();
        Swal.fire({
          icon: 'success',
          title: '¡Eliminado!',
          text: 'El canto ha sido eliminado del cancionero.',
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
    setReadItem(null);
    setSelectedItem({
      ...item,
      esNacional: Boolean(item.esNacional || item.es_nacional),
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
            Cancionero Fraterno · {headerFratTitle}
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#7a6f67' }}>
            Explora las letras, partituras y acordes de cantos litúrgicos y de animación.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#ffffff',
              border: '1px solid #e6ddd3',
              borderRadius: '10px',
              padding: '0 12px',
              height: '40px',
              minWidth: '240px',
            }}
          >
            <SearchIcon />
            <input
              type="text"
              placeholder="Buscar por título, autor o letra..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: '0.88rem',
                color: '#1e1610',
                width: '100%',
                padding: 0,
              }}
            />
          </div>

          {esConsejo && (
            <button
              type="button"
              onClick={() => {
                setNewItem(EMPTY_CANTO);
                setIsModalOpen(true);
              }}
              style={{
                backgroundColor: '#c2410c',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '0 16px',
                height: '40px',
                fontWeight: 700,
                fontSize: '0.88rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 1px 3px rgba(194, 65, 12, 0.25)',
              }}
            >
              <span>+</span>
              <span>Nuevo canto</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs categorías */}
      <div style={{ marginBottom: '1.3rem' }}>
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            gap: '4px',
            backgroundColor: '#f4efe9',
            border: '1px solid #e8dfd6',
            borderRadius: '11px',
            padding: '4px',
          }}
        >
          {visibleTabs.map((tab) => {
            const isActive = cantosFilter === tab.id;
            const count =
              tab.id === 'todos'
                ? data.length
                : data.filter((c) => (c.categoria || 'otro').toLowerCase() === tab.id).length;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCantosFilter(tab.id)}
                style={{
                  border: 'none',
                  borderRadius: '8px',
                  padding: '6px 13px',
                  fontSize: '0.82rem',
                  fontWeight: isActive ? 700 : 600,
                  backgroundColor: isActive ? '#2c1e16' : 'transparent',
                  color: isActive ? '#ffffff' : '#5c5047',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Listado */}
      {loading ? (
        <div className="spinner" style={{ margin: '3rem auto' }}></div>
      ) : (
        <CantosList
          filteredData={filteredData}
          setReadItem={setReadItem}
          openEditModal={openEditModal}
          handleDelete={handleDelete}
          canModifyItem={canModifyItem}
          fratMap={fratMap}
        />
      )}

      {/* Modal Nuevo canto al cancionero */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div
            className="modal-content animate-fade"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '600px',
              width: '94%',
              borderRadius: '18px',
              padding: 0,
              overflow: 'hidden',
              backgroundColor: '#ffffff',
            }}
          >
            <div
              style={{
                padding: '1.1rem 1.5rem',
                borderBottom: '1px solid #efe7de',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <MusicNoteIcon />
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1e1610' }}>
                  Nuevo canto al cancionero
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Cerrar"
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: '#6b5e54',
                  fontSize: '1.3rem',
                  lineHeight: 1,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreate}>
              <div style={{ padding: '1.25rem 1.5rem', maxHeight: '75vh', overflowY: 'auto' }}>
                <CantosNewModal newItem={newItem} setNewItem={setNewItem} />
              </div>

              <div
                style={{
                  padding: '0.9rem 1.5rem 1.2rem',
                  borderTop: '1px solid #f1eae2',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #dfd6cd',
                    color: '#4a3f37',
                    borderRadius: '10px',
                    padding: '0.55rem 1.1rem',
                    fontSize: '0.88rem',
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
                    backgroundColor: '#c2410c',
                    border: 'none',
                    color: '#ffffff',
                    borderRadius: '10px',
                    padding: '0.55rem 1.25rem',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.75 : 1,
                  }}
                >
                  {saving ? 'Guardando...' : 'Guardar canto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Editar canto */}
      {isEditModalOpen && selectedItem && (
        <div className="modal-overlay" onClick={() => setIsEditModalOpen(false)}>
          <div
            className="modal-content animate-fade"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '600px',
              width: '94%',
              borderRadius: '18px',
              padding: 0,
              overflow: 'hidden',
              backgroundColor: '#ffffff',
            }}
          >
            <div
              style={{
                padding: '1.1rem 1.5rem',
                borderBottom: '1px solid #efe7de',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <MusicNoteIcon />
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1e1610' }}>
                  Editar canto
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                aria-label="Cerrar"
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: '#6b5e54',
                  fontSize: '1.3rem',
                  lineHeight: 1,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUpdate}>
              <div style={{ padding: '1.25rem 1.5rem', maxHeight: '75vh', overflowY: 'auto' }}>
                <CantosEditModal selectedItem={selectedItem} setSelectedItem={setSelectedItem} />
              </div>

              <div
                style={{
                  padding: '0.9rem 1.5rem 1.2rem',
                  borderTop: '1px solid #f1eae2',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #dfd6cd',
                    color: '#4a3f37',
                    borderRadius: '10px',
                    padding: '0.55rem 1.1rem',
                    fontSize: '0.88rem',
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
                    backgroundColor: '#c2410c',
                    border: 'none',
                    color: '#ffffff',
                    borderRadius: '10px',
                    padding: '0.55rem 1.25rem',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.75 : 1,
                  }}
                >
                  {saving ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Leer Letra */}
      {readItem && (
        <CantoReadModal
          canto={readItem}
          onClose={() => setReadItem(null)}
          onEdit={openEditModal}
          canModify={canModifyItem(readItem)}
          fratMap={fratMap}
        />
      )}
    </div>
  );
};

export default CantosView;
