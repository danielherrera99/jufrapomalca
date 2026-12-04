import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import {
  Camera,
  CheckCircle2,
  Clapperboard,
  ExternalLink,
  Eye,
  Globe,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  Music,
  Pencil,
  Share2,
  Star,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import SocialMediaCover from '../SocialMediaCover';

const PLATFORMS = [
  { id: 'tiktok', label: 'TikTok' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'facebook', label: 'Facebook' },
];

const EMPTY_POST_FORM = {
  red_social: 'instagram',
  content: '',
  link: '',
  image_url: '',
  imagen_file: null,
  vistas: '120',
  likes: '18',
  comments: '2',
  activo: true,
  mostrarEnTodos: false,
};

function formatPostDate(raw) {
  if (!raw) return '';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return String(raw);
  const datePart = d
    .toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })
    .replace(/\./g, '');
  const timePart = d.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
}

const RedesAdminView = ({ ActivityIndicator }) => {
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const [landingPosts, setLandingPosts] = useState([]);
  const [topPosts, setTopPosts] = useState([]);
  const [metricas, setMetricas] = useState({});
  const [platformCounts, setPlatformCounts] = useState({
    tiktok: 0,
    instagram: 0,
    youtube: 0,
    facebook: 0,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [hoveredFollowerPoint, setHoveredFollowerPoint] = useState(null);
  const [selectedInteractionIndex, setSelectedInteractionIndex] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [formData, setFormData] = useState(EMPTY_POST_FORM);

  const [postsModal, setPostsModal] = useState({
    isOpen: false,
    plataforma: 'instagram',
    data: [],
    loading: false,
  });

  const headerFratTitle = useMemo(() => {
    if (selectedFraternidadId === 'all-peru' || selectedFraternidadId === 'all') {
      return 'JUFRA Perú';
    }
    if (activeFraternidad?.nombre) return activeFraternidad.nombre;
    const found = (fraternidades || []).find(
      (f) => f.id === (selectedFraternidadId || storedUser?.fraternidadId)
    );
    return found?.nombre || (selectedFraternidadId === POMALCA_ID ? 'JUFRA Pomalca' : 'JUFRA');
  }, [selectedFraternidadId, activeFraternidad, fraternidades, storedUser]);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [landingRes, metricasRes, topRes] = await Promise.all([
        api.get('/redes/landing').catch(() => ({ data: { posts: [] } })),
        api.get('/metricas-sociales').catch(() => ({ data: { data: {}, counts: {} } })),
        api.get('/metricas-sociales/top').catch(() => ({ data: { data: [] } })),
      ]);

      setLandingPosts(landingRes.data?.posts || []);
      setMetricas(metricasRes.data?.data || {});
      if (metricasRes.data?.counts) {
        setPlatformCounts((prev) => ({ ...prev, ...metricasRes.data.counts }));
      }
      setTopPosts(topRes.data?.data || []);
    } catch (err) {
      console.error('Error cargando redes sociales:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const chartData = useMemo(() => {
    if (!metricas || Object.keys(metricas).length === 0) return [];
    const dataByDate = {};

    Object.keys(metricas).forEach((plataforma) => {
      (metricas[plataforma] || []).forEach((m) => {
        if (!m.fecha) return;
        const dateLabel =
          m.fecha.length >= 10
            ? `${m.fecha.substring(8, 10)}/${m.fecha.substring(5, 7)}`
            : m.fecha;
        const timestamp = new Date(m.fecha).getTime();

        if (!dataByDate[dateLabel]) {
          dataByDate[dateLabel] = { name: dateLabel, timestamp };
        }
        dataByDate[dateLabel][`${plataforma}_seguidores`] = m.seguidores || 0;
        dataByDate[dateLabel][`${plataforma}_alcance`] = m.alcance || 0;
        dataByDate[dateLabel][`${plataforma}_interacciones`] = m.interacciones || 0;
      });
    });

    return Object.values(dataByDate)
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-15);
  }, [metricas]);

  const activeFollowerRow =
    hoveredFollowerPoint || (chartData.length > 0 ? chartData[chartData.length - 1] : null);

  const resolvedInteractionIdx =
    selectedInteractionIndex !== null &&
    selectedInteractionIndex >= 0 &&
    selectedInteractionIndex < chartData.length
      ? selectedInteractionIndex
      : chartData.length - 1;
  const activeInteractionRow =
    resolvedInteractionIdx >= 0 ? chartData[resolvedInteractionIdx] : null;

  const topMaxScore = useMemo(() => {
    if (!topPosts.length) return 1;
    return Math.max(
      1,
      ...topPosts.map((p) => (Number(p.likes) || 0) + (Number(p.comentarios) || 0))
    );
  }, [topPosts]);

  const openPostsModal = async (plataforma) => {
    setPostsModal({ isOpen: true, plataforma, data: [], loading: true });
    try {
      const res = await api.get(`/metricas-sociales/publicaciones/${plataforma}`);
      if (res.data?.success) {
        setPostsModal({
          isOpen: true,
          plataforma,
          data: res.data.data || [],
          loading: false,
        });
      } else {
        setPostsModal((prev) => ({ ...prev, loading: false }));
      }
    } catch (e) {
      console.error(e);
      setPostsModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleOpenPostModal = (post = null) => {
    if (post) {
      setEditingPost(post);
      setFormData({
        red_social: post.red_social || 'instagram',
        content: post.content || '',
        link: post.link || '',
        image_url: post.image_url || '',
        imagen_file: null,
        vistas: post.vistas || '0',
        likes: post.likes || '0',
        comments: post.comments || '0',
        activo: post.activo !== false,
        mostrarEnTodos: Boolean(post.mostrar_en_todos ?? post.mostrarEnTodos),
      });
    } else {
      setEditingPost(null);
      setFormData(EMPTY_POST_FORM);
    }
    setIsModalOpen(true);
  };

  const handleSubmitPost = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('red_social', formData.red_social || 'instagram');
      fd.append('content', formData.content || '');
      fd.append('link', formData.link || '');
      fd.append('likes', String(formData.likes || '0'));
      fd.append('comments', String(formData.comments || '0'));
      fd.append('activo', formData.activo ? 'true' : 'false');
      fd.append('mostrarEnTodos', formData.mostrarEnTodos ? 'true' : 'false');
      if (formData.image_url) fd.append('image_url', formData.image_url);
      if (formData.imagen_file) fd.append('imagen_file', formData.imagen_file);

      if (editingPost) {
        await api.put(`/redes/${editingPost.id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/redes', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      setIsModalOpen(false);
      await fetchAll();
      Swal.fire({
        icon: 'success',
        title: editingPost ? 'Publicación actualizada' : 'Publicación guardada',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar publicación',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleHideFromWeb = async (post) => {
    try {
      if (post.source === 'manual') {
        const fd = new FormData();
        fd.append('activo', 'false');
        fd.append('mostrarEnTodos', 'false');
        await api.put(`/redes/${post.id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.put(`/metricas-sociales/publicaciones/${post.post_id || post.id}`, {
          activo: 'false',
          mostrar_en_todos: 'false',
        });
      }
      await fetchAll();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al ocultar',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#c2410c',
      });
    }
  };

  const handleDeleteManual = async (post) => {
    const res = await Swal.fire({
      title: '¿Eliminar publicación?',
      text: 'Se eliminará permanentemente esta publicación manual.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: '#6b5e54',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });
    if (!res.isConfirmed) return;
    try {
      await api.delete(`/redes/${post.id}`);
      await fetchAll();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al eliminar',
        text: err.message,
        confirmButtonColor: '#c2410c',
      });
    }
  };

  const handleToggleScrapedActivo = async (post) => {
    try {
      const nextVal = !(post.activo === true);
      await api.put(`/metricas-sociales/publicaciones/${post.post_id}`, {
        activo: nextVal ? 'true' : 'false',
      });
      setPostsModal((prev) => ({
        ...prev,
        data: prev.data.map((p) => (p.post_id === post.post_id ? { ...p, activo: nextVal } : p)),
      }));
      fetchAll();
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.message, confirmButtonColor: '#c2410c' });
    }
  };

  const handleToggleScrapedMostrarTodos = async (post) => {
    try {
      const nextVal = !(post.mostrar_en_todos === true);
      await api.put(`/metricas-sociales/publicaciones/${post.post_id}`, {
        mostrar_en_todos: nextVal ? 'true' : 'false',
      });
      setPostsModal((prev) => ({
        ...prev,
        data: prev.data.map((p) =>
          p.post_id === post.post_id ? { ...p, mostrar_en_todos: nextVal } : p
        ),
      }));
      fetchAll();
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.message, confirmButtonColor: '#c2410c' });
    }
  };

  const lastOf = (arr) => (Array.isArray(arr) && arr.length > 0 ? arr[arr.length - 1] : {});
  const tt = lastOf(metricas.tiktok);
  const ig = lastOf(metricas.instagram);
  const yt = lastOf(metricas.youtube);
  const fb = lastOf(metricas.facebook);
  const wb = lastOf(metricas.web);

  if (loading) {
    return (
      <div style={{ padding: '4rem', textAlign: 'center', color: '#6b5e54' }}>
        {ActivityIndicator ? <ActivityIndicator /> : null}
        <p style={{ marginTop: '0.75rem' }}>Cargando gestión de redes sociales...</p>
      </div>
    );
  }

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '1280px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '18px',
      }}
    >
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
            Gestión de Redes Sociales
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#6b5e54' }}>
            Impacto digital, evolución de audiencias y curación de publicaciones para {headerFratTitle}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenPostModal(null)}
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
          <span>Añadir Publicación</span>
        </button>
      </div>

      {/* ── NUESTRO IMPACTO DIGITAL (5 TARJETAS) ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              fontSize: '0.94rem',
              fontWeight: 700,
              color: '#1c140f',
            }}
          >
            <Globe size={16} color="#c2410c" />
            <span>Nuestro Impacto Digital</span>
          </span>
          <span style={{ fontSize: '0.76rem', color: '#78716c' }}>
            Haz clic en una red social para curar sus publicaciones
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
            gap: '12px',
          }}
        >
          {[
            {
              id: 'tiktok',
              title: 'TIKTOK (SEGUIDORES)',
              val: tt.seguidores || 0,
              sub: `${Number(tt.interacciones || 0).toLocaleString('en-US')} me gusta · ${tt.alcance || 0} videos`,
              leftColor: '#1c140f',
              valColor: '#1c140f',
              iconBg: '#f6f2ed',
              icon: <Music size={16} color="#1c140f" />,
              badge: `Ver (${platformCounts.tiktok || 0})`,
              clickable: true,
            },
            {
              id: 'instagram',
              title: 'INSTAGRAM (SEGUIDORES)',
              val: ig.seguidores || 0,
              sub: `${ig.interacciones || 0} posts`,
              leftColor: '#c2410c',
              valColor: '#c2410c',
              iconBg: '#fff3ed',
              icon: <Camera size={16} color="#c2410c" />,
              badge: `Ver (${platformCounts.instagram || 0})`,
              clickable: true,
            },
            {
              id: 'youtube',
              title: 'YOUTUBE (SUSCRIPTORES)',
              val: yt.seguidores || 0,
              sub: `${Number(yt.alcance || 0).toLocaleString('en-US')} vistas · ${yt.interacciones || 0} videos`,
              leftColor: '#b91c1c',
              valColor: '#b91c1c',
              iconBg: '#fef2f2',
              icon: <Clapperboard size={16} color="#b91c1c" />,
              badge: `Ver (${platformCounts.youtube || 0})`,
              clickable: true,
            },
            {
              id: 'facebook',
              title: 'FACEBOOK (SEGUIDORES)',
              val: fb.seguidores || 0,
              sub: `Alcance: ${fb.alcance || 0} · Int: ${fb.interacciones || 0}`,
              leftColor: '#0284c7',
              valColor: '#0284c7',
              iconBg: '#eff8ff',
              icon: <Share2 size={16} color="#0284c7" />,
              badge: `Ver (${platformCounts.facebook || 0})`,
              clickable: true,
            },
            {
              id: 'web',
              title: 'VISITAS WEB (30 DÍAS)',
              val: wb.alcance || 0,
              sub: 'Portal público activo',
              leftColor: '#16a34a',
              valColor: '#15803d',
              iconBg: '#ecfdf5',
              icon: <Globe size={16} color="#16a34a" />,
              badge: '30 días',
              badgeGreen: true,
              clickable: false,
            },
          ].map((card) => (
            <div
              key={card.id}
              onClick={() => card.clickable && openPostsModal(card.id)}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e8dfd6',
                borderLeft: `3.5px solid ${card.leftColor}`,
                borderRadius: '14px',
                padding: '15px 17px',
                cursor: card.clickable ? 'pointer' : 'default',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                transition: 'transform 0.14s ease, box-shadow 0.14s ease',
              }}
              onMouseEnter={(e) => {
                if (!card.clickable) return;
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(44, 30, 22, 0.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '9px',
                    backgroundColor: card.iconBg,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {card.icon}
                </span>
                <span
                  style={{
                    fontSize: '0.73rem',
                    fontWeight: 600,
                    color: card.badgeGreen ? '#15803d' : '#78716c',
                  }}
                >
                  {card.badge}
                </span>
              </div>

              <div>
                <div
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    color: '#6b5e54',
                  }}
                >
                  {card.title}
                </div>
                <div
                  style={{
                    fontSize: '1.65rem',
                    fontWeight: 800,
                    color: card.valColor,
                    lineHeight: 1.15,
                    marginTop: '2px',
                  }}
                >
                  {Number(card.val).toLocaleString('en-US')}
                </div>
                <div style={{ fontSize: '0.73rem', color: '#78716c', marginTop: '4px' }}>
                  {card.sub}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── GRÁFICOS 2x2 ── */}
      {chartData.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 460px), 1fr))',
            gap: '16px',
          }}
        >
          {/* 1. Evolución de Seguidores */}
          <div style={chartCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={chartHeadingStyle}>
                <TrendingUp size={16} color="#0284c7" />
                <span>Evolución de Seguidores</span>
              </span>
              {activeFollowerRow && (
                <span style={{ fontSize: '0.73rem', color: '#6b5e54', fontFamily: 'monospace' }}>
                  {activeFollowerRow.name} · TT {activeFollowerRow.tiktok_seguidores || 0} · IG{' '}
                  {activeFollowerRow.instagram_seguidores || 0} · YT {activeFollowerRow.youtube_seguidores || 0}
                </span>
              )}
            </div>

            <div style={{ width: '100%', height: 225, marginTop: '10px' }}>
              <ResponsiveContainer width="99%" height={225}>
                <LineChart
                  data={chartData}
                  margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  onMouseMove={(state) => {
                    if (state?.activePayload?.[0]?.payload) {
                      setHoveredFollowerPoint(state.activePayload[0].payload);
                    }
                  }}
                  onMouseLeave={() => setHoveredFollowerPoint(null)}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efe7de" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#78716c' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#78716c' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" name="Facebook" dataKey="facebook_seguidores" stroke="#0284c7" strokeWidth={2} dot={{ r: 3, fill: '#ffffff' }} />
                  <Line type="monotone" name="Instagram" dataKey="instagram_seguidores" stroke="#c2410c" strokeWidth={2.2} dot={{ r: 3.5, fill: '#ffffff' }} />
                  <Line type="monotone" name="TikTok" dataKey="tiktok_seguidores" stroke="#1c140f" strokeWidth={2.4} dot={{ r: 3.5, fill: '#ffffff' }} />
                  <Line type="monotone" name="YouTube" dataKey="youtube_seguidores" stroke="#b91c1c" strokeWidth={2} dot={{ r: 3, fill: '#ffffff' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <LegendRow
              items={[
                { label: 'Facebook', color: '#0284c7' },
                { label: 'Instagram', color: '#c2410c' },
                { label: 'TikTok', color: '#1c140f' },
                { label: 'YouTube', color: '#b91c1c' },
              ]}
            />
          </div>

          {/* 2. Alcance y Vistas (Evolución) */}
          <div style={chartCardStyle}>
            <div style={chartHeadingStyle}>
              <Eye size={16} color="#15803d" />
              <span>Alcance y Vistas (Evolución)</span>
            </div>

            <div style={{ width: '100%', height: 225, marginTop: '10px' }}>
              <ResponsiveContainer width="99%" height={225}>
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }} barSize={6}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efe7de" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#78716c' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#78716c' }} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(44,30,22,0.04)' }} />
                  <Bar name="FB Alcance" dataKey="facebook_alcance" fill="#0284c7" radius={[3, 3, 0, 0]} />
                  <Bar name="Web Visitas" dataKey="web_alcance" fill="#15803d" radius={[3, 3, 0, 0]} />
                  <Bar name="YT Vistas" dataKey="youtube_alcance" fill="#b91c1c" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <LegendRow
              square
              items={[
                { label: 'FB Alcance', color: '#0284c7' },
                { label: 'Web Visitas', color: '#15803d' },
                { label: 'YT Vistas', color: '#b91c1c' },
              ]}
            />
          </div>

          {/* 3. Evolución de Interacciones */}
          <div style={chartCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={chartHeadingStyle}>
                <Heart size={16} color="#c2410c" />
                <span>Evolución de Interacciones</span>
              </span>
              {activeInteractionRow && (
                <span style={{ fontSize: '0.73rem', color: '#6b5e54', fontFamily: 'monospace' }}>
                  {activeInteractionRow.name} · TikTok{' '}
                  {Number(activeInteractionRow.tiktok_interacciones || 0).toLocaleString('en-US')}
                </span>
              )}
            </div>

            <div style={{ width: '100%', height: 190, marginTop: '10px' }}>
              <ResponsiveContainer width="99%" height={190}>
                <LineChart
                  data={chartData}
                  margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                  onClick={(state) => {
                    if (state && typeof state.activeTooltipIndex === 'number') {
                      setSelectedInteractionIndex(state.activeTooltipIndex);
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efe7de" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#78716c' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#78716c' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  {activeInteractionRow && (
                    <ReferenceLine x={activeInteractionRow.name} stroke="#d6c8ba" strokeDasharray="2 2" />
                  )}
                  <Line type="monotone" name="Facebook" dataKey="facebook_interacciones" stroke="#0284c7" strokeWidth={2} dot={{ r: 3, fill: '#ffffff' }} />
                  <Line type="monotone" name="Instagram" dataKey="instagram_interacciones" stroke="#c2410c" strokeWidth={2.2} dot={{ r: 3.5, fill: '#ffffff' }} />
                  <Line type="monotone" name="TikTok" dataKey="tiktok_interacciones" stroke="#1c140f" strokeWidth={2.4} dot={{ r: 3.5, fill: '#ffffff' }} />
                  <Line type="monotone" name="YouTube" dataKey="youtube_interacciones" stroke="#b91c1c" strokeWidth={2} dot={{ r: 3, fill: '#ffffff' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {activeInteractionRow && (
              <div
                style={{
                  marginTop: '8px',
                  padding: '7px 12px',
                  borderRadius: '9px',
                  backgroundColor: '#faf7f4',
                  border: '1px solid #ece3da',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.73rem',
                  flexWrap: 'wrap',
                  gap: '6px',
                }}
              >
                <span style={{ fontWeight: 700, color: '#1c140f' }}>
                  Detalle {activeInteractionRow.name}:
                </span>
                <span style={{ fontFamily: 'monospace', color: '#4a3d33' }}>
                  <span style={{ color: '#0284c7' }}>FB: {activeInteractionRow.facebook_interacciones || 0}</span>
                  {' · '}
                  <span style={{ color: '#c2410c' }}>IG: {activeInteractionRow.instagram_interacciones || 0}</span>
                  {' · '}
                  <strong>TT: {activeInteractionRow.tiktok_interacciones || 0}</strong>
                  {' · '}
                  <span style={{ color: '#b91c1c' }}>YT: {activeInteractionRow.youtube_interacciones || 0}</span>
                </span>
              </div>
            )}

            <LegendRow
              items={[
                { label: 'Facebook', color: '#0284c7' },
                { label: 'Instagram', color: '#c2410c' },
                { label: 'TikTok', color: '#1c140f' },
                { label: 'YouTube', color: '#b91c1c' },
              ]}
            />
          </div>

          {/* 4. Top 5 Publicaciones (Engagement) */}
          <div style={chartCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <span style={chartHeadingStyle}>
                <Star size={16} color="#d97706" />
                <span>Top 5 Publicaciones (Engagement)</span>
              </span>
              <span style={{ fontSize: '0.73rem', color: '#78716c' }}>
                Incluye todas las plataformas
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '11px', marginTop: '14px', flex: 1 }}>
              {topPosts.length === 0 ? (
                <div style={{ padding: '40px 0', textAlign: 'center', color: '#78716c', fontSize: '0.84rem' }}>
                  No hay métricas de publicaciones aún.
                </div>
              ) : (
                topPosts.slice(0, 5).map((p, idx) => {
                  const likes = Number(p.likes) || 0;
                  const coms = Number(p.comentarios) || 0;
                  const totalEng = likes + coms;
                  const totalPct = Math.max(4, Math.round((totalEng / topMaxScore) * 100));
                  const likesPct = totalEng > 0 ? Math.round((likes / totalEng) * 100) : 100;

                  return (
                    <div
                      key={`${p.plataforma}-${idx}`}
                      onClick={() => openPostsModal(p.plataforma)}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(130px, 0.95fr) 1.35fr 38px',
                        alignItems: 'center',
                        gap: '12px',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            color: '#1c140f',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          #{idx + 1} {p.titulo || 'Sin título'}
                        </div>
                        <div
                          style={{
                            fontSize: '0.64rem',
                            fontWeight: 600,
                            color: '#78716c',
                            textTransform: 'uppercase',
                          }}
                        >
                          {p.plataforma}
                        </div>
                      </div>

                      <div
                        style={{
                          height: '17px',
                          backgroundColor: '#f5f1ec',
                          borderRadius: '6px',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${totalPct}%`,
                            height: '100%',
                            display: 'flex',
                            borderRadius: '6px',
                            overflow: 'hidden',
                          }}
                        >
                          <div style={{ width: `${likesPct}%`, backgroundColor: '#15803d' }} />
                          <div style={{ width: `${100 - likesPct}%`, backgroundColor: '#d97706' }} />
                        </div>
                      </div>

                      <span
                        style={{
                          fontSize: '0.79rem',
                          fontWeight: 700,
                          color: '#1c140f',
                          textAlign: 'right',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {totalEng}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '12px',
                paddingTop: '10px',
                borderTop: '1px solid #f2ebe4',
                fontSize: '0.73rem',
                color: '#78716c',
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ width: '9px', height: '9px', borderRadius: '2px', backgroundColor: '#15803d' }} />
                  Likes
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ width: '9px', height: '9px', borderRadius: '2px', backgroundColor: '#d97706' }} />
                  Comentarios
                </span>
              </div>
              <span>Haz clic en una barra para ver en su plataforma</span>
            </div>
          </div>
        </div>
      )}

      {/* ── CARRUSEL DE LA WEB PRINCIPAL ── */}
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e8dfd6',
          borderRadius: '16px',
          padding: '20px 22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div>
          <div style={chartHeadingStyle}>
            <ImageIcon size={17} color="#c2410c" />
            <span>Carrusel de la Web Principal</span>
          </div>
          <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: '#6b5e54' }}>
            Publicaciones activas actualmente en el portal público ({landingPosts.length}).
          </p>
        </div>

        {landingPosts.length === 0 ? (
          <div
            style={{
              padding: '36px 20px',
              textAlign: 'center',
              backgroundColor: '#fcfaf8',
              borderRadius: '12px',
              border: '1px dashed #e4dbd2',
              color: '#6b5e54',
              fontSize: '0.85rem',
            }}
          >
            No hay publicaciones activas en el carrusel. Añade una publicación o activa alguna desde las redes de arriba.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))',
              gap: '14px',
            }}
          >
            {landingPosts.map((post, idx) => (
              <div
                key={`${post.source || 'post'}-${post.id}-${idx}`}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #ece3da',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ position: 'relative', height: '132px', overflow: 'hidden' }}>
                    <SocialMediaCover
                      src={post.image_url}
                      alt={post.content}
                      plataforma={post.red_social}
                      seed={idx}
                      height="132px"
                    />
                    <span
                      style={{
                        position: 'absolute',
                        top: '8px',
                        left: '8px',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        backgroundColor: 'rgba(28, 20, 15, 0.85)',
                        color: '#ffffff',
                        fontSize: '0.63rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      {post.red_social}
                    </span>
                  </div>

                  <div style={{ padding: '12px 14px 8px' }}>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        color: '#1c140f',
                        lineHeight: 1.4,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {post.content || 'Sin descripción'}
                    </p>
                    <div style={{ marginTop: '5px', fontSize: '0.72rem', color: '#78716c' }}>
                      {post.date_text || formatPostDate(post.created_at)}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '6px',
                    padding: '9px 14px 12px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleHideFromWeb(post)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '7px',
                      border: '1px solid #cce9d6',
                      backgroundColor: '#f1faf4',
                      color: '#15803d',
                      fontSize: '0.73rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Ocultar Web
                  </button>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    {post.source === 'manual' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenPostModal(post)}
                          title="Editar"
                          style={miniIconBtn}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteManual(post)}
                          title="Eliminar"
                          style={{ ...miniIconBtn, color: '#b91c1c' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    )}
                    {post.link && (
                      <a
                        href={post.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.73rem',
                          fontWeight: 600,
                          color: '#c2410c',
                          textDecoration: 'none',
                        }}
                      >
                        <span>Original</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── MODAL AÑADIR / EDITAR PUBLICACIÓN SOCIAL ── */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          style={modalBackdropStyle}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '500px',
              maxHeight: '92vh',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e8dfd6',
              boxShadow: '0 24px 55px rgba(28, 20, 15, 0.28)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '17px 22px',
                borderBottom: '1px solid #f0e8e0',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#1c140f' }}>
                {editingPost ? 'Editar Publicación Social' : 'Añadir Publicación Social'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b5e54' }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitPost}
              style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}
            >
              <div style={{ padding: '20px 22px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={labelStyle}>Plataforma</label>
                  <select
                    value={formData.red_social}
                    onChange={(e) => setFormData((p) => ({ ...p, red_social: e.target.value }))}
                    style={inputStyle}
                  >
                    {PLATFORMS.map((pl) => (
                      <option key={pl.id} value={pl.id}>
                        {pl.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Título o Descripción</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Ej. Invitación al encuentro juvenil dominical..."
                    value={formData.content}
                    onChange={(e) => setFormData((p) => ({ ...p, content: e.target.value }))}
                    style={{ ...inputStyle, minHeight: '74px', resize: 'vertical' }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Enlace a la publicación original</label>
                  <input
                    type="url"
                    required
                    placeholder="https://..."
                    value={formData.link}
                    onChange={(e) => setFormData((p) => ({ ...p, link: e.target.value }))}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Portada opcional (Imagen)</label>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 12px',
                      borderRadius: '10px',
                      border: '1px solid #e4dbd2',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: '1px solid #e4dbd2',
                        backgroundColor: '#f8f4ef',
                        color: '#2c1e16',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <Upload size={13} />
                      <span>Subir imagen</span>
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) =>
                          setFormData((p) => ({ ...p, imagen_file: e.target.files?.[0] || null }))
                        }
                      />
                    </label>
                    <span style={{ fontSize: '0.78rem', color: '#78716c' }}>
                      {formData.imagen_file?.name || 'Usará portada artística franciscana'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={labelStyle}>Vistas</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.vistas}
                      onChange={(e) => setFormData((p) => ({ ...p, vistas: e.target.value }))}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Likes</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.likes}
                      onChange={(e) => setFormData((p) => ({ ...p, likes: e.target.value }))}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Comentarios</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.comments}
                      onChange={(e) => setFormData((p) => ({ ...p, comments: e.target.value }))}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', paddingTop: '2px' }}>
                  <label style={checkLabelStyle}>
                    <input
                      type="checkbox"
                      checked={Boolean(formData.activo)}
                      onChange={(e) => setFormData((p) => ({ ...p, activo: e.target.checked }))}
                      style={{ accentColor: '#c2410c', width: '15px', height: '15px' }}
                    />
                    <span>Mostrar en Carrusel Web</span>
                  </label>

                  <label style={checkLabelStyle}>
                    <input
                      type="checkbox"
                      checked={Boolean(formData.mostrarEnTodos)}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, mostrarEnTodos: e.target.checked }))
                      }
                      style={{ accentColor: '#c2410c', width: '15px', height: '15px' }}
                    />
                    <span>Destacar en &quot;Todos&quot;</span>
                  </label>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  padding: '14px 22px',
                  borderTop: '1px solid #f0e8e0',
                  backgroundColor: '#fcfaf8',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '9px 14px',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    color: '#5a4d43',
                    cursor: 'pointer',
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
                    padding: '9px 18px',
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
                  <span>{saving ? 'Guardando...' : 'Guardar Publicación'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL CURACIÓN POR PLATAFORMA ── */}
      {postsModal.isOpen && (
        <div
          onClick={() => setPostsModal((p) => ({ ...p, isOpen: false }))}
          style={modalBackdropStyle}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '900px',
              maxHeight: '90vh',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e8dfd6',
              boxShadow: '0 24px 60px rgba(28, 20, 15, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Cabecera con pills de cambio rápido */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                padding: '16px 22px',
                borderBottom: '1px solid #ece3da',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#6b2d14' }}>
                  Publicaciones de{' '}
                  {PLATFORMS.find((p) => p.id === postsModal.plataforma)?.label || postsModal.plataforma}
                </h2>

                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  {PLATFORMS.map((pl) => {
                    const active = postsModal.plataforma === pl.id;
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => openPostsModal(pl.id)}
                        style={{
                          padding: '5px 11px',
                          borderRadius: '8px',
                          border: active ? '1px solid #7c3215' : '1px solid #e4dbd2',
                          backgroundColor: active ? '#7c3215' : '#ffffff',
                          color: active ? '#ffffff' : '#4a3d33',
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {pl.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPostsModal((p) => ({ ...p, isOpen: false }))}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#b91c1c',
                  color: '#ffffff',
                  fontSize: '0.79rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Cerrar
              </button>
            </div>

            {/* Cuerpo de publicaciones */}
            <div style={{ padding: '20px 22px', overflowY: 'auto', flex: 1 }}>
              {postsModal.loading ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#6b5e54' }}>
                  Cargando publicaciones...
                </div>
              ) : postsModal.data.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#78716c' }}>
                  No hay publicaciones guardadas para esta plataforma.
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                    gap: '16px',
                  }}
                >
                  {postsModal.data.map((post, idx) => {
                    const isVisible = post.activo === true;
                    const isTodos = post.mostrar_en_todos === true;

                    return (
                      <div
                        key={post.post_id || idx}
                        style={{
                          border: '1px solid #ece3da',
                          borderRadius: '14px',
                          padding: '14px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '12px',
                          backgroundColor: '#ffffff',
                        }}
                      >
                        <div>
                          <div style={{ borderRadius: '10px', overflow: 'hidden', marginBottom: '10px' }}>
                            <SocialMediaCover
                              src={post.imagen_url}
                              alt={post.titulo}
                              plataforma={postsModal.plataforma}
                              seed={idx}
                              height="135px"
                            />
                          </div>

                          <h4
                            style={{
                              margin: '0 0 5px',
                              fontSize: '0.84rem',
                              fontWeight: 700,
                              color: '#1c140f',
                              lineHeight: 1.38,
                              display: '-webkit-box',
                              WebkitLineClamp: 3,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                            }}
                          >
                            {post.titulo}
                          </h4>

                          <div style={{ fontSize: '0.73rem', color: '#78716c' }}>
                            {formatPostDate(post.fecha_publicacion)}
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontSize: '0.76rem',
                              fontWeight: 600,
                              color: '#4a3d33',
                            }}
                          >
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <Eye size={13} color="#78716c" />
                              {Number(post.vistas || 0).toLocaleString('en-US')}
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <Heart size={13} color="#c2410c" />
                              {Number(post.likes || 0).toLocaleString('en-US')}
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <MessageSquare size={13} color="#0284c7" />
                              {Number(post.comentarios || 0).toLocaleString('en-US')}
                            </span>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '7px' }}>
                            <button
                              type="button"
                              onClick={() => handleToggleScrapedActivo(post)}
                              style={{
                                padding: '7px 8px',
                                borderRadius: '8px',
                                border: 'none',
                                backgroundColor: isVisible ? '#15803d' : '#ede7e0',
                                color: isVisible ? '#ffffff' : '#3f342c',
                                fontSize: '0.74rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              {isVisible ? 'Ocultar Web' : 'Mostrar Web'}
                            </button>

                            <a
                              href={post.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px',
                                padding: '7px 8px',
                                borderRadius: '8px',
                                backgroundColor: '#8b3714',
                                color: '#ffffff',
                                fontSize: '0.74rem',
                                fontWeight: 600,
                                textDecoration: 'none',
                              }}
                            >
                              <span>Original</span>
                              <ExternalLink size={12} />
                            </a>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleScrapedMostrarTodos(post)}
                            style={{
                              width: '100%',
                              padding: '7px 10px',
                              borderRadius: '8px',
                              border: 'none',
                              backgroundColor: isTodos ? '#d97706' : '#f4efe9',
                              color: isTodos ? '#ffffff' : '#4a3d33',
                              fontSize: '0.74rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            {isTodos ? 'Quitar de "Todos"' : 'Mostrar en "Todos"'}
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
      )}
    </div>
  );
};

const LegendRow = ({ items, square = false }) => (
  <div
    style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      gap: '14px',
      flexWrap: 'wrap',
      marginTop: '10px',
      fontSize: '0.74rem',
      color: '#5a4d43',
    }}
  >
    {items.map((it) => (
      <span key={it.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
        <span
          style={{
            width: '9px',
            height: '9px',
            borderRadius: square ? '2px' : '999px',
            border: square ? 'none' : `2px solid ${it.color}`,
            backgroundColor: square ? it.color : '#ffffff',
            display: 'inline-block',
          }}
        />
        <span>{it.label}</span>
      </span>
    ))}
  </div>
);

const chartCardStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #e8dfd6',
  borderRadius: '16px',
  padding: '18px 20px',
  display: 'flex',
  flexDirection: 'column',
};

const chartHeadingStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '7px',
  fontSize: '0.96rem',
  fontWeight: 700,
  color: '#1c140f',
};

const tooltipStyle = {
  borderRadius: '10px',
  border: '1px solid #e8dfd6',
  boxShadow: '0 6px 16px rgba(44, 30, 22, 0.08)',
  fontSize: '0.8rem',
};

const miniIconBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '26px',
  height: '26px',
  borderRadius: '7px',
  border: '1px solid #e4dbd2',
  backgroundColor: '#ffffff',
  color: '#4a3d33',
  cursor: 'pointer',
};

const modalBackdropStyle = {
  position: 'fixed',
  inset: 0,
  zIndex: 1250,
  backgroundColor: 'rgba(28, 20, 15, 0.52)',
  backdropFilter: 'blur(2px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '16px',
};

const labelStyle = {
  display: 'block',
  fontSize: '0.79rem',
  fontWeight: 600,
  color: '#4a3d33',
  marginBottom: '6px',
};

const inputStyle = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '10px',
  border: '1px solid #e4dbd2',
  backgroundColor: '#ffffff',
  color: '#1c140f',
  fontSize: '0.84rem',
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};

const checkLabelStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '7px',
  fontSize: '0.81rem',
  fontWeight: 500,
  color: '#2c1e16',
  cursor: 'pointer',
};

export default RedesAdminView;
