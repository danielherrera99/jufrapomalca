import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import HistorialHermanoModal from '../HistorialHermanoModal';

const EMPTY_FICHA = {
  dni: '',
  nombres: '',
  apellidoPaterno: '',
  apellidoMaterno: '',
  sexo: '',
  fechaNacimiento: '',
  email: '',
  telefono: '',
  direccion: '',
  distrito: '',
  parroquia: '',
  ocupacion: '',
  tallaPolo: '',
  alergias: '',
  tipoSangre: '',
  condicionesMedicas: '',
  nombreContactoEmergencia: '',
  contactoEmergencia: '',
  parentescoContactoEmergencia: '',
  fraternidadId: '',
  anioNifra: '',
  anioAdofra: '',
  fechaIngreso: '',
  fechaIniciacion: '',
  fechaAceptacion: '',
  fechaComprometido: '',
  fechaRenovacion: '',
  etapaActual: 'aspirante',
  sacramentos: '',
  ministeriosTalentos: '',
  estadoActual: 'activo',
  fraternidadAnterior: '',
  fechaEgresoMotivo: '',
  observaciones: '',
};

const ETAPA_BADGES = {
  aspirante: { label: 'Aspirante', bg: '#f1f5f9', color: '#475569' },
  iniciado: { label: 'Iniciado', bg: '#dcfce7', color: '#15803d' },
  en_formacion: { label: 'En Formación', bg: '#fef3c7', color: '#b45309' },
  promesado: { label: 'Promesado', bg: '#ffedd5', color: '#c2410c' },
};

