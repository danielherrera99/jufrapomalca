import React, { useState, useEffect } from 'react';
import {
  X,
  Eye,
  Heart,
  MessageSquare,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import GaleriaCoverArt from './GaleriaCoverArt';
import { getImageUrl } from '../config/api';

const COVER_ROTATION = [
  'recuerdos',
  'espiritualidad',
  'general',
  'eventos',
  'apostolado',
  'retiro',
];

export function pickCoverCategory(seed = 0) {
  const str = String(seed ?? 0);
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return COVER_ROTATION[hash % COVER_ROTATION.length];
}

export function formatSocialDate(rawDate, fallback = '') {
  if (!rawDate) return fallback || 'Reciente';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return fallback || String(rawDate);
  const datePart = parsed.toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timePart = parsed.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
}

export function SocialPostCover({ imageUrl, seed, height = 148, badgeLabel = '' }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  const resolvedUrl = imageUrl ? getImageUrl(imageUrl) : '';
  const showRealImg = Boolean(resolvedUrl && !imgFailed);
  const fallbackCategory = pickCoverCategory(seed);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height,
        overflow: 'hidden',
        backgroundColor: '#faf6f0',
      }}
    >
      {showRealImg ? (
        <img
          src={resolvedUrl}
          alt={badgeLabel || 'Publicación JUFRA'}
          onError={() => setImgFailed(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        <GaleriaCoverArt categoria={fallbackCategory} height="100%" />
      )}
      {badgeLabel && (
        <span
          style={{
            position: 'absolute',
            top: '8px',
            left: '8px',
            backgroundColor: '#1c140f',
            color: '#ffffff',
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '0.04em',
            padding: '3px 8px',
            borderRadius: '6px',
            textTransform: 'uppercase',
          }}
        >
          {badgeLabel}
        </span>
      )}
    </div>
  );
}

const MODAL_PLATFORM_TABS = [
  { id: 'tiktok', label: 'TikTok' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'facebook', label: 'Facebook' },
];

