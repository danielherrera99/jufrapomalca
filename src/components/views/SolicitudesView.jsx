import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import {
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Inbox,
  MessageCircle,
  Search,
  Trash2,
} from 'lucide-react';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';

const STATUS_META = {
  pendiente: {
    label: 'PENDIENTE',
    topBorder: '#d97706',
    pillBg: '#fff7ed',
    pillBorder: '#fed7aa',
    pillText: '#c2410c',
  },
  contactado: {
    label: 'CONTACTADO',
    topBorder: '#16a34a',
    pillBg: '#ecfdf5',
    pillBorder: '#bbf7d0',
    pillText: '#15803d',
  },
  descartado: {
    label: 'DESCARTADO',
    topBorder: '#b91c1c',
    pillBg: '#fef2f2',
    pillBorder: '#fecaca',
    pillText: '#b91c1c',
  },
};

function formatShortDateTime(raw) {
  if (!raw) return 'Sin fecha';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return 'Sin fecha';
  const datePart = d
    .toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })
    .replace(/\./g, '');
  const timePart = d.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
}

const SolicitudesView = () => {
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [statusFilter, setStatusFilter] = useState('todas');
  const [localSearch, setLocalSearch] = useState('');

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
      const response = await api.get('/solicitudes');
      const resData = response.data;
      setData(resData?.solicitudes || (Array.isArray(resData) ? resData : []));
    } catch (err) {
      console.error('Error fetching solicitudes:', err);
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

  const stats = useMemo(
    () => ({
      total: data.length,
      pendiente: data.filter((s) => s.estado === 'pendiente').length,
      contactado: data.filter((s) => s.estado === 'contactado').length,
      descartado: data.filter((s) => s.estado === 'descartado').length,
    }),
    [data]
  );

  const displayedSolicitudes = useMemo(() => {
    const query = localSearch.toLowerCase().trim();
    return data.filter((s) => {
      if (!s) return false;
      if (statusFilter !== 'todas' && s.estado !== statusFilter) return false;
      if (!query) return true;
      const haystack = `${s.nombre || ''} ${s.telefono || ''} ${s.edad || ''} ${s.mensaje || ''}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [data, statusFilter, localSearch]);

  const handleEstadoChange = async (id, nuevoEstado) => {
    setUpdating(true);
    try {
      await api.put(`/solicitudes/${id}`, { estado: nuevoEstado });
      await fetchData();
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al actualizar estado',
        text: error.response?.data?.message || error.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (solicitud) => {
    const res = await Swal.fire({
      title: '¿Eliminar solicitud?',
      text: `Se eliminará el registro de "${solicitud.nombre}" de la base de datos.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: '#6b5e54',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });
    if (!res.isConfirmed) return;

    setUpdating(true);
    try {
      await api.delete(`/solicitudes/${solicitud._id || solicitud.id}`);
      await fetchData();
      Swal.fire({
        icon: 'success',
        title: 'Solicitud eliminada',
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al eliminar',
        text: error.response?.data?.message || error.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setUpdating(false);
    }
  };

  const getWhatsAppLink = (solicitud) => {
    const cleanNumber = String(solicitud.telefono || '').replace(/\D/g, '');
    const finalNumber = cleanNumber.length === 9 ? `51${cleanNumber}` : cleanNumber;
    const message = `¡Hola ${solicitud.nombre}! Te saludamos de la Juventud Franciscana (${headerFratTitle}). 🕊️ Recibimos tu registro de interés en nuestra web y nos alegra mucho. ¿Cómo estás?`;
    return `https://wa.me/${finalNumber}?text=${encodeURIComponent(message)}`;
  };

  const handleExportExcel = () => {
    if (displayedSolicitudes.length === 0) {
      Swal.fire({
        icon: 'info',
        title: 'Sin registros',
        text: 'No hay registros en la lista actual para exportar.',
        confirmButtonColor: '#c2410c',
      });
      return;
    }

    try {
      const excelStyle = `
        <style>
          table { border-collapse: collapse; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; }
          th { background-color: #8B4513; color: #FFFFFF; font-weight: bold; padding: 10px; border: 1px solid #70360F; text-align: center; }
          td { border: 1px solid #E5E7EB; padding: 8px; text-align: left; }
          tr:nth-child(even) { background-color: #F9FAFB; }
          .pendiente { color: #E65100; font-weight: bold; }
          .contactado { color: #2E7D32; font-weight: bold; }
          .descartado { color: #C62828; font-weight: bold; }
        </style>
      `;

      const header = `
        <tr>
          <th>FECHA DE REGISTRO</th>
          <th>NOMBRE COMPLETO</th>
          <th>EDAD</th>
          <th>TELÉFONO</th>
          <th>MENSAJE</th>
          <th>ESTADO</th>
        </tr>
      `;

      const rows = displayedSolicitudes
        .map((s) => {
          const fechaStr = new Date(s.createdAt || s.created_at).toLocaleDateString('es-ES', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });
          const estadoLabel =
            s.estado === 'pendiente'
              ? 'Pendiente'
              : s.estado === 'contactado'
                ? 'Contactado'
                : 'Descartado';
          return `
            <tr>
              <td>${fechaStr}</td>
              <td>${s.nombre}</td>
              <td>${s.edad}</td>
              <td>'${s.telefono}</td>
              <td>${s.mensaje || ''}</td>
              <td class="${s.estado}">${estadoLabel}</td>
            </tr>
          `;
        })
        .join('');

      const template = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8">
          ${excelStyle}
        </head>
        <body>
          <h2>Reporte de Solicitudes Web - ${headerFratTitle}</h2>
          <p>Filtro aplicado: <strong>${statusFilter.toUpperCase()}</strong></p>
          <p>Generado el: ${new Date().toLocaleDateString('es-ES')} a las ${new Date().toLocaleTimeString('es-ES')}</p>
          <table>
            <thead>${header}</thead>
            <tbody>${rows}</tbody>
          </table>
        </body>
        </html>
      `;

      const blob = new Blob([template], { type: 'application/vnd.ms-excel;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `Reporte_Solicitudes_${statusFilter}_${new Date().toISOString().split('T')[0]}.xls`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      Swal.fire({
        icon: 'error',
        title: 'Error al exportar',
        text: 'No se pudo generar el reporte de solicitudes.',
        confirmButtonColor: '#c2410c',
      });
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '280px', color: '#6b5e54' }}>
        <div className="spinner" style={{ marginBottom: '1rem' }} />
        <p style={{ margin: 0 }}>Cargando solicitudes web...</p>
      </div>
    );
  }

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
            Solicitudes Web · {headerFratTitle}
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#6b5e54' }}>
            Jóvenes interesados en conocer o integrarse a la fraternidad desde el portal público.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportExcel}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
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
          <Download size={15} />
          <span>Exportar a Excel</span>
        </button>
      </div>

      {/* ── 4 TARJETAS KPI ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '14px',
        }}
      >
        {[
          {
            id: 'todas',
            label: 'TOTAL',
            value: stats.total,
            numColor: '#1c140f',
            leftBorder: '#1c140f',
            iconBg: '#f6f2ed',
            icon: <Inbox size={17} color="#4a3d33" />,
          },
          {
            id: 'pendiente',
            label: 'PENDIENTES',
            value: stats.pendiente,
            numColor: '#c2410c',
            leftBorder: '#d97706',
            iconBg: '#fff7ed',
            icon: <Clock size={17} color="#d97706" />,
          },
          {
            id: 'contactado',
            label: 'CONTACTADOS',
            value: stats.contactado,
            numColor: '#15803d',
            leftBorder: '#16a34a',
            iconBg: '#ecfdf5',
            icon: <CheckCircle2 size={17} color="#16a34a" />,
          },
          {
            id: 'descartado',
            label: 'DESCARTADOS',
            value: stats.descartado,
            numColor: '#b91c1c',
            leftBorder: '#9a3412',
            iconBg: '#fef2f2',
            icon: <Trash2 size={17} color="#b91c1c" />,
          },
        ].map((kpi) => (
          <div
            key={kpi.id}
            onClick={() => setStatusFilter(kpi.id)}
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e8dfd6',
              borderLeft: `3.5px solid ${kpi.leftBorder}`,
              borderRadius: '13px',
              padding: '15px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              cursor: 'pointer',
              transition: 'transform 0.14s ease, box-shadow 0.14s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = '0 6px 16px rgba(44, 30, 22, 0.05)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'none';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: '#6b5e54',
                }}
              >
                {kpi.label}
              </div>
              <div
                style={{
                  fontSize: '1.6rem',
                  fontWeight: 800,
                  color: kpi.numColor,
                  lineHeight: 1.2,
                  marginTop: '3px',
                }}
              >
                {kpi.value}
              </div>
            </div>

            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: kpi.iconBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {kpi.icon}
            </div>
          </div>
        ))}
      </div>

      {/* ── PESTAÑAS Y BUSCADOR ── */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {[
            { id: 'todas', label: `Todas (${stats.total})` },
            { id: 'pendiente', label: `Pendientes (${stats.pendiente})` },
            { id: 'contactado', label: `Contactados (${stats.contactado})` },
            { id: 'descartado', label: `Descartados (${stats.descartado})` },
          ].map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  border: 'none',
                  padding: '6px 13px',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: active ? 700 : 500,
                  backgroundColor: active ? '#5c2d16' : 'transparent',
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
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Buscar por nombre, teléfono o edad en esta lista..."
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
      </div>

      {/* ── GRID DE TARJETAS ── */}
      {displayedSolicitudes.length === 0 ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '14px',
            padding: '52px 24px',
            textAlign: 'center',
          }}
        >
          <p style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#1c140f' }}>
            {data.length === 0
              ? 'Aún no hay solicitudes web recibidas'
              : 'No se encontraron solicitudes en esta categoría'}
          </p>
          <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#6b5e54' }}>
            Cuando un joven se registre desde el portal público aparecerá aquí para seguimiento.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 440px), 1fr))',
            gap: '16px',
            paddingBottom: '1rem',
          }}
        >
          {displayedSolicitudes.map((s) => {
            const id = s._id || s.id;
            const meta = STATUS_META[s.estado] || STATUS_META.pendiente;

            return (
              <article
                key={id}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e8dfd6',
                  borderTop: `3.5px solid ${meta.topBorder}`,
                  borderRadius: '14px',
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {/* Cabecera */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1c140f' }}>
                        {s.nombre}
                      </h3>
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '0.75rem',
                          color: '#78716c',
                          marginTop: '3px',
                        }}
                      >
                        <FileText size={12} />
                        <span>{formatShortDateTime(s.createdAt || s.created_at)}</span>
                      </div>
                    </div>

                    <span
                      style={{
                        padding: '3px 9px',
                        borderRadius: '7px',
                        backgroundColor: meta.pillBg,
                        border: `1px solid ${meta.pillBorder}`,
                        color: meta.pillText,
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {meta.label}
                    </span>
                  </div>

                  {/* Datos */}
                  <div style={{ fontSize: '0.84rem', color: '#4a3d33', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div>
                      Edad: <strong style={{ color: '#1c140f' }}>{s.edad} años</strong>
                    </div>
                    <div>
                      Teléfono / Contacto: <strong style={{ color: '#1c140f' }}>{s.telefono}</strong>
                    </div>
                  </div>

                  {/* Mensaje en caja suave */}
                  <div
                    style={{
                      padding: '11px 14px',
                      borderRadius: '10px',
                      backgroundColor: '#faf7f4',
                      border: '1px solid #efe7de',
                      fontSize: '0.82rem',
                      fontStyle: 'italic',
                      color: '#4a3d33',
                      lineHeight: 1.48,
                    }}
                  >
                    &ldquo;{s.mensaje || 'Sin mensaje adicional.'}&rdquo;
                  </div>
                </div>

                {/* Acciones */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <a
                    href={getWhatsAppLink(s)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      width: '100%',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      backgroundColor: '#167c3c',
                      color: '#ffffff',
                      fontSize: '0.83rem',
                      fontWeight: 600,
                      textDecoration: 'none',
                      boxSizing: 'border-box',
                    }}
                  >
                    <MessageCircle size={16} />
                    <span>Contactar WhatsApp</span>
                  </a>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <select
                      value={s.estado || 'pendiente'}
                      onChange={(e) => handleEstadoChange(id, e.target.value)}
                      disabled={updating}
                      style={{
                        flex: 1,
                        padding: '9px 12px',
                        borderRadius: '9px',
                        border: '1px solid #e4dbd2',
                        backgroundColor: '#ffffff',
                        color: '#1c140f',
                        fontSize: '0.82rem',
                        fontWeight: 500,
                        outline: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <option value="pendiente">Pendiente</option>
                      <option value="contactado">Contactado</option>
                      <option value="descartado">Descartado</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => handleDelete(s)}
                      disabled={updating}
                      title="Eliminar solicitud"
                      aria-label="Eliminar solicitud"
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '9px',
                        border: '1px solid #f4cec2',
                        backgroundColor: '#fff5f2',
                        color: '#b91c1c',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SolicitudesView;
