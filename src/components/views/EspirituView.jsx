import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import EspirituList from '../lists/EspirituList';
import EspirituNewModal from '../EspirituNewModal';
import EspirituEditModal from '../EspirituEditModal';

const EMPTY_ITEM = {
  titulo: '',
  contenido: '',
  tipo: 'oracion',
  categoria: '',
  fuente: '',
  esNacional: false,
};

const EspirituView = ({ user }) => {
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
  const [espirituTab, setEspirituTab] = useState('oracion');
  const [scopeFilter, setScopeFilter] = useState('todos'); // 'todos' | 'nacional' | 'local'

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newItem, setNewItem] = useState(EMPTY_ITEM);
  const [selectedItem, setSelectedItem] = useState(null);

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
      const response = await api.get('/espiritualidad');
      const resData = response.data;
      setData(resData.items || (Array.isArray(resData) ? resData : []));
    } catch (err) {
      console.error('Error fetching espiritualidad:', err);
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

  const filteredData = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    if (!searchTerm.trim()) return list;
    const normalize = (str) =>
      typeof str === 'string'
        ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        : '';
    const term = normalize(searchTerm).trim();
    return list.filter((item) => {
      if (!item) return false;
      return normalize(
        `${item.titulo || ''} ${item.contenido || ''} ${item.categoria || ''} ${item.fuente || ''}`
      ).includes(term);
    });
  }, [data, searchTerm]);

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
      await api.post('/espiritualidad', {
        titulo: newItem.titulo,
        contenido: newItem.contenido,
        tipo: newItem.tipo || 'oracion',
        categoria: newItem.categoria || '',
        fuente: newItem.fuente || '',
        esNacional: Boolean(newItem.esNacional),
      });
      setIsModalOpen(false);
      setNewItem(EMPTY_ITEM);
      await fetchData();
      Swal.fire({
        icon: 'success',
        title: '¡Publicado!',
        text: 'Contenido añadido correctamente.',
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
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
      await api.put(`/espiritualidad/${selectedItem._id || selectedItem.id}`, {
        titulo: selectedItem.titulo,
        contenido: selectedItem.contenido,
        tipo: selectedItem.tipo || 'oracion',
        categoria: selectedItem.categoria || '',
        fuente: selectedItem.fuente || '',
        esNacional: Boolean(selectedItem.esNacional || selectedItem.es_nacional),
      });
      setIsEditModalOpen(false);
      setSelectedItem(null);
      await fetchData();
      Swal.fire({
        icon: 'success',
        title: '¡Actualizado!',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: error.response?.data?.message || error.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: '¿Eliminar contenido?',
      text: 'Esta acción no se puede deshacer.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });
    if (result.isConfirmed) {
      try {
        await api.delete(`/espiritualidad/${id}`);
        await fetchData();
        Swal.fire({
          icon: 'success',
          title: 'Eliminado',
          timer: 1400,
          showConfirmButton: false,
        });
      } catch (err) {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: err.response?.data?.message || err.message,
        });
      }
    }
  };

  const openEditModal = (item) => {
    setSelectedItem({ ...item });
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
            Espiritualidad Franciscana
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#6b5e54' }}>
            Oraciones guía, reflexiones del carisma y lecturas compartidas para{' '}
            {headerFratTitle}.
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
              placeholder="Buscar en Espíritu..."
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
                setNewItem({ ...EMPTY_ITEM, tipo: espirituTab });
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
              <span>Añadir contenido</span>
            </button>
          )}
        </div>
      </div>

      {/* Contenido */}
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
        <EspirituList
          filteredData={filteredData}
          espirituTab={espirituTab}
          setEspirituTab={setEspirituTab}
          scopeFilter={scopeFilter}
          setScopeFilter={setScopeFilter}
          openEditModal={openEditModal}
          handleDelete={handleDelete}
          canModifyItem={canModifyItem}
          fratMap={fratMap}
          headerFratTitle={headerFratTitle}
        />
      )}

      {/* Modal Nuevo */}
      {isModalOpen && (
        <div onClick={() => !saving && setIsModalOpen(false)} style={overlayStyle}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade"
            style={modalCardStyle}
          >
            <div style={modalHeaderStyle}>
              <div>
                <h2 style={modalTitleStyle}>Añadir a Espíritu</h2>
                <p style={modalSubtitleStyle}>
                  Oraciones o textos formativos visibles para tu fraternidad o todo el Perú.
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
              <div style={{ padding: '22px 26px', overflowY: 'auto', flex: 1 }}>
                <EspirituNewModal newItem={newItem} setNewItem={setNewItem} />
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
                  {saving ? 'Publicando...' : 'Publicar contenido'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Editar */}
      {isEditModalOpen && selectedItem && (
        <div onClick={() => !saving && setIsEditModalOpen(false)} style={overlayStyle}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade"
            style={modalCardStyle}
          >
            <div style={modalHeaderStyle}>
              <div>
                <h2 style={modalTitleStyle}>Editar contenido</h2>
                <p style={modalSubtitleStyle}>
                  Oraciones o textos formativos visibles para tu fraternidad o todo el Perú.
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
              <div style={{ padding: '22px 26px', overflowY: 'auto', flex: 1 }}>
                <EspirituEditModal
                  selectedItem={selectedItem}
                  setSelectedItem={setSelectedItem}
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
  maxWidth: '580px',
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

export default EspirituView;
