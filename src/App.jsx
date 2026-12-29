import { getImageUrl, LAST_ACTIVITY_KEY, clearAuthSession, isSessionInactiveExpired } from './config/api';
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Swal from 'sweetalert2';
import api from './config/api';
import Consejo from './components/Consejo';
import AnunciosView from './components/views/AnunciosView';
import EventosView from './components/views/EventosView';
import ServiciosView from './components/views/ServiciosView';
import ActasView from './components/views/ActasView';
import FormacionView from './components/views/FormacionView';
import CantosView from './components/views/CantosView';
import PeticionesView from './components/views/PeticionesView';
import HermanosView from './components/views/HermanosView';
import HistorialHermanosView from './components/views/HistorialHermanosView';
import GaleriaView from './components/views/GaleriaView';
import EspirituView from './components/views/EspirituView';
import DocumentosView from './components/views/DocumentosView';
import AsistenciaView from './components/views/AsistenciaView';
import DashboardView from './components/views/DashboardView';
import PerfilView from './components/views/PerfilView';
import MapaView from './components/views/MapaView';
import ComunicacionView from './components/views/ComunicacionView';
import LandingView from './components/views/LandingView';
import OfsView from './components/views/OfsView';
import TerceraOrdenView from './components/views/TerceraOrdenView';
import OfsChiclayoView from './components/views/OfsChiclayoView';
import WebConfigView from './components/views/WebConfigView';
import OfsConfigView from './components/views/OfsConfigView';
import CampaignsAdminView from './components/views/CampaignsAdminView';
import CampaignView from './components/views/CampaignView';
import CelebracionesView from './components/views/CelebracionesView';
import MisMensajesView from './components/views/MisMensajesView';
import MensajesAdminView from './components/views/MensajesAdminView';
import AsistenteIAView from './components/views/AsistenteIAView';
import SolicitudesView from './components/views/SolicitudesView';
import FraternidadesAdminView from './components/views/FraternidadesAdminView';
import OfsFraternidadesAdminView from './components/views/OfsFraternidadesAdminView';
import RedesAdminView from './components/views/RedesAdminView';
import GaleriaWebAdminView from './components/views/GaleriaWebAdminView';
import QuienesSomosView from './components/views/QuienesSomosView';
import JufraPeruView from './components/views/JufraPeruView';
import FraternidadDetailView from './components/views/FraternidadDetailView';
import FinanzasView from './components/views/FinanzasView';
import RegistrosMascotasAdminView from './components/views/RegistrosMascotasAdminView';
import InventarioView from './components/views/InventarioView';
import MantenimientoView from './components/views/MantenimientoView';
import MiPortalWebView from './components/views/MiPortalWebView';
import { FraternidadProvider, useFraternidad, POMALCA_ID } from './context/FraternidadContext';
import FraternidadSelector from './components/FraternidadSelector';
import SolicitudesAccesoModal from './components/SolicitudesAccesoModal';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

// Fix Leaflet icons issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

const ActivityIndicator = () => <div className="spinner"></div>;

