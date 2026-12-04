import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Plus,
  Search,
  MapPin,
  Landmark,
  Clock,
  User,
  MessageCircle,
  Globe,
  Pencil,
  Trash2,
  Save,
  X,
} from 'lucide-react';
import Swal from 'sweetalert2';
import api from '../../config/api';

const DEPARTAMENTOS_PERU = [
  'Amazonas', 'Áncash', 'Apurímac', 'Arequipa', 'Ayacucho', 'Cajamarca',
  'Callao', 'Cusco', 'Huancavelica', 'Huánuco', 'Ica', 'Junín',
  'La Libertad', 'Lambayeque', 'Lima', 'Loreto', 'Madre de Dios',
  'Moquegua', 'Pasco', 'Piura', 'Puno', 'San Martín', 'Tacna',
  'Tumbes', 'Ucayali',
].sort();

const ZONAS_OFS = [
  { id: 'norte', label: 'Zona Norte' },
  { id: 'centro', label: 'Zona Centro' },
  { id: 'sur', label: 'Zona Sur / Altiplano' },
  { id: 'lima_callao', label: 'Lima y Callao' },
  { id: 'oriente', label: 'Zona Oriente / Selva' },
];

const CARD_SURFACE = {
  backgroundColor: '#ffffff',
  borderRadius: '16px',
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

function getZonaLabel(zona) {
  switch (zona) {
    case 'norte':
      return 'Zona Norte';
    case 'centro':
      return 'Zona Centro';
    case 'sur':
    case 'sur_altiplano':
      return 'Zona Sur';
    case 'lima_callao':
      return 'Lima y Callao';
    case 'oriente':
      return 'Zona Oriente';
    default:
      return zona || 'OFS Perú';
  }
}

function getWhatsAppLink(tel, nombre) {
  if (!tel) return '';
  const cleanNumber = String(tel).replace(/\D/g, '');
  if (!cleanNumber) return '';
  const finalNumber = cleanNumber.length === 9 ? `51${cleanNumber}` : cleanNumber;
  const msg = `¡Paz y Bien! Hermanos de la Fraternidad ${nombre}, les saludamos de la Orden Franciscana Seglar.`;
  return `https://wa.me/${finalNumber}?text=${encodeURIComponent(msg)}`;
}

export default function OfsFraternidadesAdminView({ ActivityIndicator }) {
  const [fraternidades, setFraternidades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [zonaFilter, setZonaFilter] = useState('todas');
  const [deptoFilter, setDeptoFilter] = useState('todos');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    nombre: '',
    patrono: '',
    sede: '',
    departamento: 'Lambayeque',
    ciudad: '',
    zona: 'norte',
    horarios: '',
    contacto: '',
    telefono: '',
    enlaceWeb: '',
    enlaceSocial: '',
    activo: true,
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/ofs-fraternidades');
      setFraternidades(response.data?.data || []);
    } catch (error) {
      console.error('Error fetching fraternidades OFS:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error de conexión',
        text: 'No se pudieron cargar las fraternidades OFS.',
        confirmButtonColor: '#7c2d12',
      });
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
      activas: fraternidades.filter((f) => f.activo !== false).length,
    }),
    [fraternidades]
  );

  const departamentosActivos = useMemo(() => {
    const deptos = fraternidades.map((f) => f.departamento).filter(Boolean);
    return [...new Set(deptos)].sort();
  }, [fraternidades]);

  const displayedFraternidades = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return fraternidades.filter((f) => {
      if (zonaFilter !== 'todas' && f.zona !== zonaFilter) return false;
      if (deptoFilter !== 'todos' && f.departamento !== deptoFilter) return false;
      if (!q) return true;
      return (
        String(f.nombre || '').toLowerCase().includes(q) ||
        String(f.patrono || '').toLowerCase().includes(q) ||
        String(f.sede || '').toLowerCase().includes(q) ||
        String(f.ciudad || '').toLowerCase().includes(q) ||
        String(f.departamento || '').toLowerCase().includes(q)
      );
    });
  }, [fraternidades, zonaFilter, deptoFilter, searchTerm]);

  const handleOpenNewModal = () => {
    setEditingId(null);
    setForm({
      nombre: '',
      patrono: '',
      sede: '',
      departamento: 'Lambayeque',
      ciudad: '',
      zona: 'norte',
      horarios: '',
      contacto: '',
      telefono: '',
      enlaceWeb: '',
      enlaceSocial: '',
      activo: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (f) => {
    setEditingId(f.id || f._id);
    setForm({
      nombre: f.nombre || '',
      patrono: f.patrono || '',
      sede: f.sede || '',
      departamento: f.departamento || 'Lambayeque',
      ciudad: f.ciudad || '',
      zona: f.zona || 'norte',
      horarios: f.horarios || '',
      contacto: f.contacto || '',
      telefono: f.telefono || '',
      enlaceWeb: f.enlaceWeb || f.enlace_web || '',
      enlaceSocial: f.enlaceSocial || f.enlace_social || '',
      activo: f.activo !== false,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Campo Requerido',
        text: 'Por favor ingresa el nombre de la fraternidad OFS.',
        confirmButtonColor: '#7c2d12',
      });
      return;
    }

    setUpdating(true);
    try {
      if (editingId) {
        await api.put(`/ofs-fraternidades/${editingId}`, form);
        Swal.fire({
          icon: 'success',
          title: '¡Actualizada!',
          text: `La fraternidad "${form.nombre}" se actualizó con éxito.`,
          timer: 1800,
          showConfirmButton: false,
        });
      } else {
        await api.post('/ofs-fraternidades', form);
        Swal.fire({
          icon: 'success',
          title: '¡Creada con éxito!',
          text: `La fraternidad "${form.nombre}" fue agregada a la OFS.`,
          timer: 1800,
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
        confirmButtonColor: '#7c2d12',
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (id, nombre) => {
    const result = await Swal.fire({
      title: '¿Eliminar Fraternidad OFS?',
      html: `¿Estás seguro de que deseas eliminar <b>"${nombre}"</b>?<br/><span style="font-size:0.85rem;color:#b91c1c;">Esta acción no se puede deshacer.</span>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: '#6b5e53',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (!result.isConfirmed) return;

    setUpdating(true);
    try {
      await api.delete(`/ofs-fraternidades/${id}`);
      Swal.fire({
        icon: 'success',
        title: 'Eliminada',
        text: 'La fraternidad ha sido removida del directorio OFS.',
        timer: 1800,
        showConfirmButton: false,
      });
      await fetchData();
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo eliminar la fraternidad.',
        confirmButtonColor: '#7c2d12',
      });
    } finally {
      setUpdating(false);
    }
  };

  const kpiCards = [
    { label: 'TOTAL OFS', value: stats.total, color: '#7c2d12' },
    { label: 'ZONA NORTE', value: stats.norte, color: '#b45309' },
    { label: 'ZONA CENTRO', value: stats.centro, color: '#0284c7' },
    { label: 'ACTIVAS EN WEB', value: stats.activas, color: '#16a34a' },
  ];

  return (
    <div style={{ padding: '4px 2px 32px 2px', color: '#1c140f' }}>
      {/* Header Banner Card */}
      <div
        style={{
          ...CARD_SURFACE,
          padding: '18px 22px',
          marginBottom: '18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              backgroundColor: '#6f290d',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.1rem',
              fontWeight: 800,
              flexShrink: 0,
            }}
          >
            T
          </div>
          <div>
            <h1
              style={{
                margin: '0 0 3px 0',
                fontSize: '1.35rem',
                fontWeight: 700,
                color: '#7c2d12',
                letterSpacing: '-0.02em',
              }}
            >
              Fraternidades OFS (Orden Franciscana Seglar)
            </h1>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#7a6c60' }}>
              Gestiona las fraternidades seglares locales de la OFS en el Perú, sus sedes, horarios y contactos.
            </p>
          </div>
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
            padding: '10px 18px',
            fontSize: '0.84rem',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(124, 45, 18, 0.22)',
          }}
        >
          <Plus size={15} /> Nueva Fraternidad OFS
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
          gap: '14px',
          marginBottom: '18px',
        }}
      >
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            style={{
              ...CARD_SURFACE,
              borderRadius: '14px',
              borderTop: `3px solid ${kpi.color}`,
              padding: '14px 16px',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                letterSpacing: '0.04em',
                color: '#786b60',
                marginBottom: '4px',
              }}
            >
              {kpi.label}
            </div>
            <div
              style={{
                fontSize: '1.65rem',
                fontWeight: 700,
                color: kpi.color,
                lineHeight: 1.15,
              }}
            >
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Search & Filters Card */}
      <div
        style={{
          ...CARD_SURFACE,
          borderRadius: '14px',
          padding: '12px 16px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 280px' }}>
          <Search
            size={15}
            color="#9c8c80"
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            placeholder="Buscar por nombre, patrono, sede o ciudad..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ ...INPUT_STYLE, paddingLeft: '36px' }}
          />
        </div>

        <select
          value={zonaFilter}
          onChange={(e) => setZonaFilter(e.target.value)}
          style={{ ...INPUT_STYLE, flex: '0 1 180px', cursor: 'pointer' }}
        >
          <option value="todas">Todas las Zonas</option>
          {ZONAS_OFS.map((z) => (
            <option key={z.id} value={z.id}>
              {z.label}
            </option>
          ))}
        </select>

        <select
          value={deptoFilter}
          onChange={(e) => setDeptoFilter(e.target.value)}
          style={{ ...INPUT_STYLE, flex: '0 1 180px', cursor: 'pointer' }}
        >
          <option value="todos">Todos los Deptos</option>
          {departamentosActivos.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        {(searchTerm || zonaFilter !== 'todas' || deptoFilter !== 'todos') && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setZonaFilter('todas');
              setDeptoFilter('todos');
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#8c4a19',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              padding: '6px 8px',
            }}
          >
            Limpiar
          </button>
        )}
      </div>

      {/* List / Grid */}
      {loading ? (
        <div style={{ ...CARD_SURFACE, padding: '48px 20px', textAlign: 'center', color: '#8a7a6e' }}>
          {ActivityIndicator ? <ActivityIndicator /> : null}
          <p style={{ margin: '10px 0 0 0', fontSize: '0.86rem' }}>
            Cargando directorio de fraternidades OFS...
          </p>
        </div>
      ) : displayedFraternidades.length === 0 ? (
        <div
          style={{
            ...CARD_SURFACE,
            padding: '48px 20px',
            textAlign: 'center',
            borderStyle: 'dashed',
          }}
        >
          <h3 style={{ margin: '0 0 6px 0', color: '#7c2d12', fontSize: '1.05rem' }}>
            No se encontraron fraternidades OFS
          </h3>
          <p style={{ margin: '0 0 18px 0', color: '#8a7a6e', fontSize: '0.86rem' }}>
            {searchTerm || zonaFilter !== 'todas' || deptoFilter !== 'todos'
              ? 'Prueba modificando tus términos de búsqueda o filtros.'
              : 'Aún no hay fraternidades registradas. ¡Crea la primera!'}
          </p>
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
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Plus size={15} /> Registrar Fraternidad OFS
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(305px, 1fr))',
            gap: '16px',
          }}
        >
          {displayedFraternidades.map((f) => {
            const fid = f.id || f._id;
            const zonaLabel = getZonaLabel(f.zona);
            const waLink = getWhatsAppLink(f.telefono, f.nombre);
            const webLink = f.enlaceWeb || f.enlace_web;
            const isActiva = f.activo !== false;

            return (
              <div
                key={fid}
                style={{
                  ...CARD_SURFACE,
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px',
                }}
              >
                <div>
                  {/* Top Badges */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '12px',
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        backgroundColor: '#faf5f0',
                        border: '1px solid #eadfd5',
                        color: '#7c5338',
                        fontSize: '0.73rem',
                        fontWeight: 600,
                      }}
                    >
                      <MapPin size={12} color="#b45309" />
                      {zonaLabel}
                    </span>

                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        color: isActiva ? '#15803d' : '#8a7a6e',
                      }}
                    >
                      <span
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          backgroundColor: isActiva ? '#16a34a' : '#9ca3af',
                        }}
                      />
                      {isActiva ? 'Activa' : 'Inactiva'}
                    </span>
                  </div>

                  {/* Nombre y Patrono */}
                  <h3
                    style={{
                      margin: '0 0 4px 0',
                      fontSize: '1.05rem',
                      fontWeight: 700,
                      color: '#7c2d12',
                      lineHeight: 1.3,
                    }}
                  >
                    {f.nombre}
                  </h3>

                  {f.patrono && (
                    <div
                      style={{
                        color: '#b45309',
                        fontSize: '0.84rem',
                        fontWeight: 600,
                        marginBottom: '12px',
                      }}
                    >
                      &quot;{f.patrono}&quot;
                    </div>
                  )}

                  {/* Details */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px',
                      fontSize: '0.81rem',
                      color: '#4a3b30',
                    }}
                  >
                    {f.sede && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <Landmark size={14} color="#786b60" style={{ flexShrink: 0 }} />
                        <span>{f.sede}</span>
                      </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                      <MapPin size={14} color="#0284c7" style={{ flexShrink: 0 }} />
                      <span>
                        {f.ciudad ? `${f.ciudad}, ${f.departamento}` : f.departamento}
                      </span>
                    </div>

                    {f.horarios && (
                      <div
                        style={{
                          marginTop: '4px',
                          padding: '9px 12px',
                          backgroundColor: '#f6f1eb',
                          border: '1px solid #eae0d5',
                          borderRadius: '10px',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '7px',
                          fontSize: '0.79rem',
                          color: '#3c2e24',
                          lineHeight: 1.4,
                        }}
                      >
                        <Clock size={14} color="#786b60" style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>
                          <strong>Horarios:</strong> {f.horarios}
                        </span>
                      </div>
                    )}

                    {(f.contacto || f.telefono) && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '7px',
                          marginTop: '3px',
                        }}
                      >
                        <User size={14} color="#786b60" style={{ flexShrink: 0 }} />
                        <span>
                          {f.contacto || 'Contacto'}:{' '}
                          <strong>{f.telefono || 'Sin teléfono'}</strong>
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div
                  style={{
                    paddingTop: '12px',
                    borderTop: '1px solid #f0e8df',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  {(waLink || webLink) && (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: waLink && webLink ? '1fr 1fr' : '1fr',
                        gap: '8px',
                      }}
                    >
                      {waLink && (
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            padding: '8px 12px',
                            borderRadius: '9px',
                            backgroundColor: '#15803d',
                            color: '#ffffff',
                            fontSize: '0.8rem',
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

                      {webLink && (
                        <a
                          href={webLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            padding: '8px 12px',
                            borderRadius: '9px',
                            backgroundColor: '#7c2d12',
                            color: '#ffffff',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                          }}
                        >
                          <Globe size={14} /> Ver Web
                        </a>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(f)}
                      style={{
                        flex: 1,
                        padding: '8px 12px',
                        borderRadius: '9px',
                        border: 'none',
                        backgroundColor: '#f3ede6',
                        color: '#5c4d42',
                        fontSize: '0.8rem',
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
                      onClick={() => handleDelete(fid, f.nombre)}
                      disabled={updating}
                      title="Eliminar Fraternidad"
                      style={{
                        width: '36px',
                        height: '34px',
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

      {/* Modal Nueva / Editar Fraternidad OFS */}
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
              maxWidth: '585px',
              backgroundColor: '#ffffff',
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
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '18px 24px',
                borderBottom: '1px solid #f0e8df',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '9px',
                    backgroundColor: '#f6efe8',
                    color: '#8c4a19',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {editingId ? <Pencil size={15} /> : <Plus size={16} />}
                </div>
                <div>
                  <h2 style={{ margin: '0 0 2px 0', fontSize: '1.08rem', fontWeight: 700, color: '#7c2d12' }}>
                    {editingId ? 'Editar Fraternidad OFS' : 'Nueva Fraternidad OFS'}
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.77rem', color: '#8a7a6e' }}>
                    Completa la información oficial para el directorio nacional de la OFS.
                  </p>
                </div>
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

            <form onSubmit={handleSubmit} style={{ padding: '20px 24px' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '12px',
                  marginBottom: '12px',
                }}
              >
                <div>
                  <label style={LABEL_STYLE}>Nombre de la Fraternidad *</label>
                  <input
                    type="text"
                    required
                    value={form.nombre}
                    onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
                    placeholder="Ej. Fraternidad OFS Chiclayo"
                    style={INPUT_STYLE}
                  />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Patrono / Advocación</label>
                  <input
                    type="text"
                    value={form.patrono}
                    onChange={(e) => setForm((p) => ({ ...p, patrono: e.target.value }))}
                    placeholder="Ej. Santa Isabel de Hungría"
                    style={INPUT_STYLE}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '12px',
                  marginBottom: '12px',
                }}
              >
                <div>
                  <label style={LABEL_STYLE}>Convento / Parroquia / Sede</label>
                  <input
                    type="text"
                    value={form.sede}
                    onChange={(e) => setForm((p) => ({ ...p, sede: e.target.value }))}
                    placeholder="Ej. Convento San Antonio de Padua"
                    style={INPUT_STYLE}
                  />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Ciudad o Localidad</label>
                  <input
                    type="text"
                    value={form.ciudad}
                    onChange={(e) => setForm((p) => ({ ...p, ciudad: e.target.value }))}
                    placeholder="Ej. Chiclayo"
                    style={INPUT_STYLE}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '12px',
                  marginBottom: '14px',
                }}
              >
                <div>
                  <label style={LABEL_STYLE}>Departamento *</label>
                  <select
                    required
                    value={form.departamento}
                    onChange={(e) => setForm((p) => ({ ...p, departamento: e.target.value }))}
                    style={INPUT_STYLE}
                  >
                    {DEPARTAMENTOS_PERU.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Zona OFS *</label>
                  <select
                    required
                    value={form.zona}
                    onChange={(e) => setForm((p) => ({ ...p, zona: e.target.value }))}
                    style={INPUT_STYLE}
                  >
                    {ZONAS_OFS.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label
                  style={{
                    ...LABEL_STYLE,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Clock size={13} color="#6b5e53" /> Horarios y Días de Reunión
                </label>
                <textarea
                  rows={2}
                  value={form.horarios}
                  onChange={(e) => setForm((p) => ({ ...p, horarios: e.target.value }))}
                  placeholder="Ej. 1er y 3er sábado de cada mes - 4:30 PM (Reunión formativa y oración comunitaria)"
                  style={{ ...INPUT_STYLE, resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '12px',
                  marginBottom: '12px',
                }}
              >
                <div>
                  <label style={LABEL_STYLE}>Ministro / Persona de Contacto</label>
                  <input
                    type="text"
                    value={form.contacto}
                    onChange={(e) => setForm((p) => ({ ...p, contacto: e.target.value }))}
                    placeholder="Ej. Hno. Carlos Mendoza"
                    style={INPUT_STYLE}
                  />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Teléfono / WhatsApp</label>
                  <input
                    type="text"
                    value={form.telefono}
                    onChange={(e) => setForm((p) => ({ ...p, telefono: e.target.value }))}
                    placeholder="Ej. +51 979 948 528"
                    style={INPUT_STYLE}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '12px',
                  marginBottom: '16px',
                }}
              >
                <div>
                  <label style={LABEL_STYLE}>Enlace Web Personalizado</label>
                  <input
                    type="text"
                    value={form.enlaceWeb}
                    onChange={(e) => setForm((p) => ({ ...p, enlaceWeb: e.target.value }))}
                    placeholder="Ej. /ofs/chiclayo o https://..."
                    style={INPUT_STYLE}
                  />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Redes Sociales (Facebook / Web)</label>
                  <input
                    type="text"
                    value={form.enlaceSocial}
                    onChange={(e) => setForm((p) => ({ ...p, enlaceSocial: e.target.value }))}
                    placeholder="Ej. https://facebook.com/..."
                    style={INPUT_STYLE}
                  />
                </div>
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.82rem',
                  fontWeight: 500,
                  color: '#3c2e24',
                  cursor: 'pointer',
                  marginBottom: '18px',
                }}
              >
                <input
                  type="checkbox"
                  checked={Boolean(form.activo)}
                  onChange={(e) => setForm((p) => ({ ...p, activo: e.target.checked }))}
                  style={{ width: '15px', height: '15px', accentColor: '#2563eb' }}
                />
                <span>Visible en la página pública de la OFS (/ofs)</span>
              </label>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  paddingTop: '14px',
                  borderTop: '1px solid #f0e8df',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={updating}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: '#f4eee8',
                    color: '#5e5045',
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
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '9px 18px',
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
                  {editingId ? <Save size={14} /> : <Plus size={14} />}
                  {updating
                    ? 'Guardando...'
                    : editingId
                    ? 'Actualizar'
                    : 'Crear Fraternidad'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
