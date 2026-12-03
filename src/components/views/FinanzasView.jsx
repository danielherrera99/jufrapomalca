import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import FinanzaFormFields, { FINANZA_CATEGORIAS } from '../FinanzaFormFields';
import './FinanzasView.css';

const ITEMS_PER_PAGE = 8;

const EMPTY_FINANZA = {
  tipo: 'ingreso',
  monto: '',
  fecha: new Date().toISOString().split('T')[0],
  descripcion: '',
  categoria: 'actividad',
  comprobante_url: '',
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
  if (!raw) return new Date().toISOString();
  const str = String(raw);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return new Date(`${str}T12:00:00`).toISOString();
  }
  const d = new Date(str);
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function formatShortDate(raw) {
  if (!raw) return '—';
  const ymd = toDateInput(raw);
  const d = ymd ? new Date(`${ymd}T12:00:00`) : new Date(raw);
  if (isNaN(d.getTime())) return '—';
  return d
    .toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })
    .replace(/\./g, '');
}

function formatMoney(value) {
  const num = Number(value) || 0;
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'JF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

const FinanzaModalShell = ({ title, submitLabel, saving, onClose, onSubmit, children }) => (
  <div className="finanzas-modal-backdrop" onClick={onClose}>
    <div className="finanzas-modal-card" onClick={(e) => e.stopPropagation()}>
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
          <span
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '9px',
              backgroundColor: '#fff7ed',
              color: '#c2410c',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '0.95rem',
            }}
          >
            $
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

