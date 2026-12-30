import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import InventarioFormFields, { INVENTARIO_CATEGORIAS } from '../InventarioFormFields';
import './InventarioView.css';

const EMPTY_ARTICULO = {
  nombre: '',
  categoria: 'musica',
  codigo: '',
  descripcion: '',
  ubicacion: '',
  estado: 'disponible',
  esNacional: false,
};

function toDateInput(raw) {
  if (!raw) return '';
  const match = String(raw).match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  try {
    const d = new Date(raw);
    return isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
  } catch {
    return '';
  }
}

function toDatePayload(raw) {
  if (!raw) return null;
  const str = String(raw);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return new Date(`${str}T12:00:00`).toISOString();
  }
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function formatShortDate(raw) {
  if (!raw) return '—';
  const ymd = toDateInput(raw);
  const d = ymd ? new Date(`${ymd}T12:00:00`) : new Date(raw);
  if (isNaN(d.getTime())) return '—';
  return d
    .toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
    .replace(/\./g, '');
}

function isLoanOverdue(prestamo) {
  if (!prestamo?.fecha_devolucion_esperada) return false;
  const ymd = toDateInput(prestamo.fecha_devolucion_esperada);
  if (!ymd) return false;
  const todayYmd = new Date().toISOString().split('T')[0];
  return ymd < todayYmd;
}

const InventarioModalShell = ({ icon, title, submitLabel, saving, onClose, onSubmit, children }) => (
  <div className="inventario-modal-backdrop" onClick={onClose}>
    <div className="inventario-modal-card" onClick={(e) => e.stopPropagation()}>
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
          <span style={{ color: '#c2410c', display: 'inline-flex', alignItems: 'center' }}>
            {icon}
          </span>
          <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#1c140f' }}>
            {title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '1.35rem',
            lineHeight: 1,
            color: '#6b5e54',
            cursor: 'pointer',
            padding: '4px 8px',
          }}
        >
          ×
        </button>
      </div>

      <form
        onSubmit={onSubmit}
        style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}
      >
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>{children}</div>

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
            onClick={onClose}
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
            {saving ? 'Guardando...' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  </div>
);

const BoxIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
    <line x1="12" x2="12" y1="22.08" y2="12" />
  </svg>
);

const SwapIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="17 1 21 5 17 9" />
    <path d="M3 11V9a4 4 0 0 1 4-4h14" />
    <polyline points="7 23 3 19 7 15" />
    <path d="M21 13v2a4 4 0 0 1-4 4H3" />
  </svg>
);

