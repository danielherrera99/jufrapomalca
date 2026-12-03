import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import DocumentosList, { resolveDocumentoCategory } from '../lists/DocumentosList';
import DocumentosNewModal from '../DocumentosNewModal';
import DocumentosEditModal from '../DocumentosEditModal';
import ItemReadModal from '../ItemReadModal';

const TABS_DOCUMENTOS = [
  { id: 'todos', label: 'Todos' },
  { id: 'ccgg', label: 'Constituciones Generales' },
  { id: 'regla_estatuto', label: 'Regla y Estatuto' },
  { id: 'cartas', label: 'Cartas Pastorales' },
  { id: 'otro', label: 'Otro Documento' },
];

const EMPTY_DOC = {
  titulo: '',
  descripcion: '',
  contenido: '',
  tipo: 'regla',
  archivoFile: null,
  esNacional: false,
};

const DocumentosView = () => {
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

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
  const [catFilter, setCatFilter] = useState('todos');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newItem, setNewItem] = useState(EMPTY_DOC);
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
      const response = await api.get('/documentos');
      const resData = response.data;
      setData(resData.documentos || (Array.isArray(resData) ? resData : []));
    } catch (err) {
      console.error('Error fetching documentos:', err);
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
    const res = {
      todos: list.length,
      ccgg: 0,
      regla_estatuto: 0,
      cartas: 0,
      otro: 0,
    };
    list.forEach((item) => {
      const cat = resolveDocumentoCategory(item);
      res[cat.key] = (res[cat.key] || 0) + 1;
    });
    return res;
  }, [data]);

  const filteredData = useMemo(() => {
    let filtered = Array.isArray(data) ? data : [];

    if (catFilter !== 'todos') {
      filtered = filtered.filter((item) => resolveDocumentoCategory(item).key === catFilter);
    }

    if (!searchTerm.trim()) return filtered;

    const normalize = (str) =>
      typeof str === 'string'
        ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        : '';
    const term = normalize(searchTerm).trim();

    return filtered.filter((item) => {
      if (!item) return false;
      const cat = resolveDocumentoCategory(item);
      const haystack = normalize(
        `${item.titulo || ''} ${item.descripcion || ''} ${item.archivoNombre || ''} ${cat.label}`
      );
      return haystack.includes(term);
    });
  }, [data, catFilter, searchTerm]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('titulo', newItem.titulo || '');
      formData.append('descripcion', newItem.descripcion || '');
      formData.append('tipo', newItem.tipo || 'regla');
      formData.append('contenido', newItem.contenido || newItem.descripcion || '');
      if (newItem.esNacional) formData.append('esNacional', 'true');
      if (newItem.archivoFile) formData.append('archivo', newItem.archivoFile);

      await api.post('/documentos', formData);
      setIsModalOpen(false);
      setNewItem(EMPTY_DOC);
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: 'Documento guardado',
        text: 'El documento ha sido agregado a la biblioteca oficial.',
        timer: 1700,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al registrar documento',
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
      formData.append('descripcion', selectedItem.descripcion || '');
      formData.append('tipo', selectedItem.tipo || 'regla');
      formData.append('contenido', selectedItem.contenido || selectedItem.descripcion || '');
      formData.append('esNacional', Boolean(selectedItem.esNacional ?? selectedItem.es_nacional) ? 'true' : 'false');
      if (selectedItem.quitarArchivo) formData.append('quitarArchivo', 'true');
      if (selectedItem.nuevaImagenFile) formData.append('archivo', selectedItem.nuevaImagenFile);

      await api.put(`/documentos/${selectedItem._id || selectedItem.id}`, formData);
      setIsEditModalOpen(false);
      setSelectedItem(null);
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: 'Documento actualizado',
        text: 'Los cambios se guardaron correctamente.',
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al actualizar documento',
        text: error.response?.data?.message || error.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: '¿Eliminar documento?',
      text: 'Este documento dejará de estar disponible en la biblioteca.',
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
        await api.delete(`/documentos/${id}`);
        await fetchData();
        Swal.fire({
          icon: 'success',
          title: 'Documento eliminado',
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

  const openEditModal = (item) => {
    setSelectedItem({
      ...item,
      esNacional: Boolean(item.esNacional ?? item.es_nacional),
      quitarArchivo: false,
    });
    setIsEditModalOpen(true);
  };

  const handleOpenDoc = (item) => {
    setReadItem({ ...item, _fraternidadTitle: headerFratTitle });
    const id = item._id || item.id;
    if (id) {
      api
        .get(`/documentos/${id}?increment=true`)
        .then((res) => {
          if (res.data?.documento) {
            const updated = res.data.documento;
            setReadItem((prev) =>
              prev && (prev._id || prev.id) === id
                ? { ...updated, _fraternidadTitle: headerFratTitle }
                : prev
            );
            setData((prevList) =>
              prevList.map((row) => ((row._id || row.id) === id ? updated : row))
            );
          }
        })
        .catch(() => {});
    }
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
            Documentos · {headerFratTitle}
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#7a6f67' }}>
            Estatutos JUFRA Perú, Constituciones Generales, reglamentos y cartas pastorales.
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
              placeholder="Buscar documentos..."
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
                setNewItem(EMPTY_DOC);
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
              <span>+ Nuevo documento</span>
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
            flexWrap: 'wrap',
            gap: '4px',
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '11px',
            padding: '4px',
          }}
        >
          {TABS_DOCUMENTOS.map((tab) => {
            const active = catFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCatFilter(tab.id)}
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
                {tab.label} ({counts[tab.id] || 0})
              </button>
            );
          })}
        </div>

        <span style={{ fontSize: '0.82rem', color: '#78695e', fontWeight: 500 }}>
          Mostrando <strong style={{ color: '#2c1e16' }}>{filteredData.length}</strong> documentos
        </span>
      </div>

      {/* Grilla */}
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
        <DocumentosList
          filteredData={filteredData}
          setReadItem={setReadItem}
          openEditModal={openEditModal}
          handleDelete={(id) => handleDelete(id)}
          esConsejo={esConsejo}
          onOpenDoc={handleOpenDoc}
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
              maxWidth: '600px',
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
                  <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
                </svg>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1c140f' }}>
                  Nuevo documento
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
                <DocumentosNewModal newItem={newItem} setNewItem={setNewItem} />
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
                  {saving ? 'Guardando...' : 'Guardar documento'}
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
              maxWidth: '600px',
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
                  <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
                </svg>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1c140f' }}>
                  Editar documento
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
                <DocumentosEditModal
                  selectedItem={selectedItem}
                  setSelectedItem={setSelectedItem}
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

      {/* Modal Ver Documento */}
      {readItem && (
        <ItemReadModal
          readItem={readItem}
          setReadItem={setReadItem}
          activeTab="Documentos"
          onEditItem={esConsejo ? openEditModal : undefined}
        />
      )}
    </div>
  );
};

export default DocumentosView;
