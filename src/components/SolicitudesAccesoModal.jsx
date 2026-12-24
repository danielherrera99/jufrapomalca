import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Swal from 'sweetalert2';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import api from '../config/api';
import { useFraternidad } from '../context/FraternidadContext';

const ETAPA_LABELS = {
  aspirante: 'Aspirante',
  iniciado: 'Iniciado',
  iniciacion: 'Iniciado',
  en_formacion: 'En Formación',
  aceptado: 'Aceptado',
  aceptacion: 'Aceptado',
  promesado: 'Promesado',
  comprometido: 'Promesado',
  compromiso: 'Promesado',
};

const AUDIT_AREAS = [
  { value: 'todas', label: 'Todas las áreas' },
  { value: 'accesos', label: 'Accesos y Solicitudes' },
  { value: 'padron', label: 'Padrón y Asistencia' },
  { value: 'documentos', label: 'Documentos y Actas' },
  { value: 'web', label: 'Anuncios y Web' },
  { value: 'finanzas', label: 'Finanzas' },
  { value: 'inventario', label: 'Inventario' },
];

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || 'JF').slice(0, 2).toUpperCase();
}

function formatShortPendingDate(raw) {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  if (sameDay) {
    return `Hoy · ${d.toLocaleTimeString('es-PE', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })}`;
  }

  const datePart = d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
  const timePart = d.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
}

