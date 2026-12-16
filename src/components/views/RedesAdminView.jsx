import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus,
  Globe,
  Music,
  Instagram,
  Youtube,
  Share2,
  TrendingUp,
  Eye,
  Heart,
  Star,
  Image as ImageIcon,
  ExternalLink,
  Pencil,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import Swal from 'sweetalert2';
import api from '../../config/api';
import {
  SocialPostCover,
  RedesCurationModal,
  RedesPostModal,
  formatSocialDate,
} from '../RedesModals';

const PLATFORM_SERIES = [
  { key: 'facebook', name: 'Facebook', short: 'FB', color: '#0284c7' },
  { key: 'instagram', name: 'Instagram', short: 'IG', color: '#c2410c' },
  { key: 'tiktok', name: 'TikTok', short: 'TT', color: '#1c140f' },
  { key: 'youtube', name: 'YouTube', short: 'YT', color: '#b91c1c' },
];

const CARD_SURFACE = {
  backgroundColor: '#ffffff',
  borderRadius: '14px',
  border: '1px solid #e8dfd6',
};

function formatAxisDate(rawDate) {
  if (!rawDate) return '';
  return new Date(rawDate).toLocaleDateString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'UTC',
  });
}

function getLatestStat(series = []) {
  if (!Array.isArray(series) || series.length === 0) {
    return { seguidores: 0, alcance: 0, interacciones: 0 };
  }
  const latest = series[series.length - 1];
  return {
    seguidores: Number(latest?.seguidores || 0),
    alcance: Number(latest?.alcance || 0),
    interacciones: Number(latest?.interacciones || 0),
  };
}

function buildDailySeries(metricas) {
  const byDate = {};
  const keys = ['facebook', 'instagram', 'tiktok', 'youtube', 'web'];

  keys.forEach((plat) => {
    const list = metricas?.[plat] || [];
    list.forEach((entry) => {
      const isoKey = String(entry.fecha || '').split('T')[0];
      if (!isoKey) return;
      if (!byDate[isoKey]) {
        byDate[isoKey] = {
          isoDate: isoKey,
          fecha: formatAxisDate(entry.fecha),
          fbSeg: 0,
          igSeg: 0,
          ttSeg: 0,
          ytSeg: 0,
          fbInt: 0,
          igInt: 0,
          ttInt: 0,
          ytInt: 0,
          fbAlcance: 0,
          webVisitas: 0,
          ytVistas: 0,
        };
      }
      const row = byDate[isoKey];
      const seg = Number(entry.seguidores || 0);
      const alc = Number(entry.alcance || 0);
      const inter = Number(entry.interacciones || 0);

      if (plat === 'facebook') {
        row.fbSeg = seg;
        row.fbInt = inter;
        row.fbAlcance = alc;
      } else if (plat === 'instagram') {
        row.igSeg = seg;
        row.igInt = inter;
      } else if (plat === 'tiktok') {
        row.ttSeg = seg;
        row.ttInt = inter;
      } else if (plat === 'youtube') {
        row.ytSeg = seg;
        row.ytInt = inter;
        row.ytVistas = alc;
      } else if (plat === 'web') {
        row.webVisitas = alc;
      }
    });
  });

  return Object.values(byDate).sort((a, b) => a.isoDate.localeCompare(b.isoDate));
}

