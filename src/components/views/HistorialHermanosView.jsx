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
  aspirante: { label: 'Aspirante', dot: '#2563eb', bg: '#f1f5f9', color: '#475569' },
  iniciado: { label: 'Iniciado', dot: '#ea580c', bg: '#dcfce7', color: '#15803d' },
  en_formacion: { label: 'En Formación', dot: '#d97706', bg: '#fef3c7', color: '#b45309' },
  promesado: { label: 'Promesado', dot: '#c2410c', bg: '#ffedd5', color: '#c2410c' },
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
  { key: 'ofs', label: 'OFS' },
  { key: 'traslado', label: 'Traslados' },
  { key: 'retirado', label: 'Retirados' },
];

const ESTADO_SORT_ORDER = {
  activo: 0,
  intermitente: 1,
  ofs: 2,
  traslado: 3,
  retirado: 4,
};

function compareHistorialHermanos(a, b) {
  const orderA = Object.prototype.hasOwnProperty.call(ESTADO_SORT_ORDER, a?.estadoActual)
    ? ESTADO_SORT_ORDER[a.estadoActual]
    : 99;
  const orderB = Object.prototype.hasOwnProperty.call(ESTADO_SORT_ORDER, b?.estadoActual)
    ? ESTADO_SORT_ORDER[b.estadoActual]
    : 99;
  if (orderA !== orderB) return orderA - orderB;

  const nameA = [a?.nombres, a?.apellidoPaterno, a?.apellidoMaterno].filter(Boolean).join(' ').trim();
  const nameB = [b?.nombres, b?.apellidoPaterno, b?.apellidoMaterno].filter(Boolean).join(' ').trim();
  return nameA.localeCompare(nameB, 'es', { sensitivity: 'base', numeric: true });
}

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
    }).sort(compareHistorialHermanos);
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

      {/* Tabla principal (formato lista idéntico a Directorio de Hermanos) */}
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
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '14px',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(44, 30, 22, 0.04)',
          }}
        >
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: '860px',
              }}
            >
              <thead>
                <tr
                  style={{
                    backgroundColor: '#faf7f4',
                    borderBottom: '1px solid #ece4dc',
                    textAlign: 'left',
                  }}
                >
                  <th style={thStyle}>Hermano</th>
                  <th style={thStyle}>Etapa</th>
                  <th style={thStyle}>Estado y Fraternidad</th>
                  <th style={thStyle}>Contacto y Salud</th>
                  <th style={thStyle}>Cuenta en Sistema</th>
                  <th style={{ ...thStyle, textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item, idx) => {
                  const id = item.id || item._id || idx;
                  const etapaB = ETAPA_BADGES[item.etapaActual] || ETAPA_BADGES.aspirante;
                  const estadoB = ESTADO_BADGES[item.estadoActual] || ESTADO_BADGES.activo;
                  const cuentaInfo = !item.tieneCuenta
                    ? { label: 'Sin cuenta', sub: 'Solo padrón', color: '#8a7a6e' }
                    : item.usuarioActivo
                      ? { label: 'Cuenta activa', sub: item.username ? `@${item.username}` : 'Vinculada', color: '#15803d' }
                      : { label: 'Pendiente aprob.', sub: item.username ? `@${item.username}` : 'En revisión', color: '#c2410c' };

                  const vidaSub = [
                    item.anioNifra ? `NIFRA ${item.anioNifra}` : '',
                    item.anioAdofra ? `ADOFRA ${item.anioAdofra}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  const saludSub = [
                    item.tipoSangre ? `Sangre: ${item.tipoSangre}` : '',
                    item.alergias ? `Alergias: ${item.alergias}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <tr
                      key={id}
                      style={{
                        borderBottom:
                          idx === filteredItems.length - 1
                            ? 'none'
                            : '1px solid #f2ebe3',
                        transition: 'background-color 0.12s ease',
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.backgroundColor = '#fcfaf8')
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.backgroundColor = 'transparent')
                      }
                    >
                      {/* Hermano */}
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '9px',
                              backgroundColor: '#f5efe8',
                              color: '#6b4c35',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              flexShrink: 0,
                              border: '1px solid #ebe1d6',
                            }}
                          >
                            {getInitials(item)}
                          </div>
                          <div>
                            <div
                              style={{
                                fontWeight: 600,
                                color: '#1f1610',
                                fontSize: '0.9rem',
                                lineHeight: 1.3,
                              }}
                            >
                              {item.nombres} {item.apellidoPaterno} {item.apellidoMaterno || ''}
                            </div>
                            <div
                              style={{
                                fontSize: '0.77rem',
                                color: '#8a7a6e',
                                marginTop: '2px',
                              }}
                            >
                              DNI: <strong style={{ color: '#4a3a30' }}>{item.dni}</strong>
                              {item.edad !== null && item.edad !== undefined ? ` · ${item.edad} años` : ''}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Etapa */}
                      <td style={tdStyle}>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '0.85rem',
                            fontWeight: 500,
                            color: '#2c1e16',
                          }}
                        >
                          <span
                            style={{
                              width: '7px',
                              height: '7px',
                              borderRadius: '2px',
                              backgroundColor: etapaB.dot,
                              display: 'inline-block',
                              flexShrink: 0,
                            }}
                          />
                          <span>{etapaB.label}</span>
                        </div>
                        {vidaSub && (
                          <div
                            style={{
                              fontSize: '0.74rem',
                              color: '#8a7a6e',
                              marginTop: '2px',
                            }}
                          >
                            {vidaSub}
                          </div>
                        )}
                      </td>

                      {/* Estado y Fraternidad */}
                      <td style={tdStyle}>
                        <div
                          style={{
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            color: estadoB.color,
                            lineHeight: 1.3,
                          }}
                        >
                          {estadoB.label}
                        </div>
                        <div
                          style={{
                            fontSize: '0.76rem',
                            color: '#8a7a6e',
                            marginTop: '2px',
                          }}
                        >
                          {item.fraternidadNombre || headerFratTitle}
                        </div>
                      </td>

                      {/* Contacto y Salud */}
                      <td style={tdStyle}>
                        <div
                          style={{
                            fontSize: '0.85rem',
                            color: item.telefono || item.email ? '#1f1610' : '#a39589',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {item.telefono || item.email || 'Sin contacto'}
                        </div>
                        {item.telefono && item.email && (
                          <div
                            style={{
                              fontSize: '0.75rem',
                              color: '#8a7a6e',
                              marginTop: '2px',
                              maxWidth: '210px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {item.email}
                          </div>
                        )}
                        {saludSub && (
                          <div
                            style={{
                              fontSize: '0.73rem',
                              color: '#991b1b',
                              marginTop: '2px',
                            }}
                          >
                            {saludSub}
                          </div>
                        )}
                      </td>

                      {/* Cuenta en Sistema */}
                      <td style={tdStyle}>
                        <div
                          style={{
                            fontSize: '0.83rem',
                            fontWeight: 600,
                            color: cuentaInfo.color,
                          }}
                        >
                          {cuentaInfo.label}
                        </div>
                        <div
                          style={{
                            fontSize: '0.75rem',
                            color: '#8a7a6e',
                            marginTop: '2px',
                          }}
                        >
                          {cuentaInfo.sub}
                        </div>
                      </td>

                      {/* Acciones */}
                      <td style={{ ...tdStyle, textAlign: 'right' }}>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            gap: '8px',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              backgroundColor: '#faf7f4',
                              color: '#2c1e16',
                              border: '1px solid #e5dcd3',
                              borderRadius: '8px',
                              padding: '7px 13px',
                              fontSize: '0.81rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              transition: 'background-color 0.15s ease',
                            }}
                            onMouseEnter={(e) =>
                              (e.currentTarget.style.backgroundColor = '#f2ebe3')
                            }
                            onMouseLeave={(e) =>
                              (e.currentTarget.style.backgroundColor = '#faf7f4')
                            }
                          >
                            <svg
                              width="13"
                              height="13"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                            </svg>
                            <span>Editar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            title="Eliminar ficha"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: '#fff5f5',
                              color: '#dc2626',
                              border: '1px solid #fecaca',
                              borderRadius: '8px',
                              padding: '7px 10px',
                              fontSize: '0.81rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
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

const thStyle = {
  padding: '13px 18px',
  fontSize: '0.78rem',
  fontWeight: 600,
  color: '#78695e',
  whiteSpace: 'nowrap',
};

const tdStyle = {
  padding: '14px 18px',
  verticalAlign: 'middle',
};

export default HistorialHermanosView;