const InventarioView = ({ ActivityIndicator }) => {
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

  const esSuperAdmin = ['superadmin', 'admin_nacional'].includes(storedUser?.rol);
  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const [articulos, setArticulos] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    disponibles: 0,
    prestados: 0,
    mantenimiento: 0,
    atrasados: 0,
    totalPrestamos: 0,
  });
  const [hermanos, setHermanos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [loadingHistorial, setLoadingHistorial] = useState(false);
  const [saving, setSaving] = useState(false);

  const [activeTab, setActiveTab] = useState('articulos');
  const [categoriaFilter, setCategoriaFilter] = useState('todos');
  const [estadoFilter, setEstadoFilter] = useState('todos');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal Artículo
  const [isArticuloModalOpen, setIsArticuloModalOpen] = useState(false);
  const [editingArticulo, setEditingArticulo] = useState(null);
  const [articuloForm, setArticuloForm] = useState(EMPTY_ARTICULO);

  // Modal Préstamo
  const [isPrestarModalOpen, setIsPrestarModalOpen] = useState(false);
  const [articuloAPrestar, setArticuloAPrestar] = useState(null);
  const [prestarForm, setPrestarForm] = useState({
    usuarioId: '',
    nombrePersona: '',
    telefonoContacto: '',
    fechaDevolucionEsperada: '',
    observacionesPrestamo: '',
  });

  // Modal Devolución
  const [isDevolverModalOpen, setIsDevolverModalOpen] = useState(false);
  const [articuloADevolver, setArticuloADevolver] = useState(null);
  const [observacionesDevolucion, setObservacionesDevolucion] = useState('');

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
      const [invRes, herRes] = await Promise.all([
        api.get('/inventario'),
        api.get('/hermanos?todos=true'),
      ]);
      setArticulos(invRes.data?.articulos || []);
      setStats(
        invRes.data?.stats || {
          total: 0,
          disponibles: 0,
          prestados: 0,
          mantenimiento: 0,
          atrasados: 0,
          totalPrestamos: 0,
        }
      );
      setHermanos(herRes.data?.hermanos || []);
    } catch (err) {
      console.error('Error al cargar inventario:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchHistorial = useCallback(async () => {
    setLoadingHistorial(true);
    try {
      const res = await api.get('/inventario/prestamos/historial');
      setHistorial(res.data?.prestamos || []);
    } catch (err) {
      console.error('Error al cargar historial:', err);
    } finally {
      setLoadingHistorial(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData, selectedFraternidadId]);

  useEffect(() => {
    const onFratChange = () => {
      fetchData();
      if (activeTab === 'historial') fetchHistorial();
    };
    window.addEventListener('fraternidad_changed', onFratChange);
    return () => window.removeEventListener('fraternidad_changed', onFratChange);
  }, [fetchData, fetchHistorial, activeTab]);

  useEffect(() => {
    if (activeTab === 'historial') {
      fetchHistorial();
    }
  }, [activeTab, fetchHistorial]);

  const articulosFiltrados = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return articulos.filter((art) => {
      if (!art) return false;
      if (categoriaFilter !== 'todos' && art.categoria !== categoriaFilter) return false;

      const vencido = art.estado === 'prestado' && isLoanOverdue(art.prestamoActivo);
      if (estadoFilter === 'vencido') {
        if (!vencido) return false;
      } else if (estadoFilter !== 'todos' && art.estado !== estadoFilter) {
        return false;
      }

      if (!term) return true;
      const borrower =
        art.prestamoActivo?.usuario
          ? `${art.prestamoActivo.usuario.nombre || ''} ${art.prestamoActivo.usuario.apellido || ''}`
          : art.prestamoActivo?.nombre_persona || '';
      const haystack = `${art.nombre || ''} ${art.codigo || ''} ${art.ubicacion || ''} ${art.descripcion || ''} ${borrower}`.toLowerCase();
      return haystack.includes(term);
    });
  }, [articulos, categoriaFilter, estadoFilter, searchTerm]);

  const handleOpenArticuloModal = (art = null) => {
    if (art) {
      setEditingArticulo(art);
      setArticuloForm({
        nombre: art.nombre || '',
        categoria: art.categoria || 'musica',
        codigo: art.codigo || '',
        descripcion: art.descripcion || '',
        ubicacion: art.ubicacion || '',
        estado: art.estado || 'disponible',
        esNacional: Boolean(art.esNacional ?? art.es_nacional),
      });
    } else {
      setEditingArticulo(null);
      setArticuloForm(EMPTY_ARTICULO);
    }
    setIsArticuloModalOpen(true);
  };

  const handleSaveArticulo = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...articuloForm,
        esNacional: Boolean(articuloForm.esNacional),
      };
      if (editingArticulo) {
        await api.put(`/inventario/${editingArticulo.id || editingArticulo._id}`, payload);
      } else {
        await api.post('/inventario', payload);
      }
      setIsArticuloModalOpen(false);
      await fetchData();
      Swal.fire({
        icon: 'success',
        title: editingArticulo ? 'Artículo actualizado' : 'Artículo registrado',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar artículo',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteArticulo = async (art) => {
    const result = await Swal.fire({
      title: '¿Eliminar artículo?',
      text: `Se eliminará "${art.nombre}" del inventario fraterno.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: '#6b5e54',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (!result.isConfirmed) return;
    try {
      await api.delete(`/inventario/${art.id || art._id}`);
      await fetchData();
      Swal.fire({
        icon: 'success',
        title: 'Artículo eliminado',
        timer: 1400,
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
  };

  const handleOpenPrestarModal = (art) => {
    setArticuloAPrestar(art);
    const d = new Date();
    d.setDate(d.getDate() + 7);
    setPrestarForm({
      usuarioId: '',
      nombrePersona: '',
      telefonoContacto: '',
      fechaDevolucionEsperada: d.toISOString().split('T')[0],
      observacionesPrestamo: '',
    });
    setIsPrestarModalOpen(true);
  };

  const handleResponsableInput = (value) => {
    const normalized = value.trim().toLowerCase();
    const matched = hermanos.find((h) => {
      const full = `${h.nombre || ''} ${h.apellido || ''}`.trim().toLowerCase();
      return full === normalized;
    });
    setPrestarForm((prev) => ({
      ...prev,
      nombrePersona: value,
      usuarioId: matched ? matched.id || matched._id : '',
      telefonoContacto: matched ? matched.telefono || matched.contactoEmergencia || '' : prev.telefonoContacto,
    }));
  };

  const handleSavePrestar = async (e) => {
    e.preventDefault();
    if (!articuloAPrestar) return;
    if (!prestarForm.nombrePersona.trim() && !prestarForm.usuarioId) {
      Swal.fire({
        icon: 'warning',
        title: 'Falta responsable',
        text: 'Indica el nombre del hermano o comité responsable.',
        confirmButtonColor: '#c2410c',
      });
      return;
    }

    setSaving(true);
    try {
      await api.post(`/inventario/${articuloAPrestar.id || articuloAPrestar._id}/prestar`, {
        usuarioId: prestarForm.usuarioId || null,
        nombrePersona: prestarForm.nombrePersona.trim(),
        telefonoContacto: prestarForm.telefonoContacto || '',
        fechaDevolucionEsperada: toDatePayload(prestarForm.fechaDevolucionEsperada),
        observacionesPrestamo: prestarForm.observacionesPrestamo || '',
      });
      setIsPrestarModalOpen(false);
      await fetchData();
      if (activeTab === 'historial') fetchHistorial();
      Swal.fire({
        icon: 'success',
        title: 'Préstamo registrado',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al registrar préstamo',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleOpenDevolverModal = (art) => {
    setArticuloADevolver(art);
    setObservacionesDevolucion('');
    setIsDevolverModalOpen(true);
  };

  const handleSaveDevolver = async (e) => {
    e.preventDefault();
    if (!articuloADevolver) return;
    setSaving(true);
    try {
      await api.post(`/inventario/${articuloADevolver.id || articuloADevolver._id}/devolver`, {
        observacionesDevolucion,
      });
      setIsDevolverModalOpen(false);
      await fetchData();
      if (activeTab === 'historial') fetchHistorial();
      Swal.fire({
        icon: 'success',
        title: 'Devolución registrada',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al registrar devolución',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendWhatsAppReminder = (art) => {
    const prestamo = art.prestamoActivo;
    if (!prestamo) return;
    const nombre = prestamo.usuario?.nombre || prestamo.nombre_persona || 'hermano';
    const tel = (prestamo.usuario?.telefono || prestamo.telefono_contacto || '').replace(/\D/g, '');
    const fecha = formatShortDate(prestamo.fecha_devolucion_esperada);
    const mensaje = `¡Paz y Bien, querido hermano ${nombre}! 🕊️📦\n\nTe saludamos con afecto desde la Fraternidad ${headerFratTitle}. Te recordamos amablemente sobre la devolución de: *"${art.nombre}"* (fecha estimada: ${fecha}).\n\n¡Muchas gracias por cuidarlo con espíritu franciscano!`;
    const url = tel
      ? `https://wa.me/51${tel}?text=${encodeURIComponent(mensaje)}`
      : `https://wa.me/?text=${encodeURIComponent(mensaje)}`;
    window.open(url, '_blank');
  };

  const handleExportExcel = async () => {
    try {
      setExporting(true);
      const response = await api.get('/inventario/exportar/excel', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Inventario_JUFRA_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al exportar',
        text: error.response?.data?.message || error.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setExporting(false);
    }
  };

  const historialBadgeCount = stats.totalPrestamos ?? historial.length;

  return (
    <div className="inventario-page">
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
            Inventario Fraterno y Préstamos · {headerFratTitle}
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#6b5e54' }}>
            Control exclusivo de equipos, instrumentos, libros y bienes de la fraternidad.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exporting}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 16px',
              borderRadius: '10px',
              border: '1px solid #d6d3d1',
              backgroundColor: '#ffffff',
              color: '#15803d',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: exporting ? 'wait' : 'pointer',
              opacity: exporting ? 0.7 : 1,
            }}
          >
            <span>📊</span>
            <span>{exporting ? 'Exportando...' : 'Exportar Excel'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenArticuloModal(null)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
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
            <span>+</span>
            <span>Registrar artículo</span>
          </button>
        </div>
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
            label: 'TOTAL DE ARTÍCULOS',
            value: stats.total,
            sub: 'Registrados en padrón',
            borderLeft: '#3b2b22',
            numColor: '#1c140f',
          },
          {
            label: 'DISPONIBLES',
            value: stats.disponibles,
            sub: 'Listos para uso',
            borderLeft: '#16a34a',
            numColor: '#15803d',
          },
          {
            label: 'EN PRÉSTAMO',
            value: stats.prestados,
            sub: 'Con hermano responsable',
            borderLeft: '#d97706',
            numColor: '#b45309',
          },
          {
            label: 'PRÉSTAMOS VENCIDOS',
            value: stats.atrasados,
            sub: 'Pendientes de devolución',
            borderLeft: '#c2410c',
            numColor: '#c2410c',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="inventario-kpi-card"
            style={{ borderLeft: `3.5px solid ${kpi.borderLeft}` }}
          >
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: '#6b5e54',
                textTransform: 'uppercase',
              }}
            >
              {kpi.label}
            </span>
            <span
              style={{
                fontSize: '1.65rem',
                fontWeight: 800,
                color: kpi.numColor,
                lineHeight: 1.15,
              }}
            >
              {kpi.value}
            </span>
            <span style={{ fontSize: '0.77rem', color: '#78716c' }}>{kpi.sub}</span>
          </div>
        ))}
      </div>

      {/* ── TABS CATÁLOGO / HISTORIAL ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '22px',
          borderBottom: '1px solid #e8dfd6',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('articulos')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 4px',
            border: 'none',
            background: 'none',
            borderBottom: activeTab === 'articulos' ? '2px solid #c2410c' : '2px solid transparent',
            marginBottom: '-1px',
            color: activeTab === 'articulos' ? '#1c140f' : '#6b5e54',
            fontWeight: activeTab === 'articulos' ? 700 : 500,
            fontSize: '0.86rem',
            cursor: 'pointer',
          }}
        >
          <BoxIcon />
          <span>Catálogo de artículos ({articulos.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('historial')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 4px',
            border: 'none',
            background: 'none',
            borderBottom: activeTab === 'historial' ? '2px solid #c2410c' : '2px solid transparent',
            marginBottom: '-1px',
            color: activeTab === 'historial' ? '#1c140f' : '#6b5e54',
            fontWeight: activeTab === 'historial' ? 700 : 500,
            fontSize: '0.86rem',
            cursor: 'pointer',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span>Historial de préstamos ({historialBadgeCount})</span>
        </button>
      </div>

      {/* ── PESTAÑA CATÁLOGO ── */}
      {activeTab === 'articulos' && (
        <>
          {/* Barra de búsqueda y selects */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e8dfd6',
              borderRadius: '12px',
              padding: '10px 12px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <div
              style={{
                flex: '1 1 260px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '7px 12px',
                borderRadius: '9px',
                border: '1px solid #ece3da',
                backgroundColor: '#fcfaf8',
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#8a7c70" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <circle cx="11" cy="11" r="8" />
                <line x1="21" x2="16.65" y1="21" y2="16.65" />
              </svg>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre, código, ubicación o responsable..."
                style={{
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  width: '100%',
                  fontSize: '0.83rem',
                  color: '#1c140f',
                }}
              />
            </div>

            <select
              value={categoriaFilter}
              onChange={(e) => setCategoriaFilter(e.target.value)}
              style={selectStyle}
            >
              <option value="todos">Todas las categorías</option>
              {Object.entries(INVENTARIO_CATEGORIAS).map(([key, cfg]) => (
                <option key={key} value={key}>
                  {cfg.label}
                </option>
              ))}
            </select>

            <select
              value={estadoFilter}
              onChange={(e) => setEstadoFilter(e.target.value)}
              style={selectStyle}
            >
              <option value="todos">Todos los estados</option>
              <option value="disponible">Disponible</option>
              <option value="prestado">En Préstamo</option>
              <option value="vencido">Préstamo vencido</option>
              <option value="mantenimiento">En Mantenimiento</option>
            </select>
          </div>

          {loading ? (
            ActivityIndicator ? (
              <ActivityIndicator />
            ) : (
              <div style={{ padding: '48px', textAlign: 'center', color: '#6b5e54' }}>
                Cargando inventario...
              </div>
            )
          ) : articulosFiltrados.length === 0 ? (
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
                No se encontraron artículos
              </p>
              <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#6b5e54' }}>
                {searchTerm || categoriaFilter !== 'todos' || estadoFilter !== 'todos'
                  ? 'Prueba ajustando los filtros de búsqueda.'
                  : 'Registra el primer equipo o bien de la fraternidad con "+ Registrar artículo".'}
              </p>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
                gap: '16px',
              }}
            >
              {articulosFiltrados.map((art) => {
                const isPrestado = art.estado === 'prestado';
                const isMant = art.estado === 'mantenimiento';
                const prestamo = art.prestamoActivo;
                const vencido = isPrestado && isLoanOverdue(prestamo);
                const isNacional = Boolean(art.esNacional ?? art.es_nacional);
                const canModify = esSuperAdmin || !isNacional;

                const catLabel = INVENTARIO_CATEGORIAS[art.categoria]?.label || 'Otros Enseres';
                const borrowerName =
                  prestamo?.usuario
                    ? `${prestamo.usuario.nombre || ''} ${prestamo.usuario.apellido || ''}`.trim()
                    : prestamo?.nombre_persona || 'Hermano responsable';

                let statusBadge = { label: 'Disponible', dot: '#16a34a', text: '#15803d' };
                if (vencido) {
                  statusBadge = { label: 'Préstamo vencido', dot: '#c2410c', text: '#c2410c' };
                } else if (isPrestado) {
                  statusBadge = { label: 'En Préstamo', dot: '#d97706', text: '#b45309' };
                } else if (isMant) {
                  statusBadge = { label: 'En Mantenimiento', dot: '#0284c7', text: '#0369a1' };
                }

                return (
                  <div key={art.id || art._id} className="inventario-item-card">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {/* Meta row */}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: '0.75rem',
                            color: '#6b5e54',
                          }}
                        >
                          {art.codigo && (
                            <>
                              <span
                                style={{
                                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                  fontWeight: 700,
                                  color: '#4a3d33',
                                }}
                              >
                                {art.codigo}
                              </span>
                              <span>·</span>
                            </>
                          )}
                          <span>{catLabel}</span>
                          {isNacional && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                padding: '1px 7px',
                                borderRadius: '999px',
                                backgroundColor: '#e0f2fe',
                                color: '#0369a1',
                                fontSize: '0.68rem',
                                fontWeight: 600,
                              }}
                            >
                              🌐 Nacional
                            </span>
                          )}
                        </div>

                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: statusBadge.text,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <span
                            style={{
                              width: '6px',
                              height: '6px',
                              borderRadius: '999px',
                              backgroundColor: statusBadge.dot,
                            }}
                          />
                          {statusBadge.label}
                        </span>
                      </div>

                      {/* Título */}
                      <h3
                        style={{
                          margin: '2px 0 0',
                          fontSize: '1.02rem',
                          fontWeight: 700,
                          color: '#1c140f',
                          lineHeight: 1.3,
                        }}
                      >
                        {art.nombre}
                      </h3>

                      {/* Descripción */}
                      {art.descripcion && (
                        <p
                          style={{
                            margin: 0,
                            fontSize: '0.8rem',
                            color: '#6b5e54',
                            lineHeight: 1.45,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {art.descripcion}
                        </p>
                      )}

                      {/* Ubicación */}
                      {art.ubicacion && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '0.76rem',
                            color: '#78716c',
                            marginTop: '2px',
                          }}
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                          <span>{art.ubicacion}</span>
                        </div>
                      )}

                      {/* Caja de préstamo activo */}
                      {isPrestado && prestamo && (
                        <div
                          style={{
                            marginTop: '6px',
                            padding: '10px 12px',
                            borderRadius: '10px',
                            backgroundColor: vencido ? '#fff5f2' : '#faf7f4',
                            border: vencido ? '1px solid #f4c7b8' : '1px solid #e8dfd6',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '8px',
                              fontSize: '0.78rem',
                            }}
                          >
                            <span style={{ fontWeight: 700, color: '#1c140f' }}>
                              {borrowerName}
                            </span>
                            {prestamo.fecha_devolucion_esperada && (
                              <span
                                style={{
                                  fontWeight: vencido ? 700 : 500,
                                  color: vencido ? '#c2410c' : '#6b5e54',
                                  whiteSpace: 'nowrap',
                                  fontSize: '0.74rem',
                                }}
                              >
                                Vence {formatShortDate(prestamo.fecha_devolucion_esperada)}
                              </span>
                            )}
                          </div>
                          {prestamo.observaciones_prestamo && (
                            <span
                              style={{
                                fontSize: '0.74rem',
                                color: '#6b5e54',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {prestamo.observaciones_prestamo}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Pie de acciones */}
                    <div
                      style={{
                        borderTop: '1px solid #f0e8e0',
                        paddingTop: '12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        {!isPrestado && !isMant && (
                          <button
                            type="button"
                            onClick={() => handleOpenPrestarModal(art)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '6px 12px',
                              borderRadius: '8px',
                              border: '1px solid #e4dbd2',
                              backgroundColor: '#fcfaf8',
                              color: '#2c1e16',
                              fontSize: '0.79rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            <SwapIcon />
                            <span>Prestar</span>
                          </button>
                        )}

                        {isPrestado && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenDevolverModal(art)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '6px 12px',
                                borderRadius: '8px',
                                border: '1px solid #bbf7d0',
                                backgroundColor: '#ecfdf5',
                                color: '#15803d',
                                fontSize: '0.79rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="1 4 1 10 7 10" />
                                <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                              </svg>
                              <span>Registrar devolución</span>
                            </button>

                            {prestamo && (
                              <button
                                type="button"
                                onClick={() => handleSendWhatsAppReminder(art)}
                                title="Enviar recordatorio por WhatsApp"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  width: '30px',
                                  height: '30px',
                                  borderRadius: '8px',
                                  border: '1px solid #d1fae5',
                                  backgroundColor: '#f0fdf4',
                                  color: '#16a34a',
                                  cursor: 'pointer',
                                }}
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                                </svg>
                              </button>
                            )}
                          </>
                        )}

                        {isMant && (
                          <span
                            style={{
                              fontSize: '0.76rem',
                              fontWeight: 600,
                              color: '#0369a1',
                              backgroundColor: '#eff6ff',
                              padding: '5px 10px',
                              borderRadius: '8px',
                            }}
                          >
                            En revisión técnica
                          </span>
                        )}
                      </div>

                      {canModify && (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                          <button
                            type="button"
                            className="inventario-action-btn"
                            onClick={() => handleOpenArticuloModal(art)}
                            title="Editar artículo"
                            aria-label="Editar artículo"
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            className="inventario-action-btn inventario-action-btn--danger"
                            onClick={() => handleDeleteArticulo(art)}
                            title="Eliminar artículo"
                            aria-label="Eliminar artículo"
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                              <path d="M10 11v6" />
                              <path d="M14 11v6" />
                              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ── PESTAÑA HISTORIAL DE PRÉSTAMOS ── */}
      {activeTab === 'historial' && (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '14px',
            overflow: 'hidden',
          }}
        >
          {loadingHistorial ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#6b5e54' }}>
              Cargando historial de préstamos...
            </div>
          ) : historial.length === 0 ? (
            <div style={{ padding: '48px 24px', textAlign: 'center' }}>
              <p style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#1c140f' }}>
                No hay préstamos registrados aún
              </p>
              <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#6b5e54' }}>
                Aquí aparecerá el registro histórico cada vez que prestes o recibas un artículo.
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '780px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#faf7f4', borderBottom: '1px solid #ece3da' }}>
                    <th style={thStyle}>ARTÍCULO</th>
                    <th style={thStyle}>HERMANO / RESPONSABLE</th>
                    <th style={thStyle}>SALIDA</th>
                    <th style={thStyle}>VENCIMIENTO</th>
                    <th style={thStyle}>DEVOLUCIÓN</th>
                    <th style={thStyle}>ESTADO</th>
                    <th style={thStyle}>REGISTRADO POR</th>
                  </tr>
                </thead>
                <tbody>
                  {historial.map((item) => {
                    const isActivo = item.estado === 'activo';
                    const vencido = isActivo && isLoanOverdue(item);
                    const solicitante = item.usuario_nombre
                      ? `${item.usuario_nombre} ${item.usuario_apellido || ''}`.trim()
                      : item.nombre_persona;
                    const registrador = item.registrador_nombre
                      ? `${item.registrador_nombre} ${item.registrador_apellido || ''}`.trim()
                      : '—';

                    return (
                      <tr key={item.id} style={{ borderBottom: '1px solid #f2ebe4' }}>
                        <td style={tdStyle}>
                          <div style={{ fontWeight: 600, color: '#1c140f', fontSize: '0.84rem' }}>
                            {item.articulo_nombre}
                          </div>
                          {item.articulo_codigo && (
                            <span style={{ fontSize: '0.73rem', color: '#78716c', fontFamily: 'monospace' }}>
                              {item.articulo_codigo}
                            </span>
                          )}
                        </td>
                        <td style={{ ...tdStyle, color: '#2c1e16', fontSize: '0.83rem' }}>
                          <div>{solicitante}</div>
                          {item.observaciones_prestamo && (
                            <div style={{ fontSize: '0.73rem', color: '#78716c' }}>
                              {item.observaciones_prestamo}
                            </div>
                          )}
                        </td>
                        <td style={{ ...tdStyle, color: '#6b5e54', fontSize: '0.81rem', whiteSpace: 'nowrap' }}>
                          {formatShortDate(item.fecha_prestamo)}
                        </td>
                        <td style={{ ...tdStyle, color: vencido ? '#c2410c' : '#6b5e54', fontWeight: vencido ? 700 : 400, fontSize: '0.81rem', whiteSpace: 'nowrap' }}>
                          {item.fecha_devolucion_esperada ? formatShortDate(item.fecha_devolucion_esperada) : '—'}
                        </td>
                        <td style={{ ...tdStyle, color: '#6b5e54', fontSize: '0.81rem', whiteSpace: 'nowrap' }}>
                          {item.fecha_devolucion_real ? formatShortDate(item.fecha_devolucion_real) : '—'}
                        </td>
                        <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                          <span
                            style={{
                              padding: '3px 9px',
                              borderRadius: '999px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              backgroundColor: vencido ? '#fff5f2' : isActivo ? '#fef3c7' : '#ecfdf5',
                              color: vencido ? '#c2410c' : isActivo ? '#b45309' : '#15803d',
                            }}
                          >
                            {vencido ? 'Vencido' : isActivo ? 'En Préstamo' : 'Devuelto'}
                          </span>
                        </td>
                        <td style={{ ...tdStyle, color: '#5a4d43', fontSize: '0.81rem' }}>
                          {registrador}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── MODAL REGISTRAR / EDITAR ARTÍCULO ── */}
      {isArticuloModalOpen && (
        <InventarioModalShell
          icon={<BoxIcon />}
          title={editingArticulo ? 'Editar artículo de inventario' : 'Registrar artículo en inventario'}
          submitLabel={editingArticulo ? 'Guardar cambios' : 'Registrar artículo'}
          saving={saving}
          onClose={() => setIsArticuloModalOpen(false)}
          onSubmit={handleSaveArticulo}
        >
          <InventarioFormFields item={articuloForm} setItem={setArticuloForm} />
        </InventarioModalShell>
      )}

      {/* ── MODAL REGISTRAR PRÉSTAMO ── */}
      {isPrestarModalOpen && articuloAPrestar && (
        <InventarioModalShell
          icon={<SwapIcon />}
          title="Registrar préstamo"
          submitLabel="Confirmar préstamo"
          saving={saving}
          onClose={() => setIsPrestarModalOpen(false)}
          onSubmit={handleSavePrestar}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                border: '1px solid #e8dfd6',
                backgroundColor: '#fcfaf8',
              }}
            >
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#c2410c', marginBottom: '2px' }}>
                {articuloAPrestar.codigo ? `${articuloAPrestar.codigo} · ` : ''}
                {INVENTARIO_CATEGORIAS[articuloAPrestar.categoria]?.label || 'Inventario'}
              </div>
              <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#1c140f' }}>
                {articuloAPrestar.nombre}
              </div>
            </div>

            <div>
              <label style={labelStyle}>Hermano responsable *</label>
              <input
                type="text"
                required
                list="inventario-hermanos-datalist"
                placeholder="Nombre del hermano o comité..."
                value={prestarForm.nombrePersona}
                onChange={(e) => handleResponsableInput(e.target.value)}
                style={inputStyle}
              />
              <datalist id="inventario-hermanos-datalist">
                {hermanos.map((h) => (
                  <option key={h.id || h._id} value={`${h.nombre || ''} ${h.apellido || ''}`.trim()} />
                ))}
              </datalist>
            </div>

            <div>
              <label style={labelStyle}>Fecha límite de devolución *</label>
              <input
                type="date"
                required
                value={prestarForm.fechaDevolucionEsperada}
                onChange={(e) =>
                  setPrestarForm((prev) => ({ ...prev, fechaDevolucionEsperada: e.target.value }))
                }
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Motivo u observaciones</label>
              <textarea
                rows={3}
                placeholder="Ej: Retiro espiritual, ensayo del coro dominical..."
                value={prestarForm.observacionesPrestamo}
                onChange={(e) =>
                  setPrestarForm((prev) => ({ ...prev, observacionesPrestamo: e.target.value }))
                }
                style={{ ...inputStyle, resize: 'vertical', minHeight: '78px' }}
              />
            </div>
          </div>
        </InventarioModalShell>
      )}

      {/* ── MODAL REGISTRAR DEVOLUCIÓN ── */}
      {isDevolverModalOpen && articuloADevolver && (
        <InventarioModalShell
          icon={<SwapIcon />}
          title="Registrar devolución"
          submitLabel="Confirmar devolución"
          saving={saving}
          onClose={() => setIsDevolverModalOpen(false)}
          onSubmit={handleSaveDevolver}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                border: '1px solid #e8dfd6',
                backgroundColor: '#fcfaf8',
              }}
            >
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#15803d', marginBottom: '2px' }}>
                Devolución de artículo
              </div>
              <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#1c140f' }}>
                {articuloADevolver.nombre}
              </div>
            </div>

            <div>
              <label style={labelStyle}>Observaciones al recibir (opcional)</label>
              <textarea
                rows={3}
                placeholder="Ej: Entregado en buen estado con cables y funda completos..."
                value={observacionesDevolucion}
                onChange={(e) => setObservacionesDevolucion(e.target.value)}
                style={{ ...inputStyle, resize: 'vertical', minHeight: '80px' }}
              />
            </div>
          </div>
        </InventarioModalShell>
      )}
    </div>
  );
};

const selectStyle = {
  padding: '8px 12px',
  borderRadius: '9px',
  border: '1px solid #ece3da',
  backgroundColor: '#ffffff',
  color: '#2c1e16',
  fontSize: '0.82rem',
  fontWeight: 500,
  outline: 'none',
  cursor: 'pointer',
};

const labelStyle = {
  display: 'block',
  fontSize: '0.8rem',
  fontWeight: 600,
  color: '#4a3d33',
  marginBottom: '6px',
};

const inputStyle = {
  width: '100%',
  padding: '10px 13px',
  borderRadius: '10px',
  border: '1px solid #e4dbd2',
  backgroundColor: '#ffffff',
  color: '#1c140f',
  fontSize: '0.86rem',
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};

const thStyle = {
  padding: '12px 16px',
  textAlign: 'left',
  fontSize: '0.7rem',
  fontWeight: 700,
  color: '#6b5e54',
  letterSpacing: '0.05em',
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
};

const tdStyle = {
  padding: '13px 16px',
  verticalAlign: 'middle',
};

export default InventarioView;
