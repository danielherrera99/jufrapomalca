import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import { Image as ImageIcon, Search, X } from 'lucide-react';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import GaleriaList from '../lists/GaleriaList';
import GaleriaNewModal from '../GaleriaNewModal';
import GaleriaReadModal from '../GaleriaReadModal';
import { GALERIA_CATEGORIAS, normalizeGaleriaCategory } from '../GaleriaCoverArt';
import SafeImage from '../SafeImage';

const EMPTY_RECUERDO = {
  titulo: '',
  descripcion: '',
  fecha: new Date().toISOString().split('T')[0],
  categoria: 'general',
  archivoFile: null,
  esNacional: false,
};

function toDateInput(raw) {
  if (!raw) return '';
  const match = String(raw).match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  try {
    const d = new Date(raw);
    return isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
  } catch {
    return '';
  }
}

function toDatePayload(raw) {
  if (!raw) return new Date().toISOString();
  const str = String(raw);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return new Date(`${str}T12:00:00`).toISOString();
  }
  const d = new Date(str);
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

const GaleriaModalShell = ({ title, submitLabel, saving, onClose, onSubmit, children }) => (
  <div
    onClick={onClose}
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 1200,
      backgroundColor: 'rgba(28, 20, 15, 0.45)',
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
        maxWidth: '550px',
        maxHeight: '92vh',
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        border: '1px solid #e8dfd6',
        boxShadow: '0 24px 50px rgba(28, 20, 15, 0.25)',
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
          padding: '18px 24px',
          borderBottom: '1px solid #f0e8e0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ImageIcon size={19} color="#c2410c" />
          <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#1c140f' }}>
            {title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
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
        onSubmit={onSubmit}
        style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}
      >
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>{children}</div>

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
            onClick={onClose}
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
            {saving ? 'Guardando...' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  </div>
);

const GaleriaView = ({ ActivityIndicator }) => {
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
  const [categoriaFilter, setCategoriaFilter] = useState('todos');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newItem, setNewItem] = useState(EMPTY_RECUERDO);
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
      const response = await api.get('/galeria');
      const resData = response.data;
      setData(resData.galeria || (Array.isArray(resData) ? resData : []));
    } catch (err) {
      console.error('Error fetching galeria:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData, selectedFraternidadId]);

  useEffect(() => {
    const onFratChange = () => fetchData();
    window.addEventListener('fraternidad_changed', onFratChange);
    return () => window.removeEventListener('fraternidad_changed', onFratChange);
  }, [fetchData]);

  const categoryCounts = useMemo(() => {
    const counts = { todos: data.length };
    for (const c of GALERIA_CATEGORIAS) counts[c.id] = 0;
    for (const item of data) {
      const norm = normalizeGaleriaCategory(item?.categoria);
      counts[norm] = (counts[norm] || 0) + 1;
    }
    return counts;
  }, [data]);

  const filteredData = useMemo(() => {
    const normalize = (str) =>
      typeof str === 'string'
        ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        : '';
    const term = normalize(searchTerm).trim();

    return data.filter((item) => {
      if (!item) return false;
      const normCat = normalizeGaleriaCategory(item.categoria);
      if (categoriaFilter !== 'todos' && normCat !== categoriaFilter) return false;
      if (!term) return true;

      const author = `${item.subidoPor?.nombre || ''} ${item.subidoPor?.apellido || ''}`;
      const haystack = normalize(`${item.titulo || ''} ${item.descripcion || ''} ${author}`);
      return haystack.includes(term);
    });
  }, [data, categoriaFilter, searchTerm]);

  const handleOpenItem = async (item) => {
    const id = item.id || item._id;
    const optimisticVistas = (Number(item.vistas) || 0) + 1;
    setReadItem({ ...item, vistas: optimisticVistas });
    setData((prev) =>
      prev.map((row) => ((row.id || row._id) === id ? { ...row, vistas: optimisticVistas } : row))
    );

    try {
      await api.post(`/galeria/${id}/vista`);
    } catch {
      // Silencioso si falla tracking de vista
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('titulo', newItem.titulo || '');
      formData.append('descripcion', newItem.descripcion || '');
      formData.append('fecha', toDatePayload(newItem.fecha));
      formData.append('categoria', newItem.categoria || 'general');
      formData.append('esNacional', newItem.esNacional ? 'true' : 'false');
      if (newItem.archivoFile) formData.append('archivo', newItem.archivoFile);

      await api.post('/galeria', formData);
      setIsModalOpen(false);
      setNewItem(EMPTY_RECUERDO);
      await fetchData();
      Swal.fire({
        icon: 'success',
        title: 'Recuerdo publicado',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al subir recuerdo',
        text: error.response?.data?.message || error.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (item) => {
    setSelectedItem({
      ...item,
      fecha: toDateInput(item.fecha),
      categoria: normalizeGaleriaCategory(item.categoria),
      archivoFile: null,
      quitarArchivo: false,
      esNacional: Boolean(item.esNacional ?? item.es_nacional),
    });
    setIsEditModalOpen(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    setSaving(true);
    try {
      const id = selectedItem.id || selectedItem._id;
      const formData = new FormData();
      formData.append('titulo', selectedItem.titulo || '');
      formData.append('descripcion', selectedItem.descripcion || '');
      formData.append('fecha', toDatePayload(selectedItem.fecha));
      formData.append('categoria', selectedItem.categoria || 'general');
      formData.append('esNacional', selectedItem.esNacional ? 'true' : 'false');
      if (selectedItem.quitarArchivo) formData.append('quitarArchivo', 'true');
      if (selectedItem.archivoFile) formData.append('archivo', selectedItem.archivoFile);

      await api.put(`/galeria/${id}`, formData);
      setIsEditModalOpen(false);
      setSelectedItem(null);
      await fetchData();
      Swal.fire({
        icon: 'success',
        title: 'Recuerdo actualizado',
        timer: 1500,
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

  const handleDelete = async (item) => {
    const result = await Swal.fire({
      title: '¿Eliminar recuerdo?',
      text: `Se eliminará "${item.titulo}" de la galería.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: '#6b5e54',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (!result.isConfirmed) return;
    try {
      await api.delete(`/galeria/${item.id || item._id}`);
      await fetchData();
      Swal.fire({
        icon: 'success',
        title: 'Recuerdo eliminado',
        timer: 1400,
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
            Galería de Recuerdos · {headerFratTitle}
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#6b5e54' }}>
            Álbumes fotográficos y videos de encuentros, retiros, misiones y celebraciones.
          </p>
        </div>

        {esConsejo && (
          <button
            type="button"
            onClick={() => {
              setNewItem({
                ...EMPTY_RECUERDO,
                fecha: new Date().toISOString().split('T')[0],
              });
              setIsModalOpen(true);
            }}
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
            <span>Subir imagen</span>
          </button>
        )}
      </div>

      {/* ── BUSCADOR Y PESTAÑAS DE CATEGORÍAS ── */}
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e8dfd6',
          borderRadius: '14px',
          padding: '12px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            padding: '8px 13px',
            borderRadius: '10px',
            border: '1px solid #ece3da',
            backgroundColor: '#fcfaf8',
          }}
        >
          <Search size={15} color="#8a7c70" style={{ flexShrink: 0 }} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar imágenes por título, descripción o autor..."
            style={{
              border: 'none',
              outline: 'none',
              background: 'transparent',
              width: '100%',
              fontSize: '0.84rem',
              color: '#1c140f',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {[
            { id: 'todos', label: `Todos (${categoryCounts.todos || 0})` },
            ...GALERIA_CATEGORIAS.map((cat) => ({
              id: cat.id,
              label: `${cat.label} (${categoryCounts[cat.id] || 0})`,
            })),
          ].map((tab) => {
            const active = categoriaFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoriaFilter(tab.id)}
                style={{
                  border: 'none',
                  padding: '6px 13px',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: active ? 700 : 500,
                  backgroundColor: active ? '#2c1e16' : 'transparent',
                  color: active ? '#ffffff' : '#5a4d43',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── GRID DE TARJETAS ── */}
      {loading ? (
        ActivityIndicator ? (
          <ActivityIndicator />
        ) : (
          <div style={{ padding: '48px', textAlign: 'center', color: '#6b5e54' }}>
            Cargando recuerdos...
          </div>
        )
      ) : (
        <GaleriaList
          filteredData={filteredData}
          SafeImage={SafeImage}
          esConsejo={esConsejo}
          esSuperAdmin={esSuperAdmin}
          onOpenItem={handleOpenItem}
          onEditItem={openEditModal}
          onDeleteItem={handleDelete}
        />
      )}

      {/* ── MODAL SUBIR ── */}
      {isModalOpen && (
        <GaleriaModalShell
          title="Subir a Galería"
          submitLabel="Guardar imagen"
          saving={saving}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleCreate}
        >
          <GaleriaNewModal newItem={newItem} setNewItem={setNewItem} />
        </GaleriaModalShell>
      )}

      {/* ── MODAL EDITAR ── */}
      {isEditModalOpen && selectedItem && (
        <GaleriaModalShell
          title="Editar recuerdo"
          submitLabel="Guardar cambios"
          saving={saving}
          onClose={() => setIsEditModalOpen(false)}
          onSubmit={handleUpdate}
        >
          <GaleriaNewModal newItem={selectedItem} setNewItem={setSelectedItem} isEdit />
        </GaleriaModalShell>
      )}

      {/* ── MODAL VER RECUERDO ── */}
      {readItem && (
        <GaleriaReadModal
          item={readItem}
          canModify={esConsejo && (esSuperAdmin || !(readItem.esNacional ?? readItem.es_nacional))}
          onClose={() => setReadItem(null)}
          onEdit={openEditModal}
        />
      )}
    </div>
  );
};

export default GaleriaView;