// Selector interactivo de mapa mejorado (Drag & Click)
const MapPicker = ({ lat, lng, onChange }) => {
  const defaultPosition = [-6.764, -79.866]; 
  const position = [lat || defaultPosition[0], lng || defaultPosition[1]];
  const markerRef = useRef(null);

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const newPos = marker.getLatLng();
          onChange(Number(newPos.lat.toFixed(6)), Number(newPos.lng.toFixed(6)));
        }
      },
    }),
    [onChange]
  );

  const LocationListener = () => {
    useMapEvents({
      click(e) {
        onChange(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      },
    });
    return null;
  };

  return (
    <div style={{ height: '230px', width: '100%', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)', marginTop: '0.5rem', position: 'relative' }}>
      <MapContainer center={position} zoom={14} style={{ height: '100%', width: '100%' }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <LocationListener />
        {lat && lng && (
          <Marker 
            position={[lat, lng]} 
            draggable={true}
            eventHandlers={eventHandlers}
            ref={markerRef}
          />
        )}
      </MapContainer>
      <div style={{ position: 'absolute', background: 'rgba(0,0,0,0.7)', color: 'white', padding: '6px 12px', bottom: '10px', left: '10px', fontSize: '11px', borderRadius: '6px', zIndex: 1000, pointerEvents: 'none', fontWeight: 'bold' }}>📍 Arrastra el pin o haz clic en cualquier lugar</div>
    </div>
  );
};

// Componente para imágenes seguras
const SafeImage = ({ src, style, fallbackIcon }) => {
  const [error, setError] = useState(false);
  
  if (error || !src) {
    return (
      <div style={{ ...style, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, var(--surface), rgba(0,0,0,0.05))', borderBottom: '1px solid var(--border)' }}>
        <span style={{ fontSize: '3rem', opacity: 0.5 }}>{fallbackIcon || '🖼️'}</span>
      </div>
    );
  }
  return <img src={getImageUrl(src)} style={{ ...style, objectFit: 'cover', display: 'block' }} onError={() => setError(true)} alt="Anuncio" />;
};;

import './App.css';

const getSafeDateForInput = (dateStr) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  } catch (e) {
    return '';
  }
};


// Login Component (Premium Aesthetics - Split Screen)
const Login = ({ onLogin }) => {
  const [view, setView] = useState('login'); // 'login' | 'forgot' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Estados para Registro de Nueva Cuenta con Autocompletado por DNI
  const [regData, setRegData] = useState({
    dni: '',
    nombre: '',
    apellidoPaterno: '',
    apellidoMaterno: '',
    email: '',
    telefono: '',
    fechaNacimiento: '',
    fraternidadId: '00000000-6a0f-b53a-d327-e42a6db2faf7',
    username: '',
    password: '',
    confirmarPassword: ''
  });
  const [dniStatus, setDniStatus] = useState('idle'); // 'idle' | 'searching' | 'found' | 'not_found' | 'already_has_account'
  const [dniShowContactEdit, setDniShowContactEdit] = useState(false);
  const [fraternidades, setFraternidades] = useState([]);
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  // Estados para Recuperación de Contraseña (Flujo idéntico a la App Móvil)
  const [recoverStep, setRecoverStep] = useState(1); // 1: Pedir correo/usuario, 2: Código 6 dígitos, 3: Nueva clave
  const [recoverUser, setRecoverUser] = useState('');
  const [recoverCode, setRecoverCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [recoverLoading, setRecoverLoading] = useState(false);
  const [recoverError, setRecoverError] = useState('');
  const [recoverSuccess, setRecoverSuccess] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [codeExpireSeconds, setCodeExpireSeconds] = useState(900);
  const otpRefs = useRef([]);

  useEffect(() => {
    const savedUser = localStorage.getItem('rememberedUser');
    if (savedUser) {
      setUsername(savedUser);
      setRememberMe(true);
    }

    const fetchFraternidades = async () => {
      try {
        const res = await api.get('/fraternidades');
        if (res.data?.data && Array.isArray(res.data.data)) {
          setFraternidades(res.data.data);
          const pomalca = res.data.data.find(f => f.id === '00000000-6a0f-b53a-d327-e42a6db2faf7' || f.nombre?.toLowerCase().includes('pomalca'));
          if (pomalca) {
            setRegData(prev => ({ ...prev, fraternidadId: pomalca.id }));
          }
        }
      } catch (e) {
        console.error('Error al cargar fraternidades:', e);
      }
    };
    fetchFraternidades();
  }, []);

  const handleLookupDni = async (dniInput) => {
    const clean = String(dniInput ?? regData.dni ?? '').replace(/\s+/g, '').trim();
    setRegError('');
    if (!clean || clean.length < 6) {
      setRegError('Ingresa un DNI válido (mínimo 6 caracteres) para buscar.');
      return;
    }

    setDniStatus('searching');
    try {
      const res = await api.get(`/historial-hermanos/buscar-dni/${encodeURIComponent(clean)}`);
      if (res.data?.encontrado) {
        if (res.data.tieneCuenta) {
          setDniStatus('already_has_account');
          return;
        }
        const d = res.data.datos || {};
        setRegData(prev => ({
          ...prev,
          dni: clean,
          nombre: d.nombres || '',
          apellidoPaterno: d.apellidoPaterno || '',
          apellidoMaterno: d.apellidoMaterno || '',
          email: d.email || '',
          telefono: d.telefono || '',
          fechaNacimiento: d.fechaNacimiento || '',
          fraternidadId: d.fraternidadId || prev.fraternidadId
        }));
        setDniShowContactEdit(false);
        setDniStatus('found');
      } else {
        setDniStatus('not_found');
      }
    } catch (err) {
      console.error('Error consultando DNI:', err);
      setDniStatus('not_found');
    }
  };

  // --- Handler de Registro de Nueva Cuenta ---
  const handleRegister = async (e) => {
    e.preventDefault();
    setRegError('');

    const cleanDniVal = regData.dni.replace(/\s+/g, '').trim();
    if (!cleanDniVal || cleanDniVal.length < 6) {
      setRegError('El DNI es requerido (mínimo 6 caracteres).');
      return;
    }

    if (dniStatus === 'already_has_account') {
      setRegError('Este DNI ya tiene una cuenta registrada. Inicia sesión o recupera tu clave.');
      return;
    }

    if (dniStatus !== 'found') {
      if (!regData.nombre.trim()) {
        setRegError('Los nombres son requeridos.');
        return;
      }
      if (!regData.apellidoPaterno.trim()) {
        setRegError('El apellido paterno es requerido.');
        return;
      }
      if (!regData.email.trim()) {
        setRegError('El correo es requerido para recuperar la contraseña y notificaciones.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regData.email.trim())) {
        setRegError('Ingresa un correo electrónico válido.');
        return;
      }
      if (!regData.telefono.trim()) {
        setRegError('El teléfono es requerido.');
        return;
      }
    } else if (regData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regData.email.trim())) {
      setRegError('Ingresa un correo electrónico válido.');
      return;
    }

    if (!regData.username.trim()) {
      setRegError('El usuario es requerido.');
      return;
    }
    if (regData.username.trim().length < 4) {
      setRegError('El usuario debe tener al menos 4 caracteres.');
      return;
    }
    if (!regData.password) {
      setRegError('La contraseña es requerida.');
      return;
    }
    if (regData.password.length < 6) {
      setRegError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (regData.password !== regData.confirmarPassword) {
      setRegError('Las contraseñas no coinciden.');
      return;
    }

    setRegLoading(true);
    try {
      const payload = {
        dni: cleanDniVal,
        nombre: regData.nombre.trim(),
        apellidoPaterno: regData.apellidoPaterno.trim(),
        apellidoMaterno: regData.apellidoMaterno.trim(),
        email: regData.email.trim() || undefined,
        telefono: regData.telefono.trim() || undefined,
        fechaNacimiento: regData.fechaNacimiento || undefined,
        fraternidadId: regData.fraternidadId || '00000000-6a0f-b53a-d327-e42a6db2faf7',
        username: regData.username.trim(),
        password: regData.password
      };

      const res = await api.post('/auth/registro', payload);
      if (res.data.success) {
        Swal.fire({
          title: '¡Solicitud Enviada! 🎉',
          text: res.data.message || 'Tu cuenta está pendiente de aprobación por el Consejo.',
          icon: 'success',
          confirmButtonColor: '#c2410c',
          confirmButtonText: 'Entendido e Iniciar Sesión'
        });
        setUsername(regData.username.trim());
        setPassword('');
        setDniStatus('idle');
        setView('login');
        setRegError('');
      }
    } catch (err) {
      setRegError(err.response?.data?.message || 'Error al procesar el registro. Intenta de nuevo.');
    } finally {
      setRegLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', { username, password });
      if (data && data.usuario && data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.usuario));
        localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
        if (data.usuario.fraternidadId) {
          localStorage.setItem('selected_fraternidad_id', data.usuario.fraternidadId);
        }
        if (rememberMe) {
          localStorage.setItem('rememberedUser', username);
        } else {
          localStorage.removeItem('rememberedUser');
        }
        onLogin(data.usuario);
      } else {
        setError('No se pudo verificar la sesión. Intenta de nuevo.');
      }
    } catch (err) {
      if (err.code === 'ECONNABORTED' || err.message?.includes('timeout') || err.message?.includes('Network Error')) {
        setError('El servidor se está despertando (puede tomar hasta 1 min). Vuelve a intentar en unos segundos.');
      } else {
        const errorMsg = err.response?.data?.message || err.response?.data?.error || 'Credenciales inválidas o cuenta no aprobada.';
        setError(errorMsg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (view !== 'forgot' || recoverStep !== 2) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      setCodeExpireSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [view, recoverStep]);

  const maskRecoveryTarget = (value) => {
    const trimmed = String(value || '').trim();
    if (!trimmed) return '';
    if (trimmed.includes('@')) {
      const [local, domain] = trimmed.split('@');
      if (!domain) return trimmed;
      const visibleCount = local.length <= 2 ? 1 : 2;
      const starsCount = Math.max(3, local.length - visibleCount);
      return `${local.slice(0, visibleCount)}${'*'.repeat(starsCount)}@${domain}`;
    }
    const visibleCount = trimmed.length <= 2 ? 1 : 2;
    return `${trimmed.slice(0, visibleCount)}${'*'.repeat(Math.max(3, trimmed.length - visibleCount))}`;
  };

  const formatCountdown = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleOtpChange = (index, rawValue) => {
    const digits = rawValue.replace(/\D/g, '');
    if (digits.length > 1) {
      const nextCode = digits.slice(0, 6);
      setRecoverCode(nextCode);
      const targetIndex = Math.min(nextCode.length, 5);
      otpRefs.current[targetIndex]?.focus();
      return;
    }
    const chars = Array.from({ length: 6 }, (_, i) => recoverCode[i] || '');
    chars[index] = digits;
    setRecoverCode(chars.join('').replace(/\s/g, ''));
    if (digits && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !recoverCode[index] && index > 0) {
      e.preventDefault();
      const chars = Array.from({ length: 6 }, (_, i) => recoverCode[i] || '');
      chars[index - 1] = '';
      setRecoverCode(chars.join('').replace(/\s/g, ''));
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    setRecoverCode(pasted);
    otpRefs.current[Math.min(pasted.length - 1, 5)]?.focus();
  };

  const renderEyeIcon = (isVisible) => (
    isVisible ? (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
        <line x1="1" y1="1" x2="23" y2="23"/>
      </svg>
    ) : (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
    )
  );

  // --- Handlers de Recuperación de Contraseña ---
  const handleOpenForgot = () => {
    setView('forgot');
    setRecoverStep(1);
    setRecoverCode('');
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPassword(false);
    setShowConfirmNewPassword(false);
    setRecoverError('');
    setRecoverSuccess('');
    setResendCooldown(0);
    setCodeExpireSeconds(900);
    if (username.trim()) {
      setRecoverUser(username.trim());
    }
  };

  const handleSolicitarCodigo = async (e) => {
    if (e) e.preventDefault();
    if (!recoverUser.trim()) {
      setRecoverError('Por favor ingresa tu usuario o correo electrónico.');
      return;
    }
    setRecoverLoading(true);
    setRecoverError('');
    setRecoverSuccess('');
    try {
      const res = await api.post('/auth/recuperar-password', { usernameOrEmail: recoverUser.trim() });
      if (res.data.success) {
        setRecoverCode('');
        setRecoverSuccess('¡Código enviado con éxito! Revisa tu bandeja de entrada o spam.');
        setCodeExpireSeconds(900);
        setResendCooldown(60);
        setRecoverStep(2);
      }
    } catch (err) {
      setRecoverError(err.response?.data?.message || err.response?.data?.error || 'No se pudo enviar el código. Verifica que el usuario o correo exista.');
    } finally {
      setRecoverLoading(false);
    }
  };

  const handleVerificarCodigo = async (e) => {
    if (e) e.preventDefault();
    if (!recoverCode.trim() || recoverCode.trim().length !== 6) {
      setRecoverError('Por favor ingresa el código numérico de 6 dígitos.');
      return;
    }
    setRecoverLoading(true);
    setRecoverError('');
    setRecoverSuccess('');
    try {
      const res = await api.post('/auth/verificar-codigo', { 
        usernameOrEmail: recoverUser.trim(), 
        codigo: recoverCode.trim() 
      });
      if (res.data.success) {
        setRecoverSuccess('Código verificado correctamente.');
        setRecoverStep(3);
      }
    } catch (err) {
      setRecoverError(err.response?.data?.message || err.response?.data?.error || 'Código incorrecto o expirado.');
    } finally {
      setRecoverLoading(false);
    }
  };

  const handleRestablecerPassword = async (e) => {
    if (e) e.preventDefault();
    if (newPassword.length < 6) {
      setRecoverError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setRecoverError('Las contraseñas no coinciden. Verifícalas bien.');
      return;
    }
    setRecoverLoading(true);
    setRecoverError('');
    setRecoverSuccess('');
    try {
      const res = await api.put('/auth/reset-password', { 
        usernameOrEmail: recoverUser.trim(), 
        codigo: recoverCode.trim(),
        newPassword 
      });
      if (res.data.success) {
        Swal.fire({
          title: '¡Contraseña Restablecida! 🎉',
          text: 'Tu contraseña se actualizó correctamente. Ya puedes ingresar con tu nueva clave.',
          icon: 'success',
          confirmButtonColor: '#c2410c',
          confirmButtonText: 'Iniciar Sesión'
        });
        setUsername(recoverUser.trim());
        setPassword('');
        setView('login');
        setRecoverStep(1);
        setRecoverCode('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      setRecoverError(err.response?.data?.message || err.response?.data?.error || 'Error al restablecer la contraseña.');
    } finally {
      setRecoverLoading(false);
    }
  };

  return (
    <div className="login-split-page">
      {/* Columna Izquierda: Identidad y Carisma Franciscano */}
      <div className="login-left-pane">
        <div className="login-shape-1"></div>
        <div className="login-shape-2"></div>
        <div className="login-shape-3"></div>

        <div className="login-left-content">
          <div className="login-brand-badge">
            <div className="login-brand-tau" style={{ padding: '4px', background: '#271f1a', overflow: 'hidden' }}>
              <img src="/logo_jufra.png" alt="Logo JUFRA" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            <span className="login-brand-name">JUFRA Pomalca</span>
          </div>

          <div className="login-left-hero">
            <span className="login-hero-tag">
              {view === 'register' 
                ? 'FAMILIA FRANCISCANA • REGISTRO' 
                : view === 'forgot' 
                ? 'SEGURIDAD • CUENTA FRATERNA' 
                : 'PORTAL FRATERNO • COMUNIDAD JUFRA'}
            </span>
            <h1 className="login-hero-title">
              {view === 'register' 
                ? 'Únete a la fraternidad de la JUFRA' 
                : view === 'forgot' 
                ? 'Recupera tu acceso al panel' 
                : 'Vida fraterna y servicio en comunidad'}
            </h1>
            <p className="login-hero-desc">
              {view === 'register'
                ? 'Crea tu cuenta como nuevo hermano para formar parte de la comunidad, participar de los encuentros sabatinos y caminar juntos en el Evangelio.'
                : view === 'forgot'
                ? 'Te enviaremos un código de seguridad para que puedas restablecer tu contraseña y volver a ingresar al sistema.'
                : 'Accede a la vida fraterna, espiritualidad, cancionero, formación, anuncios y gestión comunitaria de la JUFRA.'}
            </p>
          </div>

          <div className="login-left-footer">
            Parroquia Ntra. Sra. del Perpetuo Socorro · Pomalca
          </div>
        </div>
      </div>

      {/* Columna Derecha: Formulario de Autenticación, Registro o Recuperación */}
      <div className="login-right-pane">
        <div className={`login-right-content ${view === 'register' ? 'is-register' : ''}`}>
          {view === 'login' ? (
            <a href="/" className="login-back-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
              Volver a la página principal
            </a>
          ) : (
            <button 
              type="button" 
              onClick={() => { setView('login'); setRecoverStep(1); setRecoverError(''); setRecoverSuccess(''); setRegError(''); }}
              className="login-back-btn"
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
              Volver al inicio de sesión
            </button>
          )}

          <div className="login-form-heading">
            <h2 className="login-form-title">
              {view === 'login' ? 'Portal Fraterno' : view === 'register' ? 'Crear Cuenta' : 'Recuperar Contraseña'}
            </h2>
            <p className="login-form-subtitle">
              {view === 'login' && 'Ingresa con tu cuenta de hermano o consejo local.'}
              {view === 'register' && 'Completa tus datos para unirte a la fraternidad.'}
              {view === 'forgot' && recoverStep === 1 && 'Ingresa tu usuario o correo para enviarte un código de seguridad.'}
              {view === 'forgot' && recoverStep === 2 && 'Ingresa el código de 6 dígitos que enviamos a tu correo electrónico.'}
              {view === 'forgot' && recoverStep === 3 && 'Crea tu nueva contraseña segura para acceder al panel.'}
            </p>
          </div>

          <div className="login-modern-card">
            {view === 'login' ? (
              <>
                {error && (
                  <div className="login-alert-error animate-fade">
                    {error}
                  </div>
                )}

                <form onSubmit={handleLogin}>
                  <div className="login-field">
                    <label className="login-field-label">Usuario o correo</label>
                    <div className="login-input-container">
                      <span className="login-input-icon">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                          <circle cx="12" cy="7" r="4"/>
                        </svg>
                      </span>
                      <input 
                        type="text" 
                        value={username} 
                        onChange={e => setUsername(e.target.value)} 
                        required 
                        placeholder="francisco"
                        className="login-modern-input"
                        autoComplete="username"
                      />
                    </div>
                  </div>

                  <div className="login-field">
                    <div className="login-label-split">
                      <label className="login-field-label">Contraseña</label>
                      <button 
                        type="button" 
                        onClick={handleOpenForgot}
                        className="login-forgot-btn"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    </div>
                    <div className="login-input-container">
                      <span className="login-input-icon">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                          <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                        </svg>
                      </span>
                      <input 
                        type={showPassword ? "text" : "password"} 
                        value={password} 
                        onChange={e => setPassword(e.target.value)} 
                        required 
                        placeholder="••••••••••"
                        className="login-modern-input is-password"
                        autoComplete="current-password"
                      />
                      <button 
                        type="button" 
                        className="login-toggle-eye"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                      >
                        {showPassword ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                            <line x1="1" y1="1" x2="23" y2="23"/>
                          </svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                            <circle cx="12" cy="12" r="3"/>
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="login-remember-box">
                    <input 
                      type="checkbox" 
                      id="remember" 
                      checked={rememberMe} 
                      onChange={e => setRememberMe(e.target.checked)}
                    />
                    <label htmlFor="remember">
                      Recordar sesión en este equipo
                    </label>
                  </div>

                  <button 
                    type="submit" 
                    className="login-btn-primary"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Ingresando...' : 'Ingresar al Panel'}
                  </button>

                  <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid #e7e5e4', textAlign: 'center' }}>
                    <p style={{ margin: '0 0 0.6rem', fontSize: '0.85rem', color: '#78716c' }}>
                      ¿Aún no tienes una cuenta fraterna?
                    </p>
                    <button 
                      type="button" 
                      onClick={() => { setView('register'); setRegError(''); setDniStatus('idle'); }}
                      className="login-btn-secondary"
                      style={{ width: '100%', fontWeight: '600', color: '#c2410c', borderColor: '#fdba74' }}
                    >
                      ✨ Crear Cuenta de Hermano
                    </button>
                  </div>
                </form>
              </>
            ) : view === 'register' ? (
              /* Flujo de Registro Ligero con Búsqueda por DNI */
              <div className="animate-fade">
                {regError && (
                  <div className="login-alert-error animate-fade">
                    {regError}
                  </div>
                )}

                <form onSubmit={handleRegister}>
                  {/* Paso 1: Búsqueda por DNI */}
                  <div className="login-form-section-title">
                    <span>🪪</span> Identificación por DNI
                  </div>

                  <div className="login-field">
                    <label className="login-field-label">Documento de Identidad (DNI)</label>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'stretch' }}>
                      <div className="login-input-container" style={{ flex: 1 }}>
                        <span className="login-input-icon">🪪</span>
                        <input
                          type="text"
                          value={regData.dni}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9A-Za-z]/g, '');
                            setRegData({ ...regData, dni: val });
                            if (dniStatus !== 'idle') setDniStatus('idle');
                            if (val.length === 8) {
                              handleLookupDni(val);
                            }
                          }}
                          required
                          maxLength={15}
                          placeholder="Ej: 71234567"
                          className="login-modern-input"
                          autoFocus
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLookupDni()}
                        disabled={dniStatus === 'searching'}
                        style={{
                          padding: '0 14px',
                          borderRadius: '10px',
                          border: '1px solid #c2410c',
                          backgroundColor: '#fff7ed',
                          color: '#c2410c',
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          cursor: dniStatus === 'searching' ? 'wait' : 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {dniStatus === 'searching' ? 'Buscando...' : 'Buscar DNI'}
                      </button>
                    </div>
                    <small style={{ fontSize: '0.75rem', color: '#78716c', marginTop: '4px', display: 'block' }}>
                      Si ya estás en el padrón de tu fraternidad, tus datos se cargarán automáticamente.
                    </small>
                  </div>

                  {dniStatus === 'already_has_account' && (
                    <div
                      style={{
                        padding: '0.9rem 1rem',
                        borderRadius: '12px',
                        backgroundColor: '#fef2f2',
                        border: '1px solid #fecaca',
                        color: '#991b1b',
                        fontSize: '0.85rem',
                        marginBottom: '1rem',
                      }}
                    >
                      <strong>Este DNI ya tiene una cuenta registrada.</strong> Puedes iniciar sesión directamente o recuperar tu contraseña.
                      <div style={{ display: 'flex', gap: '8px', marginTop: '0.65rem' }}>
                        <button
                          type="button"
                          onClick={() => { setView('login'); setRegError(''); }}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: '#c2410c',
                            color: '#ffffff',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Ir a Iniciar Sesión
                        </button>
                        <button
                          type="button"
                          onClick={() => { setView('forgot'); setRegError(''); }}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: '1px solid #fca5a5',
                            backgroundColor: '#ffffff',
                            color: '#991b1b',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Recuperar clave
                        </button>
                      </div>
                    </div>
                  )}

                  {dniStatus === 'found' && (
                    <>
                      <div
                        style={{
                          padding: '0.95rem 1.05rem',
                          borderRadius: '12px',
                          backgroundColor: '#f8f4ef',
                          border: '1px solid #e7ddd3',
                          marginBottom: '1rem',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#15803d' }}>
                            ✅ Ficha encontrada en el padrón fraterno
                          </span>
                          <button
                            type="button"
                            onClick={() => setDniShowContactEdit(!dniShowContactEdit)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#c2410c',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              padding: 0,
                            }}
                          >
                            {dniShowContactEdit ? 'Ocultar edición' : 'Corregir correo/tel.'}
                          </button>
                        </div>

                        <div style={{ fontSize: '1rem', fontWeight: 800, color: '#1e1610' }}>
                          {regData.nombre} {regData.apellidoPaterno} {regData.apellidoMaterno}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: '#5c5047', marginTop: '3px' }}>
                          🏛️ {fraternidades.find(f => String(f.id) === String(regData.fraternidadId))?.nombre || 'JUFRA Perú'}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#78716c', marginTop: '4px' }}>
                          📧 {regData.email || 'Sin correo'} · 📱 {regData.telefono || 'Sin teléfono'}
                        </div>

                        {dniShowContactEdit && (
                          <div className="login-form-grid-2" style={{ marginTop: '0.75rem' }}>
                            <div className="login-field" style={{ marginBottom: 0 }}>
                              <label className="login-field-label">Correo</label>
                              <input
                                type="email"
                                value={regData.email}
                                onChange={e => setRegData({ ...regData, email: e.target.value })}
                                placeholder="ejemplo@gmail.com"
                                className="login-modern-input"
                                style={{ paddingLeft: '12px' }}
                              />
                            </div>
                            <div className="login-field" style={{ marginBottom: 0 }}>
                              <label className="login-field-label">Teléfono / WhatsApp</label>
                              <input
                                type="tel"
                                value={regData.telefono}
                                onChange={e => setRegData({ ...regData, telefono: e.target.value })}
                                placeholder="+51 999 999 999"
                                className="login-modern-input"
                                style={{ paddingLeft: '12px' }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {dniStatus === 'not_found' && (
                    <>
                      <div
                        style={{
                          padding: '0.65rem 0.9rem',
                          borderRadius: '10px',
                          backgroundColor: '#fff7ed',
                          border: '1px solid #fed7aa',
                          color: '#9a3412',
                          fontSize: '0.8rem',
                          marginBottom: '0.9rem',
                        }}
                      >
                        No encontramos este DNI en el padrón todavía. Completa tus datos básicos para registrarte y pasar a revisión del Consejo.
                      </div>

                      <div className="login-field">
                        <label className="login-field-label">Nombres</label>
                        <div className="login-input-container">
                          <span className="login-input-icon">👤</span>
                          <input
                            type="text"
                            value={regData.nombre}
                            onChange={e => setRegData({ ...regData, nombre: e.target.value })}
                            required
                            placeholder="Tus nombres"
                            className="login-modern-input"
                          />
                        </div>
                      </div>

                      <div className="login-form-grid-2">
                        <div className="login-field">
                          <label className="login-field-label">Apellido Paterno</label>
                          <div className="login-input-container">
                            <span className="login-input-icon">👤</span>
                            <input
                              type="text"
                              value={regData.apellidoPaterno}
                              onChange={e => setRegData({ ...regData, apellidoPaterno: e.target.value })}
                              required
                              placeholder="Apellido paterno"
                              className="login-modern-input"
                            />
                          </div>
                        </div>
                        <div className="login-field">
                          <label className="login-field-label">Apellido Materno</label>
                          <div className="login-input-container">
                            <span className="login-input-icon">👤</span>
                            <input
                              type="text"
                              value={regData.apellidoMaterno}
                              onChange={e => setRegData({ ...regData, apellidoMaterno: e.target.value })}
                              placeholder="Apellido materno"
                              className="login-modern-input"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="login-field">
                        <label className="login-field-label">Correo Electrónico</label>
                        <div className="login-input-container">
                          <span className="login-input-icon">📧</span>
                          <input
                            type="email"
                            value={regData.email}
                            onChange={e => setRegData({ ...regData, email: e.target.value })}
                            required
                            placeholder="ejemplo@gmail.com"
                            className="login-modern-input"
                          />
                        </div>
                      </div>

                      <div className="login-form-grid-2">
                        <div className="login-field">
                          <label className="login-field-label">Fecha de Nacimiento</label>
                          <div className="login-input-container">
                            <span className="login-input-icon">📅</span>
                            <input
                              type="date"
                              value={regData.fechaNacimiento}
                              onChange={e => setRegData({ ...regData, fechaNacimiento: e.target.value })}
                              className="login-modern-input"
                            />
                          </div>
                        </div>
                        <div className="login-field">
                          <label className="login-field-label">Teléfono / WhatsApp</label>
                          <div className="login-input-container">
                            <span className="login-input-icon">📱</span>
                            <input
                              type="tel"
                              value={regData.telefono}
                              onChange={e => setRegData({ ...regData, telefono: e.target.value })}
                              required
                              placeholder="+51 999 999 999"
                              className="login-modern-input"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="login-field">
                        <label className="login-field-label">Selecciona tu fraternidad en Perú</label>
                        <div className="login-input-container">
                          <span className="login-input-icon">🏛️</span>
                          <select
                            value={regData.fraternidadId}
                            onChange={e => setRegData({ ...regData, fraternidadId: e.target.value })}
                            className="login-modern-input"
                            style={{ cursor: 'pointer' }}
                          >
                            {fraternidades.length > 0 ? (
                              fraternidades.map(f => (
                                <option key={f.id} value={f.id}>
                                  {f.nombre} ({f.departamento || f.zona || 'Perú'})
                                </option>
                              ))
                            ) : (
                              <option value="00000000-6a0f-b53a-d327-e42a6db2faf7">JUFRA Pomalca (Lambayeque)</option>
                            )}
                          </select>
                        </div>
                      </div>
                    </>
                  )}

                  {(dniStatus === 'found' || dniStatus === 'not_found') && (
                    <>
                      {/* Sección: Credenciales de Acceso */}
                      <div className="login-form-section-title">
                        <span>🔒</span> Credenciales de la Cuenta
                      </div>

                      <div className="login-field">
                        <label className="login-field-label">Usuario</label>
                        <div className="login-input-container">
                          <span className="login-input-icon">👤</span>
                          <input
                            type="text"
                            value={regData.username}
                            onChange={e => setRegData({ ...regData, username: e.target.value.toLowerCase().replace(/\s+/g, '') })}
                            required
                            placeholder="Elige tu nombre de usuario"
                            className="login-modern-input"
                            autoCapitalize="none"
                          />
                        </div>
                        <small style={{ fontSize: '0.75rem', color: '#78716c', marginTop: '4px', display: 'block' }}>
                          Mínimo 4 caracteres. Sin espacios.
                        </small>
                      </div>

                      <div className="login-form-grid-2">
                        <div className="login-field">
                          <label className="login-field-label">Contraseña</label>
                          <div className="login-input-container">
                            <span className="login-input-icon">🔒</span>
                            <input
                              type={showRegPassword ? "text" : "password"}
                              value={regData.password}
                              onChange={e => setRegData({ ...regData, password: e.target.value })}
                              required
                              placeholder="Mínimo 6 caracteres"
                              className="login-modern-input is-password"
                            />
                            <button
                              type="button"
                              className="login-toggle-eye"
                              onClick={() => setShowRegPassword(!showRegPassword)}
                              aria-label={showRegPassword ? "Ocultar" : "Mostrar"}
                            >
                              {showRegPassword ? (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                  <line x1="1" y1="1" x2="23" y2="23" />
                                </svg>
                              ) : (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                  <circle cx="12" cy="12" r="3" />
                                </svg>
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="login-field">
                          <label className="login-field-label">Confirmar Contraseña</label>
                          <div className="login-input-container">
                            <span className="login-input-icon">🔒</span>
                            <input
                              type={showRegConfirmPassword ? "text" : "password"}
                              value={regData.confirmarPassword}
                              onChange={e => setRegData({ ...regData, confirmarPassword: e.target.value })}
                              required
                              placeholder="Repite la clave"
                              className="login-modern-input is-password"
                            />
                            <button
                              type="button"
                              className="login-toggle-eye"
                              onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                              aria-label={showRegConfirmPassword ? "Ocultar" : "Mostrar"}
                            >
                              {showRegConfirmPassword ? (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                  <line x1="1" y1="1" x2="23" y2="23" />
                                </svg>
                              ) : (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                  <circle cx="12" cy="12" r="3" />
                                </svg>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="login-btn-primary"
                        disabled={regLoading}
                        style={{ marginTop: '1.5rem' }}
                      >
                        {regLoading ? 'Registrando cuenta...' : 'Crear Cuenta'}
                      </button>
                    </>
                  )}

                  <button 
                    type="button" 
                    onClick={() => { setView('login'); setRegError(''); setDniStatus('idle'); }}
                    className="login-btn-secondary"
                    style={{ marginTop: '0.75rem' }}
                  >
                    Ya tengo una cuenta · Iniciar Sesión
                  </button>
                </form>

                {/* Ayuda directa por WhatsApp (idéntico a la app) */}
                <div style={{ marginTop: '1.75rem', paddingTop: '1.25rem', borderTop: '1px solid #e7e5e4', textAlign: 'center' }}>
                  <p style={{ margin: '0 0 0.75rem', fontSize: '0.85rem', color: '#78716c' }}>
                    ¿Problemas con el registro o necesitas ayuda?
                  </p>
                  <a 
                    href="https://wa.me/51981574685?text=Hola%20hermano,%20tengo%20un%20problema%20en%20la%20web%20para%20crear%20mi%20cuenta,%20por%20favor%20me%20ayudas"
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      width: '100%',
                      padding: '10px 16px',
                      borderRadius: '8px',
                      background: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      color: '#166534',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      textDecoration: 'none',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = '#dcfce7'}
                    onMouseLeave={e => e.currentTarget.style.background = '#f0fdf4'}
                  >
                    <span>💬</span> Ayuda por WhatsApp con el Consejo
                  </a>
                </div>
              </div>
            ) : (
              /* Flujo de Recuperación de Contraseña */
              <div className="animate-fade">
                {/* Indicador de pasos */}
                <div className="login-step-indicators">
                  <div className="login-step-track">
                    <div
                      className="login-step-track-fill"
                      style={{
                        width: recoverStep === 1 ? '0%' : recoverStep === 2 ? '50%' : '100%'
                      }}
                    />
                  </div>
                  <div className={`login-step-item ${recoverStep === 1 ? 'active' : recoverStep > 1 ? 'completed' : ''}`}>
                    <div className="login-step-circle">{recoverStep > 1 ? '✓' : '1'}</div>
                    <span className="login-step-label">Correo</span>
                  </div>
                  <div className={`login-step-item ${recoverStep === 2 ? 'active' : recoverStep > 2 ? 'completed' : ''}`}>
                    <div className="login-step-circle">{recoverStep > 2 ? '✓' : '2'}</div>
                    <span className="login-step-label">Código</span>
                  </div>
                  <div className={`login-step-item ${recoverStep === 3 ? 'active' : ''}`}>
                    <div className="login-step-circle">3</div>
                    <span className="login-step-label">Nueva Clave</span>
                  </div>
                </div>

                {recoverError && (
                  <div className="login-alert-error animate-fade">
                    {recoverError}
                  </div>
                )}

                {recoverSuccess && (
                  <div className="login-alert-success animate-fade">
                    {recoverStep === 3 && (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                        <polyline points="22 4 12 14.01 9 11.01"/>
                      </svg>
                    )}
                    <span>{recoverSuccess}</span>
                  </div>
                )}

                {/* Paso 1: Solicitar Código */}
                {recoverStep === 1 && (
                  <form onSubmit={handleSolicitarCodigo}>
                    <div className="login-field">
                      <label className="login-field-label">Usuario o correo electrónico</label>
                      <div className="login-input-container">
                        <span className="login-input-icon">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                            <polyline points="22,6 12,13 2,6"/>
                          </svg>
                        </span>
                        <input 
                          type="text" 
                          value={recoverUser} 
                          onChange={e => setRecoverUser(e.target.value)} 
                          required 
                          placeholder="Ej: francisco o correo@gmail.com"
                          className="login-modern-input"
                          autoFocus
                        />
                      </div>
                      <p className="login-recover-security-note">
                        Por seguridad no confirmaremos públicamente si la cuenta existe antes de enviar el correo.
                      </p>
                    </div>

                    <button 
                      type="submit" 
                      className="login-btn-primary" 
                      disabled={recoverLoading}
                      style={{ marginTop: '1.5rem' }}
                    >
                      {recoverLoading ? 'Enviando código...' : 'Enviar Código al Correo'}
                    </button>
                  </form>
                )}

                {/* Paso 2: Verificar Código de 6 Dígitos */}
                {recoverStep === 2 && (
                  <form onSubmit={handleVerificarCodigo}>
                    <div className="login-field">
                      <div className="login-label-split">
                        <label className="login-field-label">Código de seguridad (6 dígitos)</label>
                        <button 
                          type="button" 
                          onClick={() => { setRecoverStep(1); setRecoverError(''); setRecoverSuccess(''); }} 
                          className="login-forgot-btn"
                        >
                          Cambiar usuario
                        </button>
                      </div>

                      <div className="login-otp-grid" onPaste={handleOtpPaste}>
                        {Array.from({ length: 6 }).map((_, index) => (
                          <input
                            key={index}
                            ref={(el) => { otpRefs.current[index] = el; }}
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            autoComplete={index === 0 ? 'one-time-code' : 'off'}
                            maxLength={6}
                            value={recoverCode[index] || ''}
                            onChange={(e) => handleOtpChange(index, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                            onFocus={(e) => e.target.select()}
                            aria-label={`Dígito ${index + 1} del código`}
                            className="login-otp-box"
                            autoFocus={index === 0}
                          />
                        ))}
                      </div>

                      <p className="login-recover-meta">
                        Revisa tu correo para <strong>{maskRecoveryTarget(recoverUser)}</strong>.
                      </p>
                      <div className={`login-recover-expiry ${codeExpireSeconds === 0 ? 'is-expired' : ''}`}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10"/>
                          <polyline points="12 6 12 12 16 14"/>
                        </svg>
                        <span>
                          {codeExpireSeconds > 0
                            ? `Expira en ${formatCountdown(codeExpireSeconds)}`
                            : 'Código expirado. Solicita un reenvío.'}
                        </span>
                      </div>
                    </div>

                    <button 
                      type="submit" 
                      className="login-btn-primary" 
                      disabled={recoverLoading || recoverCode.length !== 6}
                      style={{ marginTop: '1.25rem' }}
                    >
                      {recoverLoading ? 'Verificando...' : 'Verificar Código'}
                    </button>

                    <button 
                      type="button" 
                      onClick={handleSolicitarCodigo}
                      disabled={recoverLoading || resendCooldown > 0}
                      className="login-btn-secondary login-recover-resend-btn"
                      style={{ marginTop: '0.75rem' }}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="23 4 23 10 17 10"/>
                        <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                      </svg>
                      <span>{resendCooldown > 0 ? `Reenviar código en ${resendCooldown}s` : 'Reenviar código'}</span>
                    </button>
                  </form>
                )}

                {/* Paso 3: Restablecer Contraseña */}
                {recoverStep === 3 && (
                  <form onSubmit={handleRestablecerPassword}>
                    <div className="login-field">
                      <label className="login-field-label">Nueva Contraseña</label>
                      <div className="login-input-container">
                        <span className="login-input-icon">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                          </svg>
                        </span>
                        <input 
                          type={showNewPassword ? "text" : "password"} 
                          value={newPassword} 
                          onChange={e => setNewPassword(e.target.value)} 
                          required 
                          placeholder="Mínimo 6 caracteres"
                          className="login-modern-input is-password"
                          autoFocus
                        />
                        <button 
                          type="button" 
                          className="login-toggle-eye"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          aria-label={showNewPassword ? "Ocultar" : "Mostrar"}
                        >
                          {renderEyeIcon(showNewPassword)}
                        </button>
                      </div>
                    </div>

                    <div className="login-field">
                      <label className="login-field-label">Confirmar Contraseña</label>
                      <div className="login-input-container">
                        <span className="login-input-icon">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                            <polyline points="22 4 12 14.01 9 11.01"/>
                          </svg>
                        </span>
                        <input 
                          type={showConfirmNewPassword ? "text" : "password"} 
                          value={confirmPassword} 
                          onChange={e => setConfirmPassword(e.target.value)} 
                          required 
                          placeholder="Repite la nueva contraseña"
                          className="login-modern-input is-password"
                        />
                        <button 
                          type="button" 
                          className="login-toggle-eye"
                          onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                          aria-label={showConfirmNewPassword ? "Ocultar" : "Mostrar"}
                        >
                          {renderEyeIcon(showConfirmNewPassword)}
                        </button>
                      </div>
                    </div>

                    <button 
                      type="submit" 
                      className="login-btn-primary" 
                      disabled={recoverLoading}
                      style={{ marginTop: '1.25rem' }}
                    >
                      {recoverLoading ? 'Restableciendo...' : 'Restablecer Contraseña'}
                    </button>
                  </form>
                )}

                {/* Ayuda directa por WhatsApp (idéntico a la app) */}
                <div className="login-recover-help-section">
                  <p className="login-recover-help-text">
                    ¿No recibes el código o necesitas ayuda?
                  </p>
                  <a 
                    href="https://wa.me/51981574685?text=Hola%20hermano,%20tengo%20un%20problema%20en%20la%20web%20para%20recuperar%20mi%20contrase%C3%B1a,%20por%20favor%20me%20ayudas"
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="login-whatsapp-help-btn"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
                    </svg>
                    <span>Ayuda por WhatsApp con el Consejo</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          <div className="login-peace-note">
            Paz y Bien · Sistema interno de JUFRA Pomalca
          </div>
        </div>
      </div>
    </div>
  );
};

// Dashboard Component Shell
const modules = [
  { id: 'Dashboard', label: 'Inicio (Panel)', icon: '🏠' },
  { id: 'Hermanos', label: 'Hermanos', icon: '👤' },
  { id: 'HistorialHermanos', label: 'Padrón (Historial)', icon: '🗂️' },
  { id: 'Consejo', label: 'El Consejo', icon: '🛡️' },
  { id: 'Espiritu', label: 'Espíritu', icon: '🔥' },
  { id: 'Asistencia', label: 'Asistencia (QR)', icon: '✅' },
  { id: 'Anuncios', label: 'Anuncios', icon: '📢' },
  { id: 'Eventos', label: 'Calendario (Eventos)', icon: '📅' },
  { id: 'Servicios', label: 'Servicios', icon: '💼' },
  { id: 'Peticiones', label: 'Peticiones', icon: '🙏' },
  { id: 'Solicitudes', label: 'Solicitudes Web', icon: '🙋' },
  { id: 'Formacion', label: 'Formación', icon: '📖' },
  { id: 'Actas', label: 'Actas', icon: '📝' },
  { id: 'Documentos', label: 'Documentos', icon: '📄' },
  { id: 'Finanzas', label: 'Finanzas', icon: '💰' },
  { id: 'Inventario', label: 'Inventario', icon: '📦', adminOnly: true },
  { id: 'Galeria', label: 'Galería', icon: '🖼️' },
  { id: 'Mapa', label: 'Mapa', icon: '🗺️' },
  { id: 'Mensajes', label: 'Mensajes (Control)', icon: '🕵️' },
  { id: 'Chat', label: 'Mis Mensajes', icon: '💬' },
  { id: 'Cantos', label: 'Cancionero', icon: '🎵' },
  { id: 'Comunicacion', label: 'Comunicación', icon: '📢' },
  { id: 'Asistente', label: 'Asistente IA', icon: '🤖' },
  { id: 'Redes', label: 'Redes Sociales', icon: '📱' },
  { id: 'GaleriaWeb', label: 'Galería Web', icon: '🌐' },
  { id: 'QuienesSomos', label: 'Quiénes Somos', icon: '👥' },
  { id: 'WebConfig', label: 'Web Institucional', icon: '🌐' },
  { id: 'Campanas', label: 'Gestor de Campañas', icon: '🎯' },
  { id: 'RegistrosMascotas', label: 'Registro de Mascotas', icon: '🐾' },
  { id: 'MiPortalWeb', label: 'Mi Portal Web', icon: '🌐' },
  { id: 'OfsConfig', label: 'Configuración OFS', icon: '☦️' },
  { id: 'OfsFraternidades', label: 'Fraternidades OFS', icon: '🕊️' },
  { id: 'Fraternidades', label: 'JUFRA Perú', icon: '🇵🇪' },
  { id: 'Perfil', label: 'Mi Perfil', icon: '👤' },
];

const Dashboard = ({ user, onLogout }) => {
  const { selectedFraternidadId, activeFraternidad } = useFraternidad();
  const navigate = useNavigate();
  const location = useLocation();
  const [navBadges, setNavBadges] = useState({ Hermanos: 0, Chat: 0 });
  const [solicitudesPendingCount, setSolicitudesPendingCount] = useState(0);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);

  const isPomalca = (selectedFraternidadId === POMALCA_ID) || 
    (!selectedFraternidadId && user?.fraternidadId === POMALCA_ID) ||
    (activeFraternidad?.nombre && activeFraternidad.nombre.toUpperCase().includes('POMALCA'));

  const rolNormalized = String(user?.rol || '').toLowerCase().trim();
  const esSuperAdmin = ['superadmin', 'admin_nacional'].includes(rolNormalized) || Boolean(user?.isSuperAdmin);
  const esAdmin = ['admin', 'superadmin', 'admin_nacional'].includes(rolNormalized);
  const esConsejo = ['admin', 'superadmin', 'admin_nacional', 'consejo'].includes(rolNormalized);

  const modulosNacionales = useMemo(() => [
    'OfsConfig', 'OfsFraternidades', 'Fraternidades'
  ], []);

  // Módulos web que actualmente son exclusivos de JUFRA Pomalca (hasta habilitar páginas independientes a otras fraternidades)
  const modulosWebPomalca = useMemo(() => [
    'Solicitudes', 'Redes', 'GaleriaWeb', 'QuienesSomos', 'WebConfig', 'Campanas', 'RegistrosMascotas'
  ], []);

  // Módulos reservados exclusivamente para el Consejo Local y Administradores
  const modulosConsejo = useMemo(() => [
    'HistorialHermanos', 'Consejo', 'Actas', 'Finanzas', 'Inventario', 'Solicitudes', 'Redes', 
    'GaleriaWeb', 'QuienesSomos', 'WebConfig', 'Campanas', 'RegistrosMascotas', 
    'MiPortalWeb', 'OfsConfig', 'OfsFraternidades', 'Fraternidades', 'Comunicacion', 'Mensajes', 'Asistente'
  ], []);

  // Obtener el tab activo de la URL con protección de rol y fraternidad
  const activeTab = useMemo(() => {
    const segments = location.pathname.split('/');
    const lastSegment = segments[segments.length - 1];
    
    if (lastSegment === 'dashboard' || !lastSegment) return 'Dashboard';
    
    const foundModule = modules.find(m => m.id.toLowerCase() === lastSegment.toLowerCase());
    if (!foundModule) return 'Dashboard';
    if (!esConsejo && modulosConsejo.includes(foundModule.id)) return 'Dashboard';
    if (!esSuperAdmin && modulosNacionales.includes(foundModule.id)) return 'Dashboard';
    if (!isPomalca && modulosWebPomalca.includes(foundModule.id)) return 'Dashboard';
    return foundModule.id;
  }, [location.pathname, esConsejo, esSuperAdmin, isPomalca, modulosConsejo, modulosNacionales, modulosWebPomalca]);

  const setActiveTab = (tabId) => {
    if (!esConsejo && modulosConsejo.includes(tabId)) {
      navigate('/dashboard');
      return;
    }
    if (!esSuperAdmin && modulosNacionales.includes(tabId)) {
      navigate('/dashboard');
      return;
    }
    if (!isPomalca && modulosWebPomalca.includes(tabId)) {
      navigate('/dashboard');
      return;
    }
    if (tabId === 'Dashboard') navigate('/dashboard');
    else navigate(`/dashboard/${tabId.toLowerCase()}`);
  };
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const loadNavBadges = async () => {
      try {
        const requests = [api.get('/mensajes/conversaciones')];
        if (esConsejo) {
          requests.push(api.get('/hermanos?pendientes=true'));
          requests.push(api.get('/accesos/resumen'));
        }
        const [chatRes, hermRes, accRes] = await Promise.allSettled(requests);
        if (!active) return;

        let unreadChat = 0;
        if (chatRes?.status === 'fulfilled' && Array.isArray(chatRes.value?.data?.conversaciones)) {
          unreadChat = chatRes.value.data.conversaciones.reduce((sum, c) => sum + (Number(c.unreadCount) || 0), 0);
        }

        let pendingHerm = 0;
        if (hermRes?.status === 'fulfilled') {
          pendingHerm = Number(hermRes.value?.data?.count ?? hermRes.value?.data?.hermanos?.length ?? 0) || 0;
        }

        if (esConsejo && accRes?.status === 'fulfilled' && accRes.value?.data?.counts) {
          setSolicitudesPendingCount(Number(accRes.value.data.counts.pendientesTotal) || 0);
        }

        setNavBadges({ Hermanos: pendingHerm, Chat: unreadChat });
      } catch {
        // Ignorar silenciosamente errores de contadores
      }
    };
    loadNavBadges();
    return () => { active = false; };
  }, [esConsejo, selectedFraternidadId]);

  const handleAccessCountsUpdated = useCallback((counts) => {
    if (!counts) return;
    if (counts.pendientesTotal !== undefined) {
      const nextTotal = Number(counts.pendientesTotal) || 0;
      setSolicitudesPendingCount((prev) => (prev === nextTotal ? prev : nextTotal));
    }
    if (counts.pendientesPanel !== undefined) {
      const nextPanel = Number(counts.pendientesPanel) || 0;
      setNavBadges((prev) => (prev.Hermanos === nextPanel ? prev : { ...prev, Hermanos: nextPanel }));
    }
  }, []);

  const getModuleById = (id) => modules.find(m => m.id === id);

  const renderNavLink = (mod) => {
    if (!mod) return null;
    const badgeCount = navBadges[mod.id] || 0;
    return (
      <a
        key={mod.id}
        href="#"
        onClick={(e) => {
          e.preventDefault();
          setActiveTab(mod.id);
          setIsSidebarOpen(false);
        }}
        className={`nav-link ${activeTab === mod.id ? 'active' : ''}`}
      >
        <span className="nav-link-content">
          <span style={{ marginRight: '8px', flexShrink: 0 }}>{mod.icon}</span>
          <span className="nav-link-label">{mod.label}</span>
        </span>
        {badgeCount > 0 && <span className="nav-link-badge">{badgeCount}</span>}
      </a>
    );
  };

  const formatSafeDate = (dateStr, fmt = 'dd MMM yyyy') => {
    if (!dateStr) return 'Sin fecha';
    try {
      let parsed;
      if (typeof dateStr === 'string') {
        parsed = dateStr.includes('T') ? parseISO(dateStr) : new Date(dateStr);
      } else if (dateStr instanceof Date) {
        parsed = dateStr;
      } else {
        parsed = new Date(dateStr);
      }
      if (isNaN(parsed.getTime())) return 'Fecha inválida';
      return format(parsed, fmt, { locale: es });
    } catch (err) {
      return 'Error de fecha';
    }
  };



  return (
    <div className="dashboard-layout">
      {isSidebarOpen && (
        <div 
          className="modal-overlay" 
          style={{ zIndex: 1000 }} 
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}
      <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          {esConsejo ? 'JUFRA Admin' : 'JUFRA Fraternidad'}
        </div>

        <nav className="nav-menu">
          {/* GRUPO: GESTIÓN O VIDA FRATERNA */}
          <div className="nav-section-title" style={{ marginTop: 0 }}>
            {esConsejo ? 'GESTIÓN' : 'VIDA FRATERNA'}
          </div>
          {['Dashboard', 'Hermanos', 'HistorialHermanos', 'Consejo', 'Asistencia']
            .filter(id => !( (id === 'Consejo' || id === 'HistorialHermanos') && !esConsejo ))
            .map(id => renderNavLink(getModuleById(id)))}

          {/* GRUPO: VIDA FRATERNA / ESPIRITUALIDAD */}
          <div className="nav-section-title">ESPIRITUALIDAD Y COMUNIDAD</div>
          {['Espiritu', 'Anuncios', 'Eventos', 'Peticiones', 'Mapa', 'Chat', 'Cantos']
            .map(id => renderNavLink(getModuleById(id)))}

          {/* GRUPO: ADMINISTRACIÓN O RECURSOS */}
          <div className="nav-section-title">
            {esConsejo ? 'ADMINISTRACIÓN' : 'RECURSOS Y FORMACIÓN'}
          </div>
          {(esConsejo
            ? ['Servicios', 'Formacion', 'Actas', 'Documentos', 'Finanzas', ...(esAdmin ? ['Inventario'] : []), 'Galeria', 'Mensajes', 'Comunicacion', 'Asistente', 'Perfil']
            : ['Servicios', 'Formacion', 'Documentos', 'Galeria', 'Perfil']
          ).map(id => renderNavLink(getModuleById(id)))}

          {/* GRUPO: GESTIÓN WEB LOCAL (PARA OTRAS FRATERNIDADES O CUANDO SE GESTIONA OTRA SEDE) */}
          {esConsejo && !isPomalca && selectedFraternidadId !== 'all-peru' && (
            <>
              <div className="nav-section-title" style={{ color: '#ea580c' }}>MI WEB LOCAL</div>
              {renderNavLink(getModuleById('MiPortalWeb'))}
            </>
          )}

          {/* GRUPO: GESTIÓN WEB (EXCLUSIVO JUFRA POMALCA HASTA HABILITAR PÁGINAS A OTRAS FRATERNIDADES) */}
          {esConsejo && isPomalca && (
            <>
              <div className="nav-section-title">GESTIÓN WEB (POMALCA)</div>
              {modulosWebPomalca.map(id => renderNavLink(getModuleById(id)))}
            </>
          )}

          {/* GRUPO: ADMINISTRACIÓN NACIONAL (EXCLUSIVO SUPERADMIN / ADMIN NACIONAL) */}
          {esSuperAdmin && (
            <>
              <div className="nav-section-title" style={{ color: '#c2410c', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>🇵🇪</span>
                <span>GESTIÓN NACIONAL</span>
              </div>
              {modulosNacionales.map(id => renderNavLink(getModuleById(id)))}
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: user.rol === 'superadmin' ? '#d97706' : esConsejo ? '#b45309' : '#059669',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              fontSize: '1rem',
              flexShrink: 0,
              boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
            }}>
              {user.rol === 'superadmin' ? '👑' : (user.nombre?.charAt(0) || 'U')}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <p className="user-name" style={{ margin: 0, fontWeight: 700, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', textAlign: 'left' }}>
                {user.nombre} {user.apellido}
              </p>
              <span style={{ fontSize: '0.74rem', color: user.rol === 'superadmin' ? '#d97706' : 'var(--text-muted)', fontWeight: 600 }}>
                {user.rol === 'superadmin' 
                  ? '👑 Super Admin Nacional' 
                  : esConsejo 
                    ? (user.cargo && user.cargo !== 'ninguno' ? `🛡️ ${user.cargo}` : '🛡️ Consejo')
                    : '🕊️ Hermano(a) JUFRA'}
              </span>
            </div>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '8px',
              marginTop: '10px'
            }}
          >
            <button
              type="button"
              onClick={() => {
                setIsSidebarOpen(false);
                navigate('/');
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '8px 10px',
                borderRadius: '10px',
                border: '1px solid #e3d9ce',
                backgroundColor: '#efe8df',
                color: '#2c1e16',
                fontSize: '0.81rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'background-color 0.15s ease'
              }}
            >
              Sitio web
            </button>
            <button
              type="button"
              onClick={onLogout}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '8px 10px',
                borderRadius: '10px',
                border: '1px solid #f2dcd4',
                backgroundColor: '#fbf1ed',
                color: '#a83617',
                fontSize: '0.81rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'background-color 0.15s ease'
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" x2="9" y1="12" y2="12" />
              </svg>
              <span>Salir</span>
            </button>
          </div>
        </div>
      </aside>
      <main className="dashboard-content">
        <div className="mobile-header">
          <div className="sidebar-brand" style={{ padding: 0, border: 'none', fontSize: '1.2rem' }}>
            {esConsejo ? 'JUFRA Admin' : 'JUFRA Fraternidad'}
          </div>
          <button className="hamburger" onClick={() => setIsSidebarOpen(true)}>☰</button>
        </div>
        <header className="content-header flex-responsive" style={{ marginBottom: '1.25rem', gap: '1rem', alignItems: 'center', borderBottom: '1px solid rgba(0,0,0,0.06)', paddingBottom: '0.85rem' }}>
            <div style={{ flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '1rem' }}>
                <span style={{ color: '#78716c', fontWeight: 500 }}>
                  {esConsejo ? 'Gestión' : 'Fraternidad'}
                </span>
                <span style={{ color: '#a8a29e', margin: '0 2px' }}>/</span>
                <span style={{ color: '#1c1917', fontWeight: 700 }}>
                  {modules.find(m => m.id === activeTab)?.label || activeTab}
                </span>
              </div>
              <p style={{ color: '#78716c', fontSize: '0.78rem', margin: '2px 0 0 0', fontWeight: 400 }}>
                {activeFraternidad?.nombre 
                  ? `${activeFraternidad.nombre} (${activeFraternidad.departamento || activeFraternidad.zona || 'Local'})`
                  : (selectedFraternidadId === 'all-peru' ? 'Consolidado Nacional · Todo el Perú' : (user?.fraternidadNombre || 'JUFRA Pomalca'))} · {(() => {
                  const today = new Date();
                  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                  return today.toLocaleDateString('es-ES', options).replace(/^./, str => str.toUpperCase());
                })()}
              </p>
            </div>
            
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <FraternidadSelector user={user} isSidebar={false} />
              {esConsejo && (
                <button
                  type="button"
                  onClick={() => setIsAccessModalOpen(true)}
                  className="header-solicitudes-btn"
                  title={esSuperAdmin ? 'Aprobación de Cuentas, Accesos y Auditoría' : 'Aprobación de Cuentas y Solicitudes'}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                  <span>Solicitudes</span>
                  {solicitudesPendingCount > 0 && (
                    <span className="header-solicitudes-badge">{solicitudesPendingCount}</span>
                  )}
                </button>
              )}
              <a 
                href="/" 
                target="_blank" 
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '32px',
                  padding: '0 12px',
                  borderRadius: '8px',
                  border: '1px solid #e7e5e4',
                  backgroundColor: '#ffffff',
                  color: '#1c1917',
                  fontSize: '0.78rem',
                  fontWeight: 500,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                  boxSizing: 'border-box'
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f5f5f4'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = '#ffffff'}
              >
                Ver web pública
              </a>
            </div>
        </header>

        
        <div className="mt-4" key={selectedFraternidadId || 'all-peru'}>
          <Routes>
          {/* Vistas comunes: Hermanos y Consejo */}
          <Route path="/" element={<DashboardView user={user} formatSafeDate={formatSafeDate} setActiveTab={setActiveTab} ActivityIndicator={ActivityIndicator} />} />
          <Route path="hermanos" element={<HermanosView user={user} formatSafeDate={formatSafeDate} ActivityIndicator={ActivityIndicator} />} />
          <Route path="historialhermanos" element={esConsejo ? <HistorialHermanosView user={user} /> : <Navigate to="/dashboard" replace />} />
          <Route path="anuncios" element={<AnunciosView user={user} formatSafeDate={formatSafeDate} SafeImage={SafeImage} ActivityIndicator={ActivityIndicator} />} />
          <Route path="eventos" element={<EventosView user={user} formatSafeDate={formatSafeDate} SafeImage={SafeImage} ActivityIndicator={ActivityIndicator} />} />
          <Route path="servicios" element={<ServiciosView formatSafeDate={formatSafeDate} SafeImage={SafeImage} ActivityIndicator={ActivityIndicator} />} />
          <Route path="peticiones" element={<PeticionesView user={user} formatSafeDate={formatSafeDate} ActivityIndicator={ActivityIndicator} />} />
          <Route path="formacion" element={<FormacionView formatSafeDate={formatSafeDate} SafeImage={SafeImage} ActivityIndicator={ActivityIndicator} />} />
          <Route path="documentos" element={<DocumentosView formatSafeDate={formatSafeDate} ActivityIndicator={ActivityIndicator} />} />
          <Route path="galeria" element={<GaleriaView formatSafeDate={formatSafeDate} SafeImage={SafeImage} ActivityIndicator={ActivityIndicator} />} />
          <Route path="cantos" element={<CantosView user={user} ActivityIndicator={ActivityIndicator} />} />
          <Route path="asistencia" element={<AsistenciaView user={user} formatSafeDate={formatSafeDate} ActivityIndicator={ActivityIndicator} />} />
          <Route path="mapa" element={<MapaView user={user} ActivityIndicator={ActivityIndicator} setActiveTab={setActiveTab} />} />
          <Route path="chat" element={<MisMensajesView ActivityIndicator={ActivityIndicator} SafeImage={SafeImage} user={user} formatSafeDate={formatSafeDate} />} />
          <Route path="perfil" element={<PerfilView ActivityIndicator={ActivityIndicator} SafeImage={SafeImage} />} />
          <Route path="espiritu" element={<EspirituView user={user} />} />

          {/* Vistas exclusivas de Consejo y Administración */}
          <Route path="actas" element={esConsejo ? <ActasView formatSafeDate={formatSafeDate} ActivityIndicator={ActivityIndicator} /> : <Navigate to="/dashboard" replace />} />
          <Route path="finanzas" element={esConsejo ? <FinanzasView formatSafeDate={formatSafeDate} ActivityIndicator={ActivityIndicator} /> : <Navigate to="/dashboard" replace />} />
          <Route path="inventario" element={esAdmin ? <InventarioView ActivityIndicator={ActivityIndicator} formatSafeDate={formatSafeDate} /> : <Navigate to="/dashboard" replace />} />
          <Route path="solicitudes" element={esConsejo && isPomalca ? <SolicitudesView formatSafeDate={formatSafeDate} /> : <Navigate to="/dashboard" replace />} />
          <Route path="redes" element={esConsejo && isPomalca ? <RedesAdminView /> : <Navigate to="/dashboard" replace />} />
          <Route path="webconfig" element={esConsejo && isPomalca ? <WebConfigView /> : <Navigate to="/dashboard" replace />} />
          <Route path="campanas" element={esConsejo && isPomalca ? <CampaignsAdminView ActivityIndicator={ActivityIndicator} /> : <Navigate to="/dashboard" replace />} />
          <Route path="registrosmascotas" element={esConsejo && isPomalca ? <RegistrosMascotasAdminView /> : <Navigate to="/dashboard" replace />} />
          <Route path="ofsconfig" element={esSuperAdmin ? <OfsConfigView /> : <Navigate to="/dashboard" replace />} />
          <Route path="ofsfraternidades" element={esSuperAdmin ? <OfsFraternidadesAdminView ActivityIndicator={ActivityIndicator} /> : <Navigate to="/dashboard" replace />} />
          <Route path="fraternidades" element={esSuperAdmin ? <FraternidadesAdminView /> : <Navigate to="/dashboard" replace />} />
          <Route path="consejo" element={esConsejo ? <Consejo user={user} /> : <Navigate to="/dashboard" replace />} />
          <Route path="comunicacion" element={esConsejo ? <ComunicacionView ActivityIndicator={ActivityIndicator} /> : <Navigate to="/dashboard" replace />} />
          <Route path="mensajes" element={esConsejo ? <MensajesAdminView ActivityIndicator={ActivityIndicator} formatSafeDate={formatSafeDate} /> : <Navigate to="/dashboard" replace />} />
          <Route path="asistente" element={esConsejo ? <AsistenteIAView /> : <Navigate to="/dashboard" replace />} />
          <Route path="miportalweb" element={esConsejo ? <MiPortalWebView user={user} setActiveTab={setActiveTab} /> : <Navigate to="/dashboard" replace />} />
          <Route path="galeriaweb" element={esConsejo && isPomalca ? <GaleriaWebAdminView /> : <Navigate to="/dashboard" replace />} />
          <Route path="quienessomos" element={esConsejo && isPomalca ? <QuienesSomosView /> : <Navigate to="/dashboard" replace />} />
        </Routes>
        </div>

        {esConsejo && (
          <SolicitudesAccesoModal
            isOpen={isAccessModalOpen}
            onClose={() => setIsAccessModalOpen(false)}
            user={user}
            onCountsUpdated={handleAccessCountsUpdated}
          />
        )}

      </main>
    </div>
  );
};

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ error, errorInfo });
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  componentDidUpdate(prevProps) {
    if (prevProps.locationKey !== this.props.locationKey && this.state.hasError) {
      this.setState({ hasError: false, error: null, errorInfo: null });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <MantenimientoView 
          onRetry={() => this.setState({ hasError: false, error: null, errorInfo: null })} 
        />
      );
    }
    return this.props.children;
  }
}

const ErrorBoundaryWithLocation = ({ children }) => {
  const location = useLocation();
  return (
    <ErrorBoundary locationKey={location.pathname} key={location.pathname}>
      {children}
    </ErrorBoundary>
  );
};

import FloatingChat from './components/FloatingChat';

function App() {
  const [user, setUser] = useState(() => {
    try {
      if (localStorage.getItem('token') && isSessionInactiveExpired()) {
        clearAuthSession();
        return null;
      }
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch(e) {
      console.error("Error al cargar sesión:", e);
      clearAuthSession();
      return null;
    }
  });

  const handleLogout = useCallback(() => {
    clearAuthSession();
    setUser(null);
  }, []);

  // Cerrar sesión automáticamente tras 15 minutos de inactividad (persistente entre pestañas y recargas)
  useEffect(() => {
    if (!user) return undefined;

    if (!localStorage.getItem(LAST_ACTIVITY_KEY)) {
      localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
    }

    let lastWriteAt = 0;

    const checkInactivity = () => {
      if (!localStorage.getItem('token') || isSessionInactiveExpired()) {
        handleLogout();
        return true;
      }
      return false;
    };

    const recordActivity = (force = false) => {
      if (checkInactivity()) return;
      const now = Date.now();
      if (!force && now - lastWriteAt < 15000) return;
      lastWriteAt = now;
      localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    };

    if (checkInactivity()) return undefined;

    const handleImmediateEvent = () => recordActivity(true);
    const handleThrottledEvent = () => recordActivity(false);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkInactivity();
      }
    };
    const handleStorage = (e) => {
      if (e.key === 'token' && !e.newValue) {
        setUser(null);
      }
    };

    const immediateEvents = ['mousedown', 'keydown', 'touchstart', 'click'];
    const throttledEvents = ['mousemove', 'scroll'];

    immediateEvents.forEach((ev) => window.addEventListener(ev, handleImmediateEvent, { passive: true }));
    throttledEvents.forEach((ev) => window.addEventListener(ev, handleThrottledEvent, { passive: true }));
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('storage', handleStorage);

    const intervalId = setInterval(checkInactivity, 30 * 1000);

    return () => {
      immediateEvents.forEach((ev) => window.removeEventListener(ev, handleImmediateEvent));
      throttledEvents.forEach((ev) => window.removeEventListener(ev, handleThrottledEvent));
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('storage', handleStorage);
      clearInterval(intervalId);
    };
  }, [user, handleLogout]);

  return (
    <BrowserRouter>
      <ErrorBoundaryWithLocation>
        <Routes>
          {/* Cara Pública */}
          <Route path="/" element={<LandingView />} />
          <Route path="/mantenimiento" element={<MantenimientoView />} />
          <Route path="/campana" element={<CampaignView />} />
          <Route path="/familia" element={<OfsView />} />
          <Route path="/ofs" element={<TerceraOrdenView />} />
          <Route path="/ofs/chiclayo" element={<OfsChiclayoView />} />
          <Route path="/celebraciones" element={<CelebracionesView />} />
          <Route path="/jufra-peru" element={<JufraPeruView />} />
          <Route path="/jufra-peru/:slug" element={<FraternidadDetailView />} />
          <Route path="/f/:slug" element={<FraternidadDetailView />} />
          
          {/* Panel de Administración (Privado) */}
          <Route path="/admin" element={!user ? <Login onLogin={setUser} /> : <Navigate to="/dashboard" replace />} />
          <Route path="/dashboard/*" element={
            user ? (
              <FraternidadProvider user={user}>
                <Dashboard user={user} onLogout={handleLogout} />
              </FraternidadProvider>
            ) : <Navigate to="/admin" replace />
          } />
          
          {/* Redirección por defecto */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        {/* El Chatbot Flotante Premium */}
        <FloatingChat />
      </ErrorBoundaryWithLocation>
    </BrowserRouter>
  );
}

export default App;