export function RedesCurationModal({
  isOpen,
  platform,
  posts,
  loading,
  onClose,
  onSwitchPlatform,
  onTogglePost,
}) {
  if (!isOpen) return null;

  const activeTabMeta =
    MODAL_PLATFORM_TABS.find((t) => t.id === platform) || MODAL_PLATFORM_TABS[0];

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(28, 20, 15, 0.55)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '20px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '900px',
          maxHeight: '88vh',
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          border: '1px solid #e8dfd6',
          boxShadow: '0 24px 60px rgba(28, 20, 15, 0.28)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header with inline platform switcher */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '18px 24px',
            borderBottom: '1px solid #f0e8df',
            backgroundColor: '#ffffff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <h3
              style={{
                margin: 0,
                fontSize: '1.18rem',
                fontWeight: 700,
                color: '#7c3215',
              }}
            >
              Publicaciones de {activeTabMeta.label}
            </h3>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              {MODAL_PLATFORM_TABS.map((tab) => {
                const isActive = tab.id === platform;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSwitchPlatform(tab.id)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '8px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: isActive ? '1px solid #7c3215' : '1px solid #e6ddd4',
                      backgroundColor: isActive ? '#7c3215' : '#ffffff',
                      color: isActive ? '#ffffff' : '#5e5045',
                      transition: 'all 0.15s',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '7px 18px',
              borderRadius: '999px',
              border: 'none',
              backgroundColor: '#b91c1c',
              color: '#ffffff',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cerrar
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '22px 24px', overflowY: 'auto', flex: 1 }}>
          {loading ? (
            <div style={{ padding: '56px 20px', textAlign: 'center', color: '#8a7a6e' }}>
              Cargando publicaciones de {activeTabMeta.label}...
            </div>
          ) : posts.length === 0 ? (
            <div style={{ padding: '56px 20px', textAlign: 'center', color: '#8a7a6e' }}>
              No hay publicaciones sincronizadas o registradas para {activeTabMeta.label}.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))',
                gap: '16px',
              }}
            >
              {posts.map((post, idx) => {
                const isActivo = Boolean(post.activo);
                const isEnTodos = Boolean(post.mostrar_en_todos);
                const postId = post.post_id || post.id;

                return (
                  <div
                    key={postId || idx}
                    style={{
                      borderRadius: '14px',
                      border: '1px solid #ece3da',
                      backgroundColor: '#ffffff',
                      padding: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <div style={{ borderRadius: '10px', overflow: 'hidden', marginBottom: '10px' }}>
                        <SocialPostCover
                          imageUrl={post.imagen_url}
                          seed={post.titulo || postId || idx}
                          height={136}
                        />
                      </div>

                      <p
                        style={{
                          margin: '0 0 6px 0',
                          fontSize: '0.84rem',
                          fontWeight: 600,
                          color: '#1c140f',
                          lineHeight: 1.4,
                          display: '-webkit-box',
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          minHeight: '52px',
                        }}
                      >
                        {post.titulo || 'Sin título ni descripción'}
                      </p>

                      <p style={{ margin: 0, fontSize: '0.74rem', color: '#9c8c80' }}>
                        {formatSocialDate(post.fecha_publicacion)}
                      </p>
                    </div>

                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: '0.78rem',
                          color: '#5c4d42',
                          padding: '6px 0 10px 0',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Eye size={13} color="#786b60" />
                          {Number(post.vistas || 0).toLocaleString()}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Heart size={13} color="#c2410c" />
                          {Number(post.likes || 0).toLocaleString()}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <MessageSquare size={13} color="#0284c7" />
                          {Number(post.comentarios || 0).toLocaleString()}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: '8px',
                          marginBottom: '8px',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => onTogglePost(post, 'activo')}
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: 'none',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            backgroundColor: isActivo ? '#15803d' : '#f1ebe4',
                            color: isActivo ? '#ffffff' : '#3a2e26',
                          }}
                        >
                          {isActivo ? 'Ocultar Web' : 'Mostrar Web'}
                        </button>

                        <a
                          href={post.url && post.url !== '#' ? post.url : undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            backgroundColor: '#8c3b14',
                            color: '#ffffff',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px',
                            opacity: post.url && post.url !== '#' ? 1 : 0.65,
                          }}
                        >
                          Original <ExternalLink size={12} />
                        </a>
                      </div>

                      <button
                        type="button"
                        onClick={() => onTogglePost(post, 'mostrar_en_todos')}
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          borderRadius: '8px',
                          border: 'none',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          backgroundColor: isEnTodos ? '#d97706' : '#f4eee8',
                          color: isEnTodos ? '#ffffff' : '#3a2e26',
                        }}
                      >
                        {isEnTodos ? 'Quitar de "Todos"' : 'Mostrar en "Todos"'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const INPUT_STYLE = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '10px',
  border: '1px solid #e2d7cc',
  fontSize: '0.88rem',
  color: '#1c140f',
  backgroundColor: '#ffffff',
  outline: 'none',
  boxSizing: 'border-box',
};

const LABEL_STYLE = {
  display: 'block',
  fontSize: '0.8rem',
  fontWeight: 600,
  color: '#3c2e24',
  marginBottom: '6px',
};

