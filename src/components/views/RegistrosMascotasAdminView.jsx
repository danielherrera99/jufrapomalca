import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  PawPrint,
  Download,
  Plus,
  Search,
  MessageCircle,
  Check,
  Trash2,
  CheckCircle2,
  X,
} from 'lucide-react';
import Swal from 'sweetalert2';
import api from '../../config/api';

const FIELD_LABEL_STYLE = {
  display: 'block',
  fontSize: '0.78rem',
  fontWeight: 600,
  color: '#3c2e24',
  marginBottom: '5px',
};

const FIELD_INPUT_STYLE = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '10px',
  border: '1px solid #e2d7cc',
  fontSize: '0.86rem',
  color: '#1c140f',
  backgroundColor: '#ffffff',
  outline: 'none',
  boxSizing: 'border-box',
};

function generateSuggestedId(existingList = []) {
  const used = new Set(existingList.map((r) => String(r.idSolicitud || '').toUpperCase()));
  for (let i = 0; i < 40; i += 1) {
    const candidate = `J-${Math.floor(100 + Math.random() * 900)}`;
    if (!used.has(candidate)) return candidate;
  }
  return `J-${Math.floor(1000 + Math.random() * 9000)}`;
}

function buildWhatsAppLink(rawPhone, nombreMascota, idSolicitud) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return null;
  const full = digits.length === 9 ? `51${digits}` : digits;
  const msg = `Paz y Bien. Te escribimos desde la mesa de atención de JUFRA Pomalca sobre el registro ${idSolicitud} de ${nombreMascota}.`;
  return `https://wa.me/${full}?text=${encodeURIComponent(msg)}`;
}

