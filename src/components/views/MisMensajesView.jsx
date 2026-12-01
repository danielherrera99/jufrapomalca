import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import NuevoChatModal from '../NuevoChatModal';

const CARGOS_LABELS = {
  coordinador: 'Coordinador',
  'vice-coordinador': 'Vice coordinadora',
  secretario: 'Secretaria',
  tesorero: 'Ecónomo',
  formador: 'Formador',
  animador: 'Animador',
  ninguno: 'Hermano(a)',
};

const SearchIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#9a8d82"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0 }}
  >
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const SendIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0 }}
  >
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);

const ChatOutlineIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0 }}
  >
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

function getInitials(u) {
  if (!u) return 'JF';
  const n = (u.nombre || '').trim();
  const a = (u.apellido || '').trim();
  if (n && a) return `${n.charAt(0)}${a.charAt(0)}`.toUpperCase();
  const full = `${n} ${a}`.trim();
  if (!full) return 'JF';
  const parts = full.split(/\s+/);
  return parts.length >= 2
    ? `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase()
    : full.slice(0, 2).toUpperCase();
}

function formatHour(raw) {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatInquiryDate(raw) {
  if (!raw) return 'Reciente';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 'Reciente';
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startD = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((startToday - startD) / (1000 * 60 * 60 * 24));
  const timeStr = formatHour(raw);
  if (diffDays === 0) return `Hoy · ${timeStr}`;
  if (diffDays === 1) return `Ayer · ${timeStr}`;
  const day = String(d.getDate()).padStart(2, '0');
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return `${day} ${months[d.getMonth()]} · ${timeStr}`;
}

const MisMensajesView = ({ ActivityIndicator, user }) => {
  const storedUser = useMemo(() => {
    if (user) return user;
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, [user]);

  const loggedUserId = storedUser?._id || storedUser?.id;
  const esSuperAdmin = ['superadmin', 'admin_nacional'].includes(storedUser?.rol);
  const esConsejo =
    esSuperAdmin ||
    ['admin', 'consejo'].includes(storedUser?.rol) ||
    ['coordinador', 'vice-coordinador', 'secretario', 'tesorero', 'formador', 'animador'].includes(
      storedUser?.cargo
    );

  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const [activeSubTab, setActiveSubTab] = useState('chats'); // 'chats' | 'solicitudes'
  const [conversaciones, setConversaciones] = useState([]);
  const [hermanos, setHermanos] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [convSearch, setConvSearch] = useState('');
  const [activeChat, setActiveChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [nuevoMensaje, setNuevoMensaje] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [startingNewChat, setStartingNewChat] = useState(false);

  const messagesEndRef = useRef(null);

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
      return 'todo el Perú';
    }
    return (
      activeFraternidad?.nombre ||
      fratMap[selectedFraternidadId] ||
      fratMap[storedUser?.fraternidadId] ||
      'JUFRA Pomalca'
    );
  }, [selectedFraternidadId, activeFraternidad, fratMap, storedUser]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const promises = [
        api.get('/mensajes/conversaciones'),
        api.get('/hermanos?todos=true'),
      ];
      if (esConsejo) {
        promises.push(api.get('/solicitudes').catch(() => ({ data: { solicitudes: [] } })));
      }

      const [convRes, herRes, solRes] = await Promise.all(promises);
      const convList = convRes.data?.conversaciones || [];
      setConversaciones(convList);
      setHermanos(herRes.data?.hermanos || []);
      if (solRes) {
        setSolicitudes(solRes.data?.solicitudes || []);
      }

      if (convList.length > 0 && !activeChat) {
        const firstUser = convList[0].usuario;
        if (firstUser) {
          openChatPersonal(firstUser, true);
        }
      }
    } catch (err) {
      console.error('Error fetching mensajes:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedFraternidadId, esConsejo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const handleFratChange = () => {
      setActiveChat(null);
      setChatMessages([]);
      fetchData();
    };
    window.addEventListener('fraternidad_changed', handleFratChange);
    return () => window.removeEventListener('fraternidad_changed', handleFratChange);
  }, [fetchData]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  const openChatPersonal = async (targetUser, silentClearUnread = false) => {
    if (!targetUser) return;
    const targetId = targetUser._id || targetUser.id;
    setActiveChat(targetUser);
    setChatLoading(true);

    if (silentClearUnread || true) {
      setConversaciones((prev) =>
        prev.map((c) =>
          String(c.usuario?._id || c.usuario?.id) === String(targetId)
            ? { ...c, unreadCount: 0 }
            : c
        )
      );
    }

    try {
      const response = await api.get(`/mensajes/${targetId}`);
      if (response.data?.success) {
        setChatMessages(response.data.mensajes || []);
      }
    } catch (error) {
      console.error('Error al cargar chat personal:', error);
    } finally {
      setChatLoading(false);
    }
  };

  const handleSendChat = async (e) => {
    if (e) e.preventDefault();
    const text = nuevoMensaje.trim();
    if (!text || !activeChat || sendingMsg) return;

    const targetId = activeChat._id || activeChat.id;
    setSendingMsg(true);
    try {
      const resp = await api.post('/mensajes', {
        destinatarioId: targetId,
        contenido: text,
      });
      if (resp.data?.success && resp.data.mensaje) {
        const sent = resp.data.mensaje;
        setChatMessages((prev) => [...prev, sent]);
        setNuevoMensaje('');

        setConversaciones((prev) => {
          const exists = prev.some(
            (c) => String(c.usuario?._id || c.usuario?.id) === String(targetId)
          );
          if (exists) {
            const updated = prev.map((c) =>
              String(c.usuario?._id || c.usuario?.id) === String(targetId)
                ? { ...c, ultimoMensaje: sent, unreadCount: 0 }
                : c
            );
            const activeItem = updated.find(
              (c) => String(c.usuario?._id || c.usuario?.id) === String(targetId)
            );
            const rest = updated.filter(
              (c) => String(c.usuario?._id || c.usuario?.id) !== String(targetId)
            );
            return activeItem ? [activeItem, ...rest] : updated;
          }
          return [{ usuario: activeChat, ultimoMensaje: sent, unreadCount: 0 }, ...prev];
        });
      }
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo enviar',
        text: error.response?.data?.message || error.message,
      });
    } finally {
      setSendingMsg(false);
    }
  };

  const handleStartNewChat = async (targetUser, initialMessage) => {
    const targetId = targetUser._id || targetUser.id;
    setStartingNewChat(true);
    try {
      if (initialMessage) {
        await api.post('/mensajes', {
          destinatarioId: targetId,
          contenido: initialMessage,
        });
      }
      setIsNewChatModalOpen(false);
      setActiveSubTab('chats');

      setConversaciones((prev) => {
        const exists = prev.some(
          (c) => String(c.usuario?._id || c.usuario?.id) === String(targetId)
        );
        if (exists) return prev;
        return [
          {
            usuario: targetUser,
            ultimoMensaje: initialMessage
              ? { contenido: initialMessage, createdAt: new Date().toISOString(), remitente: loggedUserId }
              : null,
            unreadCount: 0,
          },
          ...prev,
        ];
      });

      await openChatPersonal(targetUser);
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo iniciar la conversación',
        text: error.response?.data?.message || error.message,
      });
    } finally {
      setStartingNewChat(false);
    }
  };

  const handleToggleSolicitudRespondida = async (sol) => {
    const id = sol._id || sol.id;
    const isRespondida = sol.estado === 'contactado';
    const nextEstado = isRespondida ? 'pendiente' : 'contactado';

    setSolicitudes((prev) =>
      prev.map((s) => (String(s._id || s.id) === String(id) ? { ...s, estado: nextEstado } : s))
    );

    try {
      await api.put(`/solicitudes/${id}`, { estado: nextEstado });
    } catch (error) {
      setSolicitudes((prev) =>
        prev.map((s) =>
          String(s._id || s.id) === String(id) ? { ...s, estado: sol.estado } : s
        )
      );
      Swal.fire({
        icon: 'error',
        title: 'Error al actualizar solicitud',
        text: error.response?.data?.message || error.message,
      });
    }
  };

  const handleOpenChatFromSolicitud = (sol) => {
    const cleanName = (sol.nombre || '').trim().toLowerCase();
    const matched = hermanos.find((h) => {
      const full = `${h.nombre || ''} ${h.apellido || ''}`.trim().toLowerCase();
      return full === cleanName || (sol.telefono && h.telefono && h.telefono.includes(sol.telefono));
    });

    if (matched) {
      setActiveSubTab('chats');
      openChatPersonal(matched);
      return;
    }

    const digits = String(sol.telefono || '').replace(/\D/g, '');
    if (digits) {
      const waNumber = digits.length === 9 ? `51${digits}` : digits;
      const msg = `¡Paz y Bien, ${sol.nombre}! Te saludamos de ${headerFratTitle}. Recibimos tu mensaje desde nuestra web y nos alegra comunicarnos contigo.`;
      window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    } else {
      setIsNewChatModalOpen(true);
    }
  };

  const totalUnread = useMemo(() => {
    return conversaciones.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
  }, [conversaciones]);

  const visibleSolicitudes = useMemo(() => {
    return (Array.isArray(solicitudes) ? solicitudes : []).filter(
      (s) => s && s.estado !== 'descartado'
    );
  }, [solicitudes]);

  const pendingSolicitudesCount = useMemo(() => {
    return visibleSolicitudes.filter((s) => s.estado === 'pendiente').length;
  }, [visibleSolicitudes]);

  const filteredConvs = useMemo(() => {
    if (!convSearch.trim()) return conversaciones;
    const normalize = (str) =>
      typeof str === 'string'
        ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        : '';
    const term = normalize(convSearch).trim();

    return conversaciones.filter((conv) => {
      const u = conv.usuario;
      const text = `${u?.nombre || ''} ${u?.apellido || ''} ${conv.ultimoMensaje?.contenido || ''}`;
      return normalize(text).includes(term);
    });
  }, [conversaciones, convSearch]);

  const getRoleSubtitle = (u) => {
    if (!u) return headerFratTitle;
    const cargoLabel = CARGOS_LABELS[u.cargo] || (u.cargo ? u.cargo : 'Hermano(a)');
    const fratName = fratMap[u.fraternidadId || u.fraternidad_id] || headerFratTitle;
    return `${cargoLabel} · ${fratName}`;
  };

  const chatsTabLabel =
    totalUnread > 0
      ? `Mis chats (${conversaciones.length} · ${totalUnread} nuevos)`
      : `Mis chats (${conversaciones.length})`;

  return (
    <div className="fade-in" style={{ paddingBottom: '2rem' }}>
      <style>{`
        .mensajes-split-grid {
          display: grid;
          grid-template-columns: 325px minmax(0, 1fr);
          min-height: 540px;
          height: calc(100vh - 235px);
          max-height: 680px;
        }
        @media (max-width: 860px) {
          .mensajes-split-grid {
            grid-template-columns: 1fr;
            height: auto;
            max-height: none;
          }
        }
      `}</style>

      {/* Cabecera */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.15rem',
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: '1.55rem',
              fontWeight: 800,
              color: '#1e1610',
              letterSpacing: '-0.02em',
            }}
          >
            Mis Mensajes · {headerFratTitle}
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#7a6f67' }}>
            Mensajería directa entre hermanos y consultas enviadas desde la web pública.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'inline-flex',
              flexWrap: 'wrap',
              gap: '4px',
              backgroundColor: '#f4efe9',
              border: '1px solid #e8dfd6',
              borderRadius: '11px',
              padding: '4px',
            }}
          >
            <button
              type="button"
              onClick={() => setActiveSubTab('chats')}
              style={{
                border: 'none',
                borderRadius: '8px',
                padding: '6px 13px',
                fontSize: '0.82rem',
                fontWeight: activeSubTab === 'chats' ? 700 : 600,
                backgroundColor: activeSubTab === 'chats' ? '#2c1e16' : 'transparent',
                color: activeSubTab === 'chats' ? '#ffffff' : '#5c5047',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {chatsTabLabel}
            </button>

            {esConsejo && (
              <button
                type="button"
                onClick={() => setActiveSubTab('solicitudes')}
                style={{
                  border: 'none',
                  borderRadius: '8px',
                  padding: '6px 13px',
                  fontSize: '0.82rem',
                  fontWeight: activeSubTab === 'solicitudes' ? 700 : 600,
                  backgroundColor: activeSubTab === 'solicitudes' ? '#2c1e16' : 'transparent',
                  color: activeSubTab === 'solicitudes' ? '#ffffff' : '#5c5047',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Solicitudes web ({pendingSolicitudesCount})
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsNewChatModalOpen(true)}
            style={{
              backgroundColor: '#c2410c',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '0 16px',
              height: '40px',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 1px 3px rgba(194, 65, 12, 0.25)',
            }}
          >
            <span>+</span>
            <span>Nuevo chat</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#7a6f67' }}>
          {ActivityIndicator ? <ActivityIndicator /> : <div className="spinner" />}
          <div style={{ marginTop: '0.75rem' }}>Cargando mensajes...</div>
        </div>
      ) : activeSubTab === 'solicitudes' ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '16px',
            padding: '1.15rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
            boxShadow: '0 1px 3px rgba(44, 30, 22, 0.03)',
          }}
        >
          {visibleSolicitudes.length === 0 ? (
            <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: '#7a6f67' }}>
              No hay consultas enviadas desde la web pública por ahora.
            </div>
          ) : (
            visibleSolicitudes.map((sol) => {
              const id = sol._id || sol.id;
              const isRespondida = sol.estado === 'contactado';
              return (
                <div
                  key={id}
                  style={{
                    border: '1px solid #e8dfd6',
                    borderRadius: '13px',
                    padding: '1.05rem 1.25rem',
                    backgroundColor: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '1rem',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '6px',
                        fontSize: '0.84rem',
                        color: '#7a6f67',
                      }}
                    >
                      <strong style={{ color: '#1e1610', fontWeight: 700 }}>
                        {sol.nombre}
                      </strong>
                      {sol.telefono && (
                        <>
                          <span>·</span>
                          <span>{sol.telefono}</span>
                        </>
                      )}
                      {sol.edad && (
                        <>
                          <span>·</span>
                          <span>{sol.edad} años</span>
                        </>
                      )}
                      <span>·</span>
                      <span>{formatInquiryDate(sol.createdAt || sol.created_at)}</span>
                    </div>

                    <p
                      style={{
                        margin: '6px 0 0 0',
                        fontSize: '0.9rem',
                        color: '#3b3029',
                        lineHeight: 1.48,
                      }}
                    >
                      {sol.mensaje || 'Solicitud de contacto desde el portal web.'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => handleOpenChatFromSolicitud(sol)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '0.5rem 0.9rem',
                        borderRadius: '9px',
                        border: '1px solid #e5dcd3',
                        backgroundColor: '#f8f5f1',
                        color: '#3b3029',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <ChatOutlineIcon />
                      <span>Abrir chat</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleSolicitudRespondida(sol)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '0.52rem 1rem',
                        borderRadius: '9px',
                        border: isRespondida ? '1px solid #bbf7d0' : 'none',
                        backgroundColor: isRespondida ? '#ecfdf5' : '#c2410c',
                        color: isRespondida ? '#15803d' : '#ffffff',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <span>{isRespondida ? '✓ Respondido' : '✓ Marcar respondido'}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div
          className="mensajes-split-grid"
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(44, 30, 22, 0.03)',
          }}
        >
          {/* Columna izquierda: Conversaciones */}
          <div
            style={{
              borderRight: '1px solid #efe7de',
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#ffffff',
              minHeight: 0,
            }}
          >
            <div style={{ padding: '1rem 1rem 0.85rem', borderBottom: '1px solid #f4ede6' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '0.75rem',
                }}
              >
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#1e1610' }}>
                  Conversaciones
                </h3>
                <span style={{ fontSize: '0.8rem', color: '#8a7e75', fontWeight: 600 }}>
                  {filteredConvs.length}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: '#faf8f6',
                  border: '1px solid #e6ddd3',
                  borderRadius: '9px',
                  padding: '0 10px',
                  height: '36px',
                }}
              >
                <SearchIcon />
                <input
                  type="text"
                  placeholder="Buscar hermano o mensaje..."
                  value={convSearch}
                  onChange={(e) => setConvSearch(e.target.value)}
                  style={{
                    border: 'none',
                    outline: 'none',
                    background: 'transparent',
                    fontSize: '0.84rem',
                    color: '#1e1610',
                    width: '100%',
                    padding: 0,
                  }}
                />
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              {filteredConvs.length === 0 ? (
                <div
                  style={{
                    padding: '2.5rem 1.25rem',
                    textAlign: 'center',
                    color: '#8a7e75',
                    fontSize: '0.85rem',
                  }}
                >
                  Aún no tienes conversaciones. Pulsa <strong>+ Nuevo chat</strong> para iniciar una.
                </div>
              ) : (
                filteredConvs.map((conv) => {
                  const u = conv.usuario;
                  if (!u) return null;
                  const uId = u._id || u.id;
                  const isActive =
                    activeChat && String(activeChat._id || activeChat.id) === String(uId);
                  const lastMsg = conv.ultimoMensaje;
                  const isLastMine =
                    lastMsg &&
                    String(lastMsg.remitente_id || lastMsg.remitente) === String(loggedUserId);
                  const unread = conv.unreadCount || 0;

                  return (
                    <button
                      key={uId}
                      type="button"
                      onClick={() => openChatPersonal(u)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        border: 'none',
                        borderBottom: '1px solid #f4ede6',
                        backgroundColor: isActive ? '#f3ece4' : '#ffffff',
                        padding: '0.85rem 1rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        transition: 'background-color 0.12s ease',
                      }}
                    >
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '9px',
                          backgroundColor: isActive ? '#c2410c' : '#523522',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(u)}
                      </div>

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '0.88rem',
                              fontWeight: 700,
                              color: '#1e1610',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {u.nombre} {u.apellido}
                          </span>
                          <span style={{ fontSize: '0.73rem', color: '#8a7e75', flexShrink: 0 }}>
                            {formatHour(lastMsg?.createdAt || lastMsg?.created_at)}
                          </span>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            marginTop: '3px',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '0.78rem',
                              color: '#7a6f67',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {lastMsg
                              ? `${isLastMine ? 'Tú: ' : ''}${lastMsg.contenido}`
                              : 'Inicia una conversación...'}
                          </span>
                          {unread > 0 && (
                            <span
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                color: '#c2410c',
                                flexShrink: 0,
                              }}
                            >
                              +{unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Columna derecha: Hilo de conversación */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#faf8f6',
              minHeight: 0,
            }}
          >
            {activeChat ? (
              <>
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    padding: '0.9rem 1.35rem',
                    borderBottom: '1px solid #efe7de',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', minWidth: 0 }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '9px',
                        backgroundColor: '#523522',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        flexShrink: 0,
                      }}
                    >
                      {getInitials(activeChat)}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: '0.96rem',
                          fontWeight: 700,
                          color: '#1e1610',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {activeChat.nombre} {activeChat.apellido}
                      </h3>
                      <div style={{ fontSize: '0.78rem', color: '#8a7e75', marginTop: '1px' }}>
                        {getRoleSubtitle(activeChat)}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveChat(null);
                      setChatMessages([]);
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#7a6f67',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    Cerrar vista
                  </button>
                </div>

                {/* Mensajes */}
                <div
                  style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '1.35rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.9rem',
                  }}
                >
                  {chatLoading ? (
                    <div style={{ textAlign: 'center', margin: 'auto', color: '#8a7e75' }}>
                      {ActivityIndicator ? <ActivityIndicator /> : <div className="spinner" />}
                    </div>
                  ) : chatMessages.length === 0 ? (
                    <div
                      style={{
                        margin: 'auto',
                        textAlign: 'center',
                        color: '#8a7e75',
                        fontSize: '0.88rem',
                      }}
                    >
                      Aún no hay mensajes con {activeChat.nombre}. ¡Envía el primer saludo!
                    </div>
                  ) : (
                    chatMessages.map((msg) => {
                      const remId =
                        typeof msg.remitente === 'object'
                          ? msg.remitente?._id || msg.remitente?.id
                          : msg.remitente_id || msg.remitente;
                      const isMe = String(remId) === String(loggedUserId);

                      return (
                        <div
                          key={msg._id || msg.id}
                          style={{
                            alignSelf: isMe ? 'flex-end' : 'flex-start',
                            maxWidth: '72%',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: isMe ? 'flex-end' : 'flex-start',
                          }}
                        >
                          <div
                            style={{
                              backgroundColor: isMe ? '#c2410c' : '#ffffff',
                              color: isMe ? '#ffffff' : '#1e1610',
                              border: isMe ? 'none' : '1px solid #e8dfd6',
                              borderRadius: isMe ? '16px' : '14px',
                              padding: isMe ? '0.72rem 1.15rem' : '0.82rem 1.05rem',
                              fontSize: '0.9rem',
                              lineHeight: 1.48,
                              boxShadow: '0 1px 2px rgba(44, 30, 22, 0.04)',
                            }}
                          >
                            {msg.contenido}
                          </div>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              color: '#8a7e75',
                              marginTop: '4px',
                              paddingLeft: isMe ? 0 : '4px',
                              paddingRight: isMe ? '4px' : 0,
                            }}
                          >
                            {formatHour(msg.createdAt || msg.created_at)}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Barra de entrada */}
                <form
                  onSubmit={handleSendChat}
                  style={{
                    padding: '0.85rem 1.25rem',
                    backgroundColor: '#ffffff',
                    borderTop: '1px solid #efe7de',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <input
                    type="text"
                    placeholder={`Escribe un mensaje a ${activeChat.nombre} ${activeChat.apellido || ''}...`.trim()}
                    value={nuevoMensaje}
                    onChange={(e) => setNuevoMensaje(e.target.value)}
                    style={{
                      flex: 1,
                      padding: '0.62rem 0.95rem',
                      borderRadius: '10px',
                      border: '1px solid #e5dcd3',
                      backgroundColor: '#ffffff',
                      color: '#1e1610',
                      fontSize: '0.88rem',
                      outline: 'none',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={!nuevoMensaje.trim() || sendingMsg}
                    style={{
                      backgroundColor: nuevoMensaje.trim() ? '#c2410c' : '#e2a68d',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      padding: '0.62rem 1.15rem',
                      fontSize: '0.86rem',
                      fontWeight: 700,
                      cursor: !nuevoMensaje.trim() || sendingMsg ? 'default' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      transition: 'background-color 0.15s ease',
                    }}
                  >
                    <SendIcon />
                    <span>{sendingMsg ? 'Enviando...' : 'Enviar'}</span>
                  </button>
                </form>
              </>
            ) : (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '2.5rem',
                  textAlign: 'center',
                  color: '#8a7e75',
                }}
              >
                <div
                  style={{
                    width: '54px',
                    height: '54px',
                    borderRadius: '14px',
                    backgroundColor: '#f3ece4',
                    color: '#c2410c',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.5rem',
                    marginBottom: '0.9rem',
                  }}
                >
                  💬
                </div>
                <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#1e1610' }}>
                  Tus Mensajes Fraternos
                </h3>
                <p style={{ margin: 0, fontSize: '0.88rem', maxWidth: '340px' }}>
                  Selecciona una conversación de la lista o pulsa <strong>+ Nuevo chat</strong> para
                  escribir a un hermano.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <NuevoChatModal
        isOpen={isNewChatModalOpen}
        onClose={() => setIsNewChatModalOpen(false)}
        hermanos={hermanos}
        loggedUserId={loggedUserId}
        fratMap={fratMap}
        onStartChat={handleStartNewChat}
        sending={startingNewChat}
      />
    </div>
  );
};

export default MisMensajesView;
