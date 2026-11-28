import React, { useState, useEffect, useMemo } from 'react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import { getFraternidadSlug } from '../../utils/fraternidadHelper';

export default function MiPortalWebView({ user, setActiveTab }) {
  const { fraternidades, selectedFraternidadId, isSuperAdmin } = useFraternidad();
  
  // Determinar la fraternidad objetivo (si es superadmin usa la seleccionada, si es local usa su propia fraternidad)
  const currentFratId = useMemo(() => {
    if (selectedFraternidadId && selectedFraternidadId !== 'all-peru') {
      return selectedFraternidadId;
    }
    return user?.fraternidadId || user?.fraternidad_id || POMALCA_ID;
  }, [selectedFraternidadId, user]);

  const activeFrat = useMemo(() => {
    return fraternidades.find(f => f.id === currentFratId) || null;
  }, [fraternidades, currentFratId]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('general'); // 'general' | 'redes' | 'medios'

  const [formData, setFormData] = useState({
    parroquia: '',
    contacto: '',
    telefono: '',
    direccion: '',
    horarioReunion: '',
    lema: '',
    descripcion: '',
    enlaceSocial: '',
    instagram: '',
    facebook: '',
    tiktok: '',
    bannerUrl: '',
    logoUrl: ''
  });

  // Cargar datos actuales de la fraternidad
  useEffect(() => {
    const fetchFraternidadData = async () => {
      if (!currentFratId || currentFratId === 'all-peru') {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await api.get(`/fraternidades/${currentFratId}`);
        const f = res.data?.data || activeFrat;
        if (f) {
          setFormData({
            parroquia: f.parroquia || '',
            contacto: f.contacto || '',
            telefono: f.telefono || '',
            direccion: f.direccion || '',
            horarioReunion: f.horarioReunion || f.horario_reunion || '',
            lema: f.lema || '',
            descripcion: f.descripcion || '',
            enlaceSocial: f.enlaceSocial || f.enlace_social || '',
            instagram: f.instagram || '',
            facebook: f.facebook || '',
            tiktok: f.tiktok || '',
            bannerUrl: f.bannerUrl || f.banner_url || '',
            logoUrl: f.logoUrl || f.logo_url || ''
          });
        }
      } catch (err) {
        console.error('Error al cargar datos de fraternidad:', err);
        // Fallback con los datos que ya tenemos en contexto
        if (activeFrat) {
          setFormData({
            parroquia: activeFrat.parroquia || '',
            contacto: activeFrat.contacto || '',
            telefono: activeFrat.telefono || '',
            direccion: activeFrat.direccion || '',
            horarioReunion: activeFrat.horarioReunion || '',
            lema: activeFrat.lema || '',
            descripcion: activeFrat.descripcion || '',
            enlaceSocial: activeFrat.enlaceSocial || '',
            instagram: activeFrat.instagram || '',
            facebook: activeFrat.facebook || '',
            tiktok: activeFrat.tiktok || '',
            bannerUrl: activeFrat.bannerUrl || '',
            logoUrl: activeFrat.logoUrl || ''
          });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchFraternidadData();
  }, [currentFratId, activeFrat]);

  const slug = useMemo(() => {
    return activeFrat ? getFraternidadSlug(activeFrat) : '';
  }, [activeFrat]);

  const publicUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://jufrapomalca.vercel.app';
    return `${origin}/f/${slug}`;
  }, [slug]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(publicUrl);
    Swal.fire({
      icon: 'success',
      title: '¡Enlace Copiado!',
      text: 'El enlace de tu portal público se ha copiado al portapapeles.',
      timer: 2000,
      showConfirmButton: false
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!currentFratId || currentFratId === 'all-peru') {
      Swal.fire({
        icon: 'warning',
        title: 'Selecciona una Fraternidad',
        text: 'Por favor selecciona una fraternidad específica en el menú superior para editar su portal.',
        confirmButtonColor: '#c2410c'
      });
      return;
    }

    setSaving(true);
    try {
      const res = await api.put(`/fraternidades/${currentFratId}`, formData);
      if (res.data?.success) {
        Swal.fire({
          icon: 'success',
          title: '¡Portal Actualizado!',
          text: 'Los cambios ya son visibles en el portal público de tu fraternidad.',
          confirmButtonColor: '#c2410c'
        });
      }
    } catch (err) {
      console.error('Error al guardar datos del portal:', err);
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar',
        text: err?.response?.data?.message || 'No se pudieron guardar los cambios.',
        confirmButtonColor: '#c2410c'
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>⏳</div>
        <p style={{ color: 'var(--text-muted)' }}>Cargando portal de la fraternidad...</p>
      </div>
    );
  }

  if (!activeFrat || currentFratId === 'all-peru') {
    return (
      <div className="glass-card" style={{ padding: '3rem 2rem', textAlign: 'center', maxWidth: '650px', margin: '2rem auto' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🇵🇪</div>
        <h2 style={{ color: 'var(--primary)', marginBottom: '0.8rem' }}>Gestión de Portal Local</h2>
        <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>
          Actualmente tienes seleccionada la vista de <strong>Todo el Perú (Consolidado Nacional)</strong>. 
          Para configurar el portal web de una fraternidad en particular, por favor selecciona una fraternidad específica (por ejemplo: JUFRA Piura, JUFRA Cusco, etc.) en el selector de la barra izquierda.
        </p>
      </div>
    );
  }

  return (
    <div className="animate-fade" style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '3rem' }}>
      {/* Cabecera Principal */}
      <div 
        className="glass-card" 
        style={{ 
          padding: '1.8rem 2rem', 
          marginBottom: '1.8rem', 
          background: 'linear-gradient(135deg, #ffffff 0%, #fff7ed 100%)',
          borderLeft: '5px solid #ea580c',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1.2rem'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#ea580c', letterSpacing: '0.5px' }}>
              🌐 Portal Web Comunitario
            </span>
            <span style={{ fontSize: '0.68rem', background: '#fed7aa', color: '#9a3412', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>
              {activeFrat.departamento || activeFrat.zona || 'Local'}
            </span>
          </div>
          <h1 style={{ margin: 0, fontSize: '1.8rem', color: '#0f172a', fontWeight: 800 }}>
            {activeFrat.nombre}
          </h1>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#64748b' }}>
            Administra la información, templo, redes de contacto y bienvenida que verán los jóvenes en tu portal web.
          </p>
        </div>

        {/* Acciones Rápidas de la Web */}
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button 
            type="button" 
            onClick={handleCopyLink}
            className="btn btn-ghost"
            style={{ fontSize: '0.82rem', padding: '0.6rem 1rem', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <span>📋</span>
            <span>Copiar Enlace</span>
          </button>

          <a 
            href={publicUrl}
            target="_blank" 
            rel="noopener noreferrer"
            className="btn btn-primary"
            style={{ fontSize: '0.82rem', padding: '0.6rem 1.1rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <span>🚀</span>
            <span>Ver Portal Público</span>
          </a>
        </div>
      </div>

      {/* Tarjeta con enlace compartible */}
      <div 
        style={{ 
          background: '#f8fafc', 
          border: '1px solid #e2e8f0', 
          borderRadius: '10px', 
          padding: '10px 16px', 
          marginBottom: '1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px'
        }}
      >
        <div style={{ fontSize: '0.82rem', color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          <strong>URL de tu Portal:</strong> <span style={{ color: '#0284c7', textDecoration: 'underline' }}>{publicUrl}</span>
        </div>
        <button 
          type="button"
          onClick={handleCopyLink}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ea580c', fontWeight: 600, fontSize: '0.8rem', flexShrink: 0 }}
        >
          Copiar
        </button>
      </div>

      {/* Pestañas de Edición */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem' }}>
        <button
          type="button"
          onClick={() => setActiveSubTab('general')}
          style={{
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            background: activeSubTab === 'general' ? '#ea580c' : 'transparent',
            color: activeSubTab === 'general' ? '#ffffff' : '#64748b',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          🏛️ Templo & Reseña
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('redes')}
          style={{
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            background: activeSubTab === 'redes' ? '#ea580c' : 'transparent',
            color: activeSubTab === 'redes' ? '#ffffff' : '#64748b',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          📱 Redes & Contacto WhatsApp
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('medios')}
          style={{
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            background: activeSubTab === 'medios' ? '#ea580c' : 'transparent',
            color: activeSubTab === 'medios' ? '#ffffff' : '#64748b',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          🎨 Banner & Logo
        </button>
      </div>

      {/* Formulario Principal */}
      <form onSubmit={handleSave}>
        {activeSubTab === 'general' && (
          <div className="glass-card" style={{ padding: '2rem', marginBottom: '1.5rem' }}>
            <h3 style={{ marginTop: 0, marginBottom: '1.2rem', color: '#0f172a', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🏛️</span>
              <span>Identidad de la Fraternidad & Sede</span>
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.2rem', marginBottom: '1.2rem' }}>
              <div className="input-group">
                <label style={{ fontWeight: 600, fontSize: '0.85rem', color: '#334155' }}>Parroquia / Capilla / Convento</label>
                <input 
                  type="text" 
                  value={formData.parroquia} 
                  onChange={e => setFormData({ ...formData, parroquia: e.target.value })}
                  placeholder="ej: Parroquia San Francisco de Asís"
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div className="input-group">
                <label style={{ fontWeight: 600, fontSize: '0.85rem', color: '#334155' }}>Dirección de la Sede</label>
                <input 
                  type="text" 
                  value={formData.direccion} 
                  onChange={e => setFormData({ ...formData, direccion: e.target.value })}
                  placeholder="ej: Jr. San Martín 245, Centro"
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.2rem', marginBottom: '1.2rem' }}>
              <div className="input-group">
                <label style={{ fontWeight: 600, fontSize: '0.85rem', color: '#334155' }}>Horario de Reunión Semanal</label>
                <input 
                  type="text" 
                  value={formData.horarioReunion} 
                  onChange={e => setFormData({ ...formData, horarioReunion: e.target.value })}
                  placeholder="ej: Sábados 4:30 PM a 7:00 PM"
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div className="input-group">
                <label style={{ fontWeight: 600, fontSize: '0.85rem', color: '#334155' }}>Lema o Frase Fraterna</label>
                <input 
                  type="text" 
                  value={formData.lema} 
                  onChange={e => setFormData({ ...formData, lema: e.target.value })}
                  placeholder="ej: Paz y Bien en el corazón de nuestra juventud"
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
            </div>

            <div className="input-group" style={{ marginBottom: '1rem' }}>
              <label style={{ fontWeight: 600, fontSize: '0.85rem', color: '#334155' }}>
                Reseña de la Fraternidad & Mensaje de Bienvenida a Nuevos Jóvenes
              </label>
              <textarea 
                rows="5"
                value={formData.descripcion} 
                onChange={e => setFormData({ ...formData, descripcion: e.target.value })}
                placeholder="Cuenta brevemente cuándo nació la fraternidad, cuál es su carisma y cómo reciben a los jóvenes que desean integrarse..."
                style={{ padding: '0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', width: '100%', boxSizing: 'border-box', fontFamily: 'inherit' }}
              />
            </div>
          </div>
        )}

        {activeSubTab === 'redes' && (
          <div className="glass-card" style={{ padding: '2rem', marginBottom: '1.5rem' }}>
            <h3 style={{ marginTop: 0, marginBottom: '1.2rem', color: '#0f172a', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>📱</span>
              <span>Canales de Contacto Directo & Redes Sociales</span>
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.2rem', marginBottom: '1.2rem' }}>
              <div className="input-group">
                <label style={{ fontWeight: 600, fontSize: '0.85rem', color: '#334155' }}>Hermano(a) Coordinador o Contacto</label>
                <input 
                  type="text" 
                  value={formData.contacto} 
                  onChange={e => setFormData({ ...formData, contacto: e.target.value })}
                  placeholder="ej: Hno. Carlos Mendoza"
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div className="input-group">
                <label style={{ fontWeight: 600, fontSize: '0.85rem', color: '#334155' }}>
                  WhatsApp de Contacto Oficial (Celular)
                </label>
                <input 
                  type="text" 
                  value={formData.telefono} 
                  onChange={e => setFormData({ ...formData, telefono: e.target.value })}
                  placeholder="ej: +51 987654321"
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
                <span style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '4px' }}>
                  Los jóvenes interesados que visiten tu portal podrán escribirte directo por WhatsApp a este número.
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.2rem', marginBottom: '1.2rem' }}>
              <div className="input-group">
                <label style={{ fontWeight: 600, fontSize: '0.85rem', color: '#334155' }}>Instagram Oficial</label>
                <input 
                  type="text" 
                  value={formData.instagram} 
                  onChange={e => setFormData({ ...formData, instagram: e.target.value })}
                  placeholder="ej: @jufra_piura o link completo"
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div className="input-group">
                <label style={{ fontWeight: 600, fontSize: '0.85rem', color: '#334155' }}>Facebook Oficial</label>
                <input 
                  type="text" 
                  value={formData.facebook} 
                  onChange={e => setFormData({ ...formData, facebook: e.target.value })}
                  placeholder="ej: https://facebook.com/jufrapiura"
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.2rem' }}>
              <div className="input-group">
                <label style={{ fontWeight: 600, fontSize: '0.85rem', color: '#334155' }}>TikTok Oficial (Opcional)</label>
                <input 
                  type="text" 
                  value={formData.tiktok} 
                  onChange={e => setFormData({ ...formData, tiktok: e.target.value })}
                  placeholder="ej: @jufrapiura"
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div className="input-group">
                <label style={{ fontWeight: 600, fontSize: '0.85rem', color: '#334155' }}>Enlace Principal / Linktree (Opcional)</label>
                <input 
                  type="text" 
                  value={formData.enlaceSocial} 
                  onChange={e => setFormData({ ...formData, enlaceSocial: e.target.value })}
                  placeholder="ej: https://linktr.ee/jufrapiura"
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
            </div>
          </div>
        )}

        {activeSubTab === 'medios' && (
          <div className="glass-card" style={{ padding: '2rem', marginBottom: '1.5rem' }}>
            <h3 style={{ marginTop: 0, marginBottom: '1.2rem', color: '#0f172a', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🎨</span>
              <span>Banner de Portada & Logo de la Fraternidad</span>
            </h3>

            <div className="input-group" style={{ marginBottom: '1.2rem' }}>
              <label style={{ fontWeight: 600, fontSize: '0.85rem', color: '#334155' }}>URL de Foto de Portada / Banner</label>
              <input 
                type="text" 
                value={formData.bannerUrl} 
                onChange={e => setFormData({ ...formData, bannerUrl: e.target.value })}
                placeholder="ej: https://res.cloudinary.com/.../portada.jpg"
                style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <span style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '4px' }}>
                Imagen horizontal representativa de tu fraternidad (resolución recomendada: 1200x500px).
              </span>
            </div>

            <div className="input-group">
              <label style={{ fontWeight: 600, fontSize: '0.85rem', color: '#334155' }}>URL del Logo o Escudo Fraterno</label>
              <input 
                type="text" 
                value={formData.logoUrl} 
                onChange={e => setFormData({ ...formData, logoUrl: e.target.value })}
                placeholder="ej: https://res.cloudinary.com/.../escudo.png"
                style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <span style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '4px' }}>
                Logo en formato cuadrado o circular, preferiblemente con fondo transparente (PNG).
              </span>
            </div>
          </div>
        )}

        {/* Botón Guardar Cambios */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
          <button 
            type="submit" 
            disabled={saving}
            className="btn btn-primary"
            style={{ padding: '0.8rem 2rem', fontSize: '0.95rem', fontWeight: 700 }}
          >
            {saving ? 'Guardando Cambios...' : '💾 Guardar Cambios del Portal'}
          </button>
        </div>
      </form>

      {/* Bloque de Accesos Rápidos para contenido vivo */}
      <div 
        style={{ 
          marginTop: '2.5rem', 
          padding: '1.5rem', 
          background: '#ffffff', 
          border: '1px solid #e2e8f0', 
          borderRadius: '12px' 
        }}
      >
        <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem', color: '#0f172a' }}>
          ⚡ Publicar contenido en tu Portal Web:
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div 
            onClick={() => setActiveTab && setActiveTab('Anuncios')}
            style={{ padding: '1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #cbd5e1', cursor: 'pointer' }}
          >
            <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>📢</div>
            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>Publicar Noticia</div>
            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Aparece en los comunicados de tu web</div>
          </div>

          <div 
            onClick={() => setActiveTab && setActiveTab('Eventos')}
            style={{ padding: '1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #cbd5e1', cursor: 'pointer' }}
          >
            <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>📅</div>
            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>Programar Evento</div>
            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Aparece en la agenda de tu web</div>
          </div>

          <div 
            onClick={() => setActiveTab && setActiveTab('Galeria')}
            style={{ padding: '1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #cbd5e1', cursor: 'pointer' }}
          >
            <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>🖼️</div>
            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>Subir Fotos</div>
            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Alimenta la galería de tu fraternidad</div>
          </div>

          <div 
            onClick={() => setActiveTab && setActiveTab('Hermanos')}
            style={{ padding: '1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #cbd5e1', cursor: 'pointer' }}
          >
            <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>🙋</div>
            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>Nuevos Postulantes</div>
            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Revisa y aprueba solicitudes recibidas</div>
          </div>
        </div>
      </div>
    </div>
  );
}
