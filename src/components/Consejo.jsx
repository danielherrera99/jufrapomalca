import React, { useState, useEffect, useMemo, useCallback } from 'react';
import api, { getImageUrl } from '../config/api';
import { useFraternidad, POMALCA_ID } from '../context/FraternidadContext';
import HermanosEditModal from './HermanosEditModal';

const CARGO_CONFIG = {
  coordinador: {
    order: 1,
    label: 'Coordinador(a) Local',
    dot: '#c2410c',
    desc: 'Animación fraterna, representación ante JUFRA Perú y enlace parroquial.',
  },
  'vice-coordinador': {
    order: 2,
    label: 'Vice-coordinador(a)',
    dot: '#ea580c',
    desc: 'Acompañamiento de equipos, logística de encuentros y coordinación local.',
  },
  secretario: {
    order: 3,
    label: 'Secretario(a)',
    dot: '#0284c7',
    desc: 'Actas del consejo, padrón de hermanos y control de asistencia.',
  },
  tesorero: {
    order: 4,
    label: 'Ecónomo(a) / Tesorero(a)',
    dot: '#d97706',
    desc: 'Tesorería fraterna, fondos solidarios y organización de actividades.',
  },
  formador: {
    order: 5,
    label: 'Formador(a)',
    dot: '#15803d',
    desc: 'Acompañamiento de etapas formativas y coordinación de temas.',
  },
  animador: {
    order: 6,
    label: 'Animador(a)',
    dot: '#0369a1',
    desc: 'Animación fraterna, espiritualidad, difusión pastoral y cobertura digital.',
  },
};

const getInitials = (m) => {
  const n = (m?.nombre || '').trim();
  const a = (m?.apellido || '').trim();
  if (n && a) return `${n[0]}${a[0]}`.toUpperCase();
  const full = (m?.nombreCompleto || n || 'JF').trim();
  const parts = full.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return full.slice(0, 2).toUpperCase();
};

const getFullName = (m) => {
  if (!m) return 'Sin nombre';
  if (m.nombreCompleto) return m.nombreCompleto;
  return `${m.nombre || ''} ${m.apellido || ''}`.trim() || m.username || 'Sin nombre';
};

const normalizePhoneForWa = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  // Si es número móvil peruano de 9 dígitos sin código de país, anteponer 51
  if (digits.length === 9 && digits.startsWith('9')) {
    return `51${digits}`;
  }
  return digits;
};

