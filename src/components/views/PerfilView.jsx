import React, { useState, useEffect, useCallback } from 'react';
import Swal from 'sweetalert2';
import {
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  HeartPulse,
  Mail,
  Pencil,
  Phone,
  QrCode,
  Shield,
  Smartphone,
  X,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import api, { getImageUrl } from '../../config/api';

function getInitials(user) {
  const n = String(user?.nombre || '').trim();
  const a = String(user?.apellido || '').trim();
  if (n && a) return `${n[0]}${a[0]}`.toUpperCase();
  const parts = n.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return 'JF';
}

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

const PerfilView = ({ ActivityIndicator, SafeImage }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const [profileData, setProfileData] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [walletData, setWalletData] = useState(null);

  const formatSafeDate = (dateStr, fmt = 'd MMMM yyyy') => {
    if (!dateStr) return 'Sin registrar';
    try {
      const ymd = toDateInput(dateStr);
      const parsed = ymd
        ? new Date(`${ymd}T12:00:00`)
        : typeof dateStr === 'string' && dateStr.includes('T')
          ? parseISO(dateStr)
          : new Date(dateStr);
      if (isNaN(parsed.getTime())) return 'Fecha inválida';
      return format(parsed, fmt, { locale: es });
    } catch {
      return 'Fecha inválida';
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/auth/perfil');
      setData(response.data?.usuario || response.data);
    } catch (error) {
      console.error('Error fetching perfil:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const startEditing = () => {
    const u = data || {};
    setProfileData({
      nombre: u.nombre || '',
      apellido: u.apellido || '',
      email: u.email || '',
      telefono: u.telefono || '',
      nombreContactoEmergencia: u.nombreContactoEmergencia || '',
      contactoEmergencia: u.contactoEmergencia || '',
      fechaNacimiento: toDateInput(u.fechaNacimiento),
      password: '',
      nuevaFotoFile: null,
    });
    setAvatarPreview('');
    setShowPassword(false);
    setIsProfileEditing(true);
  };

  const handleUpdatePerfil = async (e) => {
    e.preventDefault();
    if (profileData.password && profileData.password.trim().length > 0 && profileData.password.trim().length < 6) {
      Swal.fire({
        icon: 'warning',
        title: 'Contraseña muy corta',
        text: 'Si deseas cambiar tu contraseña, debe tener al menos 6 caracteres.',
        confirmButtonColor: '#c2410c',
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nombre: profileData.nombre,
        apellido: profileData.apellido,
        email: profileData.email,
        telefono: profileData.telefono,
        nombreContactoEmergencia: profileData.nombreContactoEmergencia,
        contactoEmergencia: profileData.contactoEmergencia,
        fechaNacimiento: profileData.fechaNacimiento ? toDatePayload(profileData.fechaNacimiento) : null,
      };
      if (profileData.password && profileData.password.trim().length >= 6) {
        payload.password = profileData.password.trim();
      }

      await api.put('/auth/perfil', payload);
      if (profileData.nuevaFotoFile) {
        const formData = new FormData();
        formData.append('foto', profileData.nuevaFotoFile);
        await api.post('/auth/foto', formData);
      }

      setIsProfileEditing(false);
      setAvatarPreview('');
      await fetchData();
      Swal.fire({
        icon: 'success',
        title: 'Perfil actualizado',
        text: 'Tus datos han sido guardados.',
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al actualizar perfil',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const user = data || {};

  const handleAddToWallet = async () => {
    setWalletLoading(true);
    try {
      const response = await api.get('/auth/wallet-pass');
      setWalletData(response.data);
      if (response.data.isConfigured && response.data.saveUrl) {
        window.open(response.data.saveUrl, '_blank');
      } else {
        setWalletModalOpen(true);
      }
    } catch (err) {
      console.error('Error al generar pase de Google Wallet:', err);
      setWalletData({
        isConfigured: false,
        passPreview: {
          titulo: 'JUVENTUD FRANCISCANA DEL PERÚ',
          nombre: `${user.nombre || ''} ${user.apellido || ''}`.trim(),
          fraternidad: user.fraternidadNombre || 'JUFRA Pomalca',
          cargo: user.cargo || 'Hermano(a)',
          etapa: user.etapaFormacion || 'JUFRA',
          sede: 'Parroquia María del Perpetuo Socorro',
        },
      });
      setWalletModalOpen(true);
    } finally {
      setWalletLoading(false);
    }
  };

  const handleDownloadQR = () => {
    if (!user.codigoQR) return;
    const link = document.createElement('a');
    link.href = user.codigoQR;
    link.download = `QR_${(user.nombre || 'JUFRA').replace(/\s+/g, '_')}.png`;
    link.click();
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: '#6b5e54' }}>
        {ActivityIndicator ? <ActivityIndicator /> : null}
        <p style={{ marginTop: '0.75rem' }}>Cargando tu perfil...</p>
      </div>
    );
  }

  const cargoText =
    user.cargo && user.cargo !== 'ninguno'
      ? user.cargo.toUpperCase()
      : 'HERMANO DE FRATERNIDAD';
  const etapaText = (user.etapaFormacion || 'JUFRA').toUpperCase();
  const displayAvatar = avatarPreview || (user.foto ? getImageUrl(user.foto) : '');

  return (
    <div style={{ width: '100%', maxWidth: '940px', margin: '0 auto' }}>
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e8dfd6',
          borderRadius: '18px',
          overflow: 'hidden',
          boxShadow: '0 4px 20px rgba(44, 30, 22, 0.04)',
        }}
      >
        {/* ── BANNER SUPERIOR BRONCE ── */}
        <div
          style={{
            height: '124px',
            background: 'linear-gradient(115deg, #7c3818 0%, #9b522a 55%, #b97748 100%)',
            position: 'relative',
          }}
        >
          <div
            style={{
              position: 'absolute',
              bottom: '-46px',
              left: '34px',
              width: '96px',
              height: '96px',
              borderRadius: '999px',
              border: '4px solid #ffffff',
              backgroundColor: '#1c140f',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              boxShadow: '0 6px 18px rgba(28, 20, 15, 0.22)',
              fontSize: '1.6rem',
              fontWeight: 800,
              letterSpacing: '0.03em',
            }}
          >
            {displayAvatar ? (
              SafeImage ? (
                <SafeImage
                  src={displayAvatar}
                  alt={user.nombre}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <img
                  src={displayAvatar}
                  alt={user.nombre}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              )
            ) : (
              <span>{getInitials(user)}</span>
            )}
          </div>
        </div>

        {/* ── CUERPO DEL PERFIL ── */}
        <div style={{ padding: '58px 34px 34px' }}>
          {/* Cabecera Identidad */}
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
                  fontSize: '1.52rem',
                  fontWeight: 800,
                  color: '#1c140f',
                  letterSpacing: '-0.02em',
                }}
              >
                {user.nombre} {user.apellido}
              </h1>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  marginTop: '6px',
                  flexWrap: 'wrap',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#9a3412',
                    letterSpacing: '0.04em',
                  }}
                >
                  <Shield size={13} color="#c2410c" />
                  <span>{cargoText}</span>
                </span>

                <span
                  style={{
                    padding: '2px 9px',
                    borderRadius: '7px',
                    backgroundColor: '#f5f1ec',
                    border: '1px solid #e4dbd2',
                    color: '#4a3d33',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                  }}
                >
                  {etapaText}
                </span>
              </div>
            </div>

            {isProfileEditing ? (
              <button
                type="button"
                onClick={() => {
                  setIsProfileEditing(false);
                  setAvatarPreview('');
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '9px',
                  border: '1.5px solid #1c140f',
                  backgroundColor: '#ffffff',
                  color: '#1c140f',
                  fontSize: '0.81rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <X size={14} />
                <span>Cancelar Edición</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startEditing}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '9px',
                  border: '1px solid #e4dbd2',
                  backgroundColor: '#ffffff',
                  color: '#2c1e16',
                  fontSize: '0.81rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Pencil size={14} />
                <span>Editar mi Información</span>
              </button>
            )}
          </div>

          {/* ── CONTENIDO: EDICIÓN O LECTURA ── */}
          {isProfileEditing ? (
            <form
              onSubmit={handleUpdatePerfil}
              style={{
                marginTop: '22px',
                paddingTop: '22px',
                borderTop: '1px solid #f0e8e0',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                  gap: '14px',
                }}
              >
                <div>
                  <label style={labelStyle}>Nombre(s)</label>
                  <input
                    type="text"
                    required
                    style={inputStyle}
                    value={profileData.nombre || ''}
                    onChange={(e) => setProfileData((p) => ({ ...p, nombre: e.target.value }))}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Apellido(s)</label>
                  <input
                    type="text"
                    required
                    style={inputStyle}
                    value={profileData.apellido || ''}
                    onChange={(e) => setProfileData((p) => ({ ...p, apellido: e.target.value }))}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Correo Electrónico</label>
                  <input
                    type="email"
                    style={inputStyle}
                    placeholder="ej: nombre@gmail.com"
                    value={profileData.email || ''}
                    onChange={(e) => setProfileData((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Teléfono de Contacto</label>
                  <input
                    type="text"
                    style={inputStyle}
                    value={profileData.telefono || ''}
                    onChange={(e) => setProfileData((p) => ({ ...p, telefono: e.target.value }))}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Contacto Emergencia (Nombre)</label>
                  <input
                    type="text"
                    style={inputStyle}
                    placeholder="Ej: Papá / Mamá"
                    value={profileData.nombreContactoEmergencia || ''}
                    onChange={(e) =>
                      setProfileData((p) => ({ ...p, nombreContactoEmergencia: e.target.value }))
                    }
                  />
                </div>

                <div>
                  <label style={labelStyle}>Número de Emergencia</label>
                  <input
                    type="text"
                    style={inputStyle}
                    placeholder="999888777"
                    value={profileData.contactoEmergencia || ''}
                    onChange={(e) =>
                      setProfileData((p) => ({ ...p, contactoEmergencia: e.target.value }))
                    }
                  />
                </div>

                <div>
                  <label style={labelStyle}>Fecha de Nacimiento</label>
                  <input
                    type="date"
                    style={inputStyle}
                    value={profileData.fechaNacimiento || ''}
                    onChange={(e) =>
                      setProfileData((p) => ({ ...p, fechaNacimiento: e.target.value }))
                    }
                  />
                </div>

                <div>
                  <label style={labelStyle}>Cambiar Foto de Perfil</label>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '6px 12px',
                      borderRadius: '10px',
                      border: '1px solid #e4dbd2',
                      backgroundColor: '#ffffff',
                      minHeight: '41px',
                      boxSizing: 'border-box',
                    }}
                  >
                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '5px 11px',
                        borderRadius: '7px',
                        border: '1px solid #e4dbd2',
                        backgroundColor: '#f8f4ef',
                        color: '#2c1e16',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <Camera size={13} color="#c2410c" />
                      <span>Seleccionar foto</span>
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setProfileData((p) => ({ ...p, nuevaFotoFile: file }));
                          if (file) setAvatarPreview(URL.createObjectURL(file));
                        }}
                      />
                    </label>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        color: '#6b5e54',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {profileData.nuevaFotoFile?.name || 'Sin archivos seleccionados'}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Nueva Contraseña (Dejar vacío si no deseas cambiarla)</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Ingresa una nueva contraseña solo si deseas actualizarla"
                    value={profileData.password || ''}
                    onChange={(e) => setProfileData((p) => ({ ...p, password: e.target.value }))}
                    style={{ ...inputStyle, paddingRight: '42px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#6b5e54',
                      cursor: 'pointer',
                      padding: '4px',
                      display: 'inline-flex',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '10px 20px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#c2410c',
                    color: '#ffffff',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  <CheckCircle2 size={15} />
                  <span>{saving ? 'Guardando...' : 'Guardar mis Cambios'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '22px',
                marginTop: '24px',
                alignItems: 'start',
              }}
            >
              {/* Columna Izquierda: 4 tarjetas de información */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[
                  {
                    icon: <Mail size={16} color="#c2410c" />,
                    bg: '#fff3ed',
                    label: 'Email Institucional',
                    value: user.email || 'No registrado',
                  },
                  {
                    icon: <Phone size={16} color="#0284c7" />,
                    bg: '#eff8ff',
                    label: 'Teléfono / WhatsApp',
                    value: user.telefono || 'Sin registrar',
                  },
                  {
                    icon: <HeartPulse size={16} color="#c2410c" />,
                    bg: '#fff1f2',
                    label: `Emergencia (${user.nombreContactoEmergencia || 'Contacto'})`,
                    value: user.contactoEmergencia || 'Sin registrar',
                  },
                  {
                    icon: <Calendar size={16} color="#d97706" />,
                    bg: '#fffbeb',
                    label: 'Cumpleaños',
                    value: formatSafeDate(user.fechaNacimiento, 'd MMMM yyyy'),
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      padding: '13px 16px',
                      borderRadius: '12px',
                      border: '1px solid #ece3da',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '9px',
                        backgroundColor: row.bg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {row.icon}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.74rem', color: '#78716c', marginBottom: '2px' }}>
                        {row.label}
                      </div>
                      <div
                        style={{
                          fontSize: '0.89rem',
                          fontWeight: 700,
                          color: '#1c140f',
                          wordBreak: 'break-word',
                        }}
                      >
                        {row.value}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Columna Derecha: Credencial Digital QR */}
              <div
                style={{
                  border: '1.5px dashed #e2d7cb',
                  borderRadius: '16px',
                  backgroundColor: '#fcfaf8',
                  padding: '22px 20px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontSize: '0.94rem',
                    fontWeight: 700,
                    color: '#7c3215',
                    marginBottom: '14px',
                  }}
                >
                  <QrCode size={16} color="#c2410c" />
                  <span>Mi Credencial Digital</span>
                </div>

                <div
                  style={{
                    padding: '12px',
                    borderRadius: '14px',
                    backgroundColor: '#ffffff',
                    boxShadow: '0 4px 14px rgba(28, 20, 15, 0.06)',
                    marginBottom: '12px',
                  }}
                >
                  {user.codigoQR ? (
                    <img
                      src={getImageUrl(user.codigoQR)}
                      alt="QR Identidad"
                      style={{ width: '155px', height: '155px', display: 'block', borderRadius: '6px' }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '155px',
                        height: '155px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#f5f1ec',
                        borderRadius: '8px',
                        color: '#78716c',
                        fontSize: '0.8rem',
                      }}
                    >
                      Sin QR asignado
                    </div>
                  )}
                </div>

                <div
                  style={{
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                    fontSize: '0.73rem',
                    fontWeight: 700,
                    color: '#4a3d33',
                    marginBottom: '6px',
                  }}
                >
                  {user.dni || user.username || 'JUFRA-CREDENCIAL'}
                </div>

                <p
                  style={{
                    margin: '0 0 16px',
                    fontSize: '0.76rem',
                    color: '#78716c',
                    lineHeight: 1.45,
                    maxWidth: '250px',
                  }}
                >
                  Usa este QR para marcar asistencia en reuniones de fraternidad.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
                  {user.codigoQR && (
                    <button
                      type="button"
                      onClick={handleDownloadQR}
                      style={{
                        width: '100%',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '7px',
                        padding: '9px 14px',
                        borderRadius: '10px',
                        border: '1px solid #b55432',
                        backgroundColor: '#ffffff',
                        color: '#7c3215',
                        fontSize: '0.81rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <Download size={14} />
                      <span>Descargar imagen QR</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleAddToWallet}
                    disabled={walletLoading}
                    style={{
                      width: '100%',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '7px',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: '#1c140f',
                      color: '#ffffff',
                      fontSize: '0.81rem',
                      fontWeight: 600,
                      cursor: walletLoading ? 'wait' : 'pointer',
                      opacity: walletLoading ? 0.75 : 1,
                    }}
                  >
                    <Smartphone size={14} />
                    <span>{walletLoading ? 'Generando pase...' : 'Añadir a Google Wallet'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── MODAL VISTA PREVIA GOOGLE WALLET ── */}
      {walletModalOpen && (
        <div
          onClick={() => setWalletModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(28, 20, 15, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
            backdropFilter: 'blur(4px)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '20px',
              maxWidth: '450px',
              width: '100%',
              overflow: 'hidden',
              boxShadow: '0 20px 45px rgba(0, 0, 0, 0.3)',
            }}
          >
            <div
              style={{
                padding: '15px 20px',
                background: '#fcfaf8',
                borderBottom: '1px solid #ece3da',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Smartphone size={17} color="#c2410c" />
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#1c140f' }}>
                  Google Wallet Pass
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWalletModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b5e54' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '20px' }}>
              <p style={{ margin: '0 0 12px', fontSize: '0.82rem', color: '#6b5e54', textAlign: 'center' }}>
                Vista previa del <strong>Carnet Digital Oficial JUFRA</strong> en Google Wallet:
              </p>

              <div
                style={{
                  background: 'linear-gradient(145deg, #451a03, #291002)',
                  borderRadius: '18px',
                  padding: '20px',
                  color: '#ffffff',
                  boxShadow: '0 10px 25px rgba(69, 26, 3, 0.35)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <div>
                    <span style={{ fontSize: '0.7rem', letterSpacing: '1px', textTransform: 'uppercase', color: '#fef3c7', fontWeight: 600 }}>
                      JUVENTUD FRANCISCANA
                    </span>
                    <h4 style={{ margin: '2px 0 0', fontSize: '0.95rem', color: '#ffffff', fontWeight: 700 }}>
                      {user.fraternidadNombre || 'JUFRA Pomalca'}
                    </h4>
                  </div>
                  <span style={{ fontSize: '1.4rem' }}>T</span>
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: '#d6d3d1' }}>HERMANO(A)</p>
                  <h2 style={{ margin: '2px 0 0', fontSize: '1.25rem', fontWeight: 800, color: '#ffffff' }}>
                    {user.nombre} {user.apellido}
                  </h2>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '10px',
                    marginBottom: '14px',
                    background: 'rgba(255,255,255,0.08)',
                    padding: '10px',
                    borderRadius: '10px',
                  }}
                >
                  <div>
                    <p style={{ margin: 0, fontSize: '0.66rem', color: '#fde68a', fontWeight: 600 }}>CARGO</p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.82rem', fontWeight: 700 }}>{cargoText}</p>
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.66rem', color: '#fde68a', fontWeight: 600 }}>ETAPA</p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.82rem', fontWeight: 700 }}>{etapaText}</p>
                  </div>
                </div>

                <div
                  style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    padding: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    margin: '0 auto',
                    width: 'fit-content',
                  }}
                >
                  {user.codigoQR ? (
                    <img src={getImageUrl(user.codigoQR)} style={{ width: '120px', height: '120px' }} alt="QR Google Wallet" />
                  ) : (
                    <div style={{ width: '120px', height: '120px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#333' }}>
                      QR Asistencia
                    </div>
                  )}
                </div>
              </div>

              {!walletData?.isConfigured && (
                <div
                  style={{
                    marginTop: '14px',
                    padding: '10px 12px',
                    background: '#eff6ff',
                    borderRadius: '10px',
                    border: '1px solid #bfdbfe',
                    fontSize: '0.76rem',
                    color: '#1e40af',
                  }}
                >
                  Pase previsualizado. Al configurar las llaves de Google Wallet en el servidor se genera el enlace directo de instalación.
                </div>
              )}
            </div>

            <div
              style={{
                padding: '12px 20px',
                background: '#fcfaf8',
                borderTop: '1px solid #ece3da',
                display: 'flex',
                justifyContent: 'flex-end',
              }}
            >
              <button
                type="button"
                onClick={() => setWalletModalOpen(false)}
                style={{
                  padding: '8px 20px',
                  borderRadius: '9px',
                  border: 'none',
                  backgroundColor: '#c2410c',
                  color: '#ffffff',
                  fontSize: '0.83rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Entendido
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
  fontSize: '0.85rem',
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};

export default PerfilView;
