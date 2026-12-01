import React, { useState, useEffect, useMemo, useCallback } from 'react';
import api from '../../config/api';
import HermanosEditModal from '../HermanosEditModal';
import { resolveEtapa } from './DashboardView';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';

const etapaConfig = {
  promesado: { label: 'Promesado', dot: '#c2410c' },
  en_formacion: { label: 'En Formación', dot: '#d97706' },
  iniciado: { label: 'Iniciado', dot: '#ea580c' },
  aspirante: { label: 'Aspirante', dot: '#2563eb' },
};

const cargoLabelMap = {
  coordinador: 'Coordinador Local',
  'vice-coordinador': 'Vice-coordinador(a)',
  secretario: 'Secretario(a)',
  tesorero: 'Tesorero(a) / Ecónomo',
  formador: 'Formador(a)',
  animador: 'Animador(a)',
  ninguno: 'Hermano de Base',
};

const rolLabelMap = {
  superadmin: 'Admin. Nacional',
  admin_nacional: 'Admin. Nacional',
  admin: 'Administrador',
  consejo: 'Consejo',
  miembro: 'Hermano',
};

const getFullName = (item) => {
  if (!item) return 'Sin nombre';
  if (item.nombreCompleto) return item.nombreCompleto;
  const combined = `${item.nombre || ''} ${item.apellido || ''}`.trim();
  return combined || item.username || 'Registro sin nombre';
};

const getInitials = (item) => {
  const nombre = (item?.nombre || '').trim();
  const apellido = (item?.apellido || '').trim();
  if (nombre && apellido) {
    return `${nombre[0]}${apellido[0]}`.toUpperCase();
  }
  const full = getFullName(item);
  const parts = full.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return full.slice(0, 2).toUpperCase() || 'JF';
};

const formatShortMonthYear = (dateVal) => {
  if (!dateVal) return 'Reciente';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return 'Reciente';
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
};

