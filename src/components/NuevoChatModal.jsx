import React, { useState, useMemo } from 'react';

const ChatBubbleIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#c2410c"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0 }}
  >
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

const CARGOS_LABELS = {
  coordinador: 'Coordinador',
  'vice-coordinador': 'Vice coordinador(a)',
  secretario: 'Secretario(a)',
  tesorero: 'Ecónomo(a)',
  formador: 'Formador(a)',
  animador: 'Animador(a)',
  ninguno: 'Hermano(a)',
};

const NuevoChatModal = ({
  isOpen,
  onClose,
  hermanos,
  loggedUserId,
  fratMap,
  onStartChat,
  sending,
}) => {
  const [query, setQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [initialMessage, setInitialMessage] = useState('');

  const availableHermanos = useMemo(() => {
    return (Array.isArray(hermanos) ? hermanos : []).filter(
      (h) => h && String(h._id || h.id) !== String(loggedUserId || '')
    );
  }, [hermanos, loggedUserId]);

  const frequentContacts = useMemo(() => {
    const priority = ['coordinador', 'vice-coordinador', 'secretario', 'tesorero', 'formador'];
    const sorted = [...availableHermanos].sort((a, b) => {
      const idxA = priority.indexOf(a.cargo);
      const idxB = priority.indexOf(b.cargo);
      const scoreA = idxA === -1 ? 99 : idxA;
      const scoreB = idxB === -1 ? 99 : idxB;
      return scoreA - scoreB;
    });
    return sorted.slice(0, 4);
  }, [availableHermanos]);

  const matchingUsers = useMemo(() => {
    const q = query
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    if (!q) return availableHermanos.slice(0, 6);
    return availableHermanos
      .filter((h) => {
        const full = `${h.nombre || ''} ${h.apellido || ''} ${h.cargo || ''}`
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();
        return full.includes(q);
      })
      .slice(0, 8);
  }, [availableHermanos, query]);

  if (!isOpen) return null;

  const getCargoAndFrat = (u) => {
    if (!u) return '';
    const cargoText = CARGOS_LABELS[u.cargo] || (u.cargo ? u.cargo : 'Hermano(a)');
    const fratName = fratMap[u.fraternidadId || u.fraternidad_id] || 'JUFRA Pomalca';
    return `${cargoText} · ${fratName}`;
  };

  const handleSelectUser = (u) => {
    setSelectedUser(u);
    setQuery(`${u.nombre || ''} ${u.apellido || ''}`.trim());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const target =
      selectedUser ||
      matchingUsers.find(
        (h) =>
          `${h.nombre || ''} ${h.apellido || ''}`.trim().toLowerCase() ===
          query.trim().toLowerCase()
      ) ||
      matchingUsers[0];
    if (!target) return;

    await onStartChat(target, initialMessage.trim());
    setQuery('');
    setSelectedUser(null);
    setInitialMessage('');
  };

  const inputStyle = {
    width: '100%',
    padding: '0.65rem 0.9rem',
    borderRadius: '10px',
    border: '1px solid #dfd6cd',
    backgroundColor: '#ffffff',
    color: '#1e1610',
    fontSize: '0.9rem',
    outline: 'none',
    boxSizing: 'border-box',
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content animate-fade"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '520px',
          width: '94%',
          borderRadius: '18px',
          padding: 0,
          overflow: 'hidden',
          backgroundColor: '#ffffff',
        }}
      >
        <div
          style={{
            padding: '1.1rem 1.5rem',
            borderBottom: '1px solid #efe7de',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
            <ChatBubbleIcon />
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1e1610' }}>
              Nueva conversación
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'transparent',
              color: '#6b5e54',
              fontSize: '1.3rem',
              lineHeight: 1,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div
            style={{
              padding: '1.25rem 1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            {frequentContacts.length > 0 && (
              <div>
                <div
                  style={{
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: '#3b3029',
                    marginBottom: '8px',
                  }}
                >
                  Contactos frecuentes
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {frequentContacts.map((h) => {
                    const isPicked =
                      selectedUser && String(selectedUser._id || selectedUser.id) === String(h._id || h.id);
                    return (
                      <button
                        key={h._id || h.id}
                        type="button"
                        onClick={() => handleSelectUser(h)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: isPicked ? '1px solid #c2410c' : '1px solid #ebe1d6',
                          backgroundColor: isPicked ? '#fff5ee' : '#f7f2ec',
                          color: isPicked ? '#c2410c' : '#3b3029',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {h.nombre} {h.apellido}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="nuevoChatDestinatario"
                style={{
                  fontSize: '0.83rem',
                  fontWeight: 600,
                  color: '#3b3029',
                  marginBottom: '6px',
                  display: 'block',
                }}
              >
                Nombre del hermano o fraternidad *
              </label>
              <input
                id="nuevoChatDestinatario"
                type="text"
                required
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedUser(null);
                }}
                placeholder="Ej: Luis Daniel Herrera"
                style={inputStyle}
              />

              {!selectedUser && matchingUsers.length > 0 && (
                <div
                  style={{
                    marginTop: '6px',
                    border: '1px solid #e8dfd6',
                    borderRadius: '10px',
                    maxHeight: '140px',
                    overflowY: 'auto',
                    backgroundColor: '#faf7f4',
                  }}
                >
                  {matchingUsers.map((h) => (
                    <button
                      key={h._id || h.id}
                      type="button"
                      onClick={() => handleSelectUser(h)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        border: 'none',
                        borderBottom: '1px solid #efe7de',
                        backgroundColor: 'transparent',
                        padding: '7px 11px',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '0.83rem',
                      }}
                    >
                      <span style={{ fontWeight: 600, color: '#1e1610' }}>
                        {h.nombre} {h.apellido}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: '#8a7e75' }}>
                        {getCargoAndFrat(h)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="nuevoChatCargo"
                style={{
                  fontSize: '0.83rem',
                  fontWeight: 600,
                  color: '#3b3029',
                  marginBottom: '6px',
                  display: 'block',
                }}
              >
                Cargo o fraternidad
              </label>
              <input
                id="nuevoChatCargo"
                type="text"
                readOnly
                value={selectedUser ? getCargoAndFrat(selectedUser) : ''}
                placeholder="Ej: Formador · JUFRA Pomalca"
                style={{
                  ...inputStyle,
                  backgroundColor: '#faf7f4',
                  color: selectedUser ? '#3b3029' : '#9a8d82',
                }}
              />
            </div>

            <div>
              <label
                htmlFor="nuevoChatMensaje"
                style={{
                  fontSize: '0.83rem',
                  fontWeight: 600,
                  color: '#3b3029',
                  marginBottom: '6px',
                  display: 'block',
                }}
              >
                Mensaje inicial (opcional)
              </label>
              <textarea
                id="nuevoChatMensaje"
                rows={3}
                value={initialMessage}
                onChange={(e) => setInitialMessage(e.target.value)}
                placeholder="Paz y Bien, hermano..."
                style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
              />
            </div>
          </div>

          <div
            style={{
              padding: '0.9rem 1.5rem 1.2rem',
              borderTop: '1px solid #f1eae2',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px',
            }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #dfd6cd',
                color: '#4a3f37',
                borderRadius: '10px',
                padding: '0.55rem 1.1rem',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={sending || (!selectedUser && matchingUsers.length === 0)}
              style={{
                backgroundColor: '#c2410c',
                border: 'none',
                color: '#ffffff',
                borderRadius: '10px',
                padding: '0.55rem 1.25rem',
                fontSize: '0.88rem',
                fontWeight: 700,
                cursor:
                  sending || (!selectedUser && matchingUsers.length === 0)
                    ? 'not-allowed'
                    : 'pointer',
                opacity: sending || (!selectedUser && matchingUsers.length === 0) ? 0.65 : 1,
              }}
            >
              {sending ? 'Abriendo...' : 'Abrir chat'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NuevoChatModal;
