import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { KeyRound, Loader2, RotateCcw, Send, Sparkles } from 'lucide-react';
import api from '../../config/api';
import { getGeminiApiKey } from '../../config/gemini';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';

const INITIAL_WELCOME =
  '¡Paz y bien! Soy tu Asistente Seráfico. ¿En qué te puedo ayudar hoy? Puedes pedirme que redacte comunicados, genere oraciones o resuma actas.';

function currentHourStr() {
  return new Date().toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

const AsistenteIAView = () => {
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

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

  const userFirstName = useMemo(() => {
    const raw = String(storedUser?.nombre || 'Hermano').trim();
    return raw.split(/\s+/)[0] || 'Hermano';
  }, [storedUser]);

  const quickPrompts = useMemo(
    () => [
      {
        id: 'anuncio',
        title: 'Anuncio dominical',
        prompt: `Redacta un anuncio cordial y breve para invitar a los jóvenes de ${headerFratTitle} al encuentro dominical de las 5:00 PM.`,
      },
      {
        id: 'iniciacion',
        title: 'Tema de Iniciación',
        prompt:
          'Prepara un esquema de 45 minutos para jóvenes en etapa de Iniciación sobre el carisma franciscano y el signo de la Tau.',
      },
      {
        id: 'acta',
        title: 'Borrador de Acta',
        prompt:
          'Genera una plantilla formal de Acta de Reunión de Consejo Local con apertura, revisión de agenda, acuerdos y cierre.',
      },
      {
        id: 'oracion',
        title: 'Oración inicial',
        prompt:
          "Escribe una oración breve inspirada en San Francisco y Laudato Si' para iniciar nuestra jornada de servicio solidario.",
      },
    ],
    [headerFratTitle]
  );

  const [messages, setMessages] = useState([
    { role: 'assistant', content: INITIAL_WELCOME, time: 'Listo' },
  ]);
  const [selectedPromptId, setSelectedPromptId] = useState(null);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const activeKey = getGeminiApiKey();
  const [apiKey, setApiKey] = useState(activeKey || '');
  const [isConfiguring, setIsConfiguring] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSaveKey = (e) => {
    e.preventDefault();
    if (apiKey.trim()) {
      localStorage.setItem('gemini_api_key', apiKey.trim());
      setIsConfiguring(false);
    }
  };

  const clearKey = () => {
    localStorage.removeItem('gemini_api_key');
    setApiKey('');
    setIsConfiguring(true);
  };

  const handleResetChat = () => {
    setMessages([{ role: 'assistant', content: INITIAL_WELCOME, time: 'Listo' }]);
    setSelectedPromptId(null);
    setInput('');
  };

  const handleSend = async (textToSend = input, promptCardId = null) => {
    const trimmed = String(textToSend || '').trim();
    if (!trimmed || isLoading) return;

    if (promptCardId) {
      setSelectedPromptId(promptCardId);
    } else {
      setInput('');
    }

    const userMsg = { role: 'user', content: trimmed, time: currentHourStr() };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setIsLoading(true);

    try {
      let text = '';
      if (apiKey) {
        const genAI = new GoogleGenerativeAI(apiKey);
        const systemInstruction = `Eres un asistente virtual llamado "Asistente Seráfico" para la Juventud Franciscana (${headerFratTitle}), con espiritualidad de San Francisco y Santa Clara de Asís. Tu tono debe ser amable, franciscano y práctico para los líderes del consejo al redactar comunicados, actas, esquemas de formación y oraciones.`;
        const recentConversation = nextHistory
          .slice(-8)
          .map((m) => `${m.role === 'user' ? 'Usuario' : 'Asistente Seráfico'}: ${m.content}`)
          .join('\n\n');
        const prompt = `${systemInstruction}\n\n${recentConversation}\n\nAsistente Seráfico:`;
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
        const result = await model.generateContent(prompt);
        text = (await result.response).text();
      } else {
        const res = await api.post('/ia/asistente', {
          message: trimmed,
          fraternidadNombre: headerFratTitle,
          history: messages.slice(-8),
        });
        text = res.data?.reply || '';
      }

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: text, time: currentHourStr() },
      ]);
    } catch (error) {
      console.error(error);
      const code = error.response?.data?.code;
      if (code === 'IA_NOT_CONFIGURED' && !apiKey) {
        setIsConfiguring(true);
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'system',
          content:
            error.response?.data?.message ||
            `Error de conexión: ${error.message}. Si usas una llave personal, puedes actualizarla con el botón de llave.`,
          time: currentHourStr(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (isConfiguring) {
    return (
      <div style={{ maxWidth: '580px', margin: '2rem auto', padding: '0 8px' }}>
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e8dfd6',
            borderRadius: '16px',
            padding: '2.25rem',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '52px',
              height: '52px',
              margin: '0 auto 14px',
              borderRadius: '999px',
              backgroundColor: '#fceee8',
              color: '#c2410c',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <KeyRound size={24} />
          </div>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.45rem', fontWeight: 800, color: '#1c140f' }}>
            Configurar Asistente Seráfico
          </h2>
          <p style={{ color: '#6b5e54', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
            Para activar la inteligencia artificial, ingresa tu <strong>API Key de Google Gemini</strong>. Se guardará de forma segura en tu navegador.
          </p>

          <form onSubmit={handleSaveKey} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Pega tu API Key de Gemini aquí (AIzaSy...)"
              required
              style={{
                padding: '11px 14px',
                borderRadius: '10px',
                border: '1px solid #e4dbd2',
                fontSize: '0.9rem',
                width: '100%',
                boxSizing: 'border-box',
              }}
            />
            <button
              type="submit"
              style={{
                padding: '11px 18px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#c2410c',
                color: '#ffffff',
                fontSize: '0.9rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Guardar llave y comenzar
            </button>
          </form>

          <div
            style={{
              marginTop: '1.5rem',
              textAlign: 'left',
              padding: '14px 16px',
              backgroundColor: '#f1faf4',
              border: '1px solid #cce9d6',
              borderRadius: '12px',
              color: '#1b4332',
              fontSize: '0.82rem',
              lineHeight: 1.65,
            }}
          >
            <strong style={{ display: 'block', marginBottom: '4px' }}>
              ¿Cómo obtenerla gratis en 1 minuto?
            </strong>
            <ol style={{ margin: 0, paddingLeft: '1.2rem' }}>
              <li>
                Entra a{' '}
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: '#c2410c', fontWeight: 700 }}
                >
                  Google AI Studio
                </a>
                .
              </li>
              <li>Inicia sesión con tu cuenta de Google.</li>
              <li>Haz clic en &quot;Create API key&quot;, cópiala y pégala arriba.</li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  const canSend = Boolean(input.trim()) && !isLoading;

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '1280px',
        margin: '0 auto',
        height: 'calc(100vh - 135px)',
        minHeight: '540px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      {/* ── CABECERA ── */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '999px',
              backgroundColor: '#fceee8',
              color: '#c2410c',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Sparkles size={18} />
          </div>
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: '1.45rem',
                fontWeight: 800,
                color: '#1c140f',
                letterSpacing: '-0.02em',
              }}
            >
              Asistente Seráfico
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: '#6b5e54' }}>
              Inteligencia Artificial para la gestión franciscana · {headerFratTitle}
            </p>
          </div>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={handleResetChat}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '8px 14px',
              borderRadius: '10px',
              border: '1px solid #e4dbd2',
              backgroundColor: '#ffffff',
              color: '#2c1e16',
              fontSize: '0.81rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={14} />
            <span>Nueva conversación</span>
          </button>

          <button
            type="button"
            onClick={clearKey}
            title="Cambiar llave API Gemini"
            aria-label="Cambiar llave API Gemini"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '35px',
              height: '35px',
              borderRadius: '10px',
              border: '1px solid #e4dbd2',
              backgroundColor: '#ffffff',
              color: '#6b5e54',
              cursor: 'pointer',
            }}
          >
            <KeyRound size={15} />
          </button>
        </div>
      </div>

      {/* ── 4 TARJETAS DE ACCIÓN RÁPIDA ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '12px',
          flexShrink: 0,
        }}
      >
        {quickPrompts.map((item) => {
          const isSelected = selectedPromptId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSend(item.prompt, item.id)}
              disabled={isLoading}
              style={{
                textAlign: 'left',
                padding: '13px 15px',
                borderRadius: '13px',
                border: isSelected ? '1.5px solid #c2410c' : '1px solid #e8dfd6',
                backgroundColor: '#ffffff',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
                transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.81rem',
                  fontWeight: 700,
                  color: '#c2410c',
                }}
              >
                <Sparkles size={13} />
                <span>{item.title}</span>
              </div>
              <span
                style={{
                  fontSize: '0.77rem',
                  color: '#6b5e54',
                  lineHeight: 1.4,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {item.prompt}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── PANEL DEL CHAT ── */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          backgroundColor: '#ffffff',
          border: '1px solid #e8dfd6',
          borderRadius: '16px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Hilo de mensajes */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px 22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const isSystem = msg.role === 'system';

            return (
              <div
                key={idx}
                style={{
                  alignSelf: isUser ? 'flex-end' : 'flex-start',
                  maxWidth: '78%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isUser ? 'flex-end' : 'flex-start',
                  gap: '5px',
                }}
              >
                <div
                  style={{
                    fontSize: '0.73rem',
                    color: '#6b5e54',
                    padding: '0 4px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <strong style={{ color: '#4a3d33' }}>
                    {isUser ? userFirstName : 'Asistente Seráfico'}
                  </strong>
                  <span>·</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{msg.time || 'Listo'}</span>
                </div>

                <div
                  style={{
                    backgroundColor: isUser ? '#b9380b' : isSystem ? '#fef2f2' : '#ffffff',
                    color: isUser ? '#ffffff' : isSystem ? '#991b1b' : '#1c140f',
                    border: isUser
                      ? 'none'
                      : isSystem
                        ? '1px solid #fecaca'
                        : '1px solid #e4dbd2',
                    borderRadius: '14px',
                    padding: '12px 16px',
                    fontSize: '0.87rem',
                    lineHeight: 1.58,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {msg.content}
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div
              style={{
                alignSelf: 'flex-start',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 14px',
                borderRadius: '12px',
                border: '1px solid #e4dbd2',
                backgroundColor: '#ffffff',
                fontSize: '0.8rem',
                color: '#5a4d43',
              }}
            >
              <Loader2 size={14} color="#c2410c" className="asistente-spin" />
              <span>Preparando respuesta...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Barra inferior de envío */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          style={{
            padding: '12px 14px',
            borderTop: '1px solid #ece3da',
            backgroundColor: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pide un anuncio, esquema formativo, acta o reflexión franciscana..."
            disabled={isLoading}
            style={{
              flex: 1,
              padding: '11px 14px',
              borderRadius: '11px',
              border: '1px solid #e4dbd2',
              backgroundColor: '#ffffff',
              color: '#1c140f',
              fontSize: '0.85rem',
              outline: 'none',
            }}
          />

          <button
            type="submit"
            disabled={!canSend}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '10px 18px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: canSend ? '#c2410c' : '#e6a68d',
              color: '#ffffff',
              fontSize: '0.83rem',
              fontWeight: 600,
              cursor: canSend ? 'pointer' : 'not-allowed',
              transition: 'background-color 0.15s ease',
              flexShrink: 0,
            }}
          >
            <Send size={14} />
            <span>Enviar</span>
          </button>
        </form>
      </div>

      <style>{`
        .asistente-spin {
          animation: asistenteSpin 0.9s linear infinite;
        }
        @keyframes asistenteSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default AsistenteIAView;
