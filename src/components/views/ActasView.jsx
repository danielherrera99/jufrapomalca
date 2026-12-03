import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import ActasList from '../lists/ActasList';
import ActasNewModal from '../ActasNewModal';
import ActasEditModal from '../ActasEditModal';
import ItemReadModal from '../ItemReadModal';

const TABS_ACTAS = [
  { id: 'todas', label: 'Todas' },
  { id: 'consejo', label: 'Consejo' },
  { id: 'fraternidad', label: 'Fraternidad' },
  { id: 'formacion', label: 'Formación' },
  { id: 'extraordinaria', label: 'Extraordinarias' },
];

const EMPTY_ACTA = {
  titulo: '',
  contenido: '',
  fecha: new Date().toISOString().split('T')[0],
  tipoReunion: 'consejo',
  acuerdoTexto: '',
  esNacional: false,
};

function toDatePayload(raw) {
  if (!raw) return new Date().toISOString();
  const str = String(raw);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return new Date(`${str}T12:00:00`).toISOString();
  }
  const d = new Date(str);
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

const ActasView = () => {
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
  const [actasFilter, setActasFilter] = useState('todas');
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newItem, setNewItem] = useState(EMPTY_ACTA);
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

  const formatSafeDate = (dateStr, fmt = 'dd MMM yyyy') => {
    if (!dateStr) return 'Sin fecha';
    try {
      let parsed;
      if (typeof dateStr === 'string') {
        parsed = dateStr.includes('T') ? parseISO(dateStr) : new Date(`${dateStr}T12:00:00`);
      } else if (dateStr instanceof Date) {
        parsed = dateStr;
      } else {
        parsed = new Date(dateStr);
      }
      if (isNaN(parsed.getTime())) return 'Fecha inválida';
      return format(parsed, fmt, { locale: es });
    } catch {
      return 'Error de fecha';
    }
  };

  const getSafeDateForInput = (dateStr) => {
    if (!dateStr) return '';
    const match = String(dateStr).match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
    try {
      const d = new Date(dateStr);
      return isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
    } catch {
      return '';
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/actas');
      const resData = response.data;
      setData(resData.actas || (Array.isArray(resData) ? resData : []));
    } catch (err) {
      console.error('Error fetching actas:', err);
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
      todas: list.length,
      consejo: 0,
      fraternidad: 0,
      formacion: 0,
      extraordinaria: 0,
    };
    list.forEach((item) => {
      const t = String(item?.tipoReunion || 'consejo').toLowerCase();
      if (res[t] !== undefined) res[t] += 1;
    });
    return res;
  }, [data]);

  const filteredData = useMemo(() => {
    let filtered = Array.isArray(data) ? data : [];

    if (actasFilter !== 'todas') {
      filtered = filtered.filter(
        (item) => String(item?.tipoReunion || 'consejo').toLowerCase() === actasFilter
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
      const acuerdosText = Array.isArray(item.acuerdos)
        ? item.acuerdos.map((a) => a.descripcion || '').join(' ')
        : '';
      const haystack = normalize(
        `${item.titulo || ''} ${item.contenido || ''} ${item.tipoReunion || ''} ${acuerdosText}`
      );
      return haystack.includes(term);
    });
  }, [data, actasFilter, searchTerm]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const parsedAcuerdos = (newItem.acuerdoTexto || '')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .map((desc) => ({ descripcion: desc }));

      const payload = {
        titulo: newItem.titulo,
        contenido: newItem.contenido,
        tipoReunion: newItem.tipoReunion || 'consejo',
        fecha: toDatePayload(newItem.fecha),
        acuerdos: parsedAcuerdos,
        esNacional: Boolean(newItem.esNacional),
      };

      await api.post('/actas', payload);
      setIsModalOpen(false);
      setNewItem(EMPTY_ACTA);
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: 'Acta guardada',
        text: 'El registro oficial de la reunión ha sido guardado.',
        timer: 1700,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al crear el acta',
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
      const parsedAcuerdosEdit = (selectedItem.acuerdoTexto || '')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .map((desc) => ({ descripcion: desc }));

      await api.put(`/actas/${selectedItem._id || selectedItem.id}`, {
        titulo: selectedItem.titulo,
        contenido: selectedItem.contenido,
        tipoReunion: selectedItem.tipoReunion,
        fecha: toDatePayload(selectedItem.fecha),
        acuerdos: parsedAcuerdosEdit,
        esNacional: Boolean(selectedItem.esNacional ?? selectedItem.es_nacional),
      });

      setIsEditModalOpen(false);
      setSelectedItem(null);
      await fetchData();

      Swal.fire({
        icon: 'success',
        title: 'Acta actualizada',
        text: 'Los cambios y acuerdos han sido guardados.',
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al actualizar el acta',
        text: error.response?.data?.message || error.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: '¿Eliminar acta?',
      text: 'Esta acción no se puede deshacer y eliminará el acta oficial.',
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
        await api.delete(`/actas/${id}`);
        await fetchData();
        Swal.fire({
          icon: 'success',
          title: 'Acta eliminada',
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
    const acuerdoTexto = Array.isArray(item.acuerdos)
      ? item.acuerdos.map((a) => a.descripcion || '').filter(Boolean).join('\n')
      : '';
    setSelectedItem({
      ...item,
      acuerdoTexto,
      esNacional: Boolean(item.esNacional ?? item.es_nacional),
    });
    setIsEditModalOpen(true);
  };

  const handleOpenActa = (item) => {
    setReadItem({ ...item, _fraternidadTitle: headerFratTitle });
    const id = item._id || item.id;
    if (id) {
      api
        .get(`/actas/${id}?increment=true`)
        .then((res) => {
          if (res.data?.acta) {
            const updated = res.data.acta;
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
            Actas · {headerFratTitle}
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#7a6f67' }}>
            Registro oficial de acuerdos, reuniones ordinarias y asambleas fraternas.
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
              placeholder="Buscar actas o acuerdos..."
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
                setNewItem(EMPTY_ACTA);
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
              <span>+ Nueva acta</span>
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
          {TABS_ACTAS.map((tab) => {
            const active = actasFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActasFilter(tab.id)}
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
          Mostrando <strong style={{ color: '#2c1e16' }}>{filteredData.length}</strong> actas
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
        <ActasList
          filteredData={filteredData}
          formatSafeDate={formatSafeDate}
          setReadItem={setReadItem}
          openEditModal={openEditModal}
          handleDelete={(id) => handleDelete(id)}
          esConsejo={esConsejo}
          onOpenActa={handleOpenActa}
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
                  <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" x2="8" y1="13" y2="13" />
                  <line x1="16" x2="8" y1="17" y2="17" />
                </svg>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1c140f' }}>
                  Crear nueva acta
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
                <ActasNewModal newItem={newItem} setNewItem={setNewItem} />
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
                  {saving ? 'Guardando...' : 'Guardar acta'}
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
                  <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" x2="8" y1="13" y2="13" />
                  <line x1="16" x2="8" y1="17" y2="17" />
                </svg>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1c140f' }}>
                  Editar acta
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
                <ActasEditModal
                  selectedItem={selectedItem}
                  setSelectedItem={setSelectedItem}
                  getSafeDateForInput={getSafeDateForInput}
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

      {/* Modal Lector de Acta */}
      {readItem && (
        <ItemReadModal
          readItem={readItem}
          setReadItem={setReadItem}
          activeTab="Actas"
          formatSafeDate={formatSafeDate}
          onEditItem={esConsejo ? openEditModal : undefined}
        />
      )}
    </div>
  );
};

export default ActasView;
