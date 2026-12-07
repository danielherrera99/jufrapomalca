import React, { useState, useEffect, useMemo, useCallback } from 'react';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';

const TIPO_REUNION_LABELS = {
  semanal: 'Semanal Regular',
  formacion: 'Formación Franciscana',
  apostolado: 'Misión / Apostolado',
  consejo: 'Reunión de Consejo',
  retiro: 'Retiro / Convivencia',
  extraordinaria: 'Asamblea / Extraordinaria',
};

const MESES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const MESES_CORTOS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

const DIAS_ES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

function extractDateIso(raw) {
  if (!raw) return '';
  const str = String(raw);
  // Si viene de Postgres DATE en UTC (ej. 2026-04-04T00:00:00.000Z) o string ISO
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const d = new Date(raw);
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${String(d).padStart(2, '0')} ${MESES_CORTOS[(m || 1) - 1]} ${y}`;
}

function formatFullDate(iso) {
  if (!iso) return '';
  const dt = new Date(`${iso}T12:00:00`);
  if (isNaN(dt.getTime())) return iso;
  const diaSemana = DIAS_ES[dt.getDay()];
  return `${diaSemana} ${formatShortDate(iso)}`;
}

function normalizeEstado(item) {
  const est = String(item?.estado || '').toLowerCase().trim();
  if (est === 'presente') return 'presente';
  if (est === 'falta') return 'falta';
  if (['permiso', 'justificado', 'tardanza'].includes(est)) return 'permiso';
  return item?.presente ? 'presente' : 'falta';
}

function getHermanoNombre(item) {
  if (item?.persona) {
    const full =
      item.persona.nombreCompleto ||
      `${item.persona.nombre || item.persona.nombres || ''} ${item.persona.apellido || ''}`.trim();
    if (full) return full;
  }
  if (item?.usuario) {
    const full =
      item.usuario.nombreCompleto ||
      `${item.usuario.nombre || ''} ${item.usuario.apellido || ''}`.trim();
    if (full) return full;
  }
  return item?.nombreInvitado || 'Hermano';
}

const AsistenciaView = ({ user }) => {
  const esConsejo = ['admin', 'superadmin', 'admin_nacional', 'consejo'].includes(
    user?.rol
  );
  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const [data, setData] = useState([]);
  const [hermanos, setHermanos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingRowId, setSavingRowId] = useState(null);
  const [savingBulk, setSavingBulk] = useState(false);

  // Navegación del Archivo
  const [selectedYear, setSelectedYear] = useState('');
  const [expandedMonths, setExpandedMonths] = useState({});
  const [selectedMeetingKey, setSelectedMeetingKey] = useState('');
  const [listFilter, setListFilter] = useState('todos'); // 'todos' | 'presente' | 'falta' | 'permiso'

  // Invitado inline en vista de reunión
  const [inlineGuestName, setInlineGuestName] = useState('');
  const [addingInlineGuest, setAddingInlineGuest] = useState(false);

  // Modales
  const [showQRModal, setShowQRModal] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportDates, setExportDates] = useState({ start: '', end: '' });

  // Toma rápida de asistencia
  const [showBulkAsistencia, setShowBulkAsistencia] = useState(false);
  const [bulkList, setBulkList] = useState([]);
  const [bulkSearch, setBulkSearch] = useState('');
  const [bulkGuests, setBulkGuests] = useState([]);
  const [bulkGuestName, setBulkGuestName] = useState('');
  const [bulkConfig, setBulkConfig] = useState({
    fecha: new Date().toISOString().split('T')[0],
    tipoReunion: 'semanal',
    tema: '',
  });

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
    try {
      const [asisRes, histRes] = await Promise.all([
        api.get('/asistencia'),
        api.get('/historial-hermanos').catch(() => ({ data: { historial: [] } })),
      ]);
      const resData = asisRes.data;
      setData(resData.asistencias || (Array.isArray(resData) ? resData : []));
      setHermanos(histRes.data?.historial || []);
    } catch (err) {
      console.error('Error fetching asistencia:', err);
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

  // Agrupar asistencias por Año -> Mes -> Reunión (fechaIso + tipoReunion)
  const archive = useMemo(() => {
    const meetingsByKey = {};

    (data || []).forEach((item) => {
      if (!item || !item.fecha) return;
      const dateIso = extractDateIso(item.fecha);
      if (!dateIso) return;
      const tipo = item.tipoReunion || item.tipo_reunion || 'semanal';
      const key = `${dateIso}__${tipo}`;

      if (!meetingsByKey[key]) {
        const [yStr, mStr] = dateIso.split('-');
        const monthIndex = Number(mStr) - 1;
        meetingsByKey[key] = {
          key,
          dateIso,
          year: yStr,
          monthIndex,
          monthName: MESES_ES[monthIndex] || 'Mes',
          tipo,
          tipoLabel: TIPO_REUNION_LABELS[tipo] || tipo,
          tema: '',
          items: [],
        };
      }

      if (!meetingsByKey[key].tema && item.observaciones) {
        meetingsByKey[key].tema = item.observaciones;
      }
      meetingsByKey[key].items.push(item);
    });

    const sortedMeetings = Object.values(meetingsByKey).sort((a, b) =>
      b.dateIso.localeCompare(a.dateIso)
    );

    const yearsSet = new Set(sortedMeetings.map((m) => m.year));
    const years = Array.from(yearsSet).sort((a, b) => Number(b) - Number(a));

    const byYear = {};
    for (const m of sortedMeetings) {
      if (!byYear[m.year]) byYear[m.year] = {};
      if (!byYear[m.year][m.monthName]) {
        byYear[m.year][m.monthName] = {
          monthIndex: m.monthIndex,
          monthName: m.monthName,
          meetings: [],
        };
      }
      byYear[m.year][m.monthName].meetings.push(m);
    }

    return { meetingsByKey, sortedMeetings, years, byYear };
  }, [data]);

  // Seleccionar automáticamente el año y reunión más reciente
  useEffect(() => {
    if (archive.years.length === 0) {
      setSelectedYear('');
      setSelectedMeetingKey('');
      return;
    }

    const activeYear =
      selectedYear && archive.years.includes(selectedYear)
        ? selectedYear
        : archive.years[0];
    if (activeYear !== selectedYear) setSelectedYear(activeYear);

    const hasCurrentMeeting =
      selectedMeetingKey &&
      archive.meetingsByKey[selectedMeetingKey]?.year === activeYear;

    if (!hasCurrentMeeting) {
      const firstOfYear = archive.sortedMeetings.find((m) => m.year === activeYear);
      if (firstOfYear) {
        setSelectedMeetingKey(firstOfYear.key);
        setExpandedMonths((prev) => ({
          ...prev,
          [`${activeYear}-${firstOfYear.monthName}`]: true,
        }));
      }
    }
  }, [archive, selectedYear, selectedMeetingKey]);

  const currentMeeting = selectedMeetingKey
    ? archive.meetingsByKey[selectedMeetingKey] || null
    : null;

  const meetingStats = useMemo(() => {
    if (!currentMeeting) {
      return {
        hermanosRows: [],
        guestsRows: [],
        presentes: 0,
        faltas: 0,
        justificados: 0,
        pct: 0,
      };
    }

    const hermanosRows = [];
    const guestsRows = [];

    for (const item of currentMeeting.items) {
      if (item.persona || item.usuario) {
        hermanosRows.push({
          ...item,
          normEstado: normalizeEstado(item),
          displayName: getHermanoNombre(item),
        });
      } else if (item.nombreInvitado) {
        guestsRows.push(item);
      }
    }

    hermanosRows.sort((a, b) => a.displayName.localeCompare(b.displayName, 'es'));

    const presentes = hermanosRows.filter((r) => r.normEstado === 'presente').length;
    const faltas = hermanosRows.filter((r) => r.normEstado === 'falta').length;
    const justificados = hermanosRows.filter((r) => r.normEstado === 'permiso').length;
    const total = hermanosRows.length;
    const pct = total > 0 ? Math.round((presentes / total) * 100) : 0;

    return {
      hermanosRows,
      guestsRows,
      presentes,
      faltas,
      justificados,
      pct,
    };
  }, [currentMeeting]);

  const filteredHermanosRows = useMemo(() => {
    if (listFilter === 'todos') return meetingStats.hermanosRows;
    return meetingStats.hermanosRows.filter((r) => r.normEstado === listFilter);
  }, [meetingStats.hermanosRows, listFilter]);

  const toggleMonth = (year, monthName) => {
    const key = `${year}-${monthName}`;
    setExpandedMonths((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Actualizar estado de un hermano directamente desde la lista
  const handleInlineEstadoChange = async (row, newEstado) => {
    if (!esConsejo || !currentMeeting || row.normEstado === newEstado) return;
    const pid = row.persona?._id || row.persona?.id || row.persona || null;
    const uid = row.usuario?._id || row.usuario?.id || row.usuario || null;
    if (!pid && !uid) return;

    const rowId = row._id || row.id;
    setSavingRowId(rowId);

    // Actualización optimista
    setData((prev) =>
      prev.map((d) =>
        (d._id || d.id) === rowId
          ? { ...d, estado: newEstado, presente: newEstado === 'presente' }
          : d
      )
    );

    try {
      await api.post('/asistencia/lote', {
        fecha: currentMeeting.dateIso,
        tipoReunion: currentMeeting.tipo,
        asistencias: [
          {
            ...(pid ? { personaId: pid } : {}),
            ...(uid ? { usuarioId: uid } : {}),
            estado: newEstado,
          },
        ],
      });
    } catch (err) {
      alert('No se pudo actualizar la asistencia: ' + (err.response?.data?.message || err.message));
      fetchData();
    } finally {
      setSavingRowId(null);
    }
  };

  // Añadir invitado especial directo a la reunión seleccionada
  const handleAddInlineGuest = async (e) => {
    e.preventDefault();
    if (!inlineGuestName.trim() || !currentMeeting) return;
    setAddingInlineGuest(true);
    try {
      await api.post('/asistencia/lote', {
        fecha: currentMeeting.dateIso,
        tipoReunion: currentMeeting.tipo,
        asistencias: [
          {
            nombreInvitado: inlineGuestName.trim(),
            estado: 'presente',
            ...(currentMeeting.tema ? { observaciones: currentMeeting.tema } : {}),
          },
        ],
      });
      setInlineGuestName('');
      await fetchData();
    } catch (err) {
      alert('Error al añadir invitado: ' + (err.response?.data?.message || err.message));
    } finally {
      setAddingInlineGuest(false);
    }
  };

  const handleDeleteGuest = async (guestId) => {
    if (!esConsejo || !guestId) return;
    try {
      await api.delete(`/asistencia/${guestId}`);
      await fetchData();
    } catch (err) {
      alert('No se pudo eliminar el invitado: ' + (err.response?.data?.message || err.message));
    }
  };

  // Abrir Toma rápida de asistencia (desde Padrón Maestro: Activos e Intermitentes)
  const openBulkModal = () => {
    const hElegibles = (hermanos || []).filter((h) =>
      ['activo', 'intermitente'].includes(h.estadoActual)
    );
    setBulkList(
      hElegibles.map((h) => ({
        ...h,
        personaId: h.id || h._id,
        usuarioId: h.usuarioId || null,
        estado: 'falta',
        displayName:
          [h.nombres, h.apellidoPaterno, h.apellidoMaterno]
            .filter(Boolean)
            .join(' ')
            .trim() ||
          h.nombreCompleto ||
          h.username ||
          'Hermano',
      }))
    );
    setBulkSearch('');
    setBulkGuests([]);
    setBulkGuestName('');
    setBulkConfig({
      fecha: new Date().toISOString().split('T')[0],
      tipoReunion: 'semanal',
      tema: '',
    });
    setShowBulkAsistencia(true);
  };

  const bulkStats = useMemo(() => {
    const presentes = bulkList.filter((i) => i.estado === 'presente').length;
    const faltas = bulkList.filter((i) => i.estado === 'falta').length;
    const justificados = bulkList.filter((i) => i.estado === 'permiso').length;
    return { presentes, faltas, justificados };
  }, [bulkList]);

  const filteredBulkList = useMemo(() => {
    if (!bulkSearch.trim()) return bulkList;
    const q = bulkSearch
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    return bulkList.filter((h) =>
      String(h.displayName || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .includes(q)
    );
  }, [bulkList, bulkSearch]);

  const handleSaveBulkAsistencia = async () => {
    setSavingBulk(true);
    try {
      const payload = {
        fecha: bulkConfig.fecha,
        tipoReunion: bulkConfig.tipoReunion,
        tema: bulkConfig.tema.trim(),
        asistencias: [
          ...bulkList.map((item) => ({
            personaId: item.personaId || item.id || item._id,
            ...(item.usuarioId ? { usuarioId: item.usuarioId } : {}),
            estado: item.estado || 'falta',
          })),
          ...bulkGuests.map((name) => ({
            nombreInvitado: name,
            estado: 'presente',
          })),
        ],
      };
      await api.post('/asistencia/lote', payload);
      const newKey = `${bulkConfig.fecha}__${bulkConfig.tipoReunion}`;
      const [yStr, mStr] = bulkConfig.fecha.split('-');
      const mName = MESES_ES[Number(mStr) - 1];
      setShowBulkAsistencia(false);
      setBulkGuests([]);
      await fetchData();
      if (yStr) setSelectedYear(yStr);
      if (mName) setExpandedMonths((prev) => ({ ...prev, [`${yStr}-${mName}`]: true }));
      setSelectedMeetingKey(newKey);
    } catch (err) {
      alert('Error al guardar asistencia: ' + (err.response?.data?.message || err.message));
    } finally {
      setSavingBulk(false);
    }
  };

  const handleExportAsistencia = async (e) => {
    e.preventDefault();
    try {
      const queryParams = new URLSearchParams();
      if (exportDates.start) queryParams.append('fechaInicio', exportDates.start);
      if (exportDates.end) queryParams.append('fechaFin', exportDates.end);

      const response = await api.get(`/asistencia/exportar?${queryParams.toString()}`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `asistencias_${headerFratTitle.replace(/\s+/g, '_')}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setIsExportModalOpen(false);
    } catch (err) {
      alert('Error al exportar asistencias. Verifica que existan datos en ese rango.');
    }
  };

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '320px',
        }}
      >
        <div className="spinner" style={{ marginBottom: '1rem' }} />
        <p style={{ color: '#6b5e54', fontSize: '0.9rem' }}>Cargando asistencias...</p>
      </div>
    );
  }

  const monthsInSelectedYear = selectedYear
    ? Object.values(archive.byYear[selectedYear] || {}).sort(
        (a, b) => b.monthIndex - a.monthIndex
      )
    : [];

  return (
    <div className="fade-in" style={{ paddingBottom: '2rem', width: '100%' }}>
      {/* Cabecera */}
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
            Asistencia y Pase de Lista · {headerFratTitle}
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#6b5e54' }}>
            Historial de encuentros, control rápido por hermano, invitados especiales y código QR.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowQRModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              backgroundColor: '#ffffff',
              color: '#2c1e16',
              border: '1px solid #e4dbd2',
              borderRadius: '10px',
              padding: '9px 15px',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="5" height="5" x="3" y="3" rx="1" />
              <rect width="5" height="5" x="16" y="3" rx="1" />
              <rect width="5" height="5" x="3" y="16" rx="1" />
              <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
              <path d="M21 21v.01" />
              <path d="M12 7v3a2 2 0 0 1-2 2H7" />
              <path d="M3 12h.01" />
              <path d="M12 3h.01" />
              <path d="M12 16v.01" />
              <path d="M16 12h1" />
              <path d="M21 12v.01" />
              <path d="M12 21v-1" />
            </svg>
            <span>Código QR</span>
          </button>

          {esConsejo && (
            <>
              <button
                type="button"
                onClick={() => setIsExportModalOpen(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  backgroundColor: '#ecfdf5',
                  color: '#15803d',
                  border: '1px solid #bbf7d0',
                  borderRadius: '10px',
                  padding: '9px 15px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" x2="12" y1="15" y2="3" />
                </svg>
                <span>Descargar Excel</span>
              </button>

              <button
                type="button"
                onClick={openBulkModal}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  backgroundColor: '#c2410c',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '9px 17px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 1px 2px rgba(194, 65, 12, 0.25)',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#9a3412')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#c2410c')}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
                  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                  <path d="m9 14 2 2 4-4" />
                </svg>
                <span>Tomar asistencia</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Contenido principal */}
      {archive.sortedMeetings.length === 0 ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '14px',
            padding: '4rem 2rem',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: 0.45 }}>📋</div>
          <h3 style={{ color: '#1c140f', margin: '0 0 0.4rem 0', fontSize: '1.1rem' }}>
            Aún no hay asistencias registradas
          </h3>
          <p style={{ color: '#6b5e54', maxWidth: '420px', margin: '0 auto', fontSize: '0.88rem' }}>
            Registra el primer pase de lista para comenzar el historial de encuentros en{' '}
            {headerFratTitle}.
          </p>
          {esConsejo && (
            <button
              type="button"
              onClick={openBulkModal}
              style={{
                marginTop: '1.25rem',
                backgroundColor: '#c2410c',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 18px',
                fontSize: '0.86rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              + Tomar primera asistencia
            </button>
          )}
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            gap: '1.5rem',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            width: '100%',
          }}
        >
          {/* Columna izquierda: Archivo */}
          <div
            style={{
              flex: '0 0 275px',
              width: '100%',
              backgroundColor: '#ffffff',
              border: '1px solid #e8dfd6',
              borderRadius: '14px',
              padding: '1.15rem',
              boxShadow: '0 1px 3px rgba(44, 30, 22, 0.04)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '0.9rem',
                marginBottom: '0.9rem',
                borderBottom: '1px solid #f0e8e0',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  color: '#1c140f',
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#9a4600"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
                </svg>
                <span>Archivo</span>
              </div>

              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                style={{
                  width: 'auto',
                  padding: '4px 10px',
                  borderRadius: '8px',
                  border: '1px solid #e4dbd2',
                  backgroundColor: '#faf7f4',
                  color: '#1c140f',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  outline: 'none',
                }}
              >
                {archive.years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {monthsInSelectedYear.map((monthGroup) => {
                const mKey = `${selectedYear}-${monthGroup.monthName}`;
                const isExpanded = Boolean(expandedMonths[mKey]);

                return (
                  <div key={monthGroup.monthName}>
                    <button
                      type="button"
                      onClick={() => toggleMonth(selectedYear, monthGroup.monthName)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: 'none',
                        border: 'none',
                        padding: '4px 2px',
                        cursor: 'pointer',
                        color: '#6b5e54',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '0.7rem' }}>{isExpanded ? '⌄' : '›'}</span>
                        <span>{monthGroup.monthName}</span>
                      </span>
                      <span style={{ fontSize: '0.78rem', color: '#8a7a6e' }}>
                        {monthGroup.meetings.length}
                      </span>
                    </button>

                    {isExpanded && (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '7px',
                          marginTop: '6px',
                        }}
                      >
                        {monthGroup.meetings.map((m) => {
                          const isSelected = m.key === selectedMeetingKey;
                          const totalH = m.items.filter((i) => i.usuario).length;
                          const presH = m.items.filter(
                            (i) => i.usuario && normalizeEstado(i) === 'presente'
                          ).length;

                          return (
                            <button
                              key={m.key}
                              type="button"
                              onClick={() => {
                                setSelectedMeetingKey(m.key);
                                setListFilter('todos');
                              }}
                              style={{
                                width: '100%',
                                textAlign: 'left',
                                padding: '10px 12px',
                                borderRadius: '10px',
                                border: isSelected
                                  ? '1px solid #2c1e16'
                                  : '1px solid #ece4dc',
                                backgroundColor: isSelected ? '#2c1e16' : '#ffffff',
                                color: isSelected ? '#ffffff' : '#1c140f',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '8px',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              <div style={{ minWidth: 0 }}>
                                <div
                                  style={{
                                    fontSize: '0.83rem',
                                    fontWeight: 700,
                                    lineHeight: 1.25,
                                  }}
                                >
                                  {formatShortDate(m.dateIso)}
                                </div>
                                <div
                                  style={{
                                    fontSize: '0.73rem',
                                    color: isSelected ? '#d6ccc2' : '#8a7a6e',
                                    marginTop: '2px',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {m.tema || m.tipoLabel}
                                </div>
                              </div>
                              <span
                                style={{
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  color: isSelected ? '#ffffff' : '#574a40',
                                  fontVariantNumeric: 'tabular-nums',
                                  flexShrink: 0,
                                }}
                              >
                                {presH}/{totalH}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Columna derecha: Resumen + Lista de asistencia */}
          {currentMeeting && (
            <div
              style={{
                flex: '1 1 560px',
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '1.25rem',
              }}
            >
              {/* Tarjeta resumen del encuentro */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e8dfd6',
                  borderRadius: '14px',
                  padding: '1.4rem',
                  boxShadow: '0 1px 3px rgba(44, 30, 22, 0.04)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.8rem', marginBottom: '4px' }}>
                      <span style={{ color: '#c2410c', fontWeight: 600 }}>
                        {currentMeeting.tipoLabel}
                      </span>
                      <span style={{ color: '#a89b90', margin: '0 6px' }}>·</span>
                      <span style={{ color: '#78695e' }}>
                        {formatFullDate(currentMeeting.dateIso)}
                      </span>
                    </div>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: '1.3rem',
                        fontWeight: 700,
                        color: '#1c140f',
                      }}
                    >
                      {currentMeeting.tema || `Encuentro · ${currentMeeting.tipoLabel}`}
                    </h3>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontSize: '1.65rem',
                        fontWeight: 700,
                        color: '#15803d',
                        lineHeight: 1.1,
                      }}
                    >
                      {meetingStats.pct}%
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#8a7a6e', marginTop: '2px' }}>
                      Asistencia registrada
                    </div>
                  </div>
                </div>

                {/* 4 sub-tarjetas de conteo */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
                    gap: '12px',
                    marginTop: '1.2rem',
                  }}
                >
                  <div style={statBoxStyle}>
                    <div style={statLabelStyle}>Presentes</div>
                    <div style={{ ...statValStyle, color: '#15803d' }}>
                      {meetingStats.presentes}
                    </div>
                  </div>
                  <div style={statBoxStyle}>
                    <div style={statLabelStyle}>Faltas</div>
                    <div style={{ ...statValStyle, color: '#c2410c' }}>
                      {meetingStats.faltas}
                    </div>
                  </div>
                  <div style={statBoxStyle}>
                    <div style={statLabelStyle}>Justificados</div>
                    <div style={{ ...statValStyle, color: '#d97706' }}>
                      {meetingStats.justificados}
                    </div>
                  </div>
                  <div style={statBoxStyle}>
                    <div style={statLabelStyle}>Invitados especiales</div>
                    <div style={{ ...statValStyle, color: '#0284c7' }}>
                      {meetingStats.guestsRows.length}
                    </div>
                  </div>
                </div>
              </div>

              {/* Tarjeta lista de hermanos + invitados */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e8dfd6',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  boxShadow: '0 1px 3px rgba(44, 30, 22, 0.04)',
                }}
              >
                {/* Barra superior de filtros */}
                <div
                  style={{
                    padding: '12px 20px',
                    borderBottom: '1px solid #f0e8e0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      backgroundColor: '#f4efe9',
                      border: '1px solid #e7dfd6',
                      borderRadius: '10px',
                      padding: '3px',
                      flexWrap: 'wrap',
                    }}
                  >
                    {[
                      { id: 'todos', label: `Todos (${meetingStats.hermanosRows.length})` },
                      { id: 'presente', label: `Presentes (${meetingStats.presentes})` },
                      { id: 'falta', label: `Faltas (${meetingStats.faltas})` },
                      { id: 'permiso', label: `Justificados (${meetingStats.justificados})` },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setListFilter(tab.id)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '7px',
                          border: 'none',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          backgroundColor:
                            listFilter === tab.id ? '#ffffff' : 'transparent',
                          color: listFilter === tab.id ? '#1c140f' : '#6b5e54',
                          boxShadow:
                            listFilter === tab.id
                              ? '0 1px 2px rgba(0,0,0,0.06)'
                              : 'none',
                        }}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {esConsejo && (
                    <span style={{ fontSize: '0.78rem', color: '#8a7a6e' }}>
                      Toca un estado para actualizar la lista directamente
                    </span>
                  )}
                </div>

                {/* Lista de filas */}
                <div>
                  {filteredHermanosRows.length === 0 ? (
                    <div
                      style={{
                        padding: '2.5rem 1.5rem',
                        textAlign: 'center',
                        color: '#8a7a6e',
                        fontSize: '0.86rem',
                      }}
                    >
                      No hay hermanos con este estado en esta reunión.
                    </div>
                  ) : (
                    filteredHermanosRows.map((row, idx) => {
                      const rowId = row._id || row.id || idx;
                      const est = row.normEstado;
                      const dotColor =
                        est === 'presente'
                          ? '#15803d'
                          : est === 'falta'
                          ? '#c2410c'
                          : '#d97706';
                      const statusText =
                        est === 'presente'
                          ? 'Presente'
                          : est === 'falta'
                          ? 'Falta'
                          : 'Justificado';

                      return (
                        <div
                          key={rowId}
                          style={{
                            padding: '12px 20px',
                            borderBottom:
                              idx === filteredHermanosRows.length - 1
                                ? 'none'
                                : '1px solid #f4ede5',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            flexWrap: 'wrap',
                            opacity: savingRowId === rowId ? 0.65 : 1,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <span
                              style={{
                                width: '7px',
                                height: '7px',
                                borderRadius: '2px',
                                backgroundColor: dotColor,
                                display: 'inline-block',
                                flexShrink: 0,
                              }}
                            />
                            <div>
                              <div
                                style={{
                                  fontWeight: 600,
                                  color: '#1c140f',
                                  fontSize: '0.9rem',
                                  lineHeight: 1.25,
                                }}
                              >
                                {row.displayName}
                              </div>
                              <div
                                style={{
                                  fontSize: '0.75rem',
                                  color: dotColor,
                                  fontWeight: 500,
                                  marginTop: '1px',
                                }}
                              >
                                {statusText}
                              </div>
                            </div>
                          </div>

                          {esConsejo ? (
                            <div
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                backgroundColor: '#faf7f4',
                                border: '1px solid #ece4dc',
                                borderRadius: '9px',
                                padding: '3px',
                              }}
                            >
                              {[
                                { val: 'presente', label: 'Presente', bg: '#15803d' },
                                { val: 'falta', label: 'Falta', bg: '#c2410c' },
                                { val: 'permiso', label: 'Justif.', bg: '#d97706' },
                              ].map((opt) => {
                                const active = est === opt.val;
                                return (
                                  <button
                                    key={opt.val}
                                    type="button"
                                    disabled={savingRowId === rowId}
                                    onClick={() => handleInlineEstadoChange(row, opt.val)}
                                    style={{
                                      padding: '5px 11px',
                                      borderRadius: '6px',
                                      border: 'none',
                                      fontSize: '0.76rem',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      backgroundColor: active ? opt.bg : 'transparent',
                                      color: active ? '#ffffff' : '#6b5e54',
                                      transition: 'all 0.12s ease',
                                    }}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <span
                              style={{
                                padding: '4px 10px',
                                borderRadius: '6px',
                                fontSize: '0.76rem',
                                fontWeight: 600,
                                backgroundColor: `${dotColor}18`,
                                color: dotColor,
                              }}
                            >
                              {statusText}
                            </span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Sección Invitados especiales */}
                <div
                  style={{
                    padding: '16px 20px',
                    backgroundColor: '#fcfaf8',
                    borderTop: '1px solid #ece4dc',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '7px',
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      color: '#1c140f',
                      marginBottom: '10px',
                    }}
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#0284c7"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <line x1="19" x2="19" y1="8" y2="14" />
                      <line x1="22" x2="16" y1="11" y2="11" />
                    </svg>
                    <span>
                      Invitados especiales ({meetingStats.guestsRows.length})
                    </span>
                  </div>

                  {meetingStats.guestsRows.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '8px',
                        marginBottom: '12px',
                      }}
                    >
                      {meetingStats.guestsRows.map((g, idx) => {
                        const gid = g._id || g.id;
                        return (
                          <span
                            key={gid || idx}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              backgroundColor: '#eff6ff',
                              border: '1px solid #bfdbfe',
                              color: '#1d4ed8',
                              borderRadius: '8px',
                              padding: '5px 11px',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                            }}
                          >
                            <span>{g.nombreInvitado}</span>
                            {esConsejo && gid && (
                              <button
                                type="button"
                                onClick={() => handleDeleteGuest(gid)}
                                title="Quitar invitado"
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  padding: 0,
                                  color: '#dc2626',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  fontSize: '0.82rem',
                                  lineHeight: 1,
                                }}
                              >
                                ×
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {esConsejo && (
                    <form
                      onSubmit={handleAddInlineGuest}
                      style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
                    >
                      <input
                        type="text"
                        value={inlineGuestName}
                        onChange={(e) => setInlineGuestName(e.target.value)}
                        placeholder="Añadir invitado especial a esta lista..."
                        style={{
                          flex: 1,
                          padding: '9px 13px',
                          borderRadius: '9px',
                          border: '1px solid #e4dbd2',
                          backgroundColor: '#ffffff',
                          color: '#1c140f',
                          fontSize: '0.84rem',
                          outline: 'none',
                        }}
                      />
                      <button
                        type="submit"
                        disabled={addingInlineGuest || !inlineGuestName.trim()}
                        style={{
                          padding: '9px 16px',
                          borderRadius: '9px',
                          border: '1px solid #e4dbd2',
                          backgroundColor: '#f4efe9',
                          color: '#2c1e16',
                          fontSize: '0.84rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          flexShrink: 0,
                        }}
                      >
                        {addingInlineGuest ? 'Añadiendo...' : 'Añadir'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Toma Rápida de Asistencia */}
      {showBulkAsistencia && (
        <div
          onClick={() => !savingBulk && setShowBulkAsistencia(false)}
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
              maxWidth: '780px',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 24px 48px rgba(0, 0, 0, 0.18)',
              border: '1px solid #ece4dc',
            }}
          >
            {/* Header Modal */}
            <div
              style={{
                padding: '20px 26px 16px',
                borderBottom: '1px solid #f0e8e0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '12px',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '1.22rem', fontWeight: 700, color: '#1c140f' }}>
                  Toma rápida de asistencia
                </h2>
                <p style={{ margin: '3px 0 0 0', fontSize: '0.82rem', color: '#78695e' }}>
                  {bulkStats.presentes} presentes · {bulkStats.faltas} faltas ·{' '}
                  {bulkStats.justificados} justificados · {bulkGuests.length} invitados
                </p>
              </div>
              <button
                type="button"
                onClick={() => !savingBulk && setShowBulkAsistencia(false)}
                style={closeSquareBtnStyle}
              >
                ×
              </button>
            </div>

            {/* Body Modal */}
            <div style={{ padding: '20px 26px', overflowY: 'auto', flex: 1 }}>
              {/* Fecha, Tipo, Tema */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                  gap: '12px',
                  marginBottom: '16px',
                }}
              >
                <div>
                  <label style={modalLabelStyle}>Fecha de reunión</label>
                  <input
                    type="date"
                    style={modalInputStyle}
                    value={bulkConfig.fecha}
                    onChange={(e) =>
                      setBulkConfig({ ...bulkConfig, fecha: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label style={modalLabelStyle}>Tipo de reunión</label>
                  <select
                    style={modalInputStyle}
                    value={bulkConfig.tipoReunion}
                    onChange={(e) =>
                      setBulkConfig({ ...bulkConfig, tipoReunion: e.target.value })
                    }
                  >
                    <option value="semanal">Semanal Regular</option>
                    <option value="formacion">Formación Franciscana</option>
                    <option value="apostolado">Misión / Apostolado</option>
                    <option value="consejo">Reunión de Consejo</option>
                    <option value="retiro">Retiro / Convivencia</option>
                    <option value="extraordinaria">Extraordinaria</option>
                  </select>
                </div>
                <div>
                  <label style={modalLabelStyle}>Tema del encuentro (opcional)</label>
                  <input
                    type="text"
                    style={modalInputStyle}
                    value={bulkConfig.tema}
                    onChange={(e) =>
                      setBulkConfig({ ...bulkConfig, tema: e.target.value })
                    }
                    placeholder="Ej. Espiritualidad de Asís"
                  />
                </div>
              </div>

              <div style={{ borderTop: '1px solid #f2ebe3', margin: '16px 0' }} />

              {/* Buscador + Botones masivos */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                  marginBottom: '14px',
                }}
              >
                <div style={{ position: 'relative', flex: '1 1 240px', display: 'flex', alignItems: 'center' }}>
                  <svg
                    width="14"
                    height="14"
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
                    value={bulkSearch}
                    onChange={(e) => setBulkSearch(e.target.value)}
                    placeholder="Filtrar hermano en la lista..."
                    style={{
                      ...modalInputStyle,
                      paddingLeft: '34px',
                      paddingTop: '8px',
                      paddingBottom: '8px',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() =>
                      setBulkList((prev) => prev.map((i) => ({ ...i, estado: 'presente' })))
                    }
                    style={{
                      padding: '8px 13px',
                      borderRadius: '9px',
                      border: '1px solid #bbf7d0',
                      backgroundColor: '#ecfdf5',
                      color: '#15803d',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Todos presentes
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBulkList((prev) => prev.map((i) => ({ ...i, estado: 'falta' })))
                    }
                    style={{
                      padding: '8px 13px',
                      borderRadius: '9px',
                      border: '1px solid #e4dbd2',
                      backgroundColor: '#f4efe9',
                      color: '#574a40',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Reiniciar a falta
                  </button>
                </div>
              </div>

              {/* Grid 2 columnas de hermanos */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                  gap: '10px',
                }}
              >
                {filteredBulkList.map((item) => {
                  const id = item._id || item.id;
                  return (
                    <div
                      key={id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        padding: '9px 12px',
                        borderRadius: '10px',
                        border: '1px solid #ece4dc',
                        backgroundColor: '#ffffff',
                      }}
                    >
                      <div
                        style={{
                          minWidth: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            color: '#1c140f',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.displayName}
                        </span>
                        {(item.estadoActual === 'intermitente' || !item.tieneCuenta) && (
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                            {item.estadoActual === 'intermitente' && (
                              <span
                                style={{
                                  fontSize: '0.65rem',
                                  fontWeight: 600,
                                  padding: '1px 6px',
                                  borderRadius: '999px',
                                  backgroundColor: '#fffbeb',
                                  color: '#b45309',
                                  border: '1px solid #fde68a',
                                }}
                              >
                                Intermitente
                              </span>
                            )}
                            {!item.tieneCuenta && (
                              <span
                                style={{
                                  fontSize: '0.65rem',
                                  fontWeight: 600,
                                  padding: '1px 6px',
                                  borderRadius: '999px',
                                  backgroundColor: '#f5f0ea',
                                  color: '#78695e',
                                  border: '1px solid #e6ddd3',
                                }}
                              >
                                Solo padrón
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div
                        style={{
                          display: 'inline-flex',
                          gap: '3px',
                          backgroundColor: '#faf7f4',
                          border: '1px solid #ece4dc',
                          borderRadius: '8px',
                          padding: '2px',
                          flexShrink: 0,
                        }}
                      >
                        {[
                          { val: 'presente', label: 'Pres.', bg: '#15803d' },
                          { val: 'falta', label: 'Falta', bg: '#c2410c' },
                          { val: 'permiso', label: 'Just.', bg: '#d97706' },
                        ].map((opt) => {
                          const active = item.estado === opt.val;
                          return (
                            <button
                              key={opt.val}
                              type="button"
                              onClick={() =>
                                setBulkList((prev) =>
                                  prev.map((p) =>
                                    (p._id || p.id) === id ? { ...p, estado: opt.val } : p
                                  )
                                )
                              }
                              style={{
                                padding: '4px 8px',
                                borderRadius: '6px',
                                border: 'none',
                                fontSize: '0.73rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                backgroundColor: active ? opt.bg : 'transparent',
                                color: active ? '#ffffff' : '#6b5e54',
                              }}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ borderTop: '1px solid #f2ebe3', margin: '18px 0' }} />

              {/* Invitados especiales */}
              <div>
                <label style={modalLabelStyle}>Invitados especiales</label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                  <input
                    type="text"
                    style={{ ...modalInputStyle, flex: 1 }}
                    value={bulkGuestName}
                    onChange={(e) => setBulkGuestName(e.target.value)}
                    placeholder="Nombre completo del invitado..."
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (bulkGuestName.trim()) {
                        setBulkGuests([...bulkGuests, bulkGuestName.trim()]);
                        setBulkGuestName('');
                      }
                    }}
                    style={{
                      padding: '9px 16px',
                      borderRadius: '10px',
                      border: '1px solid #e4dbd2',
                      backgroundColor: '#f4efe9',
                      color: '#2c1e16',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    Añadir invitado
                  </button>
                </div>

                {bulkGuests.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {bulkGuests.map((g, i) => (
                      <span
                        key={i}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          backgroundColor: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          color: '#1d4ed8',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                        }}
                      >
                        <span>{g}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setBulkGuests(bulkGuests.filter((_, idx) => idx !== i))
                          }
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            color: '#dc2626',
                            cursor: 'pointer',
                            fontWeight: 700,
                          }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer Modal */}
            <div
              style={{
                padding: '15px 26px',
                backgroundColor: '#fcfaf8',
                borderTop: '1px solid #f0e8e0',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
              }}
            >
              <button
                type="button"
                disabled={savingBulk}
                onClick={() => setShowBulkAsistencia(false)}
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
                type="button"
                disabled={savingBulk}
                onClick={handleSaveBulkAsistencia}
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
                {savingBulk ? 'Guardando...' : 'Guardar lista final'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Exportar Excel */}
      {isExportModalOpen && (
        <div
          onClick={() => setIsExportModalOpen(false)}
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
              maxWidth: '480px',
              overflow: 'hidden',
              boxShadow: '0 24px 48px rgba(0, 0, 0, 0.18)',
              border: '1px solid #ece4dc',
            }}
          >
            <div
              style={{
                padding: '20px 24px 14px',
                borderBottom: '1px solid #f0e8e0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 700, color: '#1c140f' }}>
                Exportar reporte en Excel
              </h2>
              <button
                type="button"
                onClick={() => setIsExportModalOpen(false)}
                style={closeSquareBtnStyle}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleExportAsistencia}>
              <div style={{ padding: '20px 24px' }}>
                <p style={{ color: '#6b5e54', margin: '0 0 16px 0', fontSize: '0.86rem' }}>
                  Selecciona un rango de fechas o déjalo vacío para descargar todo el historial
                  completo de {headerFratTitle}.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={modalLabelStyle}>Desde</label>
                    <input
                      type="date"
                      style={modalInputStyle}
                      value={exportDates.start}
                      onChange={(e) =>
                        setExportDates({ ...exportDates, start: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label style={modalLabelStyle}>Hasta</label>
                    <input
                      type="date"
                      style={modalInputStyle}
                      value={exportDates.end}
                      onChange={(e) =>
                        setExportDates({ ...exportDates, end: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
              <div
                style={{
                  padding: '14px 24px',
                  backgroundColor: '#fcfaf8',
                  borderTop: '1px solid #f0e8e0',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsExportModalOpen(false)}
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#2c1e16',
                    border: '1px solid #e4dbd2',
                    borderRadius: '9px',
                    padding: '9px 16px',
                    fontSize: '0.85rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    backgroundColor: '#15803d',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '9px',
                    padding: '9px 18px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Generar y descargar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Código QR Personal */}
      {showQRModal && (
        <div
          onClick={() => setShowQRModal(false)}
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
              maxWidth: '370px',
              padding: '24px',
              textAlign: 'center',
              boxShadow: '0 24px 48px rgba(0, 0, 0, 0.18)',
              border: '1px solid #ece4dc',
            }}
          >
            <h3 style={{ margin: '0 0 6px 0', fontSize: '1.15rem', color: '#1c140f' }}>
              Mi Código QR Fraterno
            </h3>
            <p style={{ margin: '0 0 16px 0', fontSize: '0.83rem', color: '#6b5e54' }}>
              Presenta este código al llegar a los encuentros para registrar tu asistencia.
            </p>
            {user?.codigoQR ? (
              <div
                style={{
                  display: 'inline-block',
                  padding: '12px',
                  borderRadius: '14px',
                  border: '1px solid #ece4dc',
                  backgroundColor: '#ffffff',
                }}
              >
                <img
                  src={user.codigoQR}
                  alt="Código QR de asistencia"
                  style={{ width: '190px', height: '190px', display: 'block' }}
                />
              </div>
            ) : (
              <div
                style={{
                  padding: '2rem 1rem',
                  backgroundColor: '#faf7f4',
                  borderRadius: '12px',
                  color: '#6b5e54',
                  fontSize: '0.85rem',
                }}
              >
                Tu código QR estará disponible desde tu perfil o carnet digital.
              </div>
            )}
            <div style={{ marginTop: '14px', fontWeight: 700, color: '#1c140f' }}>
              {user?.nombre} {user?.apellido}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#8a7a6e', marginTop: '2px' }}>
              {headerFratTitle}
            </div>
            <button
              type="button"
              onClick={() => setShowQRModal(false)}
              style={{
                marginTop: '18px',
                width: '100%',
                backgroundColor: '#c2410c',
                color: '#ffffff',
                border: 'none',
                borderRadius: '9px',
                padding: '10px',
                fontSize: '0.86rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const statBoxStyle = {
  border: '1px solid #ece4dc',
  borderRadius: '10px',
  padding: '12px 16px',
  backgroundColor: '#ffffff',
};

const statLabelStyle = {
  fontSize: '0.78rem',
  color: '#78695e',
  fontWeight: 500,
};

const statValStyle = {
  fontSize: '1.45rem',
  fontWeight: 700,
  marginTop: '4px',
  fontVariantNumeric: 'tabular-nums',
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
  padding: '9px 12px',
  borderRadius: '10px',
  border: '1px solid #e4dbd2',
  backgroundColor: '#ffffff',
  color: '#1c140f',
  fontSize: '0.85rem',
  outline: 'none',
  boxSizing: 'border-box',
};

const closeSquareBtnStyle = {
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
};

export default AsistenciaView;
