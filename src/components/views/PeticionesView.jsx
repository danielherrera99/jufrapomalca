import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import PeticionesList from '../lists/PeticionesList';
import PeticionesNewModal from '../PeticionesNewModal';

const EMPTY_PETICION = {
  motivo: 'Salud',
  contenido: '',
  anonimo: false,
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

const ModalHeartIcon = () => (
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
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </svg>
);

const PeticionesView = ({ user }) => {
  const storedUser = useMemo(() => {
    if (user) return user;
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, [user]);

  const loggedUserId = storedUser?._id || storedUser?.id;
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
  const [activeFilter, setActiveFilter] = useState('todas'); // 'todas' | 'en_oracion' | 'atendidas' | 'anonimas'

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newItem, setNewItem] = useState(EMPTY_PETICION);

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
      const response = await api.get('/peticiones');
      const resData = response.data;
      setData(resData.peticiones || (Array.isArray(resData) ? resData : []));
    } catch (err) {
      console.error('Error fetching peticiones:', err);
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

  const totalOraciones = useMemo(() => {
    return (Array.isArray(data) ? data : []).reduce(
      (sum, item) => sum + (Array.isArray(item?.oraciones) ? item.oraciones.length : 0),
      0
    );
  }, [data]);

  const counts = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    return {
      todas: list.length,
      enOracion: list.filter((p) => !p.atendida).length,
      atendidas: list.filter((p) => Boolean(p.atendida)).length,
      anonimas: list.filter((p) => Boolean(p.anonimo)).length,
    };
  }, [data]);

  const filteredData = useMemo(() => {
    const list = Array.isArray(data) ? data : [];

    const byTab = list.filter((item) => {
      if (!item) return false;
      if (activeFilter === 'en_oracion') return !item.atendida;
      if (activeFilter === 'atendidas') return Boolean(item.atendida);
      if (activeFilter === 'anonimas') return Boolean(item.anonimo);
      return true;
    });

    if (!searchTerm.trim()) return byTab;

    const normalize = (str) =>
      typeof str === 'string'
        ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        : '';
    const term = normalize(searchTerm).trim();

    return byTab.filter((item) => {
      const authorText = item.anonimo
        ? 'hermano anonimo confidencial'
        : `${item.autor?.nombre || ''} ${item.autor?.apellido || ''}`;
      const scopeText =
        item.esNacional || item.es_nacional
          ? 'alcance nacional'
          : fratMap[item.fraternidadId || item.fraternidad_id] || '';
      return normalize(
        `${item.contenido || ''} ${item.motivo || ''} ${authorText} ${scopeText}`
      ).includes(term);
    });
  }, [data, activeFilter, searchTerm, fratMap]);

  const canModifyItem = useCallback(
    (item) => {
      if (!item) return false;
      const autorId = item.autor?._id || item.autor?.id || item.autor_id || item.autor;
      const esAutor = loggedUserId && autorId && String(autorId) === String(loggedUserId);
      if (esAutor) return true;
      if (esSuperAdmin) return true;
      if (esConsejo) return !(item.esNacional || item.es_nacional);
      return false;
    },
    [loggedUserId, esSuperAdmin, esConsejo]
  );

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newItem.contenido || !newItem.contenido.trim()) return;
    setSaving(true);
    try {
      const response = await api.post('/peticiones', {
        motivo: newItem.motivo || 'Salud',
        contenido: newItem.contenido.trim(),
        anonimo: Boolean(newItem.anonimo),
        esNacional: Boolean(newItem.esNacional),
      });
      const created = response.data?.peticion;
      if (created) {
        setData((prev) => [created, ...prev]);
      } else {
        await fetchData();
      }
      setIsModalOpen(false);
      setNewItem(EMPTY_PETICION);
      Swal.fire({
        icon: 'success',
        title: 'Petición guardada',
        text: 'Tu intención fue confiada a la comunidad.',
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo guardar',
        text: error.response?.data?.message || error.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleOrar = async (id, e) => {
    if (e) e.stopPropagation();
    if (!loggedUserId) return;

    const prevData = data;
    setData((curr) =>
      curr.map((p) => {
        if (String(p._id || p.id) !== String(id)) return p;
        const oraciones = Array.isArray(p.oraciones) ? p.oraciones : [];
        const yaOro = oraciones.some((o) => {
          const uId = typeof o.usuario === 'object' ? (o.usuario?._id || o.usuario?.id) : o.usuario;
          return uId && String(uId) === String(loggedUserId);
        });
        const nextOraciones = yaOro
          ? oraciones.filter((o) => {
              const uId =
                typeof o.usuario === 'object' ? (o.usuario?._id || o.usuario?.id) : o.usuario;
              return String(uId) !== String(loggedUserId);
            })
          : [{ usuario: loggedUserId, fecha: new Date().toISOString() }, ...oraciones];
        return { ...p, oraciones: nextOraciones };
      })
    );

    try {
      const response = await api.put(`/peticiones/${id}/orar`);
      if (Array.isArray(response.data?.oraciones)) {
        setData((curr) =>
          curr.map((p) =>
            String(p._id || p.id) === String(id) ? { ...p, oraciones: response.data.oraciones } : p
          )
        );
      }
    } catch (error) {
      console.error('Error al registrar oración:', error);
      setData(prevData);
    }
  };

  const handleToggleAtender = async (item, e) => {
    if (e) e.stopPropagation();
    const id = item._id || item.id;
    const nextState = !Boolean(item.atendida);

    const prevData = data;
    setData((curr) =>
      curr.map((p) => (String(p._id || p.id) === String(id) ? { ...p, atendida: nextState } : p))
    );

    try {
      await api.put(`/peticiones/${id}/atender`, { atendida: nextState });
    } catch (error) {
      setData(prevData);
      Swal.fire({
        icon: 'error',
        title: 'No se pudo actualizar',
        text: error.response?.data?.message || error.message,
      });
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: '¿Eliminar petición?',
      text: 'Esta intención de oración se eliminará de forma permanente.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#c2410c',
      cancelButtonColor: '#78716c',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (!result.isConfirmed) return;

    try {
      await api.delete(`/peticiones/${id}`);
      setData((curr) => curr.filter((p) => String(p._id || p.id) !== String(id)));
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al eliminar',
        text: err.response?.data?.message || err.message,
      });
    }
  };

  const tabs = [
    { key: 'todas', label: `Todas (${counts.todas})` },
    { key: 'en_oracion', label: `En oración (${counts.enOracion})` },
    { key: 'atendidas', label: `Atendidas (${counts.atendidas})` },
    { key: 'anonimas', label: `Anónimas (${counts.anonimas})` },
  ];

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
            Peticiones de Oración
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#7a6f67' }}>
            Intenciones confiadas por la comunidad y los hermanos · {totalOraciones} oraciones
            elevadas en {headerFratTitle}.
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
              placeholder="Buscar peticiones o hermanos..."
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

          <button
            type="button"
            onClick={() => {
              setNewItem(EMPTY_PETICION);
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
            <span>Nueva petición</span>
          </button>
        </div>
      </div>

      {/* Tabs de estado */}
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
          {tabs.map((tab) => {
            const isActive = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveFilter(tab.key)}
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
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Lista de tarjetas */}
      {loading ? (
        <div className="spinner" style={{ margin: '3rem auto' }}></div>
      ) : (
        <PeticionesList
          filteredData={filteredData}
          loggedUserId={loggedUserId}
          canModifyItem={canModifyItem}
          fratMap={fratMap}
          handleOrar={handleOrar}
          handleToggleAtender={handleToggleAtender}
          handleDelete={handleDelete}
        />
      )}

      {/* Modal Crear nueva petición */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div
            className="modal-content animate-fade"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '560px',
              width: '94%',
              borderRadius: '18px',
              padding: 0,
              overflow: 'hidden',
              backgroundColor: '#ffffff',
            }}
          >
            <div
              style={{
                padding: '1.15rem 1.5rem',
                borderBottom: '1px solid #efe7de',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <ModalHeartIcon />
                <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700, color: '#1e1610' }}>
                  Crear nueva petición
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
              <div style={{ padding: '1.3rem 1.5rem' }}>
                <PeticionesNewModal newItem={newItem} setNewItem={setNewItem} />
              </div>

              <div
                style={{
                  padding: '0.95rem 1.5rem 1.25rem',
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
                    padding: '0.58rem 1.15rem',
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
                    padding: '0.58rem 1.25rem',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.75 : 1,
                  }}
                >
                  {saving ? 'Guardando...' : 'Guardar petición'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PeticionesView;
