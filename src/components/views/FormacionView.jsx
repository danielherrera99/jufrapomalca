import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import FormacionList, { resolveFormacionCategoria, getFormacionAutor, getFormacionTags } from '../lists/FormacionList';
import FormacionNewModal from '../FormacionNewModal';
import FormacionEditModal from '../FormacionEditModal';
import ItemReadModal from '../ItemReadModal';

const TABS_FORMACION = [
  { id: 'todos', label: 'Todos' },
  { id: 'iniciacion', label: 'Iniciación' },
  { id: 'aceptacion', label: 'Aceptación' },
  { id: 'compromiso', label: 'Compromiso' },
  { id: 'carisma', label: 'Carisma' },
];

const FormacionView = () => {
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

  const defaultAuthorName = useMemo(() => {
    if (!storedUser) return '';
    return `${storedUser.nombre || ''} ${storedUser.apellido || ''}`.trim();
  }, [storedUser]);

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
  const [categoriaFilter, setCategoriaFilter] = useState('todos');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newItem, setNewItem] = useState({
    titulo: '',
    autorNombre: '',
    categoria: 'iniciacion',
    descripcion: '',
    contenido: '',
    etiquetas: '',
    archivoFile: null,
    esNacional: false,
  });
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
      const response = await api.get('/formacion');
      const resData = response.data;
      setData(resData.temas || (Array.isArray(resData) ? resData : []));
    } catch (err) {
      console.error('Error fetching formacion:', err);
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
    const result = {
      todos: list.length,
      iniciacion: 0,
      aceptacion: 0,
      compromiso: 0,
      carisma: 0,
    };
    list.forEach((item) => {
      const key = resolveFormacionCategoria(item);
      result[key] = (result[key] || 0) + 1;
    });
    return result;
  }, [data]);

  const filteredData = useMemo(() => {
    let filtered = Array.isArray(data) ? data : [];

    if (categoriaFilter !== 'todos') {
      filtered = filtered.filter((item) => resolveFormacionCategoria(item) === categoriaFilter);
    }

    if (!searchTerm.trim()) return filtered;

    const normalize = (str) =>
      typeof str === 'string'
        ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        : '';
    const term = normalize(searchTerm).trim();

    return filtered.filter((item) => {
      if (!item) return false;
      const tags = getFormacionTags(item).join(' ');
      const autor = getFormacionAutor(item);
      const haystack = normalize(
        `${item.titulo || ''} ${item.descripcion || ''} ${item.contenido || ''} ${tags} ${autor}`
      );
      return haystack.includes(term);
    });
  }, [data, categoriaFilter, searchTerm]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('titulo', newItem.titulo || '');
      formData.append('autorNombre', newItem.autorNombre ?? defaultAuthorName);
      formData.append('categoria', newItem.categoria || 'iniciacion');
      formData.append('descripcion', newItem.descripcion || '');
      formData.append('contenido', newItem.contenido || '');
      const etiqArray = (newItem.etiquetas || '')
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);
      etiqArray.forEach((tag) => formData.append('etiquetas', tag));
      if (newItem.esNacional) formData.append('esNacional', 'true');
      if (newItem.archivoFile) formData.append('archivo', newItem.archivoFile);

      await api.post('/formacion', formData);
      setIsModalOpen(false);
      setNewItem({
        titulo: '',
        autorNombre: defaultAuthorName,
        categoria: 'iniciacion',
        descripcion: '',
        contenido: '',
        etiquetas: '',
        archivoFile: null,
        esNacional: false,
      });
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: 'Material guardado',
        text: 'El tema de formación fue publicado correctamente.',
        timer: 1700,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al crear el material',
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
      formData.append('autorNombre', getFormacionAutor(selectedItem));
      formData.append('categoria', selectedItem.categoria || resolveFormacionCategoria(selectedItem));
      formData.append('descripcion', selectedItem.descripcion || '');
      formData.append('contenido', selectedItem.contenido || '');

      const etiqList =
        typeof selectedItem.etiquetas === 'string'
          ? selectedItem.etiquetas.split(',').map((tag) => tag.trim()).filter(Boolean)
          : Array.isArray(selectedItem.etiquetas)
            ? selectedItem.etiquetas
            : [];
      etiqList.forEach((tag) => formData.append('etiquetas', tag));
      formData.append('esNacional', Boolean(selectedItem.esNacional ?? selectedItem.es_nacional) ? 'true' : 'false');

      if (selectedItem.quitarArchivo) {
        formData.append('quitarArchivo', 'true');
      }
      if (selectedItem.nuevaImagenFile) {
        formData.append('archivo', selectedItem.nuevaImagenFile);
      }

      await api.put(`/formacion/${selectedItem._id || selectedItem.id}`, formData);
      setIsEditModalOpen(false);
      setSelectedItem(null);
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: 'Material actualizado',
        text: 'Los cambios se guardaron correctamente.',
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al actualizar el material',
        text: error.response?.data?.message || error.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: '¿Eliminar material?',
      text: 'Este tema formativo dejará de mostrarse en el plan de estudios.',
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
        await api.delete(`/formacion/${id}`);
        await fetchData();
        Swal.fire({
          icon: 'success',
          title: 'Material eliminado',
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
      categoria: resolveFormacionCategoria(item),
      autorNombre: getFormacionAutor(item),
      esNacional: Boolean(item.esNacional ?? item.es_nacional),
      quitarArchivo: false,
    });
    setIsEditModalOpen(true);
  };

  const handleOpenTopic = (item) => {
    setReadItem({ ...item, _fraternidadTitle: headerFratTitle });
    const id = item._id || item.id;
    if (id) {
      api
        .get(`/formacion/${id}?increment=true`)
        .then((res) => {
          if (res.data?.tema) {
            const updated = res.data.tema;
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
            Formación · {headerFratTitle}
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#7a6f67' }}>
            Plan formativo por etapas, guías de estudio y recursos para animadores.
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
              placeholder="Buscar material o etiqueta..."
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
                setNewItem({
                  titulo: '',
                  autorNombre: defaultAuthorName,
                  categoria: 'iniciacion',
                  descripcion: '',
                  contenido: '',
                  etiquetas: '',
                  archivoFile: null,
                  esNacional: false,
                });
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
              <span>+ Nuevo material</span>
            </button>
          )}
        </div>
      </div>

      {/* Barra de filtros por etapa */}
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
          {TABS_FORMACION.map((tab) => {
            const active = categoriaFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoriaFilter(tab.id)}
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
          Mostrando <strong style={{ color: '#2c1e16' }}>{filteredData.length}</strong> materiales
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
        <FormacionList
          filteredData={filteredData}
          setReadItem={setReadItem}
          openEditModal={openEditModal}
          handleDelete={(id) => handleDelete(id)}
          esConsejo={esConsejo}
          onOpenTopic={handleOpenTopic}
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
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1c140f' }}>
                  Crear nuevo material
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
                <FormacionNewModal newItem={newItem} setNewItem={setNewItem} />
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
                  {saving ? 'Guardando...' : 'Guardar material'}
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
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1c140f' }}>
                  Editar material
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
                <FormacionEditModal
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

      {/* Modal Lector */}
      {readItem && (
        <ItemReadModal
          readItem={readItem}
          setReadItem={setReadItem}
          activeTab="Formacion"
          onEditItem={esConsejo ? openEditModal : undefined}
        />
      )}
    </div>
  );
};

export default FormacionView;