const ESTADO_BADGES = {
  activo: { label: 'Activo', bg: '#ecfdf5', color: '#15803d', border: '#bbf7d0' },
  intermitente: { label: 'Intermitente', bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
  retirado: { label: 'Retirado', bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
  traslado: { label: 'Traslado', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  ofs: { label: 'Pasó a OFS', bg: '#faf5ff', color: '#7e22ce', border: '#e9d5ff' },
};

const ESTADOS_TABS = [
  { key: 'todos', label: 'Todos' },
  { key: 'activo', label: 'Activos' },
  { key: 'intermitente', label: 'Intermitentes' },
  { key: 'retirado', label: 'Retirados' },
  { key: 'traslado', label: 'Traslados' },
  { key: 'ofs', label: 'OFS' },
];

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

function getInitials(item) {
  const n = (item.nombres || '').trim();
  const a = (item.apellidoPaterno || '').trim();
  if (n && a) return `${n.charAt(0)}${a.charAt(0)}`.toUpperCase();
  return (n || a || 'JF').slice(0, 2).toUpperCase();
}

const HistorialHermanosView = ({ user }) => {
  const storedUser = useMemo(() => {
    if (user) return user;
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, [user]);

  const esSuperAdmin = ['superadmin', 'admin_nacional'].includes(storedUser?.rol);
  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('todos');
  const [etapaFilter, setEtapaFilter] = useState('todas');
  const [cuentaFilter, setCuentaFilter] = useState('todas');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FICHA);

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
      const response = await api.get('/historial-hermanos');
      setItems(response.data?.historial || []);
    } catch (err) {
      console.error('Error cargando historial de hermanos:', err);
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

  const filteredItems = useMemo(() => {
    return (Array.isArray(items) ? items : []).filter((item) => {
      if (!item) return false;
      if (estadoFilter !== 'todos' && item.estadoActual !== estadoFilter) return false;
      if (etapaFilter !== 'todas' && item.etapaActual !== etapaFilter) return false;
      if (cuentaFilter === 'si' && !item.tieneCuenta) return false;
      if (cuentaFilter === 'no' && item.tieneCuenta) return false;
      if (cuentaFilter === 'pendiente' && (!item.tieneCuenta || item.usuarioActivo)) return false;

      if (!searchTerm.trim()) return true;
      const normalize = (str) =>
        typeof str === 'string'
          ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
          : '';
      const term = normalize(searchTerm).trim();
      const hay = normalize(
        `${item.dni || ''} ${item.nombres || ''} ${item.apellidoPaterno || ''} ${item.apellidoMaterno || ''} ${item.email || ''} ${item.telefono || ''} ${item.parroquia || ''} ${item.username || ''}`
      );
      return hay.includes(term);
    });
  }, [items, estadoFilter, etapaFilter, cuentaFilter, searchTerm]);

  const counts = useMemo(() => {
    const list = Array.isArray(items) ? items : [];
    const byEstado = { todos: list.length };
    ESTADOS_TABS.forEach((t) => {
      if (t.key !== 'todos') {
        byEstado[t.key] = list.filter((i) => i.estadoActual === t.key).length;
      }
    });
    return byEstado;
  }, [items]);

  const openNewModal = () => {
    const defaultFrat =
      selectedFraternidadId && selectedFraternidadId !== 'all-peru' && selectedFraternidadId !== 'all'
        ? selectedFraternidadId
        : storedUser?.fraternidadId || POMALCA_ID;
    setEditingId(null);
    setForm({ ...EMPTY_FICHA, fraternidadId: defaultFrat });
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id || item._id);
    setForm({
      ...EMPTY_FICHA,
      ...item,
      fraternidadId: item.fraternidadId || item.fraternidad_id || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/historial-hermanos/${editingId}`, form);
        Swal.fire({
          icon: 'success',
          title: 'Ficha actualizada',
          text: 'Los datos y la cuenta vinculada se sincronizaron correctamente.',
          timer: 1700,
          showConfirmButton: false,
        });
      } else {
        await api.post('/historial-hermanos', form);
        Swal.fire({
          icon: 'success',
          title: 'Ficha registrada',
          text: 'El hermano quedó registrado en el padrón maestro.',
          timer: 1700,
          showConfirmButton: false,
        });
      }
      setIsModalOpen(false);
      await fetchData();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo guardar',
        text: err.response?.data?.message || err.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const res = await Swal.fire({
      title: '¿Eliminar ficha?',
      text: `Se eliminará la ficha de ${item.nombres} ${item.apellidoPaterno} (DNI ${item.dni}) del padrón maestro.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#c2410c',
      cancelButtonColor: '#78716c',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });
    if (!res.isConfirmed) return;

    try {
      await api.delete(`/historial-hermanos/${item.id || item._id}`);
      await fetchData();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al eliminar',
        text: err.response?.data?.message || err.message,
      });
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const response = await api.get('/historial-hermanos/exportar', {
        params: {
          estadoActual: estadoFilter,
          etapaActual: etapaFilter,
          tieneCuenta: cuentaFilter,
          search: searchTerm.trim() || undefined,
        },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'historial_hermanos_jufra.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo exportar',
        text: err.response?.data?.message || err.message,
      });
    } finally {
      setExporting(false);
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
            Padrón Maestro · Historial de Hermanos
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#7a6f67' }}>
            Censo oficial y ficha integral de {headerFratTitle} · {items.length} fichas registradas.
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
              placeholder="Buscar DNI, nombre, correo..."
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
            onClick={handleExportExcel}
            disabled={exporting}
            style={{
              backgroundColor: '#ecfdf5',
              color: '#15803d',
              border: '1px solid #bbf7d0',
              borderRadius: '10px',
              padding: '0 14px',
              height: '40px',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: exporting ? 'wait' : 'pointer',
            }}
          >
            {exporting ? 'Exportando...' : '📊 Exportar Excel'}
          </button>

          <button
            type="button"
            onClick={openNewModal}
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
            <span>Nueva ficha</span>
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.3rem',
        }}
      >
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
          {ESTADOS_TABS.map((t) => {
            const active = estadoFilter === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setEstadoFilter(t.key)}
                style={{
                  border: 'none',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontSize: '0.82rem',
                  fontWeight: active ? 700 : 600,
                  backgroundColor: active ? '#2c1e16' : 'transparent',
                  color: active ? '#ffffff' : '#5c5047',
                  cursor: 'pointer',
                }}
              >
                {t.label} ({counts[t.key] || 0})
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <select
            value={etapaFilter}
            onChange={(e) => setEtapaFilter(e.target.value)}
            style={{
              width: 'auto',
              padding: '7px 12px',
              borderRadius: '9px',
              border: '1px solid #e5dcd3',
              backgroundColor: '#ffffff',
              color: '#3b3029',
              fontSize: '0.82rem',
              fontWeight: 600,
            }}
          >
            <option value="todas">Todas las etapas</option>
            <option value="aspirante">Aspirante</option>
            <option value="iniciado">Iniciado</option>
            <option value="en_formacion">En Formación</option>
            <option value="promesado">Promesado</option>
          </select>

          <select
            value={cuentaFilter}
            onChange={(e) => setCuentaFilter(e.target.value)}
            style={{
              width: 'auto',
              padding: '7px 12px',
              borderRadius: '9px',
              border: '1px solid #e5dcd3',
              backgroundColor: '#ffffff',
              color: '#3b3029',
              fontSize: '0.82rem',
              fontWeight: 600,
            }}
          >
            <option value="todas">Cuenta: Todas</option>
            <option value="si">Con cuenta en sistema</option>
            <option value="pendiente">Pendiente de aprobación</option>
            <option value="no">Sin cuenta todavía</option>
          </select>
        </div>
      </div>

      {/* Grilla de fichas */}
      {loading ? (
        <div className="spinner" style={{ margin: '3rem auto' }}></div>
      ) : filteredItems.length === 0 ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '14px',
            padding: '3rem 1.5rem',
            textAlign: 'center',
            color: '#7a6f67',
          }}
        >
          No se encontraron fichas en el padrón maestro con los filtros actuales.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))',
            gap: '1.1rem',
          }}
        >
          {filteredItems.map((item) => {
            const etapaB = ETAPA_BADGES[item.etapaActual] || ETAPA_BADGES.aspirante;
            const estadoB = ESTADO_BADGES[item.estadoActual] || ESTADO_BADGES.activo;
            const cuentaBadge = !item.tieneCuenta
              ? { label: 'Sin cuenta', bg: '#f4efe9', color: '#7a6f67' }
              : item.usuarioActivo
                ? { label: 'Cuenta activa', bg: '#ecfdf5', color: '#15803d' }
                : { label: 'Pendiente aprob.', bg: '#fffbeb', color: '#b45309' };

            return (
              <article
                key={item.id || item._id}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e8dfd6',
                  borderRadius: '14px',
                  padding: '1.15rem 1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 1px 2px rgba(44, 30, 22, 0.03)',
                }}
              >
                <div>
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '10px',
                        backgroundColor: '#523522',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        flexShrink: 0,
                      }}
                    >
                      {getInitials(item)}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <h4
                        style={{
                          margin: 0,
                          fontSize: '0.96rem',
                          fontWeight: 800,
                          color: '#1e1610',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.nombres} {item.apellidoPaterno} {item.apellidoMaterno || ''}
                      </h4>
                      <div style={{ fontSize: '0.78rem', color: '#8a7e75', marginTop: '2px' }}>
                        DNI: <strong style={{ color: '#3b3029' }}>{item.dni}</strong>
                        {item.edad !== null && item.edad !== undefined ? ` · ${item.edad} años` : ''}
                      </div>
                    </div>
                  </div>

                  {/* Badges */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '6px',
                      marginTop: '0.8rem',
                      marginBottom: '0.75rem',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: '7px',
                        backgroundColor: etapaB.bg,
                        color: etapaB.color,
                      }}
                    >
                      {etapaB.label}
                    </span>
                    <span
                      style={{
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: '7px',
                        backgroundColor: estadoB.bg,
                        color: estadoB.color,
                        border: `1px solid ${estadoB.border}`,
                      }}
                    >
                      {estadoB.label}
                    </span>
                    <span
                      style={{
                        fontSize: '0.73rem',
                        fontWeight: 600,
                        padding: '3px 9px',
                        borderRadius: '7px',
                        backgroundColor: cuentaBadge.bg,
                        color: cuentaBadge.color,
                      }}
                    >
                      {cuentaBadge.label}
                    </span>
                  </div>

                  {/* Details */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      fontSize: '0.8rem',
                      color: '#5c5047',
                      marginBottom: '0.95rem',
                    }}
                  >
                    {item.fraternidadNombre && (
                      <div>🏛️ {item.fraternidadNombre}</div>
                    )}
                    {(item.telefono || item.email) && (
                      <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {[item.telefono ? `📱 ${item.telefono}` : '', item.email ? `📧 ${item.email}` : '']
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                    {(item.anioNifra || item.anioAdofra) && (
                      <div style={{ color: '#8a7e75' }}>
                        {[item.anioNifra ? `NIFRA ${item.anioNifra}` : '', item.anioAdofra ? `ADOFRA ${item.anioAdofra}` : '']
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                    {(item.tipoSangre || item.alergias) && (
                      <div style={{ color: '#991b1b', fontSize: '0.77rem' }}>
                        🩺 {[item.tipoSangre ? `Sangre: ${item.tipoSangre}` : '', item.alergias ? `Alergias: ${item.alergias}` : '']
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div
                  style={{
                    borderTop: '1px solid #f1eae2',
                    paddingTop: '0.75rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    style={{
                      flex: 1,
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #ebe1d6',
                      backgroundColor: '#f7f2ec',
                      color: '#3b3029',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    ✏️ Editar ficha completa
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #fecaca',
                      backgroundColor: '#fff5f5',
                      color: '#dc2626',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    🗑️
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <HistorialHermanoModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        isEditing={Boolean(editingId)}
        form={form}
        setForm={setForm}
        onSubmit={handleSave}
        saving={saving}
        fraternidades={fraternidades}
        esSuperAdmin={esSuperAdmin}
      />
    </div>
  );
};

export default HistorialHermanosView;