export function RedesPostModal({
  isOpen,
  editingPost,
  saving,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState({
    plataforma: 'instagram',
    titulo: '',
    url: '',
    vistas: '120',
    likes: '18',
    comments: '2',
    activo: true,
    mostrarEnTodos: false,
  });
  const [coverFile, setCoverFile] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingPost) {
      setFormData({
        plataforma: String(editingPost.red_social || 'instagram').toLowerCase(),
        titulo: editingPost.content || '',
        url: editingPost.link || '',
        vistas: String(editingPost.vistas ?? 0),
        likes: String(editingPost.likes ?? 0),
        comments: String(editingPost.comments ?? 0),
        activo: editingPost.activo !== false,
        mostrarEnTodos: Boolean(editingPost.mostrarEnTodos ?? editingPost.mostrar_en_todos),
      });
    } else {
      setFormData({
        plataforma: 'instagram',
        titulo: '',
        url: '',
        vistas: '120',
        likes: '18',
        comments: '2',
        activo: true,
        mostrarEnTodos: false,
      });
    }
    setCoverFile(null);
  }, [isOpen, editingPost]);

  if (!isOpen) return null;

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmit({ ...formData, coverFile, editingPost });
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(28, 20, 15, 0.55)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '20px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '470px',
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          border: '1px solid #e8dfd6',
          boxShadow: '0 24px 60px rgba(28, 20, 15, 0.28)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 24px',
            borderBottom: '1px solid #f0e8df',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#1c140f' }}>
            {editingPost ? 'Editar Publicación Social' : 'Añadir Publicación Social'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Cerrar modal"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#7c6f65',
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} style={{ padding: '20px 24px' }}>
          <div style={{ marginBottom: '14px' }}>
            <label style={LABEL_STYLE}>Plataforma</label>
            <select
              value={formData.plataforma}
              onChange={(e) => setFormData({ ...formData, plataforma: e.target.value })}
              style={INPUT_STYLE}
            >
              <option value="instagram">Instagram</option>
              <option value="tiktok">TikTok</option>
              <option value="youtube">YouTube</option>
              <option value="facebook">Facebook</option>
            </select>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={LABEL_STYLE}>Título o Descripción</label>
            <textarea
              required
              rows={3}
              value={formData.titulo}
              onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
              placeholder="Ej. Invitación al encuentro juvenil dominical..."
              style={{ ...INPUT_STYLE, resize: 'vertical', fontFamily: 'inherit' }}
            />
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={LABEL_STYLE}>Enlace a la publicación original</label>
            <input
              type="url"
              value={formData.url}
              onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              placeholder="https://..."
              style={INPUT_STYLE}
            />
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={LABEL_STYLE}>Portada opcional (Imagen)</label>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '7px 10px',
                borderRadius: '10px',
                border: '1px solid #e2d7cc',
                backgroundColor: '#ffffff',
              }}
            >
              <label
                style={{
                  padding: '6px 12px',
                  borderRadius: '7px',
                  backgroundColor: '#f3ece4',
                  border: '1px solid #e2d7cc',
                  color: '#3c2e24',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                Subir imagen
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                />
              </label>
              <span
                style={{
                  fontSize: '0.8rem',
                  color: '#8a7a6e',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {coverFile
                  ? coverFile.name
                  : editingPost?.image_url
                  ? 'Conserva portada actual'
                  : 'Usará portada artística franciscana'}
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: editingPost ? '1fr 1fr' : '1fr 1fr 1fr',
              gap: '12px',
              marginBottom: '16px',
            }}
          >
            {!editingPost && (
              <div>
                <label style={LABEL_STYLE}>Vistas</label>
                <input
                  type="number"
                  min="0"
                  value={formData.vistas}
                  onChange={(e) => setFormData({ ...formData, vistas: e.target.value })}
                  style={INPUT_STYLE}
                />
              </div>
            )}
            <div>
              <label style={LABEL_STYLE}>Likes</label>
              <input
                type="number"
                min="0"
                value={formData.likes}
                onChange={(e) => setFormData({ ...formData, likes: e.target.value })}
                style={INPUT_STYLE}
              />
            </div>
            <div>
              <label style={LABEL_STYLE}>Comentarios</label>
              <input
                type="number"
                min="0"
                value={formData.comments}
                onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
                style={INPUT_STYLE}
              />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '18px',
              flexWrap: 'wrap',
              marginBottom: '22px',
            }}
          >
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                fontSize: '0.82rem',
                fontWeight: 500,
                color: '#3c2e24',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={formData.activo}
                onChange={(e) => setFormData({ ...formData, activo: e.target.checked })}
                style={{ accentColor: '#c2410c', width: '15px', height: '15px' }}
              />
              Mostrar en Carrusel Web
            </label>

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                fontSize: '0.82rem',
                fontWeight: 500,
                color: '#3c2e24',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={formData.mostrarEnTodos}
                onChange={(e) =>
                  setFormData({ ...formData, mostrarEnTodos: e.target.checked })
                }
                style={{ accentColor: '#c2410c', width: '15px', height: '15px' }}
              />
              Destacar en &quot;Todos&quot;
            </label>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '14px',
              paddingTop: '12px',
              borderTop: '1px solid #f3ece4',
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#6b5e53',
                fontSize: '0.86rem',
                fontWeight: 600,
                cursor: 'pointer',
                padding: '9px 12px',
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                backgroundColor: '#c2410c',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 18px',
                fontSize: '0.86rem',
                fontWeight: 600,
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.75 : 1,
              }}
            >
              <CheckCircle2 size={16} />
              {saving ? 'Guardando...' : 'Guardar Publicación'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