export default function RedesAdminView({ headerFratTitle = 'JUFRA Pomalca' }) {
  const [metricas, setMetricas] = useState({
    facebook: [],
    instagram: [],
    tiktok: [],
    youtube: [],
    web: [],
  });
  const [topPosts, setTopPosts] = useState([]);
  const [curatedPosts, setCuratedPosts] = useState([]);
  const [legacyPosts, setLegacyPosts] = useState([]);
  const [platformCounts, setPlatformCounts] = useState({
    tiktok: 0,
    instagram: 0,
    youtube: 0,
    facebook: 0,
  });

  const [selectedSegDate, setSelectedSegDate] = useState(null);
  const [selectedIntDate, setSelectedIntDate] = useState(null);

  const [curationModal, setCurationModal] = useState({
    open: false,
    platform: 'tiktok',
    posts: [],
    loading: false,
  });

  const [postModal, setPostModal] = useState({
    open: false,
    editingPost: null,
    saving: false,
  });
  const [syncing, setSyncing] = useState(false);

  const loadDashboardData = useCallback(async () => {
    try {
      const [metricsRes, topRes, allPubsRes, legacyRes] = await Promise.all([
        api.get('/metricas-sociales').catch(() => ({ data: { success: false } })),
        api.get('/metricas-sociales/top').catch(() => ({ data: { success: false } })),
        api.get('/metricas-sociales/publicaciones').catch(() => ({ data: { success: false } })),
        api.get('/redes').catch(() => ({ data: { posts: [] } })),
      ]);

      if (metricsRes.data?.success && metricsRes.data.data) {
        setMetricas(metricsRes.data.data);
      }
      if (topRes.data?.success && Array.isArray(topRes.data.data)) {
        setTopPosts(topRes.data.data);
      }
      if (allPubsRes.data?.success) {
        setCuratedPosts(allPubsRes.data.data || []);
        if (allPubsRes.data.counts) {
          setPlatformCounts(allPubsRes.data.counts);
        }
      }
      if (Array.isArray(legacyRes.data?.posts)) {
        setLegacyPosts(legacyRes.data.posts);
      }
    } catch (error) {
      console.error('Error cargando panel de redes sociales:', error);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleManualSync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const res = await api.post('/metricas-sociales/sync');
      await loadDashboardData();

      const statsSummary = res.data?.data?.statsSummary || [];
      const okList = statsSummary.filter((s) => s.success).map((s) => s.plataforma.toUpperCase());
      const failList = statsSummary
        .filter((s) => !s.success)
        .map((s) => `• ${s.plataforma.toUpperCase()}: ${s.error}`);

      const fechaSync = res.data?.data?.fecha || '';
      const htmlDetail = [
        okList.length > 0
          ? `<div style="margin-bottom:8px;"><strong>Actualizado (${fechaSync}):</strong> ${okList.join(', ')}</div>`
          : '',
        failList.length > 0
          ? `<div style="text-align:left;font-size:0.84rem;color:#b91c1c;background:#fef2f2;padding:10px;border-radius:8px;border:1px solid #fecaca;"><strong>Con observaciones:</strong><br/>${failList.join('<br/>')}</div>`
          : '<div style="font-size:0.86rem;color:#57534e;">Todas las plataformas sincronizaron correctamente.</div>',
      ].join('');

      Swal.fire({
        icon: failList.length === 0 ? 'success' : okList.length > 0 ? 'warning' : 'error',
        title: failList.length === 0 ? 'Métricas sincronizadas' : 'Sincronización completada con observaciones',
        html: htmlDetail,
        confirmButtonColor: '#c2410c',
      });
    } catch (error) {
      Swal.fire(
        'Error al sincronizar',
        error.response?.data?.message || error.message || 'No se pudo conectar con las APIs sociales.',
        'error'
      );
    } finally {
      setSyncing(false);
    }
  };

  const dailyData = useMemo(() => buildDailySeries(metricas), [metricas]);

  const latestSegRow = useMemo(() => {
    if (dailyData.length === 0) return null;
    if (selectedSegDate) {
      return dailyData.find((d) => d.fecha === selectedSegDate) || dailyData[dailyData.length - 1];
    }
    return dailyData[dailyData.length - 1];
  }, [dailyData, selectedSegDate]);

  const latestIntRow = useMemo(() => {
    if (dailyData.length === 0) return null;
    if (selectedIntDate) {
      return dailyData.find((d) => d.fecha === selectedIntDate) || dailyData[dailyData.length - 1];
    }
    return dailyData[dailyData.length - 1];
  }, [dailyData, selectedIntDate]);

  const topIntPlatform = useMemo(() => {
    if (!latestIntRow) return { label: 'TikTok', value: 0 };
    const candidates = [
      { label: 'TikTok', value: latestIntRow.ttInt },
      { label: 'Instagram', value: latestIntRow.igInt },
      { label: 'YouTube', value: latestIntRow.ytInt },
      { label: 'Facebook', value: latestIntRow.fbInt },
    ];
    return candidates.reduce((best, cur) => (cur.value > best.value ? cur : best), candidates[0]);
  }, [latestIntRow]);

  const ttStats = useMemo(() => getLatestStat(metricas.tiktok), [metricas.tiktok]);
  const igStats = useMemo(() => getLatestStat(metricas.instagram), [metricas.instagram]);
  const ytStats = useMemo(() => getLatestStat(metricas.youtube), [metricas.youtube]);
  const fbStats = useMemo(() => getLatestStat(metricas.facebook), [metricas.facebook]);
  const webStats = useMemo(() => getLatestStat(metricas.web), [metricas.web]);

  const maxEngagement = useMemo(() => {
    if (topPosts.length === 0) return 1;
    const peak = Math.max(
      ...topPosts.map((p) => Number(p.likes || 0) + Number(p.comentarios || 0))
    );
    return Math.max(peak, 1);
  }, [topPosts]);

  const carouselPosts = useMemo(() => {
    const fromCurated = curatedPosts
      .filter((p) => Boolean(p.activo))
      .map((p) => ({
        kind: 'curated',
        uid: `curated-${p.post_id || p.id}`,
        id: p.post_id || p.id,
        plataforma: String(p.plataforma || '').toUpperCase(),
        rawPlatform: String(p.plataforma || '').toLowerCase(),
        titulo: p.titulo || '',
        fecha: p.fecha_publicacion,
        imagenUrl: p.imagen_url,
        url: p.url,
        activo: Boolean(p.activo),
        mostrarEnTodos: Boolean(p.mostrar_en_todos),
      }));

    const fromLegacy = legacyPosts
      .filter((p) => p.activo !== false)
      .map((p) => ({
        kind: 'legacy',
        uid: `legacy-${p.id}`,
        id: p.id,
        plataforma: String(p.red_social || '').toUpperCase(),
        rawPlatform: String(p.red_social || '').toLowerCase(),
        titulo: p.content || '',
        fecha: p.created_at,
        dateFallback: p.date_text,
        imagenUrl: p.image_url,
        url: p.link,
        activo: p.activo !== false,
        mostrarEnTodos: Boolean(p.mostrarEnTodos ?? p.mostrar_en_todos),
        raw: p,
      }));

    return [...fromLegacy, ...fromCurated].sort(
      (a, b) => new Date(b.fecha || 0) - new Date(a.fecha || 0)
    );
  }, [curatedPosts, legacyPosts]);

  const openPlatformModal = async (platKey) => {
    const plat = String(platKey || 'tiktok').toLowerCase();
    setCurationModal({ open: true, platform: plat, posts: [], loading: true });
    try {
      const res = await api.get(`/metricas-sociales/publicaciones/${plat}`);
      setCurationModal((prev) => ({
        ...prev,
        posts: res.data?.success ? res.data.data || [] : [],
        loading: false,
      }));
    } catch (error) {
      console.error(`Error cargando publicaciones de ${plat}:`, error);
      setCurationModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleToggleCurated = async (post, field) => {
    const postId = post.post_id || post.id;
    const nextVal = !Boolean(post[field]);
    try {
      const res = await api.put(`/metricas-sociales/publicaciones/${postId}`, {
        [field]: String(nextVal),
      });
      if (!res.data?.success) return;

      setCurationModal((prev) => ({
        ...prev,
        posts: prev.posts.map((item) =>
          (item.post_id || item.id) === postId ? { ...item, [field]: nextVal } : item
        ),
      }));
      setCuratedPosts((prev) =>
        prev.map((item) =>
          (item.post_id || item.id) === postId ? { ...item, [field]: nextVal } : item
        )
      );
    } catch (error) {
      console.error('Error al actualizar estado de publicación:', error);
      Swal.fire('Error', 'No se pudo actualizar la visibilidad web.', 'error');
    }
  };

  const handleHideFromCarousel = async (item) => {
    try {
      if (item.kind === 'curated') {
        await api.put(`/metricas-sociales/publicaciones/${item.id}`, {
          activo: 'false',
        });
        setCuratedPosts((prev) =>
          prev.map((p) =>
            (p.post_id || p.id) === item.id ? { ...p, activo: false } : p
          )
        );
      } else {
        const fd = new FormData();
        fd.append('activo', 'false');
        await api.put(`/redes/${item.id}`, fd);
        setLegacyPosts((prev) =>
          prev.map((p) => (p.id === item.id ? { ...p, activo: false } : p))
        );
      }
    } catch (error) {
      console.error('Error ocultando del carrusel:', error);
      Swal.fire('Error', 'No se pudo ocultar la publicación del carrusel.', 'error');
    }
  };

  const handleDeleteLegacy = async (postId) => {
    const confirm = await Swal.fire({
      title: '¿Eliminar publicación?',
      text: 'Se quitará permanentemente del carrusel manual.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
    });
    if (!confirm.isConfirmed) return;

    try {
      await api.delete(`/redes/${postId}`);
      setLegacyPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (error) {
      console.error('Error eliminando publicación:', error);
      Swal.fire('Error', 'No se pudo eliminar la publicación.', 'error');
    }
  };

  const handleSavePost = async ({
    plataforma,
    titulo,
    url,
    vistas,
    likes,
    comments,
    activo,
    mostrarEnTodos,
    coverFile,
    editingPost,
  }) => {
    setPostModal((prev) => ({ ...prev, saving: true }));
    try {
      const fd = new FormData();

      if (editingPost) {
        fd.append('red_social', plataforma);
        fd.append('content', titulo);
        fd.append('link', url || '#');
        fd.append('likes', likes || '0');
        fd.append('comments', comments || '0');
        fd.append('activo', String(Boolean(activo)));
        fd.append('mostrarEnTodos', String(Boolean(mostrarEnTodos)));
        if (coverFile) fd.append('imagen_file', coverFile);

        await api.put(`/redes/${editingPost.id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        fd.append('plataforma', plataforma);
        fd.append('titulo', titulo);
        fd.append('url', url || '#');
        fd.append('vistas', vistas || '0');
        fd.append('likes', likes || '0');
        fd.append('comentarios', comments || '0');
        fd.append('activo', String(Boolean(activo)));
        fd.append('mostrar_en_todos', String(Boolean(mostrarEnTodos)));
        if (coverFile) fd.append('imagen_file', coverFile);

        await api.post('/metricas-sociales/publicaciones', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      setPostModal({ open: false, editingPost: null, saving: false });
      await loadDashboardData();
      Swal.fire({
        icon: 'success',
        title: editingPost ? 'Publicación actualizada' : 'Publicación guardada',
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error('Error guardando publicación:', error);
      setPostModal((prev) => ({ ...prev, saving: false }));
      Swal.fire('Error', 'No se pudo guardar la publicación social.', 'error');
    }
  };

  const impactCards = [
    {
      key: 'tiktok',
      accent: '#1c140f',
      iconBg: '#f3ede6',
      icon: Music,
      rightLabel: `Ver (${platformCounts.tiktok || 0})`,
      rightColor: '#6d5e53',
      title: 'TIKTOK (SEGUIDORES)',
      value: ttStats.seguidores,
      sub: `${ttStats.interacciones.toLocaleString()} me gusta · ${ttStats.alcance.toLocaleString()} videos`,
      clickable: true,
    },
    {
      key: 'instagram',
      accent: '#c2410c',
      iconBg: '#fff1e8',
      icon: Instagram,
      rightLabel: `Ver (${platformCounts.instagram || 0})`,
      rightColor: '#6d5e53',
      title: 'INSTAGRAM (SEGUIDORES)',
      value: igStats.seguidores,
      sub: `${igStats.interacciones.toLocaleString()} posts`,
      clickable: true,
    },
    {
      key: 'youtube',
      accent: '#b91c1c',
      iconBg: '#fef2f2',
      icon: Youtube,
      rightLabel: `Ver (${platformCounts.youtube || 0})`,
      rightColor: '#6d5e53',
      title: 'YOUTUBE (SUSCRIPTORES)',
      value: ytStats.seguidores,
      sub: `${ytStats.alcance.toLocaleString()} vistas · ${ytStats.interacciones.toLocaleString()} videos`,
      clickable: true,
    },
    {
      key: 'facebook',
      accent: '#0284c7',
      iconBg: '#eff8ff',
      icon: Share2,
      rightLabel: `Ver (${platformCounts.facebook || 0})`,
      rightColor: '#6d5e53',
      title: 'FACEBOOK (SEGUIDORES)',
      value: fbStats.seguidores,
      sub: `Alcance: ${fbStats.alcance.toLocaleString()} · Int: ${fbStats.interacciones.toLocaleString()}`,
      clickable: true,
    },
    {
      key: 'web',
      accent: '#16a34a',
      iconBg: '#eefbf3',
      icon: Globe,
      rightLabel: '30 días',
      rightColor: '#15803d',
      title: 'VISITAS WEB (30 DÍAS)',
      value: webStats.alcance,
      sub: 'Portal público activo',
      clickable: false,
    },
  ];

  return (
    <div style={{ padding: '4px 2px 32px 2px', color: '#1c140f' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '22px',
        }}
      >
        <div>
          <h1
            style={{
              margin: '0 0 4px 0',
              fontSize: '1.55rem',
              fontWeight: 700,
              color: '#1c140f',
              letterSpacing: '-0.02em',
            }}
          >
            Gestión de Redes Sociales
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#7a6c60' }}>
            Impacto digital, evolución de audiencias y curación de publicaciones para {headerFratTitle}.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleManualSync}
            disabled={syncing}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#ffffff',
              color: '#3b2b20',
              border: '1px solid #e2d7cc',
              borderRadius: '11px',
              padding: '10px 16px',
              fontSize: '0.86rem',
              fontWeight: 600,
              cursor: syncing ? 'wait' : 'pointer',
              opacity: syncing ? 0.75 : 1,
              boxShadow: '0 1px 4px rgba(28, 20, 15, 0.05)',
            }}
          >
            <RefreshCw
              size={15}
              style={{
                animation: syncing ? 'spin 1s linear infinite' : 'none',
              }}
            />
            {syncing ? 'Sincronizando...' : 'Sincronizar ahora'}
          </button>

          <button
            type="button"
            onClick={() => setPostModal({ open: true, editingPost: null, saving: false })}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#c2410c',
              color: '#ffffff',
              border: 'none',
              borderRadius: '11px',
              padding: '10px 18px',
              fontSize: '0.86rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(194, 65, 12, 0.24)',
            }}
          >
            <Plus size={16} /> Añadir Publicación
          </button>
        </div>
      </div>

      {/* Section: Nuestro Impacto Digital */}
      <div style={{ marginBottom: '20px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '12px',
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Globe size={16} color="#c2410c" />
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#1c140f' }}>
              Nuestro Impacto Digital
            </h2>
          </div>
          <span style={{ fontSize: '0.78rem', color: '#8a7a6e' }}>
            Haz clic en una red social para curar sus publicaciones
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
            gap: '14px',
          }}
        >
          {impactCards.map((card) => {
            const IconComp = card.icon;
            return (
              <div
                key={card.key}
                onClick={card.clickable ? () => openPlatformModal(card.key) : undefined}
                role={card.clickable ? 'button' : undefined}
                tabIndex={card.clickable ? 0 : undefined}
                onKeyDown={
                  card.clickable
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') openPlatformModal(card.key);
                      }
                    : undefined
                }
                style={{
                  ...CARD_SURFACE,
                  borderLeft: `3.5px solid ${card.accent}`,
                  padding: '14px 16px',
                  cursor: card.clickable ? 'pointer' : 'default',
                  transition: 'transform 0.15s, box-shadow 0.15s',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                  }}
                >
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '9px',
                      backgroundColor: card.iconBg,
                      color: card.accent,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <IconComp size={16} />
                  </div>
                  <span
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      color: card.rightColor,
                    }}
                  >
                    {card.rightLabel}
                  </span>
                </div>

                <div
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    letterSpacing: '0.03em',
                    color: '#786b60',
                    marginBottom: '2px',
                  }}
                >
                  {card.title}
                </div>
                <div
                  style={{
                    fontSize: '1.65rem',
                    fontWeight: 700,
                    color: card.accent,
                    lineHeight: 1.15,
                    marginBottom: '6px',
                  }}
                >
                  {card.value.toLocaleString()}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#8a7a6e' }}>{card.sub}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2x2 Charts Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(430px, 1fr))',
          gap: '16px',
          marginBottom: '22px',
        }}
      >
        {/* Chart 1: Evolucion de Seguidores */}
        <div style={{ ...CARD_SURFACE, padding: '18px 20px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              marginBottom: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={16} color="#0284c7" />
              <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700, color: '#1c140f' }}>
                Evolución de Seguidores
              </h3>
            </div>
            {latestSegRow && (
              <span style={{ fontSize: '0.74rem', color: '#786b60', fontWeight: 500 }}>
                {latestSegRow.fecha} · TT {latestSegRow.ttSeg.toLocaleString()} · IG{' '}
                {latestSegRow.igSeg.toLocaleString()} · YT {latestSegRow.ytSeg.toLocaleString()}
              </span>
            )}
          </div>

          <div style={{ height: '205px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={dailyData}
                onMouseMove={(state) => {
                  if (state?.activeLabel) setSelectedSegDate(state.activeLabel);
                }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efe7de" />
                <XAxis
                  dataKey="fecha"
                  stroke="#9c8c80"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#e8dfd6' }}
                />
                <YAxis
                  stroke="#9c8c80"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={34}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #e8dfd6',
                    fontSize: '0.78rem',
                    boxShadow: '0 8px 20px rgba(28,20,15,0.08)',
                  }}
                />
                {latestSegRow && (
                  <ReferenceLine x={latestSegRow.fecha} stroke="#d6cbc0" strokeDasharray="2 2" />
                )}
                <Line
                  type="monotone"
                  dataKey="fbSeg"
                  name="Facebook"
                  stroke="#0284c7"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 4.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="igSeg"
                  name="Instagram"
                  stroke="#c2410c"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 4.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="ttSeg"
                  name="TikTok"
                  stroke="#1c140f"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 4.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="ytSeg"
                  name="YouTube"
                  stroke="#b91c1c"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 4.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
              flexWrap: 'wrap',
              marginTop: '8px',
            }}
          >
            {PLATFORM_SERIES.map((p) => (
              <span
                key={p.key}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.74rem',
                  color: p.color,
                  fontWeight: 500,
                }}
              >
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    border: `2px solid ${p.color}`,
                    backgroundColor: '#ffffff',
                  }}
                />
                {p.name}
              </span>
            ))}
          </div>
        </div>

        {/* Chart 2: Alcance y Vistas (Evolucion) */}
        <div style={{ ...CARD_SURFACE, padding: '18px 20px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '12px',
            }}
          >
            <Eye size={16} color="#16a34a" />
            <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700, color: '#1c140f' }}>
              Alcance y Vistas (Evolución)
            </h3>
          </div>

          <div style={{ height: '205px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efe7de" />
                <XAxis
                  dataKey="fecha"
                  stroke="#9c8c80"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#e8dfd6' }}
                />
                <YAxis
                  stroke="#9c8c80"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #e8dfd6',
                    fontSize: '0.78rem',
                    boxShadow: '0 8px 20px rgba(28,20,15,0.08)',
                  }}
                />
                <Bar
                  dataKey="fbAlcance"
                  name="FB Alcance"
                  fill="#0284c7"
                  barSize={4}
                  radius={[2, 2, 0, 0]}
                />
                <Bar
                  dataKey="webVisitas"
                  name="Web Visitas"
                  fill="#16a34a"
                  barSize={4}
                  radius={[2, 2, 0, 0]}
                />
                <Bar
                  dataKey="ytVistas"
                  name="YT Vistas"
                  fill="#b91c1c"
                  barSize={4}
                  radius={[2, 2, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
              flexWrap: 'wrap',
              marginTop: '8px',
            }}
          >
            {[
              { label: 'FB Alcance', color: '#0284c7' },
              { label: 'Web Visitas', color: '#16a34a' },
              { label: 'YT Vistas', color: '#b91c1c' },
            ].map((item) => (
              <span
                key={item.label}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.74rem',
                  color: item.color,
                  fontWeight: 500,
                }}
              >
                <span
                  style={{
                    width: '9px',
                    height: '9px',
                    borderRadius: '2px',
                    backgroundColor: item.color,
                  }}
                />
                {item.label}
              </span>
            ))}
          </div>
        </div>

        {/* Chart 3: Evolucion de Interacciones */}
        <div style={{ ...CARD_SURFACE, padding: '18px 20px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              marginBottom: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <Heart size={16} color="#b91c1c" />
              <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700, color: '#1c140f' }}>
                Evolución de Interacciones
              </h3>
            </div>
            {latestIntRow && (
              <span style={{ fontSize: '0.74rem', color: '#786b60', fontWeight: 500 }}>
                {latestIntRow.fecha} · {topIntPlatform.label} {topIntPlatform.value.toLocaleString()}
              </span>
            )}
          </div>

          <div style={{ height: '165px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={dailyData}
                onMouseMove={(state) => {
                  if (state?.activeLabel) setSelectedIntDate(state.activeLabel);
                }}
                onClick={(state) => {
                  if (state?.activeLabel) setSelectedIntDate(state.activeLabel);
                }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efe7de" />
                <XAxis
                  dataKey="fecha"
                  stroke="#9c8c80"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#e8dfd6' }}
                />
                <YAxis
                  stroke="#9c8c80"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #e8dfd6',
                    fontSize: '0.78rem',
                    boxShadow: '0 8px 20px rgba(28,20,15,0.08)',
                  }}
                />
                {latestIntRow && (
                  <ReferenceLine x={latestIntRow.fecha} stroke="#d6cbc0" strokeDasharray="2 2" />
                )}
                <Line
                  type="monotone"
                  dataKey="fbInt"
                  name="Facebook"
                  stroke="#0284c7"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 4.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="igInt"
                  name="Instagram"
                  stroke="#c2410c"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 4.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="ttInt"
                  name="TikTok"
                  stroke="#1c140f"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 4.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="ytInt"
                  name="YouTube"
                  stroke="#b91c1c"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 4.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {latestIntRow && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
                padding: '7px 12px',
                borderRadius: '8px',
                border: '1px solid #ece3da',
                backgroundColor: '#fdfaf7',
                fontSize: '0.75rem',
                marginTop: '8px',
              }}
            >
              <span style={{ color: '#5c4d42', fontWeight: 600 }}>
                Detalle {latestIntRow.fecha}:
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <span style={{ color: '#0284c7', fontWeight: 600 }}>
                  FB: {latestIntRow.fbInt}
                </span>
                <span style={{ color: '#c2410c', fontWeight: 600 }}>
                  IG: {latestIntRow.igInt}
                </span>
                <span style={{ color: '#1c140f', fontWeight: 700 }}>
                  TT: {latestIntRow.ttInt}
                </span>
                <span style={{ color: '#b91c1c', fontWeight: 600 }}>
                  YT: {latestIntRow.ytInt}
                </span>
              </div>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
              flexWrap: 'wrap',
              marginTop: '10px',
            }}
          >
            {PLATFORM_SERIES.map((p) => (
              <span
                key={p.key}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.74rem',
                  color: p.color,
                  fontWeight: 500,
                }}
              >
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    border: `2px solid ${p.color}`,
                    backgroundColor: '#ffffff',
                  }}
                />
                {p.name}
              </span>
            ))}
          </div>
        </div>

        {/* Chart 4: Top 5 Publicaciones (Engagement) */}
        <div
          style={{
            ...CARD_SURFACE,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                marginBottom: '14px',
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <Star size={16} color="#d97706" />
                <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700, color: '#1c140f' }}>
                  Top 5 Publicaciones (Engagement)
                </h3>
              </div>
              <span style={{ fontSize: '0.73rem', color: '#8a7a6e' }}>
                Incluye todas las plataformas
              </span>
            </div>

            {topPosts.length === 0 ? (
              <div style={{ padding: '48px 16px', textAlign: 'center', color: '#9c8c80', fontSize: '0.84rem' }}>
                Aún no hay métricas de engagement registradas.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {topPosts.slice(0, 5).map((post, idx) => {
                  const likes = Number(post.likes || 0);
                  const comentarios = Number(post.comentarios || 0);
                  const total = likes + comentarios;
                  const likesPct = Math.round((likes / maxEngagement) * 100);
                  const comPct = Math.round((comentarios / maxEngagement) * 100);
                  const titleText = post.titulo || 'Publicación sin título';

                  return (
                    <div
                      key={`${post.plataforma}-${idx}`}
                      onClick={() => openPlatformModal(post.plataforma)}
                      title={`${titleText} (${likes} likes, ${comentarios} comentarios)`}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '155px 1fr 40px',
                        alignItems: 'center',
                        gap: '12px',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '0.77rem',
                            fontWeight: 600,
                            color: '#1c140f',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          #{idx + 1} {titleText}
                        </div>
                        <div
                          style={{
                            fontSize: '0.66rem',
                            color: '#8a7a6e',
                            textTransform: 'uppercase',
                            letterSpacing: '0.02em',
                          }}
                        >
                          {post.plataforma}
                        </div>
                      </div>

                      <div
                        style={{
                          height: '16px',
                          backgroundColor: '#f5efe8',
                          borderRadius: '6px',
                          overflow: 'hidden',
                          display: 'flex',
                        }}
                      >
                        {likes > 0 && (
                          <div
                            style={{
                              width: `${Math.max(likesPct, 2)}%`,
                              height: '100%',
                              backgroundColor: '#15803d',
                            }}
                          />
                        )}
                        {comentarios > 0 && (
                          <div
                            style={{
                              width: `${Math.max(comPct, 1)}%`,
                              height: '100%',
                              backgroundColor: '#d97706',
                            }}
                          />
                        )}
                      </div>

                      <div
                        style={{
                          textAlign: 'right',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: '#1c140f',
                        }}
                      >
                        {total.toLocaleString()}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
              marginTop: '16px',
              paddingTop: '10px',
              borderTop: '1px solid #f5efe8',
              fontSize: '0.73rem',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '14px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  color: '#15803d',
                  fontWeight: 600,
                }}
              >
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '2px',
                    backgroundColor: '#15803d',
                  }}
                />
                Likes
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  color: '#d97706',
                  fontWeight: 600,
                }}
              >
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '2px',
                    backgroundColor: '#d97706',
                  }}
                />
                Comentarios
              </span>
            </div>
            <span style={{ color: '#8a7a6e' }}>Haz clic en una barra para ver en su plataforma</span>
          </div>
        </div>
      </div>

      {/* Section: Carrusel de la Web Principal */}
      <div style={{ ...CARD_SURFACE, padding: '20px 22px' }}>
        <div style={{ marginBottom: '18px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
            <ImageIcon size={17} color="#c2410c" />
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1c140f' }}>
              Carrusel de la Web Principal
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#8a7a6e' }}>
            Publicaciones activas actualmente en el portal público ({carouselPosts.length}).
          </p>
        </div>

        {carouselPosts.length === 0 ? (
          <div
            style={{
              padding: '38px 20px',
              textAlign: 'center',
              color: '#8a7a6e',
              backgroundColor: '#fcfaf7',
              borderRadius: '12px',
              border: '1px dashed #e2d7cc',
              fontSize: '0.86rem',
            }}
          >
            No hay publicaciones activas en el portal público todavía. Haz clic en una red arriba para activar publicaciones o añade una nueva.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))',
              gap: '16px',
            }}
          >
            {carouselPosts.map((item, idx) => (
              <div
                key={item.uid}
                style={{
                  borderRadius: '14px',
                  border: '1px solid #ece3da',
                  backgroundColor: '#ffffff',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <SocialPostCover
                    imageUrl={item.imagenUrl}
                    seed={item.titulo || item.uid || idx}
                    height={142}
                    badgeLabel={item.plataforma}
                  />

                  <div style={{ padding: '12px 14px 10px 14px' }}>
                    <p
                      style={{
                        margin: '0 0 8px 0',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        color: '#1c140f',
                        lineHeight: 1.4,
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        minHeight: '50px',
                      }}
                    >
                      {item.titulo || 'Publicación institucional'}
                    </p>
                    <p style={{ margin: 0, fontSize: '0.73rem', color: '#9c8c80' }}>
                      {formatSocialDate(item.fecha, item.dateFallback)}
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    padding: '10px 14px 12px 14px',
                    borderTop: '1px solid #f4ede6',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleHideFromCarousel(item)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #bbf7d0',
                      backgroundColor: '#ecfdf5',
                      color: '#15803d',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Ocultar Web
                  </button>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    {item.kind === 'legacy' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setPostModal({
                              open: true,
                              editingPost: item.raw,
                              saving: false,
                            })
                          }
                          title="Editar"
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#7c6f65',
                            cursor: 'pointer',
                            padding: '4px',
                            display: 'flex',
                          }}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLegacy(item.id)}
                          title="Eliminar"
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#b91c1c',
                            cursor: 'pointer',
                            padding: '4px',
                            display: 'flex',
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}

                    <a
                      href={item.url && item.url !== '#' ? item.url : undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: '#8c3b14',
                        textDecoration: 'none',
                        opacity: item.url && item.url !== '#' ? 1 : 0.55,
                      }}
                    >
                      Original <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Platform Curation Modal */}
      <RedesCurationModal
        isOpen={curationModal.open}
        platform={curationModal.platform}
        posts={curationModal.posts}
        loading={curationModal.loading}
        onClose={() => setCurationModal((prev) => ({ ...prev, open: false }))}
        onSwitchPlatform={openPlatformModal}
        onTogglePost={handleToggleCurated}
      />

      {/* Add / Edit Post Modal */}
      <RedesPostModal
        isOpen={postModal.open}
        editingPost={postModal.editingPost}
        saving={postModal.saving}
        onClose={() => setPostModal({ open: false, editingPost: null, saving: false })}
        onSubmit={handleSavePost}
      />
    </div>
  );
}