export default function RegistrosMascotasAdminView() {
  const [registros, setRegistros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos'); // todos | pendientes | aprobados
  const [bannerMessage, setBannerMessage] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    idSolicitud: '',
    estadoInicial: 'pendiente',
    nombreMascota: '',
    nombreDueno: '',
    whatsapp: '',
    recibioBendicion: true,
    recibioVacuna: false,
    recibioDesparasitacion: false,
  });

  const fetchRegistros = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/registros-mascotas');
      if (data?.success && Array.isArray(data.data)) {
        setRegistros(data.data);
      }
    } catch (error) {
      console.error('Error cargando registros de mascotas:', error);
      Swal.fire('Error', 'No se pudieron cargar los registros', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRegistros();
  }, [fetchRegistros]);

  const counts = useMemo(() => {
    const pendientes = registros.filter((r) => !r.estadoAprobado).length;
    const aprobados = registros.filter((r) => Boolean(r.estadoAprobado)).length;
    return {
      todos: registros.length,
      pendientes,
      aprobados,
    };
  }, [registros]);

  const displayedRegistros = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return registros.filter((r) => {
      if (statusFilter === 'pendientes' && r.estadoAprobado) return false;
      if (statusFilter === 'aprobados' && !r.estadoAprobado) return false;
      if (!q) return true;
      return (
        String(r.idSolicitud || '').toLowerCase().includes(q) ||
        String(r.nombreDueno || '').toLowerCase().includes(q) ||
        String(r.nombreMascota || '').toLowerCase().includes(q) ||
        String(r.whatsapp || '').toLowerCase().includes(q)
      );
    });
  }, [registros, searchTerm, statusFilter]);

  const handleToggleEstado = async (registro, nextEstado) => {
    try {
      const { data } = await api.put(`/registros-mascotas/${registro.id}/aprobar`, {
        estadoAprobado: nextEstado,
      });
      if (data?.success) {
        setRegistros((prev) =>
          prev.map((r) =>
            r.id === registro.id ? { ...r, estadoAprobado: nextEstado } : r
          )
        );
        setBannerMessage(
          nextEstado
            ? `Registro ${registro.idSolicitud} aprobado correctamente.`
            : `Registro ${registro.idSolicitud} revertido a pendiente.`
        );
      }
    } catch (error) {
      console.error('Error cambiando estado del registro:', error);
      Swal.fire('Error', 'No se pudo actualizar el estado del registro.', 'error');
    }
  };

  const handleCheckboxChange = async (id, field, currentValue) => {
    const nextValue = !currentValue;
    try {
      const { data } = await api.put(`/registros-mascotas/${id}/servicios`, {
        [field]: nextValue,
      });
      if (data?.success) {
        setRegistros((prev) =>
          prev.map((r) => (r.id === id ? { ...r, [field]: nextValue } : r))
        );
      }
    } catch (error) {
      console.error('Error actualizando servicio:', error);
      Swal.fire('Error', 'No se pudo actualizar el servicio.', 'error');
    }
  };

  const handleConfirmDelete = async (registro) => {
    try {
      const { data } = await api.delete(`/registros-mascotas/${registro.id}`);
      if (data?.success) {
        setRegistros((prev) => prev.filter((r) => r.id !== registro.id));
        setConfirmDeleteId(null);
        setBannerMessage(`Registro ${registro.idSolicitud} eliminado.`);
      }
    } catch (error) {
      console.error('Error eliminando registro:', error);
      Swal.fire('Error', 'No se pudo eliminar el registro.', 'error');
    }
  };

  const handleOpenNewModal = () => {
    setFormData({
      idSolicitud: generateSuggestedId(registros),
      estadoInicial: 'pendiente',
      nombreMascota: '',
      nombreDueno: '',
      whatsapp: '',
      recibioBendicion: true,
      recibioVacuna: false,
      recibioDesparasitacion: false,
    });
    setModalOpen(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        idSolicitud: formData.idSolicitud.trim(),
        nombreMascota: formData.nombreMascota.trim(),
        nombreDueno: formData.nombreDueno.trim(),
        whatsapp: formData.whatsapp.trim(),
        recibioBendicion: formData.recibioBendicion,
        recibioVacuna: formData.recibioVacuna,
        recibioDesparasitacion: formData.recibioDesparasitacion,
        estadoAprobado: formData.estadoInicial === 'aprobado',
      };
      const { data } = await api.post('/registros-mascotas', payload);
      if (data?.success) {
        setModalOpen(false);
        await fetchRegistros();
        setBannerMessage(
          `Registro ${data.data?.idSolicitud || payload.idSolicitud} añadido correctamente.`
        );
      }
    } catch (error) {
      console.error('Error creando registro:', error);
      const msg = error.response?.data?.message || 'No se pudo guardar el registro.';
      Swal.fire('Error', msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportExcel = () => {
    if (displayedRegistros.length === 0) {
      Swal.fire({
        icon: 'info',
        title: 'Sin registros',
        text: 'No hay registros en la vista actual para exportar.',
        confirmButtonColor: '#c2410c',
      });
      return;
    }

    const rowsHtml = displayedRegistros
      .map(
        (r) => `
          <tr>
            <td><b>${r.idSolicitud || ''}</b></td>
            <td>${r.nombreMascota || ''}</td>
            <td>${r.nombreDueno || ''}</td>
            <td>${r.whatsapp || ''}</td>
            <td>${r.recibioBendicion ? 'Sí' : 'No'}</td>
            <td>${r.recibioVacuna ? 'Sí' : 'No'}</td>
            <td>${r.recibioDesparasitacion ? 'Sí' : 'No'}</td>
            <td>${r.estadoAprobado ? 'Aprobado' : 'Pendiente'}</td>
          </tr>
        `
      )
      .join('');

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <style>
          table { border-collapse: collapse; font-family: 'Segoe UI', sans-serif; }
          th { background-color: #8c3b14; color: #ffffff; padding: 9px; border: 1px solid #6d2c0d; }
          td { border: 1px solid #e5dcd3; padding: 8px; }
          tr:nth-child(even) { background-color: #faf6f1; }
        </style>
      </head>
      <body>
        <h2>Registro de Mascotas · JUFRA Pomalca</h2>
        <table>
          <thead>
            <tr>
              <th>ID Solicitud</th>
              <th>Mascota</th>
              <th>Dueño(a)</th>
              <th>WhatsApp</th>
              <th>Bendición</th>
              <th>Vacuna</th>
              <th>Desparasitación</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `Registro_Mascotas_${statusFilter}_${new Date().toISOString().split('T')[0]}.xls`
    );
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const filterTabs = [
    { id: 'todos', label: `Todos (${counts.todos})` },
    { id: 'pendientes', label: `Pendientes (${counts.pendientes})` },
    { id: 'aprobados', label: `Aprobados (${counts.aprobados})` },
  ];

  const gridTemplate = '115px minmax(110px, 1fr) minmax(110px, 1fr) minmax(125px, 1.1fr) minmax(165px, 1.3fr) 105px 150px';

  return (
    <div style={{ padding: '4px 2px 32px 2px', color: '#1c140f' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '18px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                backgroundColor: '#f3ede6',
                color: '#6d523e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <PawPrint size={16} />
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: '1.52rem',
                fontWeight: 700,
                color: '#1c140f',
                letterSpacing: '-0.02em',
              }}
            >
              Registro de Mascotas
            </h1>
          </div>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#7a6c60' }}>
            Valida los servicios y aprueba registros en la mesa de atención.
          </p>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleExportExcel}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              backgroundColor: '#ffffff',
              color: '#1c140f',
              border: '1px solid #e2d7cc',
              borderRadius: '10px',
              padding: '9px 15px',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Download size={15} color="#15803d" /> Exportar Excel
          </button>

          <button
            type="button"
            onClick={handleOpenNewModal}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              backgroundColor: '#c2410c',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '10px 18px',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(194, 65, 12, 0.24)',
            }}
          >
            <Plus size={16} /> Nuevo Registro
          </button>
        </div>
      </div>

      {/* Dismissible Banner */}
      {bannerMessage && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '10px 14px',
            borderRadius: '10px',
            backgroundColor: '#eef9f2',
            border: '1px solid #bbf7d0',
            color: '#166534',
            fontSize: '0.84rem',
            fontWeight: 500,
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={16} color="#16a34a" />
            <span>{bannerMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMessage('')}
            aria-label="Cerrar notificación"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#166534',
              cursor: 'pointer',
              padding: '2px',
              display: 'flex',
            }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Search & Status Tabs */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 320px' }}>
          <Search
            size={15}
            color="#9c8c80"
            style={{
              position: 'absolute',
              left: '13px',
              top: '50%',
              transform: 'translateY(-50%)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            placeholder="Buscar por ID, dueño o mascota..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              ...FIELD_INPUT_STYLE,
              paddingLeft: '38px',
              height: '40px',
              borderRadius: '11px',
              border: '1px solid #e8dfd6',
            }}
          />
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            backgroundColor: '#f5efe8',
            borderRadius: '11px',
            padding: '4px',
            border: '1px solid #ece3da',
          }}
        >
          {filterTabs.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  padding: '6px 13px',
                  borderRadius: '8px',
                  border: active ? '1px solid #e8dfd6' : '1px solid transparent',
                  backgroundColor: active ? '#ffffff' : 'transparent',
                  color: active ? '#1c140f' : '#6b5e53',
                  fontSize: '0.8rem',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  boxShadow: active ? '0 1px 3px rgba(28, 20, 15, 0.06)' : 'none',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table Wrapper */}
      <div style={{ overflowX: 'auto' }}>
        <div style={{ minWidth: '880px' }}>
          {/* Column Header Strip */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: gridTemplate,
              alignItems: 'center',
              gap: '12px',
              backgroundColor: '#ffffff',
              border: '1px solid #e8dfd6',
              borderRadius: '11px',
              padding: '11px 18px',
              fontSize: '0.68rem',
              fontWeight: 700,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: '#786b60',
            }}
          >
            <div>ID SOLICITUD</div>
            <div>MASCOTA</div>
            <div>DUEÑO</div>
            <div>WHATSAPP</div>
            <div>SERVICIOS</div>
            <div>ESTADO</div>
            <div style={{ textAlign: 'right' }}>ACCIÓN</div>
          </div>

          {/* Rows */}
          {loading ? (
            <div
              style={{
                marginTop: '12px',
                backgroundColor: '#ffffff',
                border: '1px solid #e8dfd6',
                borderRadius: '13px',
                padding: '40px 20px',
                textAlign: 'center',
                color: '#8a7a6e',
                fontSize: '0.86rem',
              }}
            >
              Cargando registros de mascotas...
            </div>
          ) : displayedRegistros.length === 0 ? (
            <div
              style={{
                marginTop: '12px',
                backgroundColor: '#ffffff',
                border: '1px solid #e8dfd6',
                borderRadius: '13px',
                padding: '40px 20px',
                textAlign: 'center',
                color: '#8a7a6e',
                fontSize: '0.86rem',
              }}
            >
              No se encontraron registros que coincidan con el filtro.
            </div>
          ) : (
            displayedRegistros.map((registro) => {
              const waUrl = buildWhatsAppLink(
                registro.whatsapp,
                registro.nombreMascota,
                registro.idSolicitud
              );
              const isConfirming = confirmDeleteId === registro.id;

              return (
                <div
                  key={registro.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: gridTemplate,
                    alignItems: 'center',
                    gap: '12px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #e8dfd6',
                    borderRadius: '13px',
                    padding: '13px 18px',
                    marginTop: '10px',
                    fontSize: '0.85rem',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#9a4d18' }}>
                    {registro.idSolicitud}
                  </div>

                  <div style={{ fontWeight: 700, color: '#1c140f' }}>
                    {registro.nombreMascota}
                  </div>

                  <div style={{ color: '#4a3b30' }}>{registro.nombreDueno}</div>

                  <div>
                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: '#3c2e24',
                          textDecoration: 'none',
                          fontWeight: 500,
                        }}
                      >
                        <span>{registro.whatsapp}</span>
                        <MessageCircle size={15} color="#16a34a" />
                      </a>
                    ) : (
                      <span style={{ color: '#9c8c80' }}>—</span>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    {[
                      { field: 'recibioBendicion', label: 'Bendición' },
                      { field: 'recibioVacuna', label: 'Vacuna' },
                      { field: 'recibioDesparasitacion', label: 'Desparasitación' },
                    ].map((srv) => (
                      <label
                        key={srv.field}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '7px',
                          fontSize: '0.78rem',
                          color: '#3c2e24',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(registro[srv.field])}
                          onChange={() =>
                            handleCheckboxChange(
                              registro.id,
                              srv.field,
                              Boolean(registro[srv.field])
                            )
                          }
                          style={{
                            width: '14px',
                            height: '14px',
                            accentColor: '#2563eb',
                            cursor: 'pointer',
                          }}
                        />
                        <span>{srv.label}</span>
                      </label>
                    ))}
                  </div>

                  <div>
                    <span
                      style={{
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: registro.estadoAprobado ? '#15803d' : '#d97706',
                      }}
                    >
                      {registro.estadoAprobado ? 'Aprobado' : 'Pendiente'}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: '8px',
                    }}
                  >
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(registro)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: '#b91c1c',
                            color: '#ffffff',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Borrar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '8px',
                            border: '1px solid #e2d7cc',
                            backgroundColor: '#f3ede6',
                            color: '#3c2e24',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          No
                        </button>
                      </>
                    ) : (
                      <>
                        {registro.estadoAprobado ? (
                          <button
                            type="button"
                            onClick={() => handleToggleEstado(registro, false)}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '8px',
                              border: '1px solid #e2d7cc',
                              backgroundColor: '#ffffff',
                              color: '#3c2e24',
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Revertir
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleEstado(registro, true)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '6px 12px',
                              borderRadius: '8px',
                              border: 'none',
                              backgroundColor: '#8c3b14',
                              color: '#ffffff',
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            <Check size={13} /> Aprobar
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(registro.id)}
                          title="Eliminar registro"
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#8a7a6e',
                            cursor: 'pointer',
                            padding: '5px',
                            display: 'flex',
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Modal Nuevo Registro de Mascota */}
      {modalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(28, 20, 15, 0.55)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '435px',
              backgroundColor: '#ffffff',
              borderRadius: '18px',
              border: '1px solid #e8dfd6',
              boxShadow: '0 24px 60px rgba(28, 20, 15, 0.28)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 22px',
                borderBottom: '1px solid #f0e8df',
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '9px',
                    backgroundColor: '#f3ede6',
                    color: '#6d523e',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <PawPrint size={16} />
                </div>
                <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1c140f' }}>
                  Nuevo Registro de Mascota
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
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

            <form onSubmit={handleCreateSubmit} style={{ padding: '18px 22px' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '12px',
                  marginBottom: '14px',
                }}
              >
                <div>
                  <label style={FIELD_LABEL_STYLE}>ID Solicitud</label>
                  <input
                    type="text"
                    required
                    value={formData.idSolicitud}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, idSolicitud: e.target.value }))
                    }
                    style={FIELD_INPUT_STYLE}
                  />
                </div>
                <div>
                  <label style={FIELD_LABEL_STYLE}>Estado inicial</label>
                  <select
                    value={formData.estadoInicial}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, estadoInicial: e.target.value }))
                    }
                    style={FIELD_INPUT_STYLE}
                  >
                    <option value="pendiente">Pendiente</option>
                    <option value="aprobado">Aprobado</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={FIELD_LABEL_STYLE}>Nombre de la Mascota</label>
                <input
                  type="text"
                  required
                  value={formData.nombreMascota}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, nombreMascota: e.target.value }))
                  }
                  placeholder="Ej. Bobby"
                  style={FIELD_INPUT_STYLE}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={FIELD_LABEL_STYLE}>Nombre del Dueño(a)</label>
                <input
                  type="text"
                  required
                  value={formData.nombreDueno}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, nombreDueno: e.target.value }))
                  }
                  placeholder="Ej. Evelyn"
                  style={FIELD_INPUT_STYLE}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={FIELD_LABEL_STYLE}>WhatsApp</label>
                <input
                  type="text"
                  value={formData.whatsapp}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, whatsapp: e.target.value }))
                  }
                  placeholder="903330312"
                  style={FIELD_INPUT_STYLE}
                />
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={FIELD_LABEL_STYLE}>Servicios solicitados</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', paddingTop: '2px' }}>
                  {[
                    { field: 'recibioBendicion', label: 'Bendición' },
                    { field: 'recibioVacuna', label: 'Vacuna' },
                    { field: 'recibioDesparasitacion', label: 'Desparasitación' },
                  ].map((srv) => (
                    <label
                      key={srv.field}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '0.82rem',
                        color: '#3c2e24',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={formData[srv.field]}
                        onChange={(e) =>
                          setFormData((p) => ({ ...p, [srv.field]: e.target.checked }))
                        }
                        style={{ width: '15px', height: '15px', accentColor: '#2563eb' }}
                      />
                      <span>{srv.label}</span>
                    </label>
                  ))}
                </div>
              </div>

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
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '10px',
                    border: '1px solid #e2d7cc',
                    backgroundColor: '#ffffff',
                    color: '#3c2e24',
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
                    padding: '9px 18px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#c2410c',
                    color: '#ffffff',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.75 : 1,
                  }}
                >
                  {saving ? 'Guardando...' : 'Guardar Registro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
