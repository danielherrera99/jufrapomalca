import { getImageUrl } from '../../config/api';
import React, { useState, useEffect } from 'react';
import api from '../../config/api';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

const PerfilView = ({ ActivityIndicator, SafeImage }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const [profileData, setProfileData] = useState({});
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [walletData, setWalletData] = useState(null);

  const formatSafeDate = (dateStr, fmt = 'dd MMM yyyy') => {
    if (!dateStr) return 'Sin fecha';
    try {
      let parsed = typeof dateStr === 'string' ? (dateStr.includes('T') ? parseISO(dateStr) : new Date(dateStr)) : dateStr;
      if (isNaN(parsed)) return 'Fecha inválida';
      return format(parsed, fmt, { locale: es });
    } catch {
      return 'Fecha inválida';
    }
  };

  const getSafeDateForInput = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '';
      return d.toISOString().split('T')[0];
    } catch {
      return '';
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get('/auth/perfil');
      setData(response.data.usuario || response.data);
    } catch (error) {
      console.error('Error fetching perfil:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdatePerfil = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/perfil', profileData);
      if (profileData.nuevaFotoFile) {
        const formData = new FormData();
        formData.append('foto', profileData.nuevaFotoFile);
        await api.post('/auth/foto', formData);
      }
      alert('Perfil actualizado con éxito ✅');
      setIsProfileEditing(false);
      fetchData();
    } catch (err) {
      alert('Error al actualizar perfil: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleAddToWallet = async () => {
    setWalletLoading(true);
    try {
      const response = await api.get('/auth/wallet-pass');
      setWalletData(response.data);
      if (response.data.isConfigured && response.data.saveUrl) {
        window.open(response.data.saveUrl, '_blank');
      } else {
        // Mostrar vista previa interactiva y guía
        setWalletModalOpen(true);
      }
    } catch (err) {
      console.error('Error al generar pase de Google Wallet:', err);
      // Fallback a vista previa local
      setWalletData({
        isConfigured: false,
        passPreview: {
          titulo: 'JUVENTUD FRANCISCANA DEL PERÚ',
          nombre: `${user.nombre || ''} ${user.apellido || ''}`.trim(),
          fraternidad: user.fraternidadNombre || 'JUFRA Pomalca',
          cargo: user.cargo || 'Hermano(a)',
          etapa: user.etapaFormacion || 'JUFRA',
          sede: 'Parroquia San Martín de Porres'
        }
      });
      setWalletModalOpen(true);
    } finally {
      setWalletLoading(false);
    }
  };

  const user = data || {};
  if (loading) return <div style={{ textAlign: 'center', padding: '3rem' }}><ActivityIndicator /> Cargando tu perfil...</div>;

  return (
    <div className="animate-fade" style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div className="glass-card" style={{ padding: '0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* Cabecera del Perfil */}
        <div style={{ background: 'linear-gradient(135deg, var(--primary), var(--secondary))', height: '140px', position: 'relative' }}>
           <div style={{ position: 'absolute', bottom: '-50px', left: '40px', width: '120px', height: '120px', borderRadius: '50%', border: '5px solid white', background: 'white', overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
              <SafeImage src={user.foto} style={{ width: '100%', height: '100%' }} />
           </div>
        </div>
        
        <div style={{ padding: '60px 40px 40px 40px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h1 style={{ fontSize: '2.2rem', margin: 0, color: 'var(--text-main)' }}>{user.nombre} {user.apellido}</h1>
              <p style={{ fontSize: '1.1rem', color: 'var(--primary)', fontWeight: 'bold', textTransform: 'uppercase', marginTop: '4px' }}>🛡️ {user.cargo || 'Hermano de Fraternidad'}</p>
              <span style={{ fontSize: '0.85rem', background: '#E0E7FF', color: '#3730A3', padding: '4px 12px', borderRadius: '20px', fontWeight: 'bold', marginTop: '10px', display: 'inline-block' }}>
                 {user.etapaFormacion ? user.etapaFormacion.toUpperCase() : 'JUFRA'}
              </span>
            </div>
            <button 
              onClick={() => { setIsProfileEditing(!isProfileEditing); setProfileData({...user}); }} 
              className="btn zoom-hover" 
              style={{ background: 'var(--surface)', border: '1px solid var(--border)', fontWeight: 'bold' }}
            >
              {isProfileEditing ? 'Cancelar Edición' : '✏️ Editar mi Información'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: isProfileEditing ? '1fr' : 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2.5rem', marginTop: '3rem' }}>
            
            {/* Formulario de Edición o Info Estática */}
            {isProfileEditing ? (
              <form onSubmit={handleUpdatePerfil} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                 <div className="input-group">
                    <label>Nombre(s)</label>
                    <input type="text" value={profileData.nombre || ''} onChange={e => setProfileData({...profileData, nombre: e.target.value})} required />
                 </div>
                 <div className="input-group">
                    <label>Apellido(s)</label>
                    <input type="text" value={profileData.apellido || ''} onChange={e => setProfileData({...profileData, apellido: e.target.value})} required />
                 </div>
                 <div className="input-group">
                    <label>Correo Electrónico</label>
                    <input type="email" value={profileData.email || ''} onChange={e => setProfileData({...profileData, email: e.target.value})} placeholder="ej: nombre@gmail.com" />
                 </div>
                 <div className="input-group">
                    <label>Teléfono de Contacto</label>
                    <input type="text" value={profileData.telefono || ''} onChange={e => setProfileData({...profileData, telefono: e.target.value})} />
                 </div>
                 <div className="input-group">
                    <label>Contacto Emergencia (Nombre)</label>
                    <input type="text" value={profileData.nombreContactoEmergencia || ''} onChange={e => setProfileData({...profileData, nombreContactoEmergencia: e.target.value})} placeholder="Ej: Papá / Mamá" />
                 </div>
                 <div className="input-group">
                    <label>Número de Emergencia</label>
                    <input type="text" value={profileData.contactoEmergencia || ''} onChange={e => setProfileData({...profileData, contactoEmergencia: e.target.value})} placeholder="+123456789" />
                 </div>
                 <div className="input-group">
                    <label>Fecha de Nacimiento</label>
                    <input type="date" value={getSafeDateForInput(profileData.fechaNacimiento)} onChange={e => setProfileData({...profileData, fechaNacimiento: e.target.value})} />
                 </div>
                 <div className="input-group">
                    <label>Cambiar Foto de Perfil</label>
                    <input type="file" accept="image/*" onChange={e => setProfileData({...profileData, nuevaFotoFile: e.target.files[0]})} />
                 </div>
                 <div className="input-group" style={{ gridColumn: 'span 2' }}>
                    <label>Nueva Contraseña (Dejar vacío si no deseas cambiarla)</label>
                    <input type="password" placeholder="Mínimo 6 caracteres" value={profileData.password || ''} onChange={e => setProfileData({...profileData, password: e.target.value})} />
                 </div>
                 <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                    <button type="submit" className="btn btn-primary" style={{ padding: '1rem 3rem', fontSize: '1.1rem' }}>💾 Guardar mis Cambios</button>
                 </div>
              </form>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.2rem', background: 'rgba(0,0,0,0.02)', borderRadius: '12px' }}>
                     <span style={{ fontSize: '1.5rem' }}>📧</span>
                     <div>
                       <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Email Institucional</p>
                       <p style={{ margin: 0, fontWeight: 'bold' }}>{user.email || 'No registrado'}</p>
                     </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.2rem', background: 'rgba(0,0,0,0.02)', borderRadius: '12px' }}>
                     <span style={{ fontSize: '1.5rem' }}>📱</span>
                     <div>
                       <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Teléfono / WhatsApp</p>
                       <p style={{ margin: 0, fontWeight: 'bold' }}>{user.telefono || 'Sin registrar'}</p>
                     </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.2rem', background: 'rgba(0,0,0,0.02)', borderRadius: '12px' }}>
                     <span style={{ fontSize: '1.5rem' }}>🆘</span>
                     <div>
                       <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Emergencia ({user.nombreContactoEmergencia || 'Contacto'})</p>
                       <p style={{ margin: 0, fontWeight: 'bold' }}>{user.contactoEmergencia || 'Sin registrar'}</p>
                     </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.2rem', background: 'rgba(0,0,0,0.02)', borderRadius: '12px' }}>
                     <span style={{ fontSize: '1.5rem' }}>🎂</span>
                     <div>
                       <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Cumpleaños</p>
                       <p style={{ margin: 0, fontWeight: 'bold' }}>{formatSafeDate(user.fechaNacimiento, 'dd MMMM yyyy')}</p>
                     </div>
                  </div>
                </div>

                {/* QR de Identidad */}
                <div style={{ textAlign: 'center', padding: '2rem', background: 'var(--surface)', borderRadius: '20px', border: '2px dashed var(--border)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                   <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--primary)' }}>🆔 Mi Credencial Digital</h3>
                   {user.codigoQR ? (
                     <img src={getImageUrl(user.codigoQR)} style={{ width: '180px', height: '180px', marginBottom: '0.75rem', borderRadius: '10px', boxShadow: '0 4px 10px rgba(0,0,0,0.06)' }} alt="QR Identidad" />
                   ) : (
                     <div style={{ width: '180px', height: '180px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5', marginBottom: '0.75rem', borderRadius: '10px' }}><ActivityIndicator /></div>
                   )}
                   <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>Usa este QR para marcar asistencia en reuniones de fraternidad.</p>
                   
                   <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '100%', maxWidth: '280px' }}>
                     <button 
                       onClick={() => { const link = document.createElement('a'); link.href = user.codigoQR; link.download = `QR_${user.nombre}.png`; link.click(); }} 
                       style={{ background: 'none', border: '1px solid var(--primary)', color: 'var(--primary)', padding: '8px 15px', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.88rem' }}
                     >
                       📥 Descargar imagen QR
                     </button>

                     {/* Botón Oficial Google Wallet */}
                     <button
                       onClick={handleAddToWallet}
                       disabled={walletLoading}
                       style={{
                         background: '#111827',
                         color: '#ffffff',
                         border: '1px solid #374151',
                         padding: '10px 18px',
                         borderRadius: '9999px',
                         cursor: 'pointer',
                         fontWeight: 600,
                         fontSize: '0.92rem',
                         display: 'flex',
                         alignItems: 'center',
                         justifyContent: 'center',
                         gap: '10px',
                         boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                         transition: 'all 0.2s ease',
                         opacity: walletLoading ? 0.7 : 1
                       }}
                     >
                       {walletLoading ? (
                         <span>Generando pase...</span>
                       ) : (
                         <>
                           <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                             <rect width="24" height="24" rx="5" fill="#1e293b"/>
                             <path d="M4 8C4 6.89543 4.89543 6 6 6H18C19.1046 6 20 6.89543 20 8V9H4V8Z" fill="#EA4335"/>
                             <path d="M4 11H20V12C20 13.1046 19.1046 14 18 14H6C4.89543 14 4 13.1046 4 12V11Z" fill="#4285F4"/>
                             <circle cx="16" cy="15" r="3" fill="#FBBC04"/>
                             <path d="M6 14H18C19.1046 14 20 14.8954 20 16V17C20 18.1046 19.1046 19 18 19H6C4.89543 19 4 18.1046 4 17V16C4 14.8954 4.89543 14 6 14Z" fill="#34A853"/>
                           </svg>
                           <span>Añadir a Google Wallet</span>
                         </>
                       )}
                     </button>
                   </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* MODAL VISTA PREVIA INTERACTIVA DE GOOGLE WALLET */}
      {walletModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem',
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '24px',
            maxWidth: '460px',
            width: '100%',
            overflow: 'hidden',
            boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
            animation: 'fadeScale 0.25s ease'
          }}>
            {/* Header Modal */}
            <div style={{ padding: '1.25rem 1.5rem', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.2rem' }}>📱</span>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>Google Wallet Pass</h3>
              </div>
              <button 
                onClick={() => setWalletModalOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.4rem', cursor: 'pointer', color: '#64748b' }}
              >
                ✕
              </button>
            </div>

            {/* Contenido Modal: Simulación del Carnet de Google Wallet */}
            <div style={{ padding: '1.5rem' }}>
              <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: '#475569', textAlign: 'center' }}>
                Vista previa del <strong>Carnet Digital Oficial JUFRA</strong> en Google Wallet:
              </p>

              {/* Tarjeta Franciscana en Google Wallet */}
              <div style={{
                background: 'linear-gradient(145deg, #451a03, #291002)',
                borderRadius: '20px',
                padding: '1.5rem',
                color: '#ffffff',
                boxShadow: '0 10px 25px rgba(69, 26, 3, 0.35)',
                position: 'relative'
              }}>
                {/* Top Bar */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
                  <div>
                    <span style={{ fontSize: '0.72rem', letterSpacing: '1px', textTransform: 'uppercase', color: '#fef3c7', fontWeight: 600 }}>
                      JUVENTUD FRANCISCANA
                    </span>
                    <h4 style={{ margin: '2px 0 0 0', fontSize: '0.95rem', color: '#ffffff', fontWeight: 700 }}>
                      {user.fraternidadNombre || 'JUFRA Pomalca'}
                    </h4>
                  </div>
                  <div style={{ fontSize: '1.6rem' }}>☦️</div>
                </div>

                {/* Titular */}
                <div style={{ marginBottom: '1.2rem' }}>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#d6d3d1' }}>HERMANO(A)</p>
                  <h2 style={{ margin: '2px 0 0 0', fontSize: '1.35rem', fontWeight: 800, color: '#ffffff' }}>
                    {user.nombre} {user.apellido}
                  </h2>
                </div>

                {/* Datos en columnas */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.2rem', background: 'rgba(255,255,255,0.06)', padding: '10px', borderRadius: '12px' }}>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.68rem', color: '#fde68a', fontWeight: 600 }}>CARGO</p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', fontWeight: 700 }}>
                      {user.cargo && user.cargo !== 'ninguno' ? user.cargo.toUpperCase() : 'HERMANO DE BASE'}
                    </p>
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.68rem', color: '#fde68a', fontWeight: 600 }}>ETAPA FORMATIVA</p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', fontWeight: 700 }}>
                      {user.etapaFormacion ? user.etapaFormacion.toUpperCase() : 'JUFRA'}
                    </p>
                  </div>
                </div>

                {/* QR Central de Google Wallet */}
                <div style={{ background: '#ffffff', borderRadius: '14px', padding: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '0 auto', width: 'fit-content' }}>
                  {user.codigoQR ? (
                    <img src={getImageUrl(user.codigoQR)} style={{ width: '130px', height: '130px' }} alt="QR Google Wallet" />
                  ) : (
                    <div style={{ width: '130px', height: '130px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#333' }}>QR Asistencia</div>
                  )}
                  <span style={{ fontSize: '0.7rem', color: '#475569', fontWeight: 700, marginTop: '4px' }}>
                    {user.documento || user.username || 'ASISTENCIA JUFRA'}
                  </span>
                </div>

                {/* Geofencing Badge */}
                <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '0.75rem', color: '#cbd5e1' }}>
                  <span>📍 Notificación automática al llegar al templo</span>
                </div>
              </div>

              {/* Guía informativa si las claves no están en .env */}
              {!walletData?.isConfigured && (
                <div style={{ marginTop: '1.25rem', padding: '0.9rem', background: '#eff6ff', borderRadius: '12px', border: '1px solid #bfdbfe', fontSize: '0.78rem', color: '#1e40af' }}>
                  <p style={{ margin: '0 0 4px 0', fontWeight: 700 }}>ℹ️ Activación con Google Pay:</p>
                  <p style={{ margin: 0 }}>
                    El pase ya está generado y formateado. Para emitir el enlace directo en vivo con Google Pay Console, se configuran las variables <code>GOOGLE_WALLET_ISSUER_ID</code> y la clave de la Service Account en el servidor.
                  </p>
                </div>
              )}
            </div>

            <div style={{ padding: '1rem 1.5rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                onClick={() => setWalletModalOpen(false)}
                className="btn btn-primary"
                style={{ padding: '8px 24px', fontSize: '0.9rem' }}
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

export default PerfilView;