const FinanzasView = ({ ActivityIndicator }) => {
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

  const esSuperAdmin = ['superadmin', 'admin_nacional'].includes(storedUser?.rol);
  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const [transacciones, setTransacciones] = useState([]);
  const [resumen, setResumen] = useState({ ingresosTotales: 0, egresosTotales: 0, saldo: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newItem, setNewItem] = useState(EMPTY_FINANZA);
  const [selectedItem, setSelectedItem] = useState(null);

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

  const fetchFinanzas = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/finanzas');
      if (res.data?.success) {
        setTransacciones(res.data.data || []);
        setResumen(res.data.resumen || { ingresosTotales: 0, egresosTotales: 0, saldo: 0 });
      }
    } catch (error) {
      console.error('Error al cargar finanzas:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFinanzas();
  }, [fetchFinanzas, selectedFraternidadId]);

  useEffect(() => {
    const onFratChange = () => fetchFinanzas();
    window.addEventListener('fraternidad_changed', onFratChange);
    return () => window.removeEventListener('fraternidad_changed', onFratChange);
  }, [fetchFinanzas]);

  const counts = useMemo(() => {
    let ingreso = 0;
    let egreso = 0;
    for (const t of transacciones) {
      if (t?.tipo === 'ingreso') ingreso += 1;
      else if (t?.tipo === 'egreso') egreso += 1;
    }
    return { all: transacciones.length, ingreso, egreso };
  }, [transacciones]);

  const filteredTransacciones = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return transacciones.filter((t) => {
      if (!t) return false;
      if (filterType !== 'all' && t.tipo !== filterType) return false;
      if (filterCategory !== 'all' && t.categoria !== filterCategory) return false;
      if (!term) return true;

      const catLabel = (FINANZA_CATEGORIAS[t.categoria]?.label || t.categoria || '').toLowerCase();
      const desc = (t.descripcion || '').toLowerCase();
      const montoStr = String(t.monto || '').toLowerCase();
      const regName = (t.registradoPor?.nombreCompleto || t.registradoPor?.nombre || '').toLowerCase();
      return (
        desc.includes(term) ||
        catLabel.includes(term) ||
        montoStr.includes(term) ||
        regName.includes(term)
      );
    });
  }, [transacciones, filterType, filterCategory, searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterType, filterCategory, searchTerm, selectedFraternidadId]);

  const totalPages = Math.max(1, Math.ceil(filteredTransacciones.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedTransacciones = filteredTransacciones.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const handleExportExcel = async () => {
    try {
      setExporting(true);
      const response = await api.get('/finanzas/exportar/excel', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Finanzas_JUFRA_${new Date().toISOString().split('T')[0]}.xlsx`);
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

  const handleCreate = async (e) => {
    e.preventDefault();
    const numericMonto = parseFloat(newItem.monto);
    if (!Number.isFinite(numericMonto) || numericMonto <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Monto inválido',
        text: 'Ingresa un monto mayor a cero.',
        confirmButtonColor: '#c2410c',
      });
      return;
    }

    setSaving(true);
    try {
      await api.post('/finanzas', {
        tipo: newItem.tipo || 'ingreso',
        monto: numericMonto,
        fecha: toDatePayload(newItem.fecha),
        descripcion: newItem.descripcion,
        categoria: newItem.categoria || 'actividad',
        comprobante_url: newItem.comprobante_url || null,
        esNacional: Boolean(newItem.esNacional),
      });
      setIsModalOpen(false);
      setNewItem(EMPTY_FINANZA);
      await fetchFinanzas();
      Swal.fire({
        icon: 'success',
        title: 'Registro guardado',
        text: 'El movimiento financiero fue registrado.',
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al registrar',
        text: error.response?.data?.message || error.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (item) => {
    setSelectedItem({
      ...item,
      fecha: toDateInput(item.fecha),
      esNacional: Boolean(item.esNacional ?? item.es_nacional),
    });
    setIsEditModalOpen(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    const numericMonto = parseFloat(selectedItem.monto);
    if (!Number.isFinite(numericMonto) || numericMonto <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Monto inválido',
        text: 'Ingresa un monto mayor a cero.',
        confirmButtonColor: '#c2410c',
      });
      return;
    }

    setSaving(true);
    try {
      await api.put(`/finanzas/${selectedItem._id || selectedItem.id}`, {
        tipo: selectedItem.tipo,
        monto: numericMonto,
        fecha: toDatePayload(selectedItem.fecha),
        descripcion: selectedItem.descripcion,
        categoria: selectedItem.categoria,
        comprobante_url: selectedItem.comprobante_url ?? selectedItem.comprobanteUrl ?? null,
        esNacional: Boolean(selectedItem.esNacional ?? selectedItem.es_nacional),
      });
      setIsEditModalOpen(false);
      setSelectedItem(null);
      await fetchFinanzas();
      Swal.fire({
        icon: 'success',
        title: 'Registro actualizado',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al actualizar',
        text: error.response?.data?.message || error.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const result = await Swal.fire({
      title: '¿Eliminar transacción?',
      text: `Se eliminará "${item.descripcion}". Esta acción afectará el saldo total.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: '#6b5e54',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (!result.isConfirmed) return;
    try {
      await api.delete(`/finanzas/${item._id || item.id}`);
      await fetchFinanzas();
      Swal.fire({
        icon: 'success',
        title: 'Eliminado',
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
    }
  };

  const isDeficit = Number(resumen.saldo) < 0;

  return (
    <div className="finanzas-page">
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
            Finanzas y Economía Fraterna · {headerFratTitle}
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#6b5e54' }}>
            Control transparente de aportes, actividades pro-fondos y egresos solidarios.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exporting}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '9px 15px',
              borderRadius: '10px',
              border: '1px solid #e4dbd2',
              backgroundColor: '#ffffff',
              color: '#2c1e16',
              fontSize: '0.83rem',
              fontWeight: 600,
              cursor: exporting ? 'not-allowed' : 'pointer',
              opacity: exporting ? 0.7 : 1,
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
            {exporting ? 'Exportando...' : 'Exportar Excel'}
          </button>

          <button
            type="button"
            onClick={() => {
              setNewItem({
                ...EMPTY_FINANZA,
                fecha: new Date().toISOString().split('T')[0],
              });
              setIsModalOpen(true);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 18px',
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
            <span>Nuevo registro</span>
          </button>
        </div>
      </div>

      {/* ── 3 TARJETAS KPI ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '16px',
        }}
      >
        {/* Ingresos Totales */}
        <div className="finanzas-kpi-card">
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: '#ecfdf5',
              color: '#15803d',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
              <polyline points="17 6 23 6 23 12" />
            </svg>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: '#6b5e54',
                textTransform: 'uppercase',
              }}
            >
              Ingresos totales
            </span>
            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#15803d', lineHeight: 1.15 }}>
              S/ {formatMoney(resumen.ingresosTotales)}
            </span>
            <span style={{ fontSize: '0.76rem', color: '#78716c' }}>Recaudación acumulada</span>
          </div>
        </div>

        {/* Egresos Totales */}
        <div className="finanzas-kpi-card">
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: '#fef2f2',
              color: '#c2410c',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
              <polyline points="17 18 23 18 23 12" />
            </svg>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: '#6b5e54',
                textTransform: 'uppercase',
              }}
            >
              Egresos totales
            </span>
            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#c2410c', lineHeight: 1.15 }}>
              S/ {formatMoney(resumen.egresosTotales)}
            </span>
            <span style={{ fontSize: '0.76rem', color: '#78716c' }}>Gastos e inversiones</span>
          </div>
        </div>

        {/* Saldo en Caja */}
        <div className="finanzas-kpi-card">
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: isDeficit ? '#fef2f2' : '#eff6ff',
              color: isDeficit ? '#b91c1c' : '#0369a1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" x2="12" y1="2" y2="22" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: '#6b5e54',
                textTransform: 'uppercase',
              }}
            >
              Saldo en caja
            </span>
            <span
              style={{
                fontSize: '1.5rem',
                fontWeight: 800,
                color: isDeficit ? '#b91c1c' : '#0369a1',
                lineHeight: 1.15,
              }}
            >
              S/ {formatMoney(resumen.saldo)}
            </span>
            <span style={{ fontSize: '0.76rem', color: isDeficit ? '#b91c1c' : '#78716c' }}>
              {isDeficit ? 'Balance en déficit' : 'Balance positivo'}
            </span>
          </div>
        </div>
      </div>

      {/* ── BARRA DE FILTROS ── */}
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
            flex: '1 1 250px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '7px 12px',
            borderRadius: '9px',
            border: '1px solid #ece3da',
            backgroundColor: '#fcfaf8',
          }}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#8a7c70"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ flexShrink: 0 }}
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" x2="16.65" y1="21" y2="16.65" />
          </svg>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por descripción, monto o responsable..."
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
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '9px',
            border: '1px solid #ece3da',
            backgroundColor: '#ffffff',
            color: '#2c1e16',
            fontSize: '0.82rem',
            fontWeight: 500,
            outline: 'none',
            cursor: 'pointer',
          }}
        >
          <option value="all">Todas las categorías</option>
          {Object.entries(FINANZA_CATEGORIAS).map(([key, cfg]) => (
            <option key={key} value={key}>
              {cfg.label}
            </option>
          ))}
        </select>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            backgroundColor: '#f5efe8',
            borderRadius: '10px',
            padding: '3px',
            gap: '2px',
          }}
        >
          {[
            { id: 'all', label: `Todos (${counts.all})` },
            { id: 'ingreso', label: `Ingresos (${counts.ingreso})` },
            { id: 'egreso', label: `Egresos (${counts.egreso})` },
          ].map((tab) => {
            const active = filterType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                style={{
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: active ? 700 : 500,
                  backgroundColor: active ? '#2c1e16' : 'transparent',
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
      </div>

      {/* ── TABLA DE MOVIMIENTOS ── */}
      {loading ? (
        ActivityIndicator ? (
          <ActivityIndicator />
        ) : (
          <div style={{ padding: '48px', textAlign: 'center', color: '#6b5e54' }}>
            Cargando movimientos...
          </div>
        )
      ) : filteredTransacciones.length === 0 ? (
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
            No hay movimientos registrados
          </p>
          <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#6b5e54' }}>
            {searchTerm || filterType !== 'all' || filterCategory !== 'all'
              ? 'Prueba ajustando los filtros de búsqueda o categoría.'
              : 'Presiona "+ Nuevo registro" para ingresar el primer movimiento de la fraternidad.'}
          </p>
        </div>
      ) : (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '14px',
            overflow: 'hidden',
          }}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '820px' }}>
              <thead>
                <tr
                  style={{
                    backgroundColor: '#faf7f4',
                    borderBottom: '1px solid #ece3da',
                  }}
                >
                  <th style={thStyle}>FECHA</th>
                  <th style={thStyle}>TIPO</th>
                  <th style={thStyle}>DESCRIPCIÓN</th>
                  <th style={thStyle}>CATEGORÍA</th>
                  <th style={{ ...thStyle, textAlign: 'right' }}>MONTO</th>
                  <th style={thStyle}>REGISTRADO POR</th>
                  <th style={{ ...thStyle, textAlign: 'center' }}>ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {paginatedTransacciones.map((t) => {
                  const isIngreso = t.tipo === 'ingreso';
                  const isNacional = Boolean(t.esNacional ?? t.es_nacional);
                  const canModify = esSuperAdmin || !isNacional;
                  const regName =
                    t.registradoPor?.nombreCompleto ||
                    [t.registradoPor?.nombre, t.registradoPor?.apellido].filter(Boolean).join(' ') ||
                    'Consejo Local';
                  const comprobanteLink = t.comprobante_url || t.comprobanteUrl;

                  return (
                    <tr key={t._id || t.id} className="finanzas-table-row">
                      <td style={{ ...tdStyle, whiteSpace: 'nowrap', color: '#6b5e54', fontSize: '0.82rem' }}>
                        {formatShortDate(t.fecha)}
                      </td>

                      <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            color: isIngreso ? '#15803d' : '#c2410c',
                          }}
                        >
                          {isIngreso ? (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                              <polyline points="17 6 23 6 23 12" />
                            </svg>
                          ) : (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
                              <polyline points="17 18 23 18 23 12" />
                            </svg>
                          )}
                          {isIngreso ? 'Ingreso' : 'Egreso'}
                        </span>
                      </td>

                      <td style={{ ...tdStyle, color: '#1c140f' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: 500, fontSize: '0.85rem' }}>{t.descripcion}</span>
                          {isNacional && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '2px 8px',
                                borderRadius: '999px',
                                backgroundColor: '#e0f2fe',
                                color: '#0369a1',
                                fontSize: '0.7rem',
                                fontWeight: 600,
                              }}
                            >
                              🌐 Nacional
                            </span>
                          )}
                          {comprobanteLink && (
                            <a
                              href={comprobanteLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                fontSize: '0.74rem',
                                fontWeight: 600,
                                color: '#c2410c',
                                textDecoration: 'none',
                              }}
                            >
                              📎 Comprobante
                            </a>
                          )}
                        </div>
                      </td>

                      <td style={{ ...tdStyle, whiteSpace: 'nowrap', color: '#5a4d43', fontSize: '0.82rem' }}>
                        {FINANZA_CATEGORIAS[t.categoria]?.label || t.categoria || 'Otros'}
                      </td>

                      <td
                        style={{
                          ...tdStyle,
                          textAlign: 'right',
                          whiteSpace: 'nowrap',
                          fontWeight: 700,
                          fontSize: '0.86rem',
                          fontVariantNumeric: 'tabular-nums',
                          color: isIngreso ? '#15803d' : '#c2410c',
                        }}
                      >
                        {isIngreso ? '+' : '-'} S/ {formatMoney(t.monto)}
                      </td>

                      <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '999px',
                              backgroundColor: '#f3ede6',
                              color: '#4a3d33',
                              fontSize: '0.67rem',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {getInitials(regName)}
                          </span>
                          <span style={{ fontSize: '0.82rem', color: '#3f342c' }}>{regName}</span>
                        </div>
                      </td>

                      <td style={{ ...tdStyle, textAlign: 'center', whiteSpace: 'nowrap' }}>
                        {canModify ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <button
                              type="button"
                              className="finanzas-action-btn"
                              onClick={() => openEditModal(t)}
                              title="Editar registro"
                              aria-label="Editar registro"
                            >
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 20h9" />
                                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                              </svg>
                            </button>
                            <button
                              type="button"
                              className="finanzas-action-btn finanzas-action-btn--danger"
                              onClick={() => handleDelete(t)}
                              title="Eliminar registro"
                              aria-label="Eliminar registro"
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
                        ) : (
                          <span style={{ fontSize: '0.74rem', color: '#a89a8e' }} title="Solo editable por Consejo Nacional">
                            Solo lectura
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* ── PIE DE PAGINACIÓN ── */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 18px',
              borderTop: '1px solid #ece3da',
              backgroundColor: '#ffffff',
              fontSize: '0.8rem',
              color: '#6b5e54',
            }}
          >
            <span>
              Mostrando{' '}
              <strong style={{ color: '#1c140f' }}>
                {startIndex + 1} a {Math.min(startIndex + ITEMS_PER_PAGE, filteredTransacciones.length)}
              </strong>{' '}
              de <strong style={{ color: '#1c140f' }}>{filteredTransacciones.length}</strong> transacciones
            </span>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid #e4dbd2',
                  backgroundColor: '#ffffff',
                  color: '#2c1e16',
                  fontSize: '0.79rem',
                  fontWeight: 600,
                  cursor: safePage <= 1 ? 'not-allowed' : 'pointer',
                  opacity: safePage <= 1 ? 0.45 : 1,
                }}
              >
                &lt; Anterior
              </button>
              <span style={{ fontSize: '0.79rem', color: '#4a3d33', fontWeight: 500 }}>
                Página {safePage} de {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid #e4dbd2',
                  backgroundColor: '#ffffff',
                  color: '#2c1e16',
                  fontSize: '0.79rem',
                  fontWeight: 600,
                  cursor: safePage >= totalPages ? 'not-allowed' : 'pointer',
                  opacity: safePage >= totalPages ? 0.45 : 1,
                }}
              >
                Siguiente &gt;
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL CREAR ── */}
      {isModalOpen && (
        <FinanzaModalShell
          title="Nuevo registro financiero"
          submitLabel="Guardar registro"
          saving={saving}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleCreate}
        >
          <FinanzaFormFields item={newItem} setItem={setNewItem} getSafeDateForInput={toDateInput} />
        </FinanzaModalShell>
      )}

      {/* ── MODAL EDITAR ── */}
      {isEditModalOpen && selectedItem && (
        <FinanzaModalShell
          title="Editar transacción"
          submitLabel="Guardar cambios"
          saving={saving}
          onClose={() => setIsEditModalOpen(false)}
          onSubmit={handleUpdate}
        >
          <FinanzaFormFields
            item={selectedItem}
            setItem={setSelectedItem}
            getSafeDateForInput={toDateInput}
          />
        </FinanzaModalShell>
      )}
    </div>
  );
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

export default FinanzasView;
