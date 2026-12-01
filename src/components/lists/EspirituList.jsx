import React, { useState, useMemo } from 'react';

const EspirituList = ({
  filteredData,
  espirituTab,
  setEspirituTab,
  scopeFilter,
  setScopeFilter,
  openEditModal,
  handleDelete,
  canModifyItem,
  fratMap,
  headerFratTitle,
}) => {
  const [copiedId, setCopiedId] = useState(null);

  const counts = useMemo(() => {
    const list = Array.isArray(filteredData) ? filteredData : [];
    return {
      oracion: list.filter((i) => (i.tipo || 'oracion') === 'oracion').length,
      carisma: list.filter((i) => i.tipo === 'carisma').length,
    };
  }, [filteredData]);

  const items = useMemo(() => {
    return (filteredData || []).filter((item) => {
      if ((item.tipo || 'oracion') !== espirituTab) return false;
      const isNac = Boolean(item.esNacional || item.es_nacional);
      if (scopeFilter === 'nacional') return isNac;
      if (scopeFilter === 'local') return !isNac;
      return true;
    });
  }, [filteredData, espirituTab, scopeFilter]);

  const handleCopy = async (item) => {
    const id = item._id || item.id;
    const textToCopy = `${item.titulo ? item.titulo + '\n\n' : ''}${item.contenido || ''}`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 2000);
    } catch {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = textToCopy;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 2000);
    }
  };

  return (
    <div className="animate-fade">
      {/* Barra de pestañas y filtro de alcance */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '1.5rem',
        }}
      >
        {/* Pestañas Oraciones / Carisma */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            backgroundColor: '#f4efe9',
            border: '1px solid #e7dfd6',
            borderRadius: '11px',
            padding: '4px',
          }}
        >
          <button
            type="button"
            onClick={() => setEspirituTab('oracion')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '7px 15px',
              borderRadius: '8px',
              border: 'none',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
              backgroundColor: espirituTab === 'oracion' ? '#2c1e16' : 'transparent',
              color: espirituTab === 'oracion' ? '#ffffff' : '#574a40',
              transition: 'all 0.15s ease',
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
            </svg>
            <span>Oraciones ({counts.oracion})</span>
          </button>

          <button
            type="button"
            onClick={() => setEspirituTab('carisma')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '7px 15px',
              borderRadius: '8px',
              border: 'none',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
              backgroundColor: espirituTab === 'carisma' ? '#2c1e16' : 'transparent',
              color: espirituTab === 'carisma' ? '#ffffff' : '#574a40',
              transition: 'all 0.15s ease',
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
            <span>Carisma ({counts.carisma})</span>
          </button>
        </div>

        {/* Filtro Todo / Nacional / Fraternidad local */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '2px',
            backgroundColor: '#ffffff',
            border: '1px solid #e7dfd6',
            borderRadius: '10px',
            padding: '4px',
            flexWrap: 'wrap',
          }}
        >
          {[
            { id: 'todos', label: 'Todo' },
            { id: 'nacional', label: 'Nacional (Todo el Perú)' },
            { id: 'local', label: 'Fraternidad local' },
          ].map((opt) => {
            const active = scopeFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScopeFilter(opt.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  fontSize: '0.8rem',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  backgroundColor: active ? '#faf4ed' : 'transparent',
                  color: active ? '#c2410c' : '#6b5e54',
                  transition: 'all 0.15s ease',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid de tarjetas */}
      {items.length === 0 ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '14px',
            padding: '4rem 2rem',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: 0.45 }}>
            {espirituTab === 'oracion' ? '🕊️' : '🌿'}
          </div>
          <h3 style={{ color: '#1c140f', margin: '0 0 0.4rem 0', fontSize: '1.08rem' }}>
            No hay {espirituTab === 'oracion' ? 'oraciones' : 'textos de carisma'} en esta vista
          </h3>
          <p style={{ color: '#6b5e54', fontSize: '0.86rem', margin: 0 }}>
            Prueba cambiando el filtro de alcance o añade nuevo contenido.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {items.map((item) => {
            const id = item._id || item.id;
            const isNacional = Boolean(item.esNacional || item.es_nacional);
            const scopeLabel = isNacional
              ? 'Alcance Nacional'
              : fratMap[item.fraternidadId || item.fraternidad_id] ||
                headerFratTitle ||
                'JUFRA Pomalca';
            const categoryLabel =
              (item.categoria || '').trim() ||
              (espirituTab === 'oracion' ? 'Oración Franciscana' : 'Carisma Franciscano');
            const editable = canModifyItem(item);
            const isCopied = copiedId === id;

            return (
              <div
                key={id}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e8dfd6',
                  borderRadius: '14px',
                  padding: '1.35rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 1px 3px rgba(44, 30, 22, 0.04)',
                }}
              >
                <div>
                  {/* Meta superior */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '6px',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      marginBottom: '6px',
                    }}
                  >
                    <span style={{ color: '#c2410c' }}>{categoryLabel}</span>
                    <span style={{ color: '#b8aba0' }}>·</span>
                    <span style={{ color: '#0284c7' }}>{scopeLabel}</span>
                    {item.fuente && (
                      <>
                        <span style={{ color: '#b8aba0' }}>·</span>
                        <span style={{ color: '#8a7a6e', fontWeight: 500 }}>
                          {item.fuente}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Título */}
                  <h3
                    style={{
                      margin: '0 0 12px 0',
                      fontSize: '1.12rem',
                      fontWeight: 700,
                      color: '#1c140f',
                      lineHeight: 1.3,
                    }}
                  >
                    {item.titulo}
                  </h3>

                  {/* Caja de texto */}
                  <div
                    style={{
                      backgroundColor: '#faf8f6',
                      border: '1px solid #f0e8e0',
                      borderRadius: '10px',
                      padding: '14px 16px',
                      fontSize: '0.86rem',
                      lineHeight: 1.62,
                      color: '#3d3128',
                      whiteSpace: 'pre-line',
                      maxHeight: '230px',
                      overflowY: 'auto',
                    }}
                  >
                    {item.contenido}
                  </div>
                </div>

                {/* Pie con botones */}
                <div
                  style={{
                    marginTop: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: isCopied ? '1px solid #bbf7d0' : '1px solid #e5dcd3',
                      backgroundColor: isCopied ? '#ecfdf5' : '#faf7f4',
                      color: isCopied ? '#15803d' : '#2c1e16',
                      fontSize: '0.79rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {isCopied ? (
                      <span>✓ Copiado</span>
                    ) : (
                      <>
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#6b5e54"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                          <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                        </svg>
                        <span>Copiar texto</span>
                      </>
                    )}
                  </button>

                  {editable && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: '1px solid #e5dcd3',
                          backgroundColor: '#faf7f4',
                          color: '#2c1e16',
                          fontSize: '0.79rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#6b5e54"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                        </svg>
                        <span>Editar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: '1px solid #fecaca',
                          backgroundColor: '#fef2f2',
                          color: '#dc2626',
                          fontSize: '0.79rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 6h18" />
                          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                        <span>Eliminar</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default EspirituList;