const HermanosView = ({ handleApprove, user }) => {
  const esConsejo = ['admin', 'superadmin', 'admin_nacional', 'consejo'].includes(user?.rol);
  const [data, setData] = useState([]);
  const [asistenciaMap, setAsistenciaMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [hermanosFilter, setHermanosFilter] = useState('todos');
  const [etapaFilter, setEtapaFilter] = useState('todas');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [approvingId, setApprovingId] = useState(null);

  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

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
      return 'Todo el Perú';
    }
    return (
      activeFraternidad?.nombre ||
      fratMap[selectedFraternidadId] ||
      fratMap[user?.fraternidadId] ||
      'JUFRA Pomalca'
    );
  }, [selectedFraternidadId, activeFraternidad, fratMap, user]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [hermRes, asistRes] = await Promise.all([
        api.get('/hermanos?todos=true'),
        api.get('/asistencia').catch(() => ({ data: { asistencias: [] } })),
      ]);

      const resData = hermRes.data;
      setData(resData.hermanos || (Array.isArray(resData) ? resData : []));

      const asistencias = asistRes.data?.asistencias || [];
      const statsByUser = {};
      for (const a of asistencias) {
        const uid =
          typeof a.usuario === 'object'
            ? a.usuario?._id || a.usuario?.id
            : a.usuario;
        if (!uid) continue;
        if (!statsByUser[uid]) statsByUser[uid] = { total: 0, presentes: 0 };
        statsByUser[uid].total += 1;
        if (a.presente) statsByUser[uid].presentes += 1;
      }
      setAsistenciaMap(statsByUser);
    } catch (err) {
      console.error('Error fetching hermanos:', err);
      setErrorMsg(err.response?.data?.message || 'No se pudo conectar con el servidor para cargar los hermanos.');
    } finally {
      setLoading(false);
    }
  }, [selectedFraternidadId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const handleFratChange = () => {
      fetchData();
    };
    window.addEventListener('fraternidad_changed', handleFratChange);
    return () => window.removeEventListener('fraternidad_changed', handleFratChange);
  }, [fetchData]);

  const counts = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    const activos = list.filter((h) => h.activo === true).length;
    const pendientes = list.filter((h) => h.activo === false).length;
    return {
      todos: list.length,
      activos,
      pendientes,
    };
  }, [data]);

  const filteredData = useMemo(() => {
    let filtered = Array.isArray(data) ? data : [];

    if (hermanosFilter === 'activos') {
      filtered = filtered.filter((h) => h.activo === true);
    } else if (hermanosFilter === 'inactivos') {
      filtered = filtered.filter((h) => h.activo === false);
    }

    if (etapaFilter !== 'todas') {
      filtered = filtered.filter((h) => resolveEtapa(h) === etapaFilter);
    }

    if (!searchTerm.trim()) return filtered;

    const normalize = (str) =>
      typeof str === 'string'
        ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        : '';
    const term = normalize(searchTerm).trim();

    return filtered.filter((item) => {
      if (!item) return false;
      const fratName = fratMap[item.fraternidadId || item.fraternidad_id] || '';
      const cargoHuman = cargoLabelMap[item.cargo] || item.cargo || '';
      const haystack = normalize(
        `${getFullName(item)} ${item.email || ''} ${item.username || ''} ${item.cargo || ''} ${cargoHuman} ${item.telefono || ''} ${fratName}`
      );
      return haystack.includes(term);
    });
  }, [data, searchTerm, hermanosFilter, etapaFilter, fratMap]);

  const openEditModal = (item) => {
    const resolvedEtapa = resolveEtapa(item);
    setIsCreating(false);
    setSelectedItem({
      ...item,
      etapaFormacion: resolvedEtapa,
      etapa_formacion: resolvedEtapa,
    });
    setIsModalOpen(true);
  };

  const openCreateModal = () => {
    const defaultFrat =
      selectedFraternidadId &&
      selectedFraternidadId !== 'all-peru' &&
      selectedFraternidadId !== 'all'
        ? selectedFraternidadId
        : user?.fraternidadId || POMALCA_ID;

    setIsCreating(true);
    setSelectedItem({
      nombre: '',
      apellido: '',
      username: '',
      email: '',
      password: '',
      telefono: '',
      nombreContactoEmergencia: '',
      contactoEmergencia: '',
      etapaFormacion: 'aspirante',
      etapa_formacion: 'aspirante',
      cargo: 'ninguno',
      rol: 'miembro',
      fraternidadId: defaultFrat,
      fraternidad_id: defaultFrat,
      activo: true,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    setSaving(true);
    try {
      if (isCreating) {
        await api.post('/hermanos', selectedItem);
      } else {
        await api.put(`/hermanos/${selectedItem._id || selectedItem.id}`, selectedItem);
      }
      setIsModalOpen(false);
      setSelectedItem(null);
      await fetchData();
    } catch (error) {
      alert(
        `Error al ${isCreating ? 'crear' : 'actualizar'} el hermano: ${
          error.response?.data?.message || error.message
        }`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedItem) return;
    const id = selectedItem._id || selectedItem.id;
    const confirmed = window.confirm(
      `¿Estás seguro de eliminar a ${getFullName(selectedItem)}? Esta acción no se puede deshacer.`
    );
    if (!confirmed) return;

    setSaving(true);
    try {
      await api.delete(`/hermanos/${id}`);
      setIsModalOpen(false);
      setSelectedItem(null);
      await fetchData();
    } catch (error) {
      alert(`Error al eliminar hermano: ${error.response?.data?.message || error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const localHandleApprove = async (id, e) => {
    e.stopPropagation();
    setApprovingId(id);
    try {
      if (handleApprove) {
        await handleApprove(id, e);
      } else {
        await api.put(`/hermanos/${id}`, { activo: true });
      }
      await fetchData();
    } catch (error) {
      alert(`Error al aprobar acceso: ${error.response?.data?.message || error.message}`);
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div className="fade-in" style={{ paddingBottom: '2rem' }}>
      {/* Cabecera principal */}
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
            Directorio de Hermanos · {headerFratTitle}
          </h2>
          <p
            style={{
              margin: '4px 0 0 0',
              fontSize: '0.88rem',
              color: '#6b5e54',
            }}
          >
            Padrón fraterno, etapas de formación y aprobación de solicitudes ({counts.todos}{' '}
            {counts.todos === 1 ? 'registro' : 'registros'}).
          </p>
        </div>

        {esConsejo && (
          <button
            type="button"
            onClick={openCreateModal}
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
              transition: 'background-color 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#9a3412')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#c2410c')}
          >
            <span style={{ fontSize: '1.05rem', lineHeight: 1 }}>+</span>
            <span>Añadir hermano</span>
          </button>
        )}
      </div>

      {/* Barra de pestañas y filtros */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '1.25rem',
        }}
      >
        {/* Pestañas segmentadas */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            backgroundColor: '#f4efe9',
            border: '1px solid #e7dfd6',
            borderRadius: '11px',
            padding: '4px',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            onClick={() => setHermanosFilter('todos')}
            style={{
              padding: '7px 14px',
              borderRadius: '8px',
              border: 'none',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
              backgroundColor: hermanosFilter === 'todos' ? '#2c1e16' : 'transparent',
              color: hermanosFilter === 'todos' ? '#ffffff' : '#574a40',
              transition: 'all 0.15s ease',
            }}
          >
            Todos ({counts.todos})
          </button>

          <button
            type="button"
            onClick={() => setHermanosFilter('activos')}
            style={{
              padding: '7px 14px',
              borderRadius: '8px',
              border: 'none',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
              backgroundColor: hermanosFilter === 'activos' ? '#2c1e16' : 'transparent',
              color: hermanosFilter === 'activos' ? '#ffffff' : '#574a40',
              transition: 'all 0.15s ease',
            }}
          >
            Activos ({counts.activos})
          </button>

          {esConsejo && (
            <button
              type="button"
              onClick={() => setHermanosFilter('inactivos')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: hermanosFilter === 'inactivos' ? '#c2410c' : 'transparent',
                color: hermanosFilter === 'inactivos' ? '#ffffff' : '#574a40',
                transition: 'all 0.15s ease',
              }}
            >
              <span>Solicitudes pendientes</span>
              <span
                style={{
                  fontWeight: 700,
                  color: hermanosFilter === 'inactivos' ? '#ffffff' : '#c2410c',
                }}
              >
                {counts.pendientes}
              </span>
            </button>
          )}
        </div>

        {/* Buscador y Selector de etapa */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
            }}
          >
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
              placeholder="Buscar por nombre, correo o cargo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                padding: '8px 14px 8px 36px',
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

          <select
            value={etapaFilter}
            onChange={(e) => setEtapaFilter(e.target.value)}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: '1px solid #e4dbd2',
              backgroundColor: '#ffffff',
              color: '#2c1e16',
              fontSize: '0.85rem',
              fontWeight: 500,
              cursor: 'pointer',
              outline: 'none',
              width: 'auto',
              minWidth: '160px',
            }}
          >
            <option value="todas">Todas las etapas</option>
            <option value="promesado">Promesado</option>
            <option value="en_formacion">En Formación</option>
            <option value="iniciado">Iniciado</option>
            <option value="aspirante">Aspirante</option>
          </select>
        </div>
      </div>

      {/* Tabla principal */}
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
      ) : errorMsg ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #fecaca',
            borderRadius: '14px',
            textAlign: 'center',
            padding: '3.5rem 2rem',
          }}
        >
          <div style={{ fontSize: '2.2rem', marginBottom: '0.6rem' }}>⚠️</div>
          <h3 style={{ color: '#991b1b', margin: '0 0 0.4rem 0', fontSize: '1.08rem' }}>
            Error al cargar el directorio
          </h3>
          <p style={{ color: '#6b5e54', maxWidth: '420px', margin: '0 auto', fontSize: '0.88rem' }}>
            {errorMsg}
          </p>
          <button
            type="button"
            onClick={fetchData}
            style={{
              marginTop: '1.25rem',
              backgroundColor: '#c2410c',
              color: '#ffffff',
              border: 'none',
              borderRadius: '9px',
              padding: '9px 18px',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reintentar
          </button>
        </div>
      ) : filteredData.length > 0 ? (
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
                minWidth: '820px',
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
                  <th style={thStyle}>Cargo y Fraternidad</th>
                  <th style={thStyle}>Contacto</th>
                  <th style={thStyle}>Estado / Asist.</th>
                  {esConsejo && (
                    <th style={{ ...thStyle, textAlign: 'right' }}>Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredData.map((item, idx) => {
                  const id = item._id || item.id || idx;
                  const etapaKey = resolveEtapa(item);
                  const etapa = etapaConfig[etapaKey] || etapaConfig.aspirante;
                  const fratName =
                    fratMap[item.fraternidadId || item.fraternidad_id] ||
                    'JUFRA Pomalca';
                  const cargoLabel = !item.activo
                    ? 'Solicitud de ingreso'
                    : cargoLabelMap[item.cargo] || item.cargo || 'Hermano de Base';
                  const rolLabel = rolLabelMap[item.rol] || 'Hermano';
                  const stats = asistenciaMap[item._id || item.id];
                  const asistPct =
                    stats && stats.total > 0
                      ? Math.round((stats.presentes / stats.total) * 100)
                      : null;

                  return (
                    <tr
                      key={id}
                      style={{
                        borderBottom:
                          idx === filteredData.length - 1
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
                              overflow: 'hidden',
                              border: '1px solid #ebe1d6',
                            }}
                          >
                            {item.foto ? (
                              <img
                                src={item.foto}
                                alt={getFullName(item)}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                }}
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  e.currentTarget.parentElement.textContent = getInitials(item);
                                }}
                              />
                            ) : (
                              getInitials(item)
                            )}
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
                              {getFullName(item)}
                            </div>
                            <div
                              style={{
                                fontSize: '0.77rem',
                                color: '#8a7a6e',
                                marginTop: '1px',
                              }}
                            >
                              {item.email || (item.username ? `@${item.username}` : 'Sin correo')}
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
                              backgroundColor: etapa.dot,
                              display: 'inline-block',
                              flexShrink: 0,
                            }}
                          />
                          <span>{etapa.label}</span>
                        </div>
                      </td>

                      {/* Cargo y Fraternidad */}
                      <td style={tdStyle}>
                        <div
                          style={{
                            fontSize: '0.86rem',
                            fontWeight: 500,
                            color: '#1f1610',
                            lineHeight: 1.3,
                          }}
                        >
                          {cargoLabel}
                        </div>
                        <div
                          style={{
                            fontSize: '0.76rem',
                            color: '#8a7a6e',
                            marginTop: '2px',
                          }}
                        >
                          {fratName} · {rolLabel}
                        </div>
                      </td>

                      {/* Contacto */}
                      <td style={tdStyle}>
                        <div
                          style={{
                            fontSize: '0.85rem',
                            color: item.telefono ? '#1f1610' : '#a39589',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {item.telefono || 'Sin teléfono'}
                        </div>
                        {(item.nombreContactoEmergencia || item.contactoEmergencia) && (
                          <div
                            style={{
                              fontSize: '0.75rem',
                              color: '#8a7a6e',
                              marginTop: '2px',
                            }}
                          >
                            Emerg.:{' '}
                            {item.nombreContactoEmergencia || item.contactoEmergencia}
                          </div>
                        )}
                      </td>

                      {/* Estado / Asist. */}
                      <td style={tdStyle}>
                        {item.activo ? (
                          <>
                            <div
                              style={{
                                fontSize: '0.83rem',
                                fontWeight: 600,
                                color: '#15803d',
                              }}
                            >
                              Activo
                            </div>
                            <div
                              style={{
                                fontSize: '0.75rem',
                                color: '#8a7a6e',
                                marginTop: '2px',
                              }}
                            >
                              {asistPct !== null ? `${asistPct}% asist.` : 'Sin asist.'}
                            </div>
                          </>
                        ) : (
                          <>
                            <div
                              style={{
                                fontSize: '0.83rem',
                                fontWeight: 600,
                                color: '#c2410c',
                              }}
                            >
                              Pendiente
                            </div>
                            <div
                              style={{
                                fontSize: '0.75rem',
                                color: '#8a7a6e',
                                marginTop: '2px',
                              }}
                            >
                              {formatShortMonthYear(item.createdAt || item.created_at)}
                            </div>
                          </>
                        )}
                      </td>

                      {/* Acciones */}
                      {esConsejo && (
                        <td style={{ ...tdStyle, textAlign: 'right' }}>
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'flex-end',
                              gap: '8px',
                            }}
                          >
                            {!item.activo && (
                              <button
                                type="button"
                                disabled={approvingId === id}
                                onClick={(e) => localHandleApprove(id, e)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  backgroundColor: '#15803d',
                                  color: '#ffffff',
                                  border: 'none',
                                  borderRadius: '8px',
                                  padding: '7px 13px',
                                  fontSize: '0.81rem',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  transition: 'background-color 0.15s ease',
                                }}
                                onMouseEnter={(e) =>
                                  (e.currentTarget.style.backgroundColor = '#166534')
                                }
                                onMouseLeave={(e) =>
                                  (e.currentTarget.style.backgroundColor = '#15803d')
                                }
                              >
                                <svg
                                  width="14"
                                  height="14"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                  <circle cx="9" cy="7" r="4" />
                                  <polyline points="16 11 18 13 22 9" />
                                </svg>
                                <span>
                                  {approvingId === id ? 'Aprobando...' : 'Aprobar acceso'}
                                </span>
                              </button>
                            )}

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
                                fontWeight: 500,
                                cursor: 'pointer',
                                transition: 'background-color 0.15s ease',
                              }}
                              onMouseEnter={(e) =>
                                (e.currentTarget.style.backgroundColor = '#f1eae2')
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
                                stroke="#6b5e54"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                              </svg>
                              <span>Editar</span>
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '14px',
            textAlign: 'center',
            padding: '4rem 2rem',
          }}
        >
          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: 0.4 }}>🔍</div>
          <h3 style={{ color: '#1c140f', margin: '0 0 0.4rem 0', fontSize: '1.1rem' }}>
            No se encontraron registros
          </h3>
          <p style={{ color: '#6b5e54', maxWidth: '400px', margin: '0 auto', fontSize: '0.88rem' }}>
            No hay hermanos que coincidan con tu búsqueda o filtro actual.
          </p>
          <button
            type="button"
            onClick={() => {
              setHermanosFilter('todos');
              setEtapaFilter('todas');
              setSearchTerm('');
            }}
            style={{
              marginTop: '1.25rem',
              backgroundColor: '#f4efe9',
              color: '#2c1e16',
              border: '1px solid #e4dbd2',
              borderRadius: '9px',
              padding: '8px 16px',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Limpiar filtros
          </button>
        </div>
      )}

      {/* Modal Crear / Editar Hermano */}
      {isModalOpen && selectedItem && (
        <div
          onClick={() => !saving && setIsModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(24, 16, 11, 0.48)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade"
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '640px',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 24px 48px rgba(0, 0, 0, 0.18)',
              border: '1px solid #ece4dc',
            }}
          >
            {/* Cabecera del Modal */}
            <div
              style={{
                padding: '20px 26px 16px',
                borderBottom: '1px solid #f0e8e0',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontSize: '1.22rem',
                    fontWeight: 700,
                    color: '#1c140f',
                  }}
                >
                  {isCreating ? 'Añadir hermano' : 'Editar hermano'}
                </h2>
                <p
                  style={{
                    margin: '3px 0 0 0',
                    fontSize: '0.82rem',
                    color: '#78695e',
                  }}
                >
                  Ficha personal, etapa formativa y asignación fraterna.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !saving && setIsModalOpen(false)}
                aria-label="Cerrar"
                style={{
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
                }}
              >
                ×
              </button>
            </div>

            {/* Formulario */}
            <form
              onSubmit={handleSave}
              style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}
            >
              <div style={{ padding: '22px 26px', overflowY: 'auto', flex: 1 }}>
                <HermanosEditModal
                  selectedItem={selectedItem}
                  setSelectedItem={setSelectedItem}
                  isCreating={isCreating}
                />
              </div>

              {/* Pie del Modal */}
              <div
                style={{
                  padding: '15px 26px',
                  backgroundColor: '#fcfaf8',
                  borderTop: '1px solid #f0e8e0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  {!isCreating && esConsejo && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleDelete}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: '6px 8px',
                        color: '#dc2626',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Eliminar registro
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setIsModalOpen(false)}
                    style={{
                      backgroundColor: '#ffffff',
                      color: '#2c1e16',
                      border: '1px solid #e4dbd2',
                      borderRadius: '9px',
                      padding: '9px 18px',
                      fontSize: '0.86rem',
                      fontWeight: 500,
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
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '9px',
                      padding: '9px 20px',
                      fontSize: '0.86rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {saving
                      ? 'Guardando...'
                      : isCreating
                      ? 'Crear hermano'
                      : 'Guardar cambios'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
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

export default HermanosView;
