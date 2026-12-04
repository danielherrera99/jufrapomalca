import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Compass,
  Flame,
  Send,
  MapPin,
  Plus,
  Landmark,
  User,
  Phone,
  MessageCircle,
  Globe,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import MapPicker from '../MapPicker';

const DEPARTAMENTOS_PERU = [
  'Amazonas', 'Áncash', 'Apurímac', 'Arequipa', 'Ayacucho', 'Cajamarca',
  'Callao', 'Cusco', 'Huancavelica', 'Huánuco', 'Ica', 'Junín',
  'La Libertad', 'Lambayeque', 'Lima', 'Loreto', 'Madre de Dios',
  'Moquegua', 'Pasco', 'Piura', 'Puno', 'San Martín', 'Tacna',
  'Tumbes', 'Ucayali',
].sort();

const ZONA_META = {
  norte: {
    label: 'NORTE',
    optionLabel: 'Región Norte',
    color: '#7c2d12',
    badgeBg: '#f6efe8',
    badgeBorder: '#e6d6c5',
    badgeText: '#7c2d12',
  },
  centro: {
    label: 'CENTRO',
    optionLabel: 'Región Centro',
    color: '#d97706',
    badgeBg: '#fef6e6',
    badgeBorder: '#fde2b0',
    badgeText: '#b45309',
  },
  lima_callao_sur_medio: {
    label: 'LIMA, CALLAO Y S.M.',
    optionLabel: 'Región Lima, Callao y Sur Medio',
    color: '#0284c7',
    badgeBg: '#eef8ff',
    badgeBorder: '#bae6fd',
    badgeText: '#0369a1',
  },
  sur_altiplano: {
    label: 'SUR ALTIPLANO',
    optionLabel: 'Región Sur Altiplano',
    color: '#6d28d9',
    badgeBg: '#f5f0ff',
    badgeBorder: '#ddd6fe',
    badgeText: '#6d28d9',
  },
  sur: {
    label: 'SUR',
    optionLabel: 'Región Sur',
    color: '#15803d',
    badgeBg: '#eef9f2',
    badgeBorder: '#bbf7d0',
    badgeText: '#15803d',
  },
};

function getZonaMeta(zona) {
  return (
    ZONA_META[zona] || {
      label: String(zona || 'PERÚ').toUpperCase(),
      optionLabel: zona || 'Otra',
      color: '#6b5e53',
      badgeBg: '#f3ede6',
      badgeBorder: '#e2d7cc',
      badgeText: '#5c4d42',
    }
  );
}

function getWhatsAppLink(tel, nombre) {
  if (!tel) return '';
  const cleanNumber = String(tel).replace(/\D/g, '');
  if (!cleanNumber) return '';
  const finalNumber = cleanNumber.length === 9 ? `51${cleanNumber}` : cleanNumber;
  const message = `¡Paz y Bien! Hermanos de la Fraternidad ${nombre}, les saludamos de la JUFRA Pomalca.`;
  return `https://wa.me/${finalNumber}?text=${encodeURIComponent(message)}`;
}

const CARD_SURFACE = {
  backgroundColor: '#ffffff',
  borderRadius: '14px',
  border: '1px solid #e8dfd6',
};

const LABEL_STYLE = {
  display: 'block',
  fontSize: '0.78rem',
  fontWeight: 600,
  color: '#3c2e24',
  marginBottom: '6px',
};

const INPUT_STYLE = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '10px',
  border: '1px solid #e2d7cc',
  fontSize: '0.85rem',
  color: '#1c140f',
  backgroundColor: '#ffffff',
  outline: 'none',
  boxSizing: 'border-box',
};

