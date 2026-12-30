import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Bell,
  CheckCircle2,
  MapPin,
  Megaphone,
  QrCode,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, AreaChart, Area 
} from 'recharts';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';

export const resolveEtapa = (h) => {
  if (!h) return 'aspirante';

  // 1. Si tiene etapaFormacion o etapaActual explícita distinta al valor por defecto ('aspirante'), normalizarla
  const rawEtapa = String(h.etapaActual || h.etapa_actual || h.etapaFormacion || h.etapa_formacion || h.etapa || '').toLowerCase().trim();
  if (rawEtapa.includes('prome')) return 'promesado';
  if (rawEtapa.includes('formaci')) return 'en_formacion';
  if (rawEtapa.includes('inici')) return 'iniciado';

  // 2. Si tiene fecha de promesa/compromiso registrada, es Promesado
  if (h.fechaPromesa || h.fecha_promesa || h.fechaComprometido || h.fecha_comprometido) return 'promesado';

  // 3. Si tiene cargo en el consejo o es administrador
  const cargo = String(h.cargo || '').toLowerCase().trim();
  if (['coordinador', 'vice-coordinador', 'secretario', 'tesorero', 'formador'].includes(cargo)) {
    return 'promesado';
  }
  if (cargo === 'animador') {
    return 'en_formacion';
  }
  const rol = String(h.rol || '').toLowerCase().trim();
  if (['admin', 'consejo', 'superadmin', 'admin_nacional'].includes(rol)) {
    return 'promesado';
  }

  // 4. Si tiene fecha de ingreso o creación, deducir según tiempo en la fraternidad (Estatutos JUFRA)
  const fechaIngreso = h.fechaIngreso || h.fecha_ingreso || h.createdAt || h.created_at;
  if (fechaIngreso) {
    try {
      const dIngreso = new Date(fechaIngreso);
      if (!isNaN(dIngreso.getTime())) {
        const meses = (new Date() - dIngreso) / (1000 * 60 * 60 * 24 * 30.44);
        if (!isNaN(meses)) {
          if (meses >= 24) return 'promesado';
          if (meses >= 9) return 'en_formacion';
          if (meses >= 3) return 'iniciado';
          return 'aspirante';
        }
      }
    } catch {
      return 'aspirante';
    }
  }

  // 5. Fallback explícito (ej. 'aspirante' / 'acogida')
  if (rawEtapa.includes('aspir') || rawEtapa.includes('acogi')) return 'aspirante';

  return 'aspirante';
};

const etapaBadgeMap = {
  'aspirante': { label: 'Aspirante', bg: '#F1F5F9', color: '#475569' },
  'iniciado': { label: 'Iniciado(a)', bg: '#E0F2FE', color: '#0369A1' },
  'en_formacion': { label: 'En Formación', bg: '#FEF3C7', color: '#B45309' },
  'promesado': { label: 'Promesado(a)', bg: '#DCFCE7', color: '#15803D' }
};