const Consejo = ({ user }) => {
  const storedUser = useMemo(() => {
    if (user) return user;
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, [user]);

  const esConsejo = ['admin', 'superadmin', 'admin_nacional', 'consejo'].includes(
    storedUser?.rol
  );

  const [miembrosData, setMiembrosData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Modal state: 'edit' | 'add' | null
  const [modalMode, setModalMode] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [addTab, setAddTab] = useState('existing'); // 'existing' | 'new'
  const [selectedExistingId, setSelectedExistingId] = useState('');
  const [selectedExistingCargo, setSelectedExistingCargo] = useState('animador');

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
      fratMap[storedUser?.fraternidadId] ||
      'JUFRA Pomalca'
    );
  }, [selectedFraternidadId, activeFraternidad, fratMap, storedUser]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/hermanos?todos=true');
      setMiembrosData(response.data.hermanos || []);
    } catch (err) {
      console.error('Error fetching consejo:', err);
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

  const consejoSorted = useMemo(() => {
    const miembros = (miembrosData || []).filter(
      (h) => h && h.cargo && h.cargo !== 'ninguno'
    );
    return [...miembros].sort(
      (a, b) =>
        (CARGO_CONFIG[a.cargo]?.order || 99) - (CARGO_CONFIG[b.cargo]?.order || 99)
    );
  }, [miembrosData]);

  const hermanosSinCargo = useMemo(() => {
    return (miembrosData || []).filter(
      (h) => h && (!h.cargo || h.cargo === 'ninguno') && h.activo !== false
    );
  }, [miembrosData]);

  const openEditModal = (miembro) => {
    setSelectedItem({ ...miembro });
    setModalMode('edit');
  };

  const openAddModal = () => {
    const defaultFrat =
      selectedFraternidadId &&
      selectedFraternidadId !== 'all-peru' &&
      selectedFraternidadId !== 'all'
        ? selectedFraternidadId
        : storedUser?.fraternidadId || POMALCA_ID;

    setAddTab(hermanosSinCargo.length > 0 ? 'existing' : 'new');
    setSelectedExistingId(hermanosSinCargo[0]?._id || hermanosSinCargo[0]?.id || '');
    setSelectedExistingCargo('animador');
    setSelectedItem({
      nombre: '',
      apellido: '',
      username: '',
      email: '',
      password: '',
      telefono: '',
      nombreContactoEmergencia: '',
      contactoEmergencia: '',
      etapaFormacion: 'promesado',
      etapa_formacion: 'promesado',
      cargo: 'animador',
      rol: 'consejo',
      fraternidadId: defaultFrat,
      fraternidad_id: defaultFrat,
      activo: true,
    });
    setModalMode('add');
  };

  const closeModal = () => {
    if (saving) return;
    setModalMode(null);
    setSelectedItem(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modalMode === 'edit' && selectedItem) {
        await api.put(`/hermanos/${selectedItem._id || selectedItem.id}`, selectedItem);
      } else if (modalMode === 'add') {
        if (addTab === 'existing') {
          if (!selectedExistingId) {
            alert('Selecciona un hermano de la lista.');
            setSaving(false);
            return;
          }
          await api.put(`/hermanos/${selectedExistingId}`, {
            cargo: selectedExistingCargo,
            rol: 'consejo',
            activo: true,
          });
        } else if (selectedItem) {
          await api.post('/hermanos', selectedItem);
        }
      }
      setModalMode(null);
      setSelectedItem(null);
      await fetchData();
    } catch (error) {
      alert(
        `Error al guardar integrante: ${error.response?.data?.message || error.message}`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveFromConsejo = async () => {
    if (!selectedItem) return;
    const confirmed = window.confirm(
      `¿Deseas retirar a ${getFullName(selectedItem)} del Consejo? Seguirá activo en el directorio como hermano de base.`
    );
    if (!confirmed) return;

    setSaving(true);
    try {
      await api.put(`/hermanos/${selectedItem._id || selectedItem.id}`, {
        cargo: 'ninguno',
        rol: selectedItem.rol === 'admin' || selectedItem.rol === 'superadmin' ? selectedItem.rol : 'miembro',
      });
      setModalMode(null);
      setSelectedItem(null);
      await fetchData();
    } catch (error) {
      alert(
        `Error al retirar del consejo: ${error.response?.data?.message || error.message}`
      );
    } finally {
      setSaving(false);
    }
  };

  const isAllPeru =
    selectedFraternidadId === 'all-peru' || selectedFraternidadId === 'all';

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
            El Consejo Fraterno · {headerFratTitle}
          </h2>
          <p
            style={{
              margin: '4px 0 0 0',
              fontSize: '0.88rem',
              color: '#6b5e54',
            }}
          >
            Periodo 2024–2026 · {consejoSorted.length}{' '}
            {consejoSorted.length === 1 ? 'responsable' : 'responsables'} de animación,
            formación y servicio.
          </p>
        </div>

        {esConsejo && (
          <button
            type="button"
            onClick={openAddModal}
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
            <span>Añadir integrante</span>
          </button>
        )}
      </div>

      {/* Estado de carga o lista vacía */}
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
      ) : consejoSorted.length === 0 ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '14px',
            padding: '4rem 2rem',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: 0.4 }}>
            🛡️
          </div>
          <h3 style={{ color: '#1c140f', margin: '0 0 0.4rem 0', fontSize: '1.1rem' }}>
            No hay integrantes en el Consejo aún
          </h3>
          <p
            style={{
              color: '#6b5e54',
              maxWidth: '420px',
              margin: '0 auto',
              fontSize: '0.88rem',
            }}
          >
            Asigna un cargo del consejo a un hermano o añade un nuevo integrante para
            conformar el equipo de animación.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {consejoSorted.map((miembro) => {
            const id = miembro._id || miembro.id;
            const cargoInfo = CARGO_CONFIG[miembro.cargo] || {
              label: miembro.cargo?.replace('-', ' ') || 'Consejo',
              dot: '#c2410c',
              desc: 'Responsable de animación y servicio en la fraternidad local.',
            };
            const fratName =
              fratMap[miembro.fraternidadId || miembro.fraternidad_id] ||
              'JUFRA Pomalca';
            const waPhone = normalizePhoneForWa(miembro.telefono);
            const emailAddr = miembro.email || '';

            return (
              <div
                key={id}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e8dfd6',
                  borderRadius: '14px',
                  padding: '1.4rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 1px 3px rgba(44, 30, 22, 0.04)',
                  transition: 'box-shadow 0.15s ease, border-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#dcd0c4';
                  e.currentTarget.style.boxShadow = '0 6px 18px rgba(44, 30, 22, 0.06)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#e8dfd6';
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(44, 30, 22, 0.04)';
                }}
              >
                <div>
                  {/* Fila superior: Avatar + Cargo/Periodo + Botón Editar */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '10px',
                          backgroundColor: '#f5efe8',
                          color: '#6b4c35',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '0.88rem',
                          flexShrink: 0,
                          overflow: 'hidden',
                          border: '1px solid #ebe1d6',
                        }}
                      >
                        {miembro.foto ? (
                          <img
                            src={getImageUrl(miembro.foto)}
                            alt={getFullName(miembro)}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                            }}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              e.currentTarget.parentElement.textContent = getInitials(miembro);
                            }}
                          />
                        ) : (
                          getInitials(miembro)
                        )}
                      </div>

                      <div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                            fontWeight: 700,
                            fontSize: '0.92rem',
                            color: '#1c140f',
                            lineHeight: 1.25,
                          }}
                        >
                          <span
                            style={{
                              width: '7px',
                              height: '7px',
                              borderRadius: '2px',
                              backgroundColor: cargoInfo.dot,
                              display: 'inline-block',
                              flexShrink: 0,
                            }}
                          />
                          <span>{cargoInfo.label}</span>
                        </div>
                        <div
                          style={{
                            fontSize: '0.76rem',
                            color: '#8a7a6e',
                            marginTop: '2px',
                          }}
                        >
                          {isAllPeru ? `${fratName} · 2024–2026` : 'Periodo 2024–2026'}
                        </div>
                      </div>
                    </div>

                    {esConsejo && (
                      <button
                        type="button"
                        onClick={() => openEditModal(miembro)}
                        title="Editar integrante"
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: '6px',
                          borderRadius: '8px',
                          color: '#78695e',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'background-color 0.15s ease',
                        }}
                        onMouseEnter={(e) =>
                          (e.currentTarget.style.backgroundColor = '#f5efe8')
                        }
                        onMouseLeave={(e) =>
                          (e.currentTarget.style.backgroundColor = 'transparent')
                        }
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
                          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                        </svg>
                      </button>
                    )}
                  </div>

                  {/* Nombre */}
                  <h3
                    style={{
                      margin: '14px 0 6px 0',
                      fontSize: '1.08rem',
                      fontWeight: 700,
                      color: '#1c140f',
                      lineHeight: 1.3,
                    }}
                  >
                    {getFullName(miembro)}
                  </h3>

                  {/* Descripción de funciones del cargo */}
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.82rem',
                      color: '#6b5e54',
                      lineHeight: 1.45,
                      minHeight: '38px',
                    }}
                  >
                    {cargoInfo.desc}
                  </p>

                  {/* Contacto */}
                  <div style={{ margin: '14px 0' }}>
                    <div
                      style={{
                        fontSize: '0.84rem',
                        color: miembro.telefono ? '#1f1610' : '#a39589',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {miembro.telefono || 'Sin teléfono registrado'}
                    </div>
                    <div
                      style={{
                        fontSize: '0.79rem',
                        color: '#8a7a6e',
                        marginTop: '2px',
                        wordBreak: 'break-word',
                      }}
                    >
                      {emailAddr || (miembro.username ? `@${miembro.username}` : 'Sin correo')}
                    </div>
                  </div>
                </div>

                {/* Botones de acción inferior */}
                <div
                  style={{
                    paddingTop: '14px',
                    borderTop: '1px solid #f2ebe3',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  {miembro.telefono ? (
                    <a
                      href={`tel:${miembro.telefono}`}
                      style={actionBtnStyle('#faf4ed', '#eedfd0', '#9a4600')}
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
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                      </svg>
                      <span>Llamar</span>
                    </a>
                  ) : (
                    <span style={actionBtnDisabledStyle}>Llamar</span>
                  )}

                  {waPhone ? (
                    <a
                      href={`https://wa.me/${waPhone}`}
                      target="_blank"
                      rel="noreferrer"
                      style={actionBtnStyle('#f0fdf4', '#bbf7d0', '#15803d')}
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
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                      </svg>
                      <span>WhatsApp</span>
                    </a>
                  ) : (
                    <span style={actionBtnDisabledStyle}>WhatsApp</span>
                  )}

                  {emailAddr ? (
                    <a
                      href={`mailto:${emailAddr}`}
                      style={actionBtnStyle('#f0f7ff', '#cfe3fc', '#1d4ed8')}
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
                        <rect width="20" height="16" x="2" y="4" rx="2" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                      </svg>
                      <span>Correo</span>
                    </a>
                  ) : (
                    <span style={actionBtnDisabledStyle}>Correo</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Añadir / Editar Integrante del Consejo */}
      {modalMode && (
        <div
          onClick={closeModal}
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
            {/* Cabecera modal */}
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
                  {modalMode === 'add'
                    ? 'Añadir integrante al Consejo'
                    : 'Editar integrante del Consejo'}
                </h2>
                <p
                  style={{
                    margin: '3px 0 0 0',
                    fontSize: '0.82rem',
                    color: '#78695e',
                  }}
                >
                  Asignación de cargo fraterno, datos de contacto y responsabilidad.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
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

            <form
              onSubmit={handleSave}
              style={{
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                flex: 1,
              }}
            >
              <div style={{ padding: '22px 26px', overflowY: 'auto', flex: 1 }}>
                {modalMode === 'add' && (
                  <div
                    style={{
                      display: 'inline-flex',
                      backgroundColor: '#f4efe9',
                      border: '1px solid #e7dfd6',
                      borderRadius: '10px',
                      padding: '4px',
                      gap: '4px',
                      marginBottom: '18px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setAddTab('existing')}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '7px',
                        border: 'none',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        backgroundColor:
                          addTab === 'existing' ? '#2c1e16' : 'transparent',
                        color: addTab === 'existing' ? '#ffffff' : '#574a40',
                      }}
                    >
                      Elegir hermano existente ({hermanosSinCargo.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddTab('new')}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '7px',
                        border: 'none',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        backgroundColor: addTab === 'new' ? '#2c1e16' : 'transparent',
                        color: addTab === 'new' ? '#ffffff' : '#574a40',
                      }}
                    >
                      Registrar nuevo hermano
                    </button>
                  </div>
                )}

                {modalMode === 'add' && addTab === 'existing' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {hermanosSinCargo.length === 0 ? (
                      <p style={{ color: '#6b5e54', fontSize: '0.88rem', margin: 0 }}>
                        Todos los hermanos activos ya tienen un cargo asignado. Usa la
                        pestaña &ldquo;Registrar nuevo hermano&rdquo; para añadir uno.
                      </p>
                    ) : (
                      <>
                        <div>
                          <label style={modalLabelStyle}>Hermano de la fraternidad</label>
                          <select
                            style={modalInputStyle}
                            value={selectedExistingId}
                            onChange={(e) => setSelectedExistingId(e.target.value)}
                          >
                            {hermanosSinCargo.map((h) => {
                              const hid = h._id || h.id;
                              return (
                                <option key={hid} value={hid}>
                                  {getFullName(h)} ({h.email || h.username})
                                </option>
                              );
                            })}
                          </select>
                        </div>
                        <div>
                          <label style={modalLabelStyle}>Cargo en el Consejo</label>
                          <select
                            style={modalInputStyle}
                            value={selectedExistingCargo}
                            onChange={(e) => setSelectedExistingCargo(e.target.value)}
                          >
                            <option value="coordinador">Coordinador(a) Local</option>
                            <option value="vice-coordinador">Vice-coordinador(a)</option>
                            <option value="secretario">Secretario(a)</option>
                            <option value="tesorero">Ecónomo(a) / Tesorero(a)</option>
                            <option value="formador">Formador(a)</option>
                            <option value="animador">Animador(a)</option>
                          </select>
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  selectedItem && (
                    <HermanosEditModal
                      selectedItem={selectedItem}
                      setSelectedItem={setSelectedItem}
                      isCreating={modalMode === 'add'}
                    />
                  )
                )}
              </div>

              {/* Pie del modal */}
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
                  {modalMode === 'edit' && esConsejo && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleRemoveFromConsejo}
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
                      Retirar del Consejo
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={closeModal}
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
                    disabled={
                      saving ||
                      (modalMode === 'add' &&
                        addTab === 'existing' &&
                        hermanosSinCargo.length === 0)
                    }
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
                      : modalMode === 'add'
                      ? 'Añadir al Consejo'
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

const actionBtnStyle = (bg, border, color) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '6px 12px',
  borderRadius: '8px',
  backgroundColor: bg,
  border: `1px solid ${border}`,
  color: color,
  fontSize: '0.79rem',
  fontWeight: 600,
  textDecoration: 'none',
  cursor: 'pointer',
  transition: 'filter 0.15s ease',
});

const actionBtnDisabledStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '6px 12px',
  borderRadius: '8px',
  backgroundColor: '#f8f5f2',
  border: '1px solid #ece4dc',
  color: '#b8aba0',
  fontSize: '0.79rem',
  fontWeight: 500,
  cursor: 'not-allowed',
};

const modalLabelStyle = {
  display: 'block',
  fontSize: '0.8rem',
  fontWeight: 600,
  color: '#4a3d33',
  marginBottom: '6px',
};

const modalInputStyle = {
  width: '100%',
  padding: '10px 13px',
  borderRadius: '10px',
  border: '1px solid #e4dbd2',
  backgroundColor: '#ffffff',
  color: '#1c140f',
  fontSize: '0.88rem',
  outline: 'none',
  boxSizing: 'border-box',
};

export default Consejo;
