import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Globe, Lock, MessageCircle, Search, Shield, X } from 'lucide-react';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';

function getInitials(user) {
  const n = String(user?.nombre || '').trim();
  const a = String(user?.apellido || '').trim();
  if (n && a) return `${n[0]}${a[0]}`.toUpperCase();
  const parts = n.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return 'JF';
}

function getFullName(user) {
  const full = [user?.nombre, user?.apellido].filter(Boolean).join(' ').trim();
  return full || 'Hermano JUFRA';
}

function getFirstName(user) {
  const full = getFullName(user);
  return full.split(/\s+/)[0] || full;
}

function formatHour(raw) {
  if (!raw) return '--:--';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function isNationalOrInterFrat(conv) {
  const u1 = conv?.usuario1;
  const u2 = conv?.usuario2;
  if (!u1 || !u2) return false;
  const roles = ['superadmin', 'admin_nacional'];
  if (roles.includes(u1.rol) || roles.includes(u2.rol)) return true;
  if (u1.fraternidadId && u2.fraternidadId && String(u1.fraternidadId) !== String(u2.fraternidadId)) {
    return true;
  }
  return false;
}

const MensajesAdminView = ({ ActivityIndicator }) => {
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [readItem, setReadItem] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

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
    setLoading(true);
    try {
      const response = await api.get('/mensajes/admin/todas');
      setData(response.data?.conversaciones || (Array.isArray(response.data) ? response.data : []));
    } catch (err) {
      console.error('Error fetching admin messages:', err);
    } finally {
      setLoading(false);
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

  const totalMensajes = useMemo(
    () => data.reduce((sum, conv) => sum + (Number(conv?.count) || 0), 0),
    [data]
  );

  const filteredData = useMemo(() => {
    const normalize = (str) =>
      typeof str === 'string'
        ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        : '';
    const term = normalize(searchTerm).trim();
    if (!term) return data;

    return data.filter((conv) => {
      const haystack = normalize(
        `${getFullName(conv.usuario1)} ${getFullName(conv.usuario2)} ${conv.ultimoMensaje?.contenido || ''}`
      );
      return haystack.includes(term);
    });
  }, [data, searchTerm]);

  const openChatAdmin = async (conv) => {
    setReadItem(conv);
    setChatMessages([]);
    setChatLoading(true);
    try {
      const u1Id = conv.usuario1?._id || conv.usuario1?.id;
      const u2Id = conv.usuario2?._id || conv.usuario2?.id;
      const response = await api.get(`/mensajes/admin/chat/${u1Id}/${u2Id}`);
      if (response.data?.success) {
        setChatMessages(response.data.mensajes || []);
      }
    } catch (error) {
      console.error('Error al cargar chat', error);
    } finally {
      setChatLoading(false);
    }
  };

  const closeChatModal = () => {
    setReadItem(null);
    setChatMessages([]);
  };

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
          alignItems: 'center',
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
            Mensajes (Control) · {headerFratTitle}
          </h1>
          <p
            style={{
              margin: '5px 0 0',
              fontSize: '0.86rem',
              color: '#6b5e54',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Shield size={14} color="#c2410c" style={{ flexShrink: 0 }} />
            <span>Monitoreo administrativo de conversaciones entre hermanos.</span>
          </p>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 15px',
            borderRadius: '11px',
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            fontSize: '0.82rem',
            color: '#6b5e54',
          }}
        >
          <span>
            <strong style={{ color: '#1c140f' }}>{data.length}</strong> hilos activos
          </span>
          <span style={{ color: '#c4b8ac' }}>·</span>
          <span>
            <strong style={{ color: '#1c140f' }}>{totalMensajes}</strong> mensajes
          </span>
        </div>
      </div>

      {/* ── BUSCADOR ── */}
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e8dfd6',
          borderRadius: '14px',
          padding: '10px 12px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            padding: '8px 13px',
            borderRadius: '10px',
            border: '1px solid #ece3da',
            backgroundColor: '#fcfaf8',
          }}
        >
          <Search size={15} color="#8a7c70" style={{ flexShrink: 0 }} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar conversación por hermano o palabra clave..."
            style={{
              border: 'none',
              outline: 'none',
              background: 'transparent',
              width: '100%',
              fontSize: '0.84rem',
              color: '#1c140f',
            }}
          />
        </div>
      </div>

      {/* ── LISTADO DE HILOS ── */}
      {loading ? (
        ActivityIndicator ? (
          <ActivityIndicator />
        ) : (
          <div style={{ padding: '48px', textAlign: 'center', color: '#6b5e54' }}>
            Cargando conversaciones...
          </div>
        )
      ) : filteredData.length === 0 ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '14px',
            padding: '54px 24px',
            textAlign: 'center',
          }}
        >
          <p style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#1c140f' }}>
            {data.length === 0
              ? 'No se han iniciado conversaciones todavía'
              : 'No se encontraron conversaciones'}
          </p>
          <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#6b5e54' }}>
            {data.length === 0
              ? 'Los hilos entre hermanos aparecerán aquí para monitoreo.'
              : 'Prueba buscando con otro nombre o palabra clave.'}
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '14px',
          }}
        >
          {filteredData.map((conv, idx) => {
            const isInterFrat = isNationalOrInterFrat(conv);
            const activeSelected =
              readItem &&
              (readItem.usuario1?._id || readItem.usuario1?.id) ===
                (conv.usuario1?._id || conv.usuario1?.id) &&
              (readItem.usuario2?._id || readItem.usuario2?.id) ===
                (conv.usuario2?._id || conv.usuario2?.id);

            const titleLabel = `${getFirstName(conv.usuario1)} y ${getFirstName(conv.usuario2)}`;
            const lastMsgTime = formatHour(
              conv.ultimoMensaje?.createdAt || conv.ultimoMensaje?.created_at
            );

            return (
              <div
                key={idx}
                onClick={() => openChatAdmin(conv)}
                style={{
                  backgroundColor: '#ffffff',
                  border: activeSelected ? '1.5px solid #c2410c' : '1px solid #e8dfd6',
                  borderLeft: '3.5px solid #c2410c',
                  borderRadius: '13px',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer',
                  transition: 'transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 8px 20px rgba(44, 30, 22, 0.06)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                {/* Avatares superpuestos */}
                <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                  <span
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '999px',
                      backgroundColor: '#1c140f',
                      color: '#ffffff',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '2px solid #ffffff',
                      zIndex: 2,
                    }}
                  >
                    {getInitials(conv.usuario1)}
                  </span>
                  <span
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '999px',
                      backgroundColor: '#f3ede6',
                      color: '#4a3d33',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '2px solid #ffffff',
                      marginLeft: '-10px',
                      zIndex: 1,
                    }}
                  >
                    {getInitials(conv.usuario2)}
                  </span>
                </div>

                {/* Centro: nombres y último mensaje */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 700,
                        fontSize: '0.9rem',
                        color: isInterFrat ? '#c2410c' : '#1c140f',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {titleLabel}
                    </span>
                    {isInterFrat && (
                      <Globe size={13} color="#0284c7" style={{ flexShrink: 0 }} />
                    )}
                  </div>

                  <p
                    style={{
                      margin: '3px 0 0',
                      fontSize: '0.78rem',
                      color: '#6b5e54',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    <MessageCircle size={12} color="#8a7c70" style={{ flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {conv.ultimoMensaje?.contenido || 'Sin mensajes'}
                    </span>
                  </p>
                </div>

                {/* Derecha: conteo y hora */}
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#c2410c' }}>
                    {conv.count} msgs
                  </div>
                  <div
                    style={{
                      fontSize: '0.71rem',
                      color: '#78716c',
                      marginTop: '2px',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {lastMsgTime}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── MODAL MODO SUPERVISIÓN ── */}
      {readItem && (
        <div
          onClick={closeChatModal}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1250,
            backgroundColor: 'rgba(28, 20, 15, 0.5)',
            backdropFilter: 'blur(3px)',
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
              maxWidth: '580px',
              maxHeight: '90vh',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e8dfd6',
              boxShadow: '0 24px 55px rgba(28, 20, 15, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Cabecera Terracota Modo Supervisión */}
            <div
              style={{
                backgroundColor: '#a3330f',
                color: '#ffffff',
                padding: '15px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <span
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Shield size={18} color="#ffffff" />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h2 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700, color: '#ffffff' }}>
                  Modo Supervisión
                </h2>
                <div style={{ fontSize: '0.78rem', color: 'rgba(255, 255, 255, 0.86)', marginTop: '1px' }}>
                  {getFullName(readItem.usuario1)} y {getFullName(readItem.usuario2)}
                </div>
              </div>
              <button
                type="button"
                onClick={closeChatModal}
                aria-label="Cerrar supervisión"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#ffffff',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'inline-flex',
                  opacity: 0.9,
                }}
              >
                <X size={19} />
              </button>
            </div>

            {/* Hilo de mensajes */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '20px 22px',
                backgroundColor: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                minHeight: '280px',
                maxHeight: '58vh',
              }}
            >
              {chatLoading ? (
                <div style={{ textAlign: 'center', margin: 'auto 0', color: '#6b5e54' }}>
                  {ActivityIndicator ? <ActivityIndicator /> : 'Cargando mensajes...'}
                </div>
              ) : chatMessages.length === 0 ? (
                <div style={{ textAlign: 'center', margin: 'auto 0', color: '#78716c', fontSize: '0.86rem' }}>
                  No hay mensajes en esta conversación.
                </div>
              ) : (
                chatMessages.map((msg) => {
                  const u1Id = String(readItem.usuario1?._id || readItem.usuario1?.id || '');
                  const remId = String(msg.remitente?._id || msg.remitente?.id || msg.remitente || '');
                  const isFromUser1 = remId === u1Id;
                  const senderName = getFullName(msg.remitente);
                  const msgTime = formatHour(msg.createdAt || msg.created_at);

                  return (
                    <div
                      key={msg._id || msg.id}
                      style={{
                        alignSelf: isFromUser1 ? 'flex-start' : 'flex-end',
                        maxWidth: '78%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isFromUser1 ? 'flex-start' : 'flex-end',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          color: '#6b5e54',
                          marginBottom: '5px',
                          padding: '0 4px',
                        }}
                      >
                        {senderName}
                      </span>

                      <div
                        style={{
                          backgroundColor: isFromUser1 ? '#ffffff' : '#fdf2ee',
                          border: isFromUser1 ? '1px solid #e4dbd2' : '1px solid #f4cec2',
                          color: '#1c140f',
                          padding: '11px 15px 9px',
                          borderRadius: '14px',
                          minWidth: '160px',
                        }}
                      >
                        <p
                          style={{
                            margin: 0,
                            fontSize: '0.87rem',
                            lineHeight: 1.5,
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                          }}
                        >
                          {msg.contenido}
                        </p>
                        <div
                          style={{
                            marginTop: '6px',
                            fontSize: '0.68rem',
                            textAlign: 'right',
                            color: isFromUser1 ? '#78716c' : '#9a4a33',
                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {msgTime}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pie de advertencia de solo lectura */}
            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid #ece3da',
                backgroundColor: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.75rem',
                  color: '#6b5e54',
                }}
              >
                <Lock size={14} color="#d97706" style={{ flexShrink: 0 }} />
                <span>
                  Los administradores no pueden intervenir en chats privados por seguridad.
                </span>
              </div>

              <button
                type="button"
                onClick={closeChatModal}
                style={{
                  padding: '7px 15px',
                  borderRadius: '9px',
                  border: 'none',
                  backgroundColor: '#f3ede6',
                  color: '#2c1e16',
                  fontSize: '0.81rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  flexShrink: 0,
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

export default MensajesAdminView;