function formatAuditDateTime(raw) {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function getAuditBadgeStyle(accion) {
  const code = String(accion || '').toUpperCase();
  if (
    code.includes('EXITOSO') ||
    code.includes('APROBADA') ||
    code.includes('SUBIDO') ||
    code.includes('REGISTRO')
  ) {
    return { bg: '#ECFDF5', border: '#A7F3D0', color: '#047857' };
  }
  if (
    code.includes('RECHAZADA') ||
    code.includes('REVOCADO') ||
    code.includes('ELIMINAD') ||
    code.includes('LIMPIEZA')
  ) {
    return { bg: '#FEF2F2', border: '#FECACA', color: '#B91C1C' };
  }
  return { bg: '#FFFBEB', border: '#FDE68A', color: '#B45309' };
}

function normalizeRoleKey(rol) {
  const r = String(rol || 'miembro').toLowerCase().trim();
  if (r === 'superadmin' || r === 'admin_nacional') return r;
  if (r === 'admin') return 'admin';
  if (r === 'consejo') return 'consejo';
  return 'miembro';
}

function getRoleSelectClass(rol) {
  const r = normalizeRoleKey(rol);
  if (r === 'admin' || r === 'superadmin' || r === 'admin_nacional') return 'is-admin';
  if (r === 'consejo') return 'is-consejo';
  return 'is-miembro';
}

function formatFratShort(name) {
  if (!name) return 'LOCAL';
  return String(name).replace(/^JUFRA\s+/i, '').trim().toUpperCase();
}

export default function SolicitudesAccesoModal({ isOpen, onClose, user, onCountsUpdated }) {
  const { selectedFraternidadId, activeFraternidad } = useFraternidad();
  const [activeTab, setActiveTab] = useState('pendientes');
  const [loading, setLoading] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [pendientesPanel, setPendientesPanel] = useState([]);
  const [pendientesWeb, setPendientesWeb] = useState([]);
  const [activos, setActivos] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [pendingSearch, setPendingSearch] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [auditArea, setAuditArea] = useState('todas');
  const [roleSelections, setRoleSelections] = useState({});
  const onCountsUpdatedRef = useRef(onCountsUpdated);

  useEffect(() => {
    onCountsUpdatedRef.current = onCountsUpdated;
  }, [onCountsUpdated]);

  const currentUserId = String(user?.id || user?._id || '');
  const callerRole = String(user?.rol || '').toLowerCase().trim();
  const esSuperAdmin =
    ['superadmin', 'admin_nacional'].includes(callerRole) ||
    Boolean(user?.isSuperAdmin);
  const canAssignAdminRole = esSuperAdmin || callerRole === 'admin';
  const showAuditoria = esSuperAdmin;

  const fetchResumen = useCallback(async () => {
    if (!isOpen) return;
    setLoading(true);
    try {
      const res = await api.get('/accesos/resumen');
      if (res.data?.success) {
        const nextPanel = res.data.pendientesPanel || [];
        const nextWeb = res.data.pendientesWeb || [];
        const nextActivos = res.data.activos || [];
        setPendientesPanel(nextPanel);
        setPendientesWeb(nextWeb);
        setActivos(nextActivos);
        setRoleSelections((prev) => {
          const next = { ...prev };
          for (const item of nextPanel) {
            if (!next[item.id]) {
              next[item.id] = normalizeRoleKey(item.rol) === 'miembro' ? 'miembro' : normalizeRoleKey(item.rol);
            }
          }
          return next;
        });
        if (onCountsUpdatedRef.current && res.data.counts) {
          onCountsUpdatedRef.current(res.data.counts);
        }
      }
    } catch (err) {
      console.error('Error cargando resumen de accesos:', err);
      Swal.fire({
        icon: 'error',
        title: 'Error de acceso',
        text: err.response?.data?.message || 'No se pudieron cargar las cuentas y solicitudes.',
        confirmButtonColor: '#C2410C',
      });
    } finally {
      setLoading(false);
    }
  }, [isOpen, selectedFraternidadId]);

  const fetchAuditoria = useCallback(async () => {
    if (!isOpen || !showAuditoria) return;
    setAuditLoading(true);
    try {
      const res = await api.get('/accesos/auditoria', {
        params: { area: auditArea, limit: 120 },
      });
      if (res.data?.success) {
        setAuditLogs(res.data.logs || []);
      }
    } catch (err) {
      console.error('Error cargando auditoría:', err);
    } finally {
      setAuditLoading(false);
    }
  }, [isOpen, showAuditoria, auditArea, selectedFraternidadId]);

  useEffect(() => {
    if (isOpen) {
      fetchResumen();
    }
  }, [isOpen, fetchResumen]);

  useEffect(() => {
    if (!showAuditoria && activeTab === 'auditoria') {
      setActiveTab('pendientes');
    }
  }, [showAuditoria, activeTab]);

  useEffect(() => {
    if (isOpen && showAuditoria) {
      fetchAuditoria();
    }
  }, [isOpen, showAuditoria, fetchAuditoria]);

  const allPendingItems = useMemo(() => {
    const merged = [...pendientesPanel, ...pendientesWeb].sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );
    const q = pendingSearch.trim().toLowerCase();
    if (!q) return merged;
    return merged.filter((item) => {
      const haystack = `${item.nombreCompleto || ''} ${item.dni || ''} ${item.email || ''} ${item.telefono || ''} ${item.mensaje || ''} ${item.username || ''} ${item.fraternidadNombre || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [pendientesPanel, pendientesWeb, pendingSearch]);

  const totalPendingCount = pendientesPanel.length + pendientesWeb.length;

  const filteredActivos = useMemo(() => {
    const q = activeSearch.trim().toLowerCase();
    if (!q) return activos;
    return activos.filter((item) => {
      const etapaLabel = ETAPA_LABELS[item.padronEtapa || item.etapaFormacion] || '';
      const haystack = `${item.nombreCompleto || ''} ${item.dni || ''} ${item.email || ''} ${item.telefono || ''} ${item.cargo || ''} ${etapaLabel} ${item.fraternidadNombre || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [activos, activeSearch]);

  const handleApprovePanel = async (item) => {
    const selectedRol = roleSelections[item.id] || 'miembro';
    setBusyId(item.id);
    try {
      const res = await api.put(`/accesos/usuarios/${item.id}/aprobar`, { rol: selectedRol });
      await Promise.all([fetchResumen(), fetchAuditoria()]);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: res.data?.message || 'Acceso aprobado',
        showConfirmButton: false,
        timer: 2600,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo aprobar',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#C2410C',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectOrRevokePanel = async (item, isRevokeActive = false) => {
    if (String(item.id) === currentUserId) {
      Swal.fire({
        icon: 'warning',
        title: 'Acción bloqueada',
        text: 'No puedes revocar ni eliminar tu propia cuenta de Administrador mientras estás conectado.',
        confirmButtonColor: '#C2410C',
      });
      return;
    }

    const confirmRes = await Swal.fire({
      title: isRevokeActive ? '¿Revocar acceso al sistema?' : '¿Rechazar solicitud de acceso?',
      text: isRevokeActive
        ? `${item.nombreCompleto} ya no podrá iniciar sesión en el panel ni la app. Su ficha del Padrón se conservará intacta.`
        : `Se rechazará y eliminará la solicitud de acceso de ${item.nombreCompleto}.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#DC2626',
      cancelButtonColor: '#78716C',
      confirmButtonText: isRevokeActive ? 'Sí, revocar acceso' : 'Sí, rechazar',
      cancelButtonText: 'Cancelar',
    });

    if (!confirmRes.isConfirmed) return;

    setBusyId(item.id);
    try {
      const res = await api.put(`/accesos/usuarios/${item.id}/rechazar`);
      await Promise.all([fetchResumen(), fetchAuditoria()]);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: res.data?.message || 'Acción completada',
        showConfirmButton: false,
        timer: 2500,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#C2410C',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleChangeRoleLive = async (item, nextRol) => {
    if (String(item.id) === currentUserId) {
      Swal.fire({
        icon: 'warning',
        title: 'Protección de seguridad',
        text: 'No puedes modificar tu propio rol de Administrador.',
        confirmButtonColor: '#C2410C',
      });
      return;
    }

    setBusyId(item.id);
    try {
      const res = await api.put(`/accesos/usuarios/${item.id}/rol`, { rol: nextRol });
      await Promise.all([fetchResumen(), fetchAuditoria()]);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: res.data?.message || 'Rol actualizado',
        showConfirmButton: false,
        timer: 2200,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al cambiar rol',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#C2410C',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleWebSolicitudAction = async (item, actionType) => {
    if (actionType === 'rechazar' || actionType === 'eliminar') {
      const confirmRes = await Swal.fire({
        title: actionType === 'eliminar' ? '¿Eliminar solicitud web?' : '¿Rechazar solicitud web?',
        text:
          actionType === 'eliminar'
            ? `Se eliminará permanentemente el registro de ${item.nombreCompleto}.`
            : `Se marcará como descartada la solicitud de ${item.nombreCompleto}.`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#DC2626',
        cancelButtonColor: '#78716C',
        confirmButtonText: actionType === 'eliminar' ? 'Sí, eliminar' : 'Sí, rechazar',
        cancelButtonText: 'Cancelar',
      });
      if (!confirmRes.isConfirmed) return;
    }

    setBusyId(item.id);
    try {
      let res;
      if (actionType === 'aprobar') {
        res = await api.put(`/accesos/solicitudes/${item.id}/aprobar`);
      } else if (actionType === 'rechazar') {
        res = await api.put(`/accesos/solicitudes/${item.id}/rechazar`);
      } else {
        res = await api.delete(`/accesos/solicitudes/${item.id}`);
      }
      await Promise.all([fetchResumen(), fetchAuditoria()]);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: res.data?.message || 'Solicitud actualizada',
        showConfirmButton: false,
        timer: 2400,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#C2410C',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCleanOldAudit = async () => {
    const confirmRes = await Swal.fire({
      title: '¿Limpiar registros antiguos?',
      text: 'Se eliminarán los eventos de auditoría con más de 30 días de antigüedad en esta fraternidad.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#DC2626',
      cancelButtonColor: '#78716C',
      confirmButtonText: 'Limpiar antiguos',
      cancelButtonText: 'Cancelar',
    });
    if (!confirmRes.isConfirmed) return;

    setAuditLoading(true);
    try {
      const res = await api.delete('/accesos/auditoria/limpiar', { params: { dias: 30 } });
      await fetchAuditoria();
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'info',
        title: res.data?.message || 'Auditoría limpiada',
        showConfirmButton: false,
        timer: 2600,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#C2410C',
      });
    } finally {
      setAuditLoading(false);
    }
  };

  if (!isOpen) return null;

  const currentFratLabel =
    selectedFraternidadId === 'all-peru'
      ? 'Todo el Perú'
      : activeFraternidad?.nombre || user?.fraternidadNombre || 'JUFRA Pomalca';

  return (
    <div className="access-modal-overlay" onClick={onClose}>
      <div className="access-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="access-modal-header">
          <div className="access-modal-title-group">
            <div className="access-modal-icon-box">
              <Shield size={20} strokeWidth={2} />
            </div>
            <div>
              <h2 className="access-modal-title">Aprobación de Cuentas y Accesos</h2>
              <p className="access-modal-subtitle">
                {showAuditoria
                  ? `Control Nacional y Auditoría · ${currentFratLabel} · Solicitudes del equipo y web pública`
                  : `Gestión de Consejo y Administración · ${currentFratLabel} · Solicitudes y cuentas de tu fraternidad`}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="access-modal-close-x"
            onClick={onClose}
            aria-label="Cerrar modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="access-modal-tabs-wrap">
          <div
            className="access-modal-tabs"
            style={{ gridTemplateColumns: showAuditoria ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)' }}
          >
            <button
              type="button"
              className={`access-modal-tab ${activeTab === 'pendientes' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('pendientes')}
            >
              <Clock size={15} className="tab-icon-amber" />
              <span>Pendientes</span>
              {totalPendingCount > 0 && (
                <span className="access-tab-red-badge">{totalPendingCount}</span>
              )}
            </button>

            <button
              type="button"
              className={`access-modal-tab ${activeTab === 'activos' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('activos')}
            >
              <UserCheck size={15} className="tab-icon-green" />
              <span>Activos ({activos.length})</span>
            </button>

            {showAuditoria && (
              <button
                type="button"
                className={`access-modal-tab ${activeTab === 'auditoria' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('auditoria')}
              >
                <ShieldCheck size={15} className="tab-icon-blue" />
                <span>Auditoría</span>
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="access-modal-body">
          {activeTab === 'pendientes' && (
            <div>
              <div className="access-search-box">
                <Search size={16} className="access-search-icon" />
                <input
                  type="text"
                  value={pendingSearch}
                  onChange={(e) => setPendingSearch(e.target.value)}
                  placeholder="Buscar solicitud pendiente por nombre, DNI, correo, teléfono o mensaje..."
                  className="access-search-input"
                />
              </div>

              {loading && allPendingItems.length === 0 ? (
                <div className="access-empty-state">Cargando solicitudes pendientes...</div>
              ) : allPendingItems.length === 0 ? (
                <div className="access-empty-state">
                  <CheckCircle2 size={32} color="#16A34A" />
                  <p>No hay solicitudes pendientes en {currentFratLabel}.</p>
                </div>
              ) : (
                <div className="access-cards-stack">
                  {allPendingItems.map((item) => {
                    const isPanel = item.tipoFuente === 'panel';
                    const isBusy = busyId === item.id;
                    const cardToneClass = item.enPadron ? 'is-padron-ok' : 'is-external-warn';
                    const etapaTexto =
                      ETAPA_LABELS[item.padronEtapa || item.etapaFormacion] || 'Aspirante';
                    const fratCorta = formatFratShort(
                      item.padronFraternidadNombre || item.fraternidadNombre
                    );
                    const phoneClean = String(item.telefono || '').replace(/\D/g, '');
                    const waHref = phoneClean
                      ? `https://wa.me/${phoneClean.length === 9 ? `51${phoneClean}` : phoneClean}?text=${encodeURIComponent(`¡Paz y bien, ${item.nombreCompleto}! Te escribimos de JUFRA respecto a tu solicitud.`)}`
                      : null;

                    return (
                      <div key={`${item.tipoFuente}-${item.id}`} className={`access-pending-card ${cardToneClass}`}>
                        <div className="access-pending-top">
                          <div className={`access-avatar ${item.enPadron ? 'is-green' : 'is-amber'}`}>
                            {getInitials(item.nombreCompleto)}
                          </div>

                          <div className="access-pending-main">
                            <div className="access-pending-header-row">
                              <div className="access-pending-identity">
                                <span className="access-person-name">{item.nombreCompleto}</span>
                                {item.dni && (
                                  <span className="access-dni-pill">DNI: {item.dni}</span>
                                )}
                                <span className="access-source-label">
                                  · {isPanel ? 'Acceso Panel' : 'Web Pública · Únete'}
                                </span>
                                {selectedFraternidadId === 'all-peru' && item.fraternidadNombre && (
                                  <span className="access-frat-mini-pill">{item.fraternidadNombre}</span>
                                )}
                              </div>
                              <span className="access-date-stamp">
                                {formatShortPendingDate(item.createdAt)}
                              </span>
                            </div>

                            <div className="access-status-row">
                              {item.enPadron ? (
                                <span className="access-padron-pill is-verified">
                                  <CheckCircle2 size={13} />
                                  <span>
                                    Hermano en Padrón ({etapaTexto} · {fratCorta})
                                  </span>
                                </span>
                              ) : (
                                <span className="access-padron-pill is-warning">
                                  <AlertTriangle size={13} />
                                  <span>
                                    {isPanel
                                      ? 'No registrado en Padrón'
                                      : 'No registrado en Padrón (Externo)'}
                                  </span>
                                </span>
                              )}
                              {!isPanel && item.edad && (
                                <span className="access-dni-pill">{item.edad} años</span>
                              )}
                            </div>

                            <div className="access-contact-row">
                              {item.email && (
                                <span className="access-email-inline">
                                  <Mail size={13} />
                                  <span>{item.email}</span>
                                </span>
                              )}
                              {item.telefono && (
                                <a
                                  href={waHref || '#'}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="access-phone-pill"
                                >
                                  <Phone size={12} />
                                  <span>{item.telefono}</span>
                                </a>
                              )}
                            </div>

                            {(item.mensaje || (isPanel && item.username)) && (
                              <div className="access-quote-box">
                                {item.mensaje
                                  ? item.mensaje
                                  : `Usuario solicitado: @${item.username}${
                                      item.cargo && item.cargo !== 'ninguno'
                                        ? ` · Cargo: ${item.cargo}`
                                        : ''
                                    }`}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="access-pending-actions">
                          {isPanel ? (
                            <>
                              <div className="access-role-assign-wrap">
                                <span className="access-role-assign-label">Asignar Rol:</span>
                                <select
                                  value={roleSelections[item.id] || 'miembro'}
                                  onChange={(e) =>
                                    setRoleSelections((prev) => ({
                                      ...prev,
                                      [item.id]: e.target.value,
                                    }))
                                  }
                                  disabled={isBusy}
                                  className="access-role-select"
                                >
                                  <option value="miembro">Hermano (Miembro)</option>
                                  <option value="consejo">Animador / Comisión</option>
                                  {canAssignAdminRole && <option value="admin">Administrador</option>}
                                </select>
                              </div>

                              <div className="access-action-buttons">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleRejectOrRevokePanel(item, false)}
                                  className="access-icon-trash-btn"
                                  title="Eliminar solicitud"
                                >
                                  <Trash2 size={15} />
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleRejectOrRevokePanel(item, false)}
                                  className="access-reject-btn"
                                >
                                  <XCircle size={14} />
                                  <span>Rechazar</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleApprovePanel(item)}
                                  className="access-approve-btn"
                                >
                                  <CheckCircle2 size={14} />
                                  <span>{isBusy ? 'Aprobando...' : 'Aprobar Acceso'}</span>
                                </button>
                              </div>
                            </>
                          ) : (
                            <>
                              <span className="access-web-hint">
                                Solicitud de ingreso desde la web pública
                              </span>
                              <div className="access-action-buttons">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleWebSolicitudAction(item, 'eliminar')}
                                  className="access-icon-trash-btn"
                                  title="Eliminar solicitud"
                                >
                                  <Trash2 size={15} />
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleWebSolicitudAction(item, 'rechazar')}
                                  className="access-reject-btn"
                                >
                                  <XCircle size={14} />
                                  <span>Rechazar</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleWebSolicitudAction(item, 'aprobar')}
                                  className="access-approve-btn"
                                >
                                  <CheckCircle2 size={14} />
                                  <span>{isBusy ? 'Procesando...' : 'Aprobar / Contactado'}</span>
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'activos' && (
            <div>
              <div className="access-search-box">
                <Search size={16} className="access-search-icon" />
                <input
                  type="text"
                  value={activeSearch}
                  onChange={(e) => setActiveSearch(e.target.value)}
                  placeholder="Buscar cuenta activa por nombre, DNI, correo o cargo..."
                  className="access-search-input"
                />
              </div>

              {loading && activos.length === 0 ? (
                <div className="access-empty-state">Cargando cuentas activas...</div>
              ) : filteredActivos.length === 0 ? (
                <div className="access-empty-state">
                  <p>No se encontraron cuentas activas con ese criterio.</p>
                </div>
              ) : (
                <div className="access-cards-stack">
                  {filteredActivos.map((item) => {
                    const isSelf = String(item.id) === currentUserId;
                    const isBusy = busyId === item.id;
                    const roleKey = normalizeRoleKey(item.rol);
                    const isTargetSuper = ['superadmin', 'admin_nacional'].includes(roleKey);
                    const isTargetAdminProtected = !canAssignAdminRole && roleKey === 'admin';
                    const roleLocked = isSelf || isBusy || (isTargetSuper && !esSuperAdmin) || isTargetAdminProtected;
                    const etapaTexto =
                      ETAPA_LABELS[item.padronEtapa || item.etapaFormacion] || 'Aspirante';

                    return (
                      <div key={item.id} className="access-active-card">
                        <div className="access-active-left">
                          <div className="access-avatar is-blue">
                            {getInitials(item.nombreCompleto)}
                          </div>
                          <div className="access-active-info">
                            <div className="access-active-name-row">
                              <span className="access-person-name">{item.nombreCompleto}</span>
                              {item.dni && (
                                <span className="access-dni-pill">DNI: {item.dni}</span>
                              )}
                              {isSelf && <span className="access-self-pill">Tú</span>}
                              {selectedFraternidadId === 'all-peru' && item.fraternidadNombre && (
                                <span className="access-frat-mini-pill">{item.fraternidadNombre}</span>
                              )}
                            </div>

                            <div className="access-status-row">
                              {item.enPadron ? (
                                <span className="access-padron-pill is-verified">
                                  <CheckCircle2 size={12} />
                                  <span>Padrón {etapaTexto}</span>
                                </span>
                              ) : (
                                <span className="access-padron-pill is-neutral">
                                  <span>Etapa: {etapaTexto}</span>
                                </span>
                              )}
                            </div>

                            <div className="access-active-meta">
                              {[item.email, item.telefono].filter(Boolean).join(' · ') ||
                                `@${item.username}`}
                            </div>
                          </div>
                        </div>

                        <div className="access-active-right">
                          <select
                            value={roleKey}
                            disabled={roleLocked}
                            onChange={(e) => handleChangeRoleLive(item, e.target.value)}
                            title={
                              isSelf
                                ? 'No puedes modificar tu propio rol'
                                : isTargetSuper && !esSuperAdmin
                                  ? 'Cuenta nacional protegida'
                                  : isTargetAdminProtected
                                    ? 'Solo un Administrador puede editar cuentas de Administrador'
                                    : 'Cambiar rol en vivo'
                            }
                            className={`access-live-role-select ${getRoleSelectClass(roleKey)}`}
                          >
                            <option value="miembro">Hermano (Miembro)</option>
                            <option value="consejo">Animador / Comisión</option>
                            {(canAssignAdminRole || roleKey === 'admin') && (
                              <option value="admin">Administrador</option>
                            )}
                            {(isTargetSuper || esSuperAdmin) && (
                              <option value={isTargetSuper ? roleKey : 'superadmin'}>
                                Admin. Nacional
                              </option>
                            )}
                          </select>

                          <button
                            type="button"
                            disabled={isSelf || isBusy || (isTargetSuper && !esSuperAdmin) || isTargetAdminProtected}
                            onClick={() => handleRejectOrRevokePanel(item, true)}
                            className="access-icon-trash-btn"
                            title={
                              isSelf
                                ? 'No puedes revocar tu propia cuenta'
                                : 'Revocar / eliminar acceso'
                            }
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {showAuditoria && activeTab === 'auditoria' && (
            <div>
              <div className="access-audit-toolbar-header">
                <Shield size={16} color="#C2410C" />
                <span>Trazabilidad de Acciones y Seguridad</span>
              </div>

              <div className="access-audit-controls">
                <select
                  value={auditArea}
                  onChange={(e) => setAuditArea(e.target.value)}
                  className="access-audit-filter-select"
                >
                  {AUDIT_AREAS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleCleanOldAudit}
                  disabled={auditLoading}
                  className="access-clean-old-btn"
                >
                  <Trash2 size={14} />
                  <span>Limpiar antiguos</span>
                </button>

                <button
                  type="button"
                  onClick={fetchAuditoria}
                  disabled={auditLoading}
                  className="access-refresh-btn"
                >
                  <RefreshCw size={14} className={auditLoading ? 'spin' : ''} />
                  <span>Actualizar</span>
                </button>
              </div>

              {auditLoading && auditLogs.length === 0 ? (
                <div className="access-empty-state">Cargando historial de auditoría...</div>
              ) : auditLogs.length === 0 ? (
                <div className="access-empty-state">
                  <ShieldCheck size={30} color="#78716C" />
                  <p>Aún no hay registros de auditoría en esta vista.</p>
                </div>
              ) : (
                <div className="access-cards-stack">
                  {auditLogs.map((log, idx) => {
                    const badgeStyle = getAuditBadgeStyle(log.accion);
                    let detallesString = '';
                    if (log.detalles) {
                      detallesString =
                        typeof log.detalles === 'string'
                          ? log.detalles
                          : JSON.stringify(log.detalles);
                    }

                    return (
                      <div
                        key={log.id}
                        className={`access-audit-card ${idx === 0 ? 'is-latest' : ''}`}
                      >
                        <div className="access-audit-top">
                          <div className="access-audit-actor">
                            <span
                              className="access-audit-action-pill"
                              style={{
                                backgroundColor: badgeStyle.bg,
                                borderColor: badgeStyle.border,
                                color: badgeStyle.color,
                              }}
                            >
                              {log.accion}
                            </span>
                            <span className="access-audit-name">
                              {String(log.actor_nombre || 'SISTEMA').toUpperCase()}
                            </span>
                            {log.actor_email && (
                              <span className="access-audit-email">({log.actor_email})</span>
                            )}
                          </div>
                          <span className="access-audit-time">
                            {formatAuditDateTime(log.created_at)}
                          </span>
                        </div>

                        <p className="access-audit-desc">{log.descripcion}</p>

                        {detallesString && (
                          <div className="access-audit-json-box">{detallesString}</div>
                        )}

                        <div className="access-audit-footer">
                          <span>Módulo: {log.modulo || 'Accesos'}</span>
                          {selectedFraternidadId === 'all-peru' && log.fraternidad_nombre && (
                            <span> · {log.fraternidad_nombre}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="access-modal-footer">
          <div className="access-modal-footer-meta">
            <span>Total activos: {activos.length}</span>
            {activeTab === 'pendientes' && (
              <span className="access-footer-dot">· Pendientes: {totalPendingCount}</span>
            )}
            {showAuditoria && activeTab === 'auditoria' && (
              <span className="access-footer-dot">· Registros mostrados: {auditLogs.length}</span>
            )}
          </div>
          <button type="button" onClick={onClose} className="access-modal-close-btn">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