export default function FraternidadesAdminView({ ActivityIndicator }) {
  const [fraternidades, setFraternidades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [zonaFilter, setZonaFilter] = useState('todas');
  const [deptoFilter, setDeptoFilter] = useState('todos');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    nombre: '',
    departamento: 'Lambayeque',
    parroquia: '',
    zona: 'centro',
    contacto: '',
    telefono: '',
    enlaceSocial: '',
    latitud: null,
    longitud: null,
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/fraternidades');
      setFraternidades(response.data?.data || []);
    } catch (error) {
      console.error('Error fetching fraternidades:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const stats = useMemo(
    () => ({
      total: fraternidades.length,
      norte: fraternidades.filter((f) => f.zona === 'norte').length,
      centro: fraternidades.filter((f) => f.zona === 'centro').length,
      lima_callao_sur_medio: fraternidades.filter(
        (f) => f.zona === 'lima_callao_sur_medio'
      ).length,
      sur_altiplano: fraternidades.filter((f) => f.zona === 'sur_altiplano').length,
    }),
    [fraternidades]
  );

  const departamentosActivos = useMemo(() => {
    const deptos = fraternidades.map((f) => f.departamento).filter(Boolean);
    return [...new Set(deptos)].sort();
  }, [fraternidades]);

  const displayedFraternidades = useMemo(
    () =>
      fraternidades.filter((f) => {
        if (zonaFilter !== 'todas' && f.zona !== zonaFilter) return false;
        if (deptoFilter !== 'todos' && f.departamento !== deptoFilter) return false;
        return true;
      }),
    [fraternidades, zonaFilter, deptoFilter]
  );

  const handleOpenNewModal = () => {
    setEditingId(null);
    setForm({
      nombre: '',
      departamento: 'Lambayeque',
      parroquia: '',
      zona: 'centro',
      contacto: '',
      telefono: '',
      enlaceSocial: '',
      latitud: -6.769728,
      longitud: -79.773052,
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (fraternidad) => {
    setEditingId(fraternidad._id || fraternidad.id);
    setForm({
      nombre: fraternidad.nombre || '',
      departamento: fraternidad.departamento || 'Lambayeque',
      parroquia: fraternidad.parroquia || '',
      zona: fraternidad.zona || 'centro',
      contacto: fraternidad.contacto || '',
      telefono: fraternidad.telefono || '',
      enlaceSocial: fraternidad.enlaceSocial || '',
      latitud: fraternidad.latitud ? parseFloat(fraternidad.latitud) : null,
      longitud: fraternidad.longitud ? parseFloat(fraternidad.longitud) : null,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim() || !form.departamento || !form.zona) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos requeridos',
        text: 'Por favor, completa Nombre, Departamento y Zona Geográfica.',
        confirmButtonColor: '#7c2d12',
      });
      return;
    }

    setUpdating(true);
    try {
      if (editingId) {
        await api.put(`/fraternidades/${editingId}`, form);
        Swal.fire({
          icon: 'success',
          title: 'Fraternidad actualizada',
          timer: 1600,
          showConfirmButton: false,
        });
      } else {
        await api.post('/fraternidades', form);
        Swal.fire({
          icon: 'success',
          title: 'Fraternidad registrada',
          timer: 1600,
          showConfirmButton: false,
        });
      }
      setIsModalOpen(false);
      await fetchData();
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar',
        text: err.response?.data?.message || err.message,
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (id, nombre) => {
    const confirm = await Swal.fire({
      title: '¿Eliminar fraternidad?',
      text: `Se eliminará "${nombre}" del directorio nacional. Esta acción no se puede deshacer.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: '#6b5e53',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (!confirm.isConfirmed) return;

    setUpdating(true);
    try {
      await api.delete(`/fraternidades/${id}`);
      await fetchData();
      Swal.fire({
        icon: 'success',
        title: 'Fraternidad eliminada',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'No se pudo eliminar la fraternidad.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  if (loading && fraternidades.length === 0) {
    return (
      <div style={{ padding: '48px 20px', textAlign: 'center', color: '#8a7a6e' }}>
        {ActivityIndicator ? <ActivityIndicator /> : null}
        <p style={{ marginTop: '10px', fontSize: '0.86rem' }}>
          Cargando fraternidades nacionales...
        </p>
      </div>
    );
  }

  const kpiCards = [
    {
      zone: 'todas',
      label: 'FRATERNIDADES',
      value: stats.total,
      color: '#7c2d12',
      bgTint: '#f3ede6',
      isTextBadge: 'PE',
    },
    {
      zone: 'norte',
      label: 'REGIÓN NORTE',
      value: stats.norte,
      color: '#7c2d12',
      bgTint: '#f6efe8',
      icon: Compass,
    },
    {
      zone: 'centro',
      label: 'REGIÓN CENTRO',
      value: stats.centro,
      color: '#d97706',
      bgTint: '#fef6e6',
      icon: Flame,
    },
    {
      zone: 'lima_callao_sur_medio',
      label: 'REGIÓN LIMA/CALLAO/SUR M.',
      value: stats.lima_callao_sur_medio,
      color: '#0284c7',
      bgTint: '#eef8ff',
      icon: Send,
    },
    {
      zone: 'sur_altiplano',
      label: 'REGIÓN SUR ALTIPLANO',
      value: stats.sur_altiplano,
      color: '#6d28d9',
      bgTint: '#f5f0ff',
      icon: MapPin,
    },
  ];

  const zoneTabs = [
    { id: 'todas', label: `Todas (${stats.total})` },
    { id: 'norte', label: `Norte (${stats.norte})` },
    { id: 'centro', label: `Centro (${stats.centro})` },
    { id: 'lima_callao_sur_medio', label: `Lima, Callao y Sur Medio (${stats.lima_callao_sur_medio})` },
    { id: 'sur_altiplano', label: `Sur Altiplano (${stats.sur_altiplano})` },
  ];

  return (
    <div style={{ padding: '4px 2px 32px 2px', color: '#1c140f' }}>
      {/* 5 KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: '14px',
          marginBottom: '18px',
        }}
      >
        {kpiCards.map((kpi) => {
          const IconComp = kpi.icon;
          const isSelected = zonaFilter === kpi.zone && kpi.zone !== 'todas';
          return (
            <div
              key={kpi.zone}
              onClick={() => {
                setZonaFilter(kpi.zone);
                if (kpi.zone === 'todas') setDeptoFilter('todos');
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  setZonaFilter(kpi.zone);
                  if (kpi.zone === 'todas') setDeptoFilter('todos');
                }
              }}
              style={{
                ...CARD_SURFACE,
                borderTop: `3px solid ${kpi.color}`,
                outline: isSelected ? `2px solid ${kpi.color}` : 'none',
                padding: '14px 12px',
                textAlign: 'center',
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '8px',
                  backgroundColor: kpi.bgTint,
                  color: kpi.color,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '6px',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                }}
              >
                {kpi.isTextBadge ? kpi.isTextBadge : <IconComp size={15} />}
              </div>

              <div
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  letterSpacing: '0.03em',
                  color: '#786b60',
                  marginBottom: '4px',
                }}
              >
                {kpi.label}
              </div>

              <div
                style={{
                  fontSize: '1.45rem',
                  fontWeight: 700,
                  color: kpi.color,
                  lineHeight: 1.1,
                }}
              >
                {kpi.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Bar Card */}
      <div
        style={{
          ...CARD_SURFACE,
          borderRadius: '16px',
          padding: '16px 18px',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {zoneTabs.map((tab) => {
              const active = zonaFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setZonaFilter(tab.id)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '10px',
                    border: active ? '1px solid #7c2d12' : '1px solid #ece3da',
                    backgroundColor: active ? '#7c2d12' : '#f8f5f1',
                    color: active ? '#ffffff' : '#5c4d42',
                    fontSize: '0.78rem',
                    fontWeight: active ? 700 : 600,
                    cursor: 'pointer',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleOpenNewModal}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              backgroundColor: '#7c2d12',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '9px 16px',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(124, 45, 18, 0.2)',
            }}
          >
            <Plus size={15} /> Nueva Fraternidad
          </button>
        </div>

        {/* Department Filter Pills */}
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '7px' }}>
          <span
            style={{
              fontSize: '0.77rem',
              fontWeight: 600,
              color: '#6b5e53',
              marginRight: '4px',
            }}
          >
            Filtrar por Departamento:
          </span>

          <button
            type="button"
            onClick={() => setDeptoFilter('todos')}
            style={{
              padding: '4px 11px',
              borderRadius: '8px',
              border: deptoFilter === 'todos' ? '1px solid #f2c9a0' : '1px solid #e8dfd6',
              backgroundColor: deptoFilter === 'todos' ? '#fff3e6' : '#ffffff',
              color: deptoFilter === 'todos' ? '#9a4d18' : '#5c4d42',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Todos ({stats.total})
          </button>

          {departamentosActivos.map((dep) => {
            const count = fraternidades.filter((f) => f.departamento === dep).length;
            const active = deptoFilter === dep;
            return (
              <button
                key={dep}
                type="button"
                onClick={() => setDeptoFilter(dep)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 10px',
                  borderRadius: '8px',
                  border: active ? '1px solid #f2c9a0' : '1px solid #e8dfd6',
                  backgroundColor: active ? '#fff3e6' : '#ffffff',
                  color: active ? '#9a4d18' : '#5c4d42',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                <MapPin size={11} color="#c2410c" />
                {dep} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Cards Grid */}
      {displayedFraternidades.length === 0 ? (
        <div
          style={{
            ...CARD_SURFACE,
            padding: '48px 20px',
            textAlign: 'center',
            borderStyle: 'dashed',
          }}
        >
          <h3 style={{ margin: '0 0 6px 0', color: '#7c2d12', fontSize: '1.05rem' }}>
            No se encontraron fraternidades
          </h3>
          <p style={{ margin: 0, color: '#8a7a6e', fontSize: '0.85rem' }}>
            No hay registros que coincidan con la zona y filtros actuales.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))',
            gap: '14px',
          }}
        >
          {displayedFraternidades.map((frat) => {
            const meta = getZonaMeta(frat.zona);
            const waUrl = frat.telefono ? getWhatsAppLink(frat.telefono, frat.nombre) : '';
            const hasSocial = Boolean(frat.enlaceSocial);
            const hasWa = Boolean(waUrl);

            return (
              <div
                key={frat._id || frat.id}
                style={{
                  ...CARD_SURFACE,
                  borderTop: `3px solid ${meta.color}`,
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px',
                }}
              >
                <div>
                  <h3
                    style={{
                      margin: '0 0 8px 0',
                      fontSize: '0.94rem',
                      fontWeight: 700,
                      color: '#7c2d12',
                      lineHeight: 1.32,
                      textTransform: 'uppercase',
                    }}
                  >
                    {frat.nombre}
                  </h3>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '7px',
                      marginBottom: '10px',
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.76rem',
                        color: '#6b5e53',
                      }}
                    >
                      <MapPin size={12} color="#c2410c" />
                      {frat.departamento}
                    </span>

                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '6px',
                        fontSize: '0.66rem',
                        fontWeight: 700,
                        backgroundColor: meta.badgeBg,
                        border: `1px solid ${meta.badgeBorder}`,
                        color: meta.badgeText,
                        letterSpacing: '0.02em',
                      }}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '5px',
                      fontSize: '0.78rem',
                      color: '#4a3b30',
                      lineHeight: 1.4,
                    }}
                  >
                    {frat.parroquia && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                        <Landmark size={13} color="#786b60" style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>
                          <strong>Sede:</strong> {frat.parroquia}
                        </span>
                      </div>
                    )}

                    {frat.contacto && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <User size={13} color="#786b60" style={{ flexShrink: 0 }} />
                        <span>
                          <strong>Contacto:</strong> {frat.contacto}
                        </span>
                      </div>
                    )}

                    {frat.telefono && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Phone size={13} color="#c2410c" style={{ flexShrink: 0 }} />
                        <span>
                          <strong>Teléfono:</strong> {frat.telefono}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {(hasWa || hasSocial) && (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: hasWa && hasSocial ? '1fr 1fr' : '1fr',
                        gap: '8px',
                      }}
                    >
                      {hasWa && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            padding: '8px 10px',
                            borderRadius: '9px',
                            backgroundColor: '#15803d',
                            color: '#ffffff',
                            fontSize: '0.79rem',
                            fontWeight: 600,
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                          }}
                        >
                          <MessageCircle size={14} /> WhatsApp
                        </a>
                      )}

                      {hasSocial && (
                        <a
                          href={frat.enlaceSocial}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            padding: '8px 10px',
                            borderRadius: '9px',
                            backgroundColor: '#1d4ed8',
                            color: '#ffffff',
                            fontSize: '0.79rem',
                            fontWeight: 600,
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                          }}
                        >
                          <Globe size={14} /> Red Social
                        </a>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(frat)}
                      style={{
                        flex: 1,
                        padding: '7px 10px',
                        borderRadius: '9px',
                        border: 'none',
                        backgroundColor: '#f3ede6',
                        color: '#5c4d42',
                        fontSize: '0.79rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <Pencil size={13} color="#b45309" /> Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(frat._id || frat.id, frat.nombre)}
                      disabled={updating}
                      title="Eliminar Fraternidad"
                      style={{
                        width: '34px',
                        height: '33px',
                        borderRadius: '9px',
                        border: '1px solid #fecaca',
                        backgroundColor: '#fff5f5',
                        color: '#dc2626',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Nueva / Editar Fraternidad */}
      {isModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !updating) setIsModalOpen(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(28, 20, 15, 0.55)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '24px 16px',
            overflowY: 'auto',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '520px',
              backgroundColor: '#fcf9f5',
              borderRadius: '18px',
              border: '1px solid #e8dfd6',
              boxShadow: '0 24px 60px rgba(28, 20, 15, 0.28)',
              overflow: 'hidden',
              margin: 'auto 0',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 22px',
                borderBottom: '1px solid #ece3da',
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '9px',
                    backgroundColor: '#f3e8df',
                    color: '#8c2d0b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {editingId ? <Pencil size={14} /> : <Plus size={15} />}
                </div>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#7c2d12' }}>
                  {editingId ? 'Editar Fraternidad' : 'Nueva Fraternidad Nacional'}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                disabled={updating}
                aria-label="Cerrar modal"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#7c6f65',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: '18px 22px' }}>
              <div style={{ marginBottom: '12px' }}>
                <label style={LABEL_STYLE}>Nombre de la Fraternidad *</label>
                <input
                  type="text"
                  required
                  value={form.nombre}
                  onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
                  placeholder="Ej: JUFRA Santa Rosa de Lima"
                  style={INPUT_STYLE}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
                  gap: '12px',
                  marginBottom: '12px',
                }}
              >
                <div>
                  <label style={LABEL_STYLE}>Departamento *</label>
                  <select
                    required
                    value={form.departamento}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, departamento: e.target.value }))
                    }
                    style={INPUT_STYLE}
                  >
                    <option value="" disabled>
                      Selecciona un Departamento
                    </option>
                    {DEPARTAMENTOS_PERU.map((dep) => (
                      <option key={dep} value={dep}>
                        {dep}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={LABEL_STYLE}>Zona Geográfica *</label>
                  <select
                    required
                    value={form.zona}
                    onChange={(e) => setForm((p) => ({ ...p, zona: e.target.value }))}
                    style={INPUT_STYLE}
                  >
                    <option value="norte">Región Norte</option>
                    <option value="centro">Región Centro</option>
                    <option value="lima_callao_sur_medio">
                      Región Lima, Callao y Sur Medio
                    </option>
                    <option value="sur_altiplano">Región Sur Altiplano</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={LABEL_STYLE}>Sede Parroquial / Templo (Opcional)</label>
                <input
                  type="text"
                  value={form.parroquia}
                  onChange={(e) => setForm((p) => ({ ...p, parroquia: e.target.value }))}
                  placeholder="Ej: Parroquia San Francisco de Asís"
                  style={INPUT_STYLE}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
                  gap: '12px',
                  marginBottom: '12px',
                }}
              >
                <div>
                  <label style={LABEL_STYLE}>Hermano de Contacto (Opcional)</label>
                  <input
                    type="text"
                    value={form.contacto}
                    onChange={(e) => setForm((p) => ({ ...p, contacto: e.target.value }))}
                    placeholder="Ej: Hno. Juan Pérez"
                    style={INPUT_STYLE}
                  />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Celular/Teléfono (Opcional)</label>
                  <input
                    type="text"
                    value={form.telefono}
                    onChange={(e) => setForm((p) => ({ ...p, telefono: e.target.value }))}
                    placeholder="Ej: 987654321"
                    style={INPUT_STYLE}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={LABEL_STYLE}>
                  Enlace de Red Social (Facebook/Instagram) (Opcional)
                </label>
                <input
                  type="url"
                  value={form.enlaceSocial}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, enlaceSocial: e.target.value }))
                  }
                  placeholder="Ej: https://facebook.com/jufra.santarosa"
                  style={INPUT_STYLE}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <div style={{ marginBottom: '4px' }}>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: '#3c2e24',
                    }}
                  >
                    <MapPin size={13} color="#c2410c" />
                    <span>Ubicación de la Parroquia (para alerta en Google Wallet)</span>
                  </div>
                  {form.latitud && form.longitud && (
                    <div
                      style={{
                        fontSize: '0.74rem',
                        color: '#786b60',
                        fontFamily: 'monospace',
                        marginTop: '2px',
                      }}
                    >
                      {Number(form.latitud).toFixed(5)}, {Number(form.longitud).toFixed(5)}
                    </div>
                  )}
                </div>

                <MapPicker
                  lat={form.latitud}
                  lng={form.longitud}
                  height="170px"
                  showCoordsBadge={false}
                  onChange={(newLat, newLng) =>
                    setForm((p) => ({ ...p, latitud: newLat, longitud: newLng }))
                  }
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  paddingTop: '14px',
                  borderTop: '1px solid #ece3da',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={updating}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '9px',
                    border: '1px solid #f1c6c6',
                    backgroundColor: '#ffffff',
                    color: '#b91c1c',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  style={{
                    padding: '9px 20px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: '#8c2d0b',
                    color: '#ffffff',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: updating ? 'not-allowed' : 'pointer',
                    opacity: updating ? 0.75 : 1,
                  }}
                >
                  {updating
                    ? 'Guardando...'
                    : editingId
                    ? 'Guardar Cambios'
                    : 'Registrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