const DashboardView = ({ user, formatSafeDate, setActiveTab, ActivityIndicator, setIsModalOpen, handleApprove }) => {
  const esConsejo = ['admin', 'superadmin', 'admin_nacional', 'consejo'].includes(user?.rol);
  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();
  const isPomalca = (selectedFraternidadId === POMALCA_ID) || 
    (!selectedFraternidadId && user?.fraternidadId === POMALCA_ID) ||
    (activeFraternidad?.nombre && activeFraternidad.nombre.toUpperCase().includes('POMALCA'));
  const [data, setData] = useState({ hermanos: [], anuncios: [], eventos: [], asistencias: [], peticiones: [], metricas: null, recordatorios: null });
  const [loading, setLoading] = useState(true);
  const [sendingReminders, setSendingReminders] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedAttIndex, setSelectedAttIndex] = useState(null);

  const headerFratTitle = useMemo(() => {
    if (selectedFraternidadId === 'all-peru' || selectedFraternidadId === 'all') {
      return 'todo el Perú';
    }
    if (activeFraternidad?.nombre) return activeFraternidad.nombre;
    const found = (fraternidades || []).find((f) => String(f.id) === String(selectedFraternidadId));
    return found?.nombre || 'JUFRA Pomalca';
  }, [selectedFraternidadId, activeFraternidad, fraternidades]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [hermanosRes, resumenRes, anunciosRes, eventosRes, asisRes, peticionesRes, metricasRes, recordatoriosRes] = await Promise.all([
        api.get('/hermanos?todos=true'),
        api.get('/historial-hermanos/resumen').catch(() => ({ data: null })),
        api.get('/anuncios'),
        api.get('/eventos?todos=true'),
        api.get('/asistencia'),
        api.get('/peticiones').catch(() => ({ data: { peticiones: [] } })),
        api.get('/metricas-sociales').catch(() => ({ data: { data: {} } })),
        api.get('/recordatorios/hoy').catch(() => ({ data: null }))
      ]);
      setData({
        hermanos: hermanosRes.data.hermanos || [],
        resumenPadron: resumenRes?.data?.success ? resumenRes.data : null,
        anuncios: anunciosRes.data.anuncios || [],
        eventos: eventosRes.data.eventos || [],
        asistencias: asisRes.data.asistencias || (Array.isArray(asisRes.data) ? asisRes.data : []),
        peticiones: peticionesRes.data?.peticiones || (Array.isArray(peticionesRes.data) ? peticionesRes.data : []),
        metricas: metricasRes?.data?.data || {},
        recordatorios: recordatoriosRes?.data?.success ? recordatoriosRes.data : null
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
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

  // Procesamiento de Datos para Gráficos
  const chartData = useMemo(() => {
    if (!data) return { attendance: [], distribution: [], birthdays: [] };

    // 1. Procesar Asistencia (Tendencia cronológica de los últimos 7 encuentros)
    const attendanceMap = {};
    (data.asistencias || []).forEach(asis => {
      if (!asis?.fecha) return;
      const isoDate = String(asis.fecha).split('T')[0];
      const count = asis.presentes?.length ?? (asis.presente || asis.estado === 'presente' ? 1 : 0);
      if (!attendanceMap[isoDate]) {
        attendanceMap[isoDate] = { isoDate, count: 0 };
      }
      attendanceMap[isoDate].count += count;
    });

    const diasSemana = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const attendance = Object.values(attendanceMap)
      .sort((a, b) => a.isoDate.localeCompare(b.isoDate))
      .slice(-7)
      .map(entry => {
        const parts = entry.isoDate.split('-');
        const ddMm = parts.length === 3 ? `${parts[2]}/${parts[1]}` : entry.isoDate;
        const dObj = new Date(`${entry.isoDate}T12:00:00`);
        const weekday = !isNaN(dObj.getTime()) ? diasSemana[dObj.getDay()] : 'Encuentro';
        return {
          isoDate: entry.isoDate,
          name: ddMm,
          fullLabel: `${weekday} ${ddMm}`,
          asistencia: entry.count
        };
      });

    // 2. Procesar Etapas de Formación (desde Padrón Maestro: Activos e Intermitentes)
    const stagesMap = {
      'aspirante': { name: 'Aspirantes', value: 0, color: '#94A3B8' },
      'iniciado': { name: 'Iniciado', value: 0, color: '#15803D' },
      'en_formacion': { name: 'Aceptado', value: 0, color: '#D97706' },
      'promesado': { name: 'Comprometido', value: 0, color: '#C2410C' }
    };

    const porEtapaPadron = data.resumenPadron?.porEtapa;
    if (porEtapaPadron) {
      stagesMap.aspirante.value = Number(porEtapaPadron.aspirante || 0);
      stagesMap.iniciado.value = Number(porEtapaPadron.iniciado || 0);
      stagesMap.en_formacion.value = Number(porEtapaPadron.en_formacion || 0);
      stagesMap.promesado.value = Number(porEtapaPadron.promesado || 0);
    }

    const birthdays = [];
    const padToday = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Lima',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date()); // MM-DD

    (data.hermanos || []).forEach(h => {
      if (!h) return;
      if (!porEtapaPadron) {
        const etapa = resolveEtapa(h);
        if (stagesMap[etapa]) stagesMap[etapa].value++;
      }

      const fNac = h.fechaNacimiento || h.fecha_nacimiento;
      if (fNac) {
        const isoPart = String(fNac).split('T')[0];
        const parts = isoPart.split('-');
        if (parts.length === 3 && `${parts[1]}-${parts[2]}` === padToday) {
          birthdays.push(h);
        }
      }
    });

    const finalBirthdays = data.recordatorios?.cumpleanos || birthdays;
    const distribution = Object.values(stagesMap).filter(s => s.value > 0);

    return { attendance, distribution, birthdays: finalBirthdays };
  }, [data, formatSafeDate]);

  if (loading) return <div style={{ textAlign: 'center', padding: '5rem' }}><ActivityIndicator /> Generando resumen del panel...</div>;
  
  const totalCuentas = data.hermanos?.length || 0;
  const activos = data.hermanos?.filter(h => h.activo)?.length || 0;
  const pendientes = totalCuentas - activos;
  const totalHermanos = data.resumenPadron ? (data.resumenPadron.total || 0) : totalCuentas;
  const proxEvento = (data.eventos || [])
    .filter(e => {
      if (!e || !e.fecha) return false;
      const d = new Date(e.fecha);
      return !isNaN(d.getTime()) && d >= new Date();
    })
    .sort((a,b) => new Date(a.fecha) - new Date(b.fecha))[0];
  const ultimosAnuncios = (data.anuncios || []).slice(0, 3);

  const resolvedAttIndex =
    selectedAttIndex !== null && selectedAttIndex >= 0 && selectedAttIndex < chartData.attendance.length
      ? selectedAttIndex
      : chartData.attendance.length - 1;
  const activeAttPoint = resolvedAttIndex >= 0 ? chartData.attendance[resolvedAttIndex] : null;

  const handleSendManualReminders = async () => {
    if (sendingReminders) return;
    setSendingReminders(true);
    try {
      const res = await api.post('/recordatorios/enviar');
      Swal.fire({
        icon: 'success',
        title: 'Recordatorios procesados',
        text: res.data?.message || 'Notificaciones enviadas a la app móvil.',
        confirmButtonColor: '#C2410C'
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.response?.data?.message || 'No se pudieron enviar los recordatorios.',
        confirmButtonColor: '#C2410C'
      });
    } finally {
      setSendingReminders(false);
    }
  };

  const proximosEncuentrosRecordatorio = data.recordatorios?.eventos || [];

  return (
    <div
      className="animate-fade"
      style={{
        width: '100%',
        maxWidth: '1280px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '18px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '14px',
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: '1.6rem',
              fontWeight: 800,
              color: '#1c140f',
              letterSpacing: '-0.02em',
            }}
          >
            Paz y Bien, {user?.nombre || 'Hermano'}
          </h1>
          <p style={{ color: '#6b5e54', margin: '4px 0 0', fontSize: '0.86rem' }}>
            {headerFratTitle === 'todo el Perú'
              ? 'Resumen general de la fraternidad nacional.'
              : `Resumen general de la fraternidad local de ${headerFratTitle.replace(/^JUFRA\s+/i, '')}.`}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {esConsejo ? (
            <button
              type="button"
              onClick={() => setActiveTab('Asistencia')}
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
              <QrCode size={16} />
              <span>Tomar asistencia QR</span>
            </button>
          ) : (
            <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700, color: '#6b5e54' }}>
              {new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          )}
        </div>
      </div>

      {/* Alertas Comunitarias (Cumpleaños desde Padrón y Encuentros de hoy/mañana) */}
      {chartData.birthdays.length > 0 && (
        <div className="glass-card animate-fade" style={{ background: 'linear-gradient(135deg, #FFF1F2, #FFE4E6)', border: '1px solid #FDA4AF', padding: '1rem 1.5rem', marginBottom: proximosEncuentrosRecordatorio.length > 0 ? '0.25rem' : '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '15px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ fontSize: '2rem' }}>🎂</span>
            <div>
              <h4 style={{ margin: 0, color: '#BE123C' }}>¡Hoy tenemos fiesta en la fraternidad!</h4>
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#E11D48' }}>
                Cumpleaños de: {chartData.birthdays.map((h, i) => (
                  <strong key={h._id || h.id || i}>{h.nombre} {h.apellido}{i < chartData.birthdays.length - 1 ? ', ' : ''}</strong>
                ))}
              </p>
            </div>
          </div>
          {esConsejo && (
            <button
              type="button"
              onClick={handleSendManualReminders}
              disabled={sendingReminders}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '10px',
                border: '1px solid #FB7185',
                background: '#FFFFFF',
                color: '#BE123C',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: sendingReminders ? 'wait' : 'pointer'
              }}
            >
              <Bell size={14} />
              <span>{sendingReminders ? 'Enviando...' : 'Notificar en App'}</span>
            </button>
          )}
        </div>
      )}

      {proximosEncuentrosRecordatorio.length > 0 && (
        <div className="glass-card animate-fade" style={{ background: 'linear-gradient(135deg, #FFFBEB, #FEF3C7)', border: '1px solid #FCD34D', padding: '0.95rem 1.4rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '1.65rem' }}>📅</span>
            <div>
              <h4 style={{ margin: 0, color: '#92400E', fontSize: '0.95rem' }}>
                {proximosEncuentrosRecordatorio.some((e) => e.esHoy)
                  ? 'Encuentro programado para hoy'
                  : 'Recordatorio de encuentro para mañana'}
              </h4>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#B45309' }}>
                {proximosEncuentrosRecordatorio.map((ev, idx) => (
                  <span key={ev.id || idx}>
                    <strong>{ev.titulo}</strong>
                    {ev.hora ? ` (${ev.hora})` : ''}
                    {ev.lugar ? ` · ${ev.lugar}` : ''}
                    {idx < proximosEncuentrosRecordatorio.length - 1 ? ' | ' : ''}
                  </span>
                ))}
              </p>
            </div>
          </div>
          {esConsejo && chartData.birthdays.length === 0 && (
            <button
              type="button"
              onClick={handleSendManualReminders}
              disabled={sendingReminders}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '10px',
                border: '1px solid #F59E0B',
                background: '#FFFFFF',
                color: '#92400E',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: sendingReminders ? 'wait' : 'pointer'
              }}
            >
              <Bell size={14} />
              <span>{sendingReminders ? 'Enviando...' : 'Recordar por App'}</span>
            </button>
          )}
        </div>
      )}
      
      {/* ======================================================== */}
      {/* 1. VISTA EXCLUSIVA PARA HERMANOS MIEMBROS (!esConsejo)    */}
      {/* ======================================================== */}
      {!esConsejo ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Tarjeta Personal: Mi Caminar Seráfico */}
          <div 
            className="glass-card zoom-hover"
            style={{
              background: 'linear-gradient(135deg, #2b1d14 0%, #17110c 100%)',
              color: '#fff',
              padding: '2rem',
              borderRadius: '20px',
              border: '1px solid rgba(245, 158, 11, 0.25)',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1.5rem',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {/* Resplandor ámbar */}
            <div style={{
              position: 'absolute',
              top: '-30px',
              right: '-30px',
              width: '180px',
              height: '180px',
              background: 'radial-gradient(circle, rgba(245, 158, 11, 0.2) 0%, rgba(0,0,0,0) 70%)',
              pointerEvents: 'none'
            }} />

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', zIndex: 1 }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #d97706, #b45309)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.8rem',
                fontWeight: 'bold',
                boxShadow: '0 4px 15px rgba(217, 119, 6, 0.4)',
                border: '2px solid rgba(254, 243, 199, 0.3)'
              }}>
                {user?.nombre?.charAt(0) || 'H'}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '1.5rem', color: '#fff', fontWeight: 800 }}>
                    {user?.nombre} {user?.apellido}
                  </h3>
                  <span style={{
                    padding: '3px 10px',
                    borderRadius: '12px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    background: (etapaBadgeMap[resolveEtapa(user)] || etapaBadgeMap.aspirante).bg,
                    color: (etapaBadgeMap[resolveEtapa(user)] || etapaBadgeMap.aspirante).color
                  }}>
                    {(etapaBadgeMap[resolveEtapa(user)] || etapaBadgeMap.aspirante).label}
                  </span>
                </div>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#fed7aa', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>📍 {user?.fraternidadNombre || 'JUFRA Pomalca'}</span>
                  <span>·</span>
                  <span>🕊️ Hermano en Cristo</span>
                </p>
                <p style={{ margin: '8px 0 0 0', fontSize: '0.8rem', color: '#d6d3d1', fontStyle: 'italic', maxWidth: '520px' }}>
                  «Comienza haciendo lo que es necesario, después lo que es posible y de repente estarás haciendo lo imposible.» — San Francisco de Asís
                </p>
              </div>
            </div>

            {user?.codigoQR && (
              <button
                onClick={() => setShowQRModal(true)}
                className="zoom-hover"
                style={{
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  color: '#18110b',
                  border: 'none',
                  padding: '12px 20px',
                  borderRadius: '12px',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 15px rgba(245, 158, 11, 0.35)',
                  zIndex: 1
                }}
              >
                <span>📱</span>
                <span>Mi Código QR</span>
              </button>
            )}
          </div>

          {/* Grid de 4 Atajos Fraternos */}
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            {/* Próximo Encuentro */}
            <div 
              onClick={() => setActiveTab('Eventos')}
              className="glass-card zoom-hover"
              style={{
                padding: '1.5rem',
                cursor: 'pointer',
                borderLeft: '5px solid #6366F1',
                background: 'linear-gradient(135deg, #EEF2FF, #E0E7FF)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ fontSize: '2.4rem' }}>📅</div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#4338CA', fontWeight: 700, letterSpacing: '0.5px' }}>PRÓXIMA CITA</p>
                  <h4 style={{ margin: '2px 0 0 0', fontSize: '1.1rem', color: '#1E1B4B', fontWeight: 800 }}>
                    {proxEvento ? formatSafeDate(proxEvento.fecha, 'dd MMM') : 'Encuentro Sabatino'}
                  </h4>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.75rem', color: '#6366F1', fontWeight: 600 }}>Ver calendario →</p>
                </div>
              </div>
            </div>

            {/* Avisos Oficiales */}
            <div 
              onClick={() => setActiveTab('Anuncios')}
              className="glass-card zoom-hover"
              style={{
                padding: '1.5rem',
                cursor: 'pointer',
                borderLeft: '5px solid #F59E0B',
                background: 'linear-gradient(135deg, #FFFBEB, #FEF3C7)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ fontSize: '2.4rem' }}>📢</div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#B45309', fontWeight: 700, letterSpacing: '0.5px' }}>AVISOS Y NOTICIAS</p>
                  <h4 style={{ margin: '2px 0 0 0', fontSize: '1.1rem', color: '#78350F', fontWeight: 800 }}>
                    {data.anuncios?.length || 0} comunicados
                  </h4>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.75rem', color: '#D97706', fontWeight: 600 }}>Leer anuncios →</p>
                </div>
              </div>
            </div>

            {/* Peticiones de Oración */}
            <div 
              onClick={() => setActiveTab('Peticiones')}
              className="glass-card zoom-hover"
              style={{
                padding: '1.5rem',
                cursor: 'pointer',
                borderLeft: '5px solid #EC4899',
                background: 'linear-gradient(135deg, #FDF2F8, #FCE7F3)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ fontSize: '2.4rem' }}>🙏</div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#BE185D', fontWeight: 700, letterSpacing: '0.5px' }}>ORACIÓN COMUNITARIA</p>
                  <h4 style={{ margin: '2px 0 0 0', fontSize: '1.1rem', color: '#831843', fontWeight: 800 }}>
                    {data.peticiones?.length || 0} intenciones
                  </h4>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.75rem', color: '#DB2777', fontWeight: 600 }}>Unirse en oración →</p>
                </div>
              </div>
            </div>

            {/* Cancionero Seráfico */}
            <div 
              onClick={() => setActiveTab('Cantos')}
              className="glass-card zoom-hover"
              style={{
                padding: '1.5rem',
                cursor: 'pointer',
                borderLeft: '5px solid #10B981',
                background: 'linear-gradient(135deg, #ECFDF5, #D1FAE5)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ fontSize: '2.4rem' }}>🎵</div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#047857', fontWeight: 700, letterSpacing: '0.5px' }}>CANCIONERO SERÁFICO</p>
                  <h4 style={{ margin: '2px 0 0 0', fontSize: '1.1rem', color: '#064E3B', fontWeight: 800 }}>
                    Alabanzas y Cantos
                  </h4>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.75rem', color: '#059669', fontWeight: 600 }}>Ver letras y acordes →</p>
                </div>
              </div>
            </div>
          </div>

          {/* Sección Central en 2 Columnas: Agenda Fraterna & Tablón de Anuncios */}
          <div className="responsive-grid" style={{ '--grid-min': '320px', gap: '1.5rem' }}>
            {/* Próximo Encuentro Destacado */}
            <div className="glass-card" style={{ padding: '2rem', position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '0.8rem', marginBottom: '1.5rem' }}>
                <h3 style={{ margin: 0, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>🗓️</span> Nuestra Próxima Cita
                </h3>
                <button onClick={() => setActiveTab('Eventos')} style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer' }}>
                  Ver Agenda →
                </button>
              </div>

              {proxEvento ? (
                <div>
                  <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', marginBottom: '1.25rem' }}>
                    <div style={{ background: 'var(--primary)', color: 'white', padding: '1rem', borderRadius: '15px', textAlign: 'center', minWidth: '85px', boxShadow: '0 4px 12px rgba(139, 90, 43, 0.25)' }}>
                      <p style={{ margin: 0, fontSize: '0.8rem', textTransform: 'uppercase', opacity: 0.85 }}>{formatSafeDate(proxEvento.fecha, 'MMM')}</p>
                      <h4 style={{ margin: 0, fontSize: '2.2rem', fontWeight: 800 }}>{formatSafeDate(proxEvento.fecha, 'dd')}</h4>
                    </div>
                    <div style={{ flex: 1 }}>
                      <h4 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--text-main)', fontWeight: 700 }}>{proxEvento.titulo}</h4>
                      <p style={{ margin: '6px 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>📍 {proxEvento.lugar || 'Salón Parroquial'}</p>
                      {proxEvento.hora && <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>⏰ {proxEvento.hora}</p>}
                    </div>
                  </div>
                  {proxEvento.descripcion && (
                    <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)', background: 'rgba(0,0,0,0.02)', padding: '0.8rem', borderRadius: '10px' }}>
                      {proxEvento.descripcion}
                    </p>
                  )}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                  <p style={{ color: 'var(--text-muted)', margin: 0 }}>No hay reuniones programadas por ahora. ¡Disfruta tu semana en Paz y Bien! 🕊️</p>
                </div>
              )}
            </div>

            {/* Tablón de Anuncios Oficiales */}
            <div className="glass-card" style={{ padding: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '0.8rem', marginBottom: '1.5rem' }}>
                <h3 style={{ margin: 0, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📢</span> Avisos de la Fraternidad
                </h3>
                <button onClick={() => setActiveTab('Anuncios')} style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer' }}>
                  Ver Todos →
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {ultimosAnuncios.length > 0 ? (
                  ultimosAnuncios.map((an, aIdx) => (
                    <div key={an._id || an.id || aIdx} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', borderBottom: '1px solid rgba(0,0,0,0.05)', paddingBottom: '0.8rem' }}>
                      <div style={{ fontSize: '1.2rem', padding: '8px', background: '#FEF3C7', borderRadius: '10px' }}>📢</div>
                      <div style={{ flex: 1 }}>
                        <p style={{ margin: 0, fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>{an.titulo}</p>
                        <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: 'var(--text-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {an.contenido}
                        </p>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {formatSafeDate(an.createdAt || an.created_at || an.fecha, 'dd MMM')}
                      </span>
                    </div>
                  ))
                ) : (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center', margin: '2rem 0' }}>No hay anuncios recientes.</p>
                )}
              </div>
            </div>
          </div>

          {/* Sección de Oración Comunitaria */}
          {Array.isArray(data.peticiones) && data.peticiones.length > 0 && (
            <div className="glass-card" style={{ padding: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.8rem' }}>
                <h3 style={{ margin: 0, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>🙏</span> Intenciones para nuestra Oración
                </h3>
                <button 
                  onClick={() => setActiveTab('Peticiones')} 
                  className="btn btn-primary zoom-hover"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.9rem' }}
                >
                  + Dejar mi Intención
                </button>
              </div>
              <div className="responsive-grid" style={{ '--grid-min': '280px', gap: '1rem' }}>
                {data.peticiones.slice(0, 3).map((p, idx) => {
                  const autorTexto = p.anonimo 
                    ? '🕊️ Hermano en oración' 
                    : (p.hermano?.nombre 
                        ? `${p.hermano.nombre} ${p.hermano.apellido || ''}`.trim()
                        : (p.autor && typeof p.autor === 'object' && p.autor.nombre 
                            ? `${p.autor.nombre} ${p.autor.apellido || ''}`.trim()
                            : (typeof p.autor === 'string' ? p.autor : 'Fraternidad')
                          )
                      );
                  return (
                    <div key={p._id || p.id || idx} style={{ background: '#FFF7ED', border: '1px solid #FFEDD5', padding: '1rem', borderRadius: '12px' }}>
                      <p style={{ margin: 0, fontSize: '0.88rem', color: '#9A3412', fontStyle: 'italic', lineHeight: 1.4 }}>
                        «{p.contenido}»
                      </p>
                      <p style={{ margin: '8px 0 0 0', fontSize: '0.75rem', color: '#C2410C', fontWeight: 600 }}>
                        {autorTexto}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ======================================================== */
        /* 2. VISTA ANALÍTICA EXISTENTE PARA EL CONSEJO (esConsejo) */
        /* ======================================================== */
        <>
          {/* Impacto Digital (Métricas Sociales) */}
          {isPomalca && data.metricas && Object.keys(data.metricas).length > 0 && (() => {
            const lastOf = (arr) => (Array.isArray(arr) && arr.length > 0 ? arr[arr.length - 1] : {});
            const tt = lastOf(data.metricas.tiktok);
            const ig = lastOf(data.metricas.instagram);
            const yt = lastOf(data.metricas.youtube);
            const fb = lastOf(data.metricas.facebook);
            const wb = lastOf(data.metricas.web);

            const impactCards = [
              {
                label: 'TikTok',
                dot: '#1c140f',
                val: tt.seguidores || 0,
                sub: `Seguidores · ${(tt.interacciones || 0).toLocaleString('en-US')} me gusta · ${tt.alcance || 0} videos`,
              },
              {
                label: 'Instagram',
                dot: '#c2410c',
                val: ig.seguidores || 0,
                sub: `Seguidores · ${ig.interacciones || 0} posts`,
              },
              {
                label: 'YouTube',
                dot: '#d97706',
                val: yt.seguidores || 0,
                sub: `Suscriptores · ${(yt.alcance || 0).toLocaleString('en-US')} vistas · ${yt.interacciones || 0} videos`,
              },
              {
                label: 'Facebook',
                dot: '#0284c7',
                val: fb.seguidores || 0,
                sub: `Seguidores · Alcance: ${fb.alcance || 0} · Int: ${fb.interacciones || 0}`,
              },
              {
                label: 'Visitas Web (30 d)',
                dot: '#16a34a',
                val: wb.alcance || 0,
                sub: 'Portal · jufrapomalca.onrender.com',
              },
            ];

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.95rem', fontWeight: 700, color: '#1c140f' }}>
                    Impacto digital · {headerFratTitle}
                  </span>
                  <span style={{ fontSize: '0.78rem', color: '#78716c' }}>Últimos 30 días</span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
                    gap: '12px',
                  }}
                >
                  {impactCards.map((c) => (
                    <div
                      key={c.label}
                      onClick={() => setActiveTab('Redes')}
                      style={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e8dfd6',
                        borderRadius: '14px',
                        padding: '15px 17px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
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
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#6b5e54' }}>
                          {c.label}
                        </span>
                        <span
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '999px',
                            backgroundColor: c.dot,
                          }}
                        />
                      </div>
                      <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#1c140f', lineHeight: 1.15 }}>
                        {Number(c.val).toLocaleString('en-US')}
                      </div>
                      <div style={{ fontSize: '0.73rem', color: '#78716c', lineHeight: 1.35 }}>
                        {c.sub}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Estadísticas Rápidas de Gestión */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '14px',
            }}
          >
            {[
              {
                label: 'Hermanos totales',
                value: totalHermanos,
                valColor: '#1c140f',
                sub: 'Activos e intermitentes',
                subColor: '#15803d',
                tab: esConsejo ? 'HistorialHermanos' : 'Hermanos',
              },
              {
                label: 'Activos este mes',
                value: activos,
                valColor: '#1c140f',
                sub: 'Participación dominical',
                subColor: '#78716c',
                tab: 'Hermanos',
              },
              {
                label: 'Solicitudes pendientes',
                value: pendientes,
                valColor: '#c2410c',
                sub: 'Desde web pública',
                subColor: '#78716c',
                tab: 'Hermanos',
              },
              {
                label: 'En calendario',
                value: data.eventos?.length || 0,
                valColor: '#0284c7',
                sub: 'Actividades programadas',
                subColor: '#78716c',
                tab: 'Eventos',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                onClick={() => setActiveTab(stat.tab)}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e8dfd6',
                  borderRadius: '14px',
                  padding: '16px 18px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '5px',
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
                <span style={{ fontSize: '0.78rem', fontWeight: 500, color: '#6b5e54' }}>
                  {stat.label}
                </span>
                <span style={{ fontSize: '1.65rem', fontWeight: 800, color: stat.valColor, lineHeight: 1.15 }}>
                  {stat.value}
                </span>
                <span style={{ fontSize: '0.75rem', fontWeight: 500, color: stat.subColor }}>
                  {stat.sub}
                </span>
              </div>
            ))}
          </div>

          {/* SECCIÓN DE GRÁFICOS */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {/* Gráfico de Tendencia de Asistencia */}
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e8dfd6',
                borderRadius: '16px',
                padding: '1.35rem 1.5rem',
                boxShadow: '0 1px 3px rgba(44, 30, 22, 0.03)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '1rem',
                  marginBottom: '1.25rem',
                }}
              >
                <div>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: '1.05rem',
                      fontWeight: 700,
                      color: '#1e1610',
                    }}
                  >
                    Tendencia de asistencia
                  </h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#8a7e75' }}>
                    Últimos 7 encuentros dominicales · selecciona un punto para ver detalle
                  </p>
                </div>

                {activeAttPoint && (
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div
                      style={{
                        fontSize: '0.95rem',
                        fontWeight: 800,
                        color: '#c2410c',
                      }}
                    >
                      {activeAttPoint.asistencia} {activeAttPoint.asistencia === 1 ? 'hermano' : 'hermanos'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#8a7e75', marginTop: '2px' }}>
                      {activeAttPoint.fullLabel}
                    </div>
                  </div>
                )}
              </div>

              <div style={{ width: '100%', height: 220 }}>
                {chartData.attendance.length > 0 ? (
                  <ResponsiveContainer width="99%" height={220}>
                    <AreaChart
                      data={chartData.attendance}
                      margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
                      onClick={(state) => {
                        if (state && typeof state.activeTooltipIndex === 'number') {
                          setSelectedAttIndex(state.activeTooltipIndex);
                        }
                      }}
                    >
                      <defs>
                        <linearGradient id="colorAsisTerracotta" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#c2410c" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#c2410c" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efe7de" />
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={(tickProps) => {
                          const { x, y, payload, index } = tickProps;
                          const isSelectedTick = index === resolvedAttIndex;
                          return (
                            <text
                              x={x}
                              y={y + 14}
                              textAnchor="middle"
                              fill={isSelectedTick ? '#1e1610' : '#8a7e75'}
                              fontSize={12}
                              fontWeight={isSelectedTick ? 700 : 500}
                            >
                              {payload.value}
                            </text>
                          );
                        }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: '#9a8d82' }}
                      />
                      <Tooltip
                        formatter={(value) => [`${value} hermanos`, 'Asistencia']}
                        labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ''}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #e8dfd6',
                          boxShadow: '0 4px 12px rgba(44, 30, 22, 0.08)',
                          fontSize: '0.84rem',
                        }}
                        itemStyle={{ color: '#c2410c', fontWeight: 700 }}
                      />
                      <Area
                        type="linear"
                        dataKey="asistencia"
                        stroke="#c2410c"
                        strokeWidth={2.4}
                        fillOpacity={1}
                        fill="url(#colorAsisTerracotta)"
                        activeDot={{ r: 6, fill: '#c2410c', stroke: '#ffffff', strokeWidth: 2 }}
                        dot={(dotProps) => {
                          const { cx, cy, index } = dotProps;
                          if (cx === undefined || cy === undefined) return null;
                          const isSelectedDot = index === resolvedAttIndex;
                          return (
                            <circle
                              key={`att-dot-${index}`}
                              cx={cx}
                              cy={cy}
                              r={isSelectedDot ? 6 : 4}
                              fill={isSelectedDot ? '#c2410c' : '#ffffff'}
                              stroke={isSelectedDot ? '#ffffff' : '#c2410c'}
                              strokeWidth={2}
                              style={{ cursor: 'pointer' }}
                              onClick={() => setSelectedAttIndex(index)}
                            />
                          );
                        }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div
                    style={{
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#8a7e75',
                      fontSize: '0.88rem',
                    }}
                  >
                    Aún no hay registros de asistencia para graficar.
                  </div>
                )}
              </div>
            </div>

            {/* Gráfico de Distribución por Etapas */}
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e8dfd6',
                borderRadius: '16px',
                padding: '1.35rem 1.5rem',
                boxShadow: '0 1px 3px rgba(44, 30, 22, 0.03)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <h3
                  style={{
                    margin: 0,
                    fontSize: '1.05rem',
                    fontWeight: 700,
                    color: '#1e1610',
                  }}
                >
                  Distribución por etapas
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#8a7e75' }}>
                  Proceso formativo actual de los {totalHermanos} hermanos en {headerFratTitle}
                </p>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '1.75rem',
                  flexWrap: 'wrap',
                  padding: '0.85rem 0 0.25rem',
                  flex: 1,
                }}
              >
                {/* Donut con contador central */}
                <div style={{ position: 'relative', width: 170, height: 170, flexShrink: 0 }}>
                  <ResponsiveContainer width="100%" height={170}>
                    <PieChart>
                      <Pie
                        data={chartData.distribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={72}
                        paddingAngle={chartData.distribution.length > 1 ? 1.5 : 0}
                        stroke="none"
                        dataKey="value"
                      >
                        {chartData.distribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, name) => [
                          `${value} ${value === 1 ? 'hermano' : 'hermanos'} (${totalHermanos > 0 ? Math.round((value / totalHermanos) * 100) : 0}%)`,
                          name,
                        ]}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #e8dfd6',
                          boxShadow: '0 4px 12px rgba(44, 30, 22, 0.08)',
                          fontSize: '0.84rem',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      pointerEvents: 'none',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '1.45rem',
                        fontWeight: 800,
                        color: '#1e1610',
                        lineHeight: 1.1,
                      }}
                    >
                      {totalHermanos}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#8a7e75', marginTop: '2px' }}>
                      Hermanos
                    </span>
                  </div>
                </div>

                {/* Desglose lateral */}
                <div
                  style={{
                    flex: 1,
                    minWidth: '180px',
                    maxWidth: '280px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.7rem',
                  }}
                >
                  {chartData.distribution.length === 0 ? (
                    <div style={{ fontSize: '0.85rem', color: '#8a7e75' }}>
                      Sin datos de etapas.
                    </div>
                  ) : (
                    chartData.distribution.map((stage) => {
                      const pct =
                        totalHermanos > 0 ? Math.round((stage.value / totalHermanos) * 100) : 0;
                      return (
                        <div
                          key={stage.name}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '1rem',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span
                              style={{
                                width: '9px',
                                height: '9px',
                                borderRadius: '50%',
                                backgroundColor: stage.color,
                                flexShrink: 0,
                              }}
                            />
                            <span style={{ fontSize: '0.86rem', color: '#3b3029', fontWeight: 500 }}>
                              {stage.name}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                            <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1e1610' }}>
                              {stage.value}
                            </span>
                            <span style={{ fontSize: '0.8rem', color: '#8a7e75' }}>
                              ({pct}%)
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {/* Próximo Evento / Actividad */}
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e8dfd6',
                borderRadius: '16px',
                padding: '1.35rem 1.5rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '14px',
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#1c140f' }}>
                    Próxima Cita
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('Eventos')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#c2410c',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Ver calendario
                  </button>
                </div>

                {proxEvento ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, color: '#c2410c' }}>
                        {proxEvento.tipo || 'Encuentro'}
                      </span>
                      <span style={{ color: '#a89a8e' }}>·</span>
                      <span style={{ color: '#6b5e54' }}>
                        {formatSafeDate(proxEvento.fecha, 'EEE, dd MMM')}
                        {proxEvento.hora ? ` · ${proxEvento.hora}` : ''}
                      </span>
                    </div>

                    <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1c140f' }}>
                      {proxEvento.titulo}
                    </h4>

                    {proxEvento.descripcion && (
                      <p style={{ margin: 0, fontSize: '0.82rem', color: '#6b5e54', lineHeight: 1.5 }}>
                        {proxEvento.descripcion}
                      </p>
                    )}

                    {proxEvento.lugar && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.79rem', color: '#5a4d43', marginTop: '4px' }}>
                        <MapPin size={14} color="#16a34a" style={{ flexShrink: 0 }} />
                        <span>{proxEvento.lugar}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p style={{ margin: '12px 0 0', fontSize: '0.85rem', color: '#78716c' }}>
                    No hay eventos programados próximamente.
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', paddingTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('Eventos');
                    if (setIsModalOpen) setIsModalOpen(true);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '9px 16px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#7c3215',
                    color: '#ffffff',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <span>+</span>
                  <span>Programar Reunión</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('Eventos')}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '10px',
                    border: '1px solid #e4dbd2',
                    backgroundColor: '#ffffff',
                    color: '#2c1e16',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Ver detalles
                </button>
              </div>
            </div>

            {/* Últimos Anuncios */}
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e8dfd6',
                borderRadius: '16px',
                padding: '1.35rem 1.5rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '14px',
              }}
            >
              <div>
                <h3 style={{ margin: '0 0 14px', fontSize: '1.08rem', fontWeight: 700, color: '#1c140f' }}>
                  Anuncios Recientes
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {ultimosAnuncios.length > 0 ? (
                    ultimosAnuncios.map((an, idx) => (
                      <div
                        key={an._id || an.id || idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '10px 0',
                          borderBottom:
                            idx < ultimosAnuncios.length - 1 ? '1px solid #f2ebe4' : 'none',
                        }}
                      >
                        <div
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '9px',
                            backgroundColor: '#fef3c7',
                            color: '#c2410c',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Megaphone size={16} />
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p
                            style={{
                              margin: 0,
                              fontWeight: 700,
                              fontSize: '0.86rem',
                              color: '#1c140f',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {an.titulo}
                          </p>
                          <p
                            style={{
                              margin: '2px 0 0',
                              fontSize: '0.76rem',
                              color: '#6b5e54',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {an.contenido}
                          </p>
                        </div>

                        <span
                          style={{
                            fontSize: '0.73rem',
                            color: '#78716c',
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}
                        >
                          {formatSafeDate(an.createdAt || an.created_at, 'dd MMM')}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p style={{ color: '#78716c', textAlign: 'center', fontSize: '0.84rem', margin: '18px 0' }}>
                      No hay anuncios recientes.
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('Anuncios')}
                style={{
                  width: '100%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                  padding: '9px 14px',
                  borderRadius: '10px',
                  border: '1px solid #e4dbd2',
                  backgroundColor: '#ffffff',
                  color: '#2c1e16',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <span>Gestionar Anuncios</span>
                <CheckCircle2 size={15} color="#15803d" />
              </button>
            </div>
          </div>

          {/* Módulo de Aprobación Crítica para el Consejo */}
          {pendientes > 0 && (
            <div className="glass-card animate-fade" style={{ marginTop: '2.5rem', border: '2px solid #F59E0B', background: 'linear-gradient(135deg, #FFFBEB, #FEF3C7)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                  <h3 style={{ margin: 0, color: '#B45309', display: 'flex', alignItems: 'center', gap: '10px' }}>⚠️ {pendientes} Solicitudes Pendientes</h3>
                  <p style={{ color: '#D97706', fontSize: '0.85rem', margin: '5px 0 0 0' }}>Hermanos esperando aprobación para acceder a la App.</p>
                </div>
                <button onClick={() => setActiveTab('Hermanos')} style={{ background: '#B45309', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '10px', fontSize: '0.8rem', cursor: 'pointer' }}>Ver Todos</button>
              </div>
              <div className="responsive-grid" style={{ '--grid-min': '280px' }}>
                {data.hermanos.filter(h => !h.activo).slice(0, 4).map(h => (
                  <div key={h._id} style={{ background: 'white', padding: '1rem', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                    <div>
                      <p style={{ margin: 0, fontWeight: 'bold', fontSize: '0.9rem' }}>{h.nombre} {h.apellido}</p>
                      <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)' }}>{h.email || `@${h.username}`}</p>
                    </div>
                    <button 
                      onClick={() => setActiveTab('Hermanos')} 
                      style={{ background: '#10B981', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', transition: '0.2s', fontSize: '0.8rem' }}
                      className="zoom-hover"
                    >
                      Revisar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal de Código QR Personal */}
      {showQRModal && user?.codigoQR && (
        <div className="modal-overlay" onClick={() => setShowQRModal(false)}>
          <div 
            className="modal-content animate-fade" 
            style={{ maxWidth: '360px', textAlign: 'center', padding: '2rem', borderRadius: '20px' }} 
            onClick={e => e.stopPropagation()}
          >
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🕊️</div>
            <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--primary)' }}>Mi Código QR Fraterno</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              Presenta este código al llegar a los encuentros sabatinos para registrar tu asistencia.
            </p>
            <div style={{ background: '#fff', padding: '1rem', borderRadius: '16px', display: 'inline-block', boxShadow: '0 4px 15px rgba(0,0,0,0.08)' }}>
              <img src={user.codigoQR} alt="QR de Asistencia" style={{ width: '200px', height: '200px', display: 'block' }} />
            </div>
            <h4 style={{ margin: '1rem 0 0.2rem 0', color: 'var(--text-main)', fontSize: '1.1rem' }}>{user.nombre} {user.apellido}</h4>
            <span style={{
              display: 'inline-block',
              marginTop: '4px',
              padding: '3px 10px',
              borderRadius: '12px',
              fontSize: '0.75rem',
              fontWeight: 700,
              background: (etapaBadgeMap[resolveEtapa(user)] || etapaBadgeMap.aspirante).bg,
              color: (etapaBadgeMap[resolveEtapa(user)] || etapaBadgeMap.aspirante).color
            }}>
              {(etapaBadgeMap[resolveEtapa(user)] || etapaBadgeMap.aspirante).label}
            </span>
            <p style={{ margin: '6px 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{user.fraternidadNombre || 'JUFRA Pomalca'}</p>
            <button 
              onClick={() => setShowQRModal(false)}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '1.5rem', padding: '0.75rem', fontWeight: 700 }}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardView;
