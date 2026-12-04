import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Swal from 'sweetalert2';
import {
  Globe,
  History,
  Mail,
  MailCheck,
  Megaphone,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import NacionalCheckbox from '../NacionalCheckbox';
import './ComunicacionView.css';

const FILTRO_LABELS = {
  todos: 'Todos los Hermanos Activos',
  individual: 'Un solo hermano específico',
  manual: 'Correo manual (Externo)',
  admin: 'Solo Administradores',
  consejo: 'Solo Miembros del Consejo',
  miembro: 'Solo Miembros Base',
  aspirante: 'Aspirantes',
  iniciado: 'Iniciados',
  en_formacion: 'En Formación (Aceptados)',
  promesado: 'Promesados (Comprometidos)',
};

function formatHistoryTime(raw) {
  if (!raw) return '—';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return '—';

  const now = new Date();
  const todayStr = now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const timeStr = d.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  if (d.toDateString() === todayStr) return `Hoy · ${timeStr}`;
  if (d.toDateString() === yesterday.toDateString()) return `Ayer · ${timeStr}`;

  const datePart = d
    .toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })
    .replace(/\./g, '');
  return `${datePart} · ${timeStr}`;
}

function normalizeEtapa(raw) {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const ComunicacionView = ({ ActivityIndicator }) => {
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

  const esSuperAdmin = ['superadmin', 'admin_nacional'].includes(storedUser?.rol);
  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const [hermanos, setHermanos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [loadingPage, setLoadingPage] = useState(true);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [walletSending, setWalletSending] = useState(false);
  const [previewEnvio, setPreviewEnvio] = useState(null);

  const manualInputRef = useRef(null);

  const [formData, setFormData] = useState({
    filtro: 'todos',
    asunto: '',
    mensaje: '',
    correoManual: '',
    usuarioId: '',
    esNacional: false,
  });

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
    setLoadingPage(true);
    try {
      const [herRes, histRes] = await Promise.all([
        api.get('/hermanos?todos=true'),
        api.get('/hermanos/comunicacion/historial').catch(() => ({ data: { historial: [] } })),
      ]);
      setHermanos(herRes.data?.hermanos || []);
      setHistorial(histRes.data?.historial || []);
    } catch (err) {
      console.error('Error cargando datos de comunicación:', err);
    } finally {
      setLoadingPage(false);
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

  const hermanosConCorreo = useMemo(
    () => hermanos.filter((h) => h && h.activo !== false && h.email && String(h.email).trim() !== ''),
    [hermanos]
  );

  const alcanceInfo = useMemo(() => {
    const f = formData.filtro;
    const label = FILTRO_LABELS[f] || 'Destinatarios';

    if (f === 'manual') {
      const valid = /\S+@\S+\.\S+/.test(formData.correoManual.trim());
      return { label, count: valid ? 1 : 0 };
    }
    if (f === 'individual') {
      return { label, count: formData.usuarioId ? 1 : 0 };
    }
    if (f === 'todos') {
      return { label, count: hermanosConCorreo.length };
    }
    if (['admin', 'consejo', 'miembro'].includes(f)) {
      return {
        label,
        count: hermanosConCorreo.filter((h) => h.rol === f).length,
      };
    }

    const stageMatches = (h) => {
      const et = normalizeEtapa(h.etapaFormacion || h.etapa_formacion);
      if (f === 'aspirante') return et === 'aspirante';
      if (f === 'iniciado') return ['iniciado', 'iniciacion'].includes(et);
      if (f === 'en_formacion') return ['en_formacion', 'aceptado', 'aceptacion'].includes(et);
      if (f === 'promesado') return ['promesado', 'comprometido', 'compromiso'].includes(et);
      return false;
    };

    return {
      label,
      count: hermanosConCorreo.filter(stageMatches).length,
    };
  }, [formData.filtro, formData.correoManual, formData.usuarioId, hermanosConCorreo]);

  const handleSelectManualShortcut = () => {
    setFormData((prev) => ({ ...prev, filtro: 'manual' }));
    setTimeout(() => manualInputRef.current?.focus(), 60);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.filtro === 'manual' && !formData.correoManual.trim()) {
      Swal.fire({ icon: 'warning', title: 'Falta el correo', text: 'Escribe el correo de destino.', confirmButtonColor: '#c2410c' });
      return;
    }
    if (formData.filtro === 'individual' && !formData.usuarioId) {
      Swal.fire({ icon: 'warning', title: 'Selecciona un hermano', text: 'Elige a quién enviar el correo.', confirmButtonColor: '#c2410c' });
      return;
    }
    if (!formData.asunto.trim() || !formData.mensaje.trim()) {
      Swal.fire({ icon: 'warning', title: 'Campos requeridos', text: 'Completa el asunto y el mensaje.', confirmButtonColor: '#c2410c' });
      return;
    }

    const confirmRes = await Swal.fire({
      title: '¿Enviar comunicado por correo?',
      text: `Se enviará "${formData.asunto.trim()}" a ${alcanceInfo.count || 1} destinatario(s).`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#c2410c',
      cancelButtonColor: '#6b5e54',
      confirmButtonText: 'Sí, enviar correo',
      cancelButtonText: 'Cancelar',
    });

    if (!confirmRes.isConfirmed) return;

    setSendingEmail(true);
    try {
      const resumenAudiencia =
        formData.filtro === 'manual'
          ? formData.correoManual.trim()
          : formData.filtro === 'individual'
            ? (() => {
                const h = hermanosConCorreo.find((x) => (x._id || x.id) === formData.usuarioId);
                return h ? `${h.nombre} ${h.apellido || ''}`.trim() : '1 hermano';
              })()
            : `${alcanceInfo.count} · ${alcanceInfo.label}`;

      const response = await api.post('/hermanos/comunicacion/masivo', {
        ...formData,
        resumenAudiencia,
      });

      if (response.data?.success) {
        setFormData((prev) => ({
          ...prev,
          asunto: '',
          mensaje: '',
          correoManual: '',
          usuarioId: '',
        }));
        await fetchData();
        Swal.fire({
          icon: 'success',
          title: 'Correo enviado',
          text: response.data.message,
          timer: 2000,
          showConfirmButton: false,
        });
      }
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.response?.data?.message || err.message;
      Swal.fire({
        icon: 'error',
        title: 'Error al enviar correo',
        text: errorMsg,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleWalletPush = async () => {
    if (!formData.asunto.trim() || !formData.mensaje.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos requeridos',
        text: 'Completa el asunto (título del aviso) y el mensaje para Google Wallet.',
        confirmButtonColor: '#c2410c',
      });
      return;
    }

    const confirmRes = await Swal.fire({
      title: '¿Enviar aviso a Google Wallet?',
      text: 'Se enviará como notificación push directa al carnet digital de los hermanos (máx. 3 por día).',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#1c140f',
      cancelButtonColor: '#6b5e54',
      confirmButtonText: 'Enviar aviso a Wallet',
      cancelButtonText: 'Cancelar',
    });

    if (!confirmRes.isConfirmed) return;

    setWalletSending(true);
    try {
      const response = await api.post('/auth/wallet-notify', {
        titulo: formData.asunto.trim(),
        mensaje: formData.mensaje.trim(),
        esNacional: Boolean(formData.esNacional),
      });
      if (response.data?.success) {
        await fetchData();
        Swal.fire({
          icon: 'success',
          title: 'Aviso enviado a Wallet',
          text: response.data.message,
          timer: 2200,
          showConfirmButton: false,
        });
      }
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al enviar a Google Wallet',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setWalletSending(false);
    }
  };

  const canSend = Boolean(formData.asunto.trim() && formData.mensaje.trim());

  if (loadingPage) {
    return ActivityIndicator ? (
      <ActivityIndicator />
    ) : (
      <div style={{ padding: '48px', textAlign: 'center', color: '#6b5e54' }}>
        Cargando contactos y comunicados...
      </div>
    );
  }

  return (
    <div className="comunicacion-page">
      {/* ── CABECERA ── */}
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
          Centro de Comunicación · {headerFratTitle}
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#6b5e54' }}>
          Envía correos electrónicos oficiales a la fraternidad, por etapa o a contactos externos, y emite avisos a tarjetas digitales.
        </p>
      </div>

      {/* ── CONTENIDO 2 COLUMNAS ── */}
      <div className="comunicacion-grid">
        {/* COLUMNA IZQUIERDA: REDACTAR COMUNICADO + SUGERENCIA */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e8dfd6',
              borderRadius: '16px',
              padding: '22px 24px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '18px' }}>
              <Megaphone size={20} color="#c2410c" style={{ marginTop: '2px', flexShrink: 0 }} />
              <div>
                <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#1c140f' }}>
                  Redactar comunicado
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.79rem', color: '#6b5e54' }}>
                  Selecciona el grupo destinatario y el canal de envío.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={labelStyle}>Tipo de envío</label>
                <select
                  value={formData.filtro}
                  onChange={(e) => setFormData((prev) => ({ ...prev, filtro: e.target.value }))}
                  style={inputStyle}
                >
                  <optgroup label="General">
                    <option value="todos">Todos los Hermanos Activos</option>
                  </optgroup>
                  <optgroup label="Personalizado">
                    <option value="individual">Un solo hermano específico</option>
                    <option value="manual">Escribir correo manualmente (Externo)</option>
                  </optgroup>
                  <optgroup label="Por Rol">
                    <option value="admin">Solo Administradores</option>
                    <option value="consejo">Solo Miembros del Consejo</option>
                    <option value="miembro">Solo Miembros Base</option>
                  </optgroup>
                  <optgroup label="Por Etapa de Formación">
                    <option value="aspirante">Aspirantes</option>
                    <option value="iniciado">Iniciados</option>
                    <option value="en_formacion">En Formación (Aceptados)</option>
                    <option value="promesado">Promesados (Comprometidos)</option>
                  </optgroup>
                </select>
              </div>

              {formData.filtro === 'individual' && (
                <div>
                  <label style={labelStyle}>Seleccionar hermano *</label>
                  <select
                    value={formData.usuarioId}
                    onChange={(e) => setFormData((prev) => ({ ...prev, usuarioId: e.target.value }))}
                    style={inputStyle}
                    required
                  >
                    <option value="">-- Elige un hermano --</option>
                    {hermanosConCorreo.map((h) => (
                      <option key={h._id || h.id} value={h._id || h.id}>
                        {h.nombre} {h.apellido} ({h.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {formData.filtro === 'manual' && (
                <div>
                  <label style={labelStyle}>Correo electrónico externo *</label>
                  <input
                    ref={manualInputRef}
                    type="email"
                    required
                    value={formData.correoManual}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, correoManual: e.target.value }))
                    }
                    placeholder="invitado@ejemplo.com"
                    style={inputStyle}
                  />
                </div>
              )}

              {/* Banda Alcance Actual */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '9px 14px',
                  borderRadius: '10px',
                  border: '1px solid #ece3da',
                  backgroundColor: '#faf7f4',
                  fontSize: '0.8rem',
                }}
              >
                <span style={{ color: '#5a4d43' }}>
                  Alcance actual:{' '}
                  <strong style={{ color: '#1c140f' }}>{alcanceInfo.label}</strong>
                </span>
                <span
                  style={{
                    fontWeight: 700,
                    color: alcanceInfo.count > 0 ? '#15803d' : '#c2410c',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {alcanceInfo.count} {alcanceInfo.count === 1 ? 'destinatario' : 'destinatarios'}
                </span>
              </div>

              <div>
                <label style={labelStyle}>Asunto del correo *</label>
                <input
                  type="text"
                  required
                  value={formData.asunto}
                  onChange={(e) => setFormData((prev) => ({ ...prev, asunto: e.target.value }))}
                  placeholder="Ej: Invitación a Reunión Extraordinaria"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Mensaje *</label>
                <textarea
                  rows={5}
                  required
                  value={formData.mensaje}
                  onChange={(e) => setFormData((prev) => ({ ...prev, mensaje: e.target.value }))}
                  placeholder="Escribe aquí el contenido del mensaje..."
                  style={{ ...inputStyle, minHeight: '140px', resize: 'vertical' }}
                />
              </div>

              <NacionalCheckbox
                checked={Boolean(formData.esNacional)}
                onChange={(checked) => setFormData((prev) => ({ ...prev, esNacional: checked }))}
                title="🌎 Enviar comunicado a nivel Nacional (Todo el Perú)"
                description="Si marcas esta opción, el correo y aviso llegará a las fraternidades de todo el país."
              />

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                  paddingTop: '4px',
                }}
              >
                <button
                  type="button"
                  onClick={handleWalletPush}
                  disabled={sendingEmail || walletSending}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '10px 16px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: canSend ? '#2c1e16' : '#8e8682',
                    color: '#ffffff',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: walletSending ? 'wait' : 'pointer',
                    opacity: walletSending ? 0.75 : 1,
                    transition: 'background-color 0.15s ease',
                  }}
                >
                  <Smartphone size={15} />
                  <span>{walletSending ? 'Enviando...' : 'Enviar aviso a Google Wallet'}</span>
                </button>

                <button
                  type="submit"
                  disabled={sendingEmail || walletSending}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '10px 18px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: canSend ? '#c2410c' : '#e6a68d',
                    color: '#ffffff',
                    fontSize: '0.83rem',
                    fontWeight: 600,
                    cursor: sendingEmail ? 'wait' : 'pointer',
                    opacity: sendingEmail ? 0.75 : 1,
                    transition: 'background-color 0.15s ease',
                  }}
                >
                  <Send size={14} />
                  <span>{sendingEmail ? 'Enviando...' : 'Enviar correo'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Tarjeta verde de sugerencia */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              padding: '13px 16px',
              borderRadius: '12px',
              backgroundColor: '#f1faf4',
              border: '1px solid #cce9d6',
              color: '#1b4332',
              fontSize: '0.79rem',
              lineHeight: 1.5,
            }}
          >
            <MailCheck size={16} color="#15803d" style={{ marginTop: '2px', flexShrink: 0 }} />
            <div>
              <strong style={{ color: '#15803d' }}>Sugerencia:</strong> Puedes usar esta herramienta para enviar invitaciones personalizadas a personas que aún no descargan la app usando la opción{' '}
              <button
                type="button"
                onClick={handleSelectManualShortcut}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: '#c2410c',
                  fontWeight: 700,
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  fontSize: 'inherit',
                }}
              >
                Escribir correo manualmente
              </button>
              .
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: HISTORIAL DE ENVÍOS */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '16px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <History size={17} color="#c2410c" />
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1c140f' }}>
                Historial de envíos
              </h3>
            </div>
            <span style={{ fontSize: '0.79rem', fontWeight: 700, color: '#78716c' }}>
              {historial.length}
            </span>
          </div>

          {historial.length === 0 ? (
            <div
              style={{
                padding: '32px 16px',
                textAlign: 'center',
                backgroundColor: '#fcfaf8',
                borderRadius: '12px',
                border: '1px dashed #e4dbd2',
                fontSize: '0.82rem',
                color: '#78716c',
              }}
            >
              Aún no se han registrado envíos desde esta fraternidad. Cuando envíes un correo o aviso Wallet aparecerá aquí.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '620px', overflowY: 'auto' }}>
              {historial.map((item) => {
                const isWallet = item.canal === 'wallet';
                const isNacional = Boolean(item.es_nacional ?? item.esNacional);

                return (
                  <div
                    key={item.id}
                    className="comunicacion-history-card"
                    onClick={() => setPreviewEnvio(item)}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '5px',
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          color: isWallet ? '#2c1e16' : '#c2410c',
                        }}
                      >
                        {isWallet ? <Smartphone size={13} /> : <Mail size={13} />}
                        <span>{isWallet ? 'Google Wallet' : 'Correo Oficial'}</span>
                      </span>

                      <span
                        style={{
                          fontSize: '0.72rem',
                          color: '#78716c',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {formatHistoryTime(item.created_at)}
                      </span>
                    </div>

                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        color: '#1c140f',
                        marginBottom: '4px',
                        lineHeight: 1.35,
                      }}
                    >
                      {item.asunto}
                    </div>

                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.77rem',
                        color: '#6b5e54',
                        lineHeight: 1.45,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {item.mensaje}
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        marginTop: '8px',
                        fontSize: '0.73rem',
                        color: '#78716c',
                      }}
                    >
                      <span>{item.destinatarios_resumen || `${item.destinatarios_count || 0} destinatarios`}</span>
                      {isNacional && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            color: '#0369a1',
                            fontWeight: 700,
                          }}
                        >
                          <Globe size={12} />
                          <span>Nacional</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── MODAL LECTURA DE COMUNICADO ENVIADO ── */}
      {previewEnvio && (
        <div
          onClick={() => setPreviewEnvio(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1250,
            backgroundColor: 'rgba(28, 20, 15, 0.48)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '520px',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e8dfd6',
              boxShadow: '0 24px 55px rgba(28, 20, 15, 0.25)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 20px',
                borderBottom: '1px solid #f0e8e0',
              }}
            >
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: previewEnvio.canal === 'wallet' ? '#2c1e16' : '#c2410c',
                }}
              >
                {previewEnvio.canal === 'wallet' ? 'Aviso Google Wallet' : 'Correo Oficial'} ·{' '}
                {formatHistoryTime(previewEnvio.created_at)}
              </span>
              <button
                type="button"
                onClick={() => setPreviewEnvio(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b5e54' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '20px 22px' }}>
              <h3 style={{ margin: '0 0 8px', fontSize: '1.1rem', fontWeight: 800, color: '#1c140f' }}>
                {previewEnvio.asunto}
              </h3>
              <div style={{ fontSize: '0.78rem', color: '#78716c', marginBottom: '14px' }}>
                Para: <strong style={{ color: '#4a3d33' }}>{previewEnvio.destinatarios_resumen}</strong>
                {previewEnvio.autor_nombre ? ` · Enviado por ${previewEnvio.autor_nombre}` : ''}
              </div>
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: '12px',
                  backgroundColor: '#faf7f4',
                  border: '1px solid #ece3da',
                  fontSize: '0.86rem',
                  lineHeight: 1.6,
                  color: '#2c1e16',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {previewEnvio.mensaje}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                padding: '12px 20px',
                borderTop: '1px solid #f0e8e0',
                backgroundColor: '#fcfaf8',
              }}
            >
              <button
                type="button"
                onClick={() => setPreviewEnvio(null)}
                style={{
                  padding: '8px 18px',
                  borderRadius: '9px',
                  border: 'none',
                  backgroundColor: '#c2410c',
                  color: '#ffffff',
                  fontSize: '0.83rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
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

export default ComunicacionView;
