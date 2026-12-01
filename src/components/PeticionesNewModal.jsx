import React from 'react';
import NacionalCheckbox from './NacionalCheckbox';

export const MOTIVOS_PETICION = [
  'Salud',
  'Vocación',
  'Familia',
  'Fraternidad',
  'Acción de Gracias',
  'Estudios / Trabajo',
  'General',
];

const ShieldIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#5c5047"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0 }}
  >
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);

const PeticionesNewModal = ({ newItem, setNewItem }) => {
  const isAnon = Boolean(newItem.anonimo);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="input-group" style={{ marginBottom: 0 }}>
        <label
          htmlFor="motivoSelect"
          style={{
            fontSize: '0.84rem',
            fontWeight: 600,
            color: '#3b3029',
            marginBottom: '6px',
            display: 'block',
          }}
        >
          Motivo de oración
        </label>
        <select
          id="motivoSelect"
          value={newItem.motivo || 'Salud'}
          onChange={(e) => setNewItem({ ...newItem, motivo: e.target.value })}
          style={{
            width: '100%',
            padding: '0.65rem 0.9rem',
            borderRadius: '10px',
            border: '1px solid #dfd6cd',
            backgroundColor: '#ffffff',
            color: '#1e1610',
            fontSize: '0.92rem',
            fontWeight: 500,
            outline: 'none',
            boxSizing: 'border-box',
          }}
        >
          {MOTIVOS_PETICION.map((motivo) => (
            <option key={motivo} value={motivo}>
              {motivo}
            </option>
          ))}
        </select>
      </div>

      <div className="input-group" style={{ marginBottom: 0 }}>
        <label
          htmlFor="contenidoPeticion"
          style={{
            fontSize: '0.84rem',
            fontWeight: 600,
            color: '#3b3029',
            marginBottom: '6px',
            display: 'block',
          }}
        >
          Contenido de la petición *
        </label>
        <textarea
          id="contenidoPeticion"
          value={newItem.contenido || ''}
          onChange={(e) => setNewItem({ ...newItem, contenido: e.target.value })}
          required
          rows={4}
          placeholder="Ej: Por la salud y fortaleza de nuestra comunidad parroquial..."
          style={{
            width: '100%',
            minHeight: '110px',
            padding: '0.75rem 0.9rem',
            borderRadius: '10px',
            border: '1px solid #dfd6cd',
            backgroundColor: '#ffffff',
            color: '#1e1610',
            fontSize: '0.92rem',
            lineHeight: 1.5,
            outline: 'none',
            resize: 'vertical',
            boxSizing: 'border-box',
          }}
        />
      </div>

      <label
        htmlFor="anonCheckNew"
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: '12px',
          padding: '0.9rem 1rem',
          borderRadius: '12px',
          border: isAnon ? '1.5px solid #c2410c' : '1px solid #e5dcd3',
          backgroundColor: isAnon ? '#fffaf6' : '#ffffff',
          cursor: 'pointer',
          transition: 'all 0.15s ease',
          margin: 0,
        }}
      >
        <input
          type="checkbox"
          id="anonCheckNew"
          checked={isAnon}
          onChange={(e) => setNewItem({ ...newItem, anonimo: e.target.checked })}
          style={{
            marginTop: '3px',
            width: '17px',
            height: '17px',
            accentColor: '#c2410c',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        />
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 700,
              fontSize: '0.9rem',
              color: '#1e1610',
            }}
          >
            <ShieldIcon />
            <span>Mantenerme anónimo</span>
          </div>
          <span
            style={{
              fontSize: '0.8rem',
              color: '#7a6f67',
              display: 'block',
              marginTop: '3px',
              lineHeight: 1.4,
            }}
          >
            Tu nombre permanecerá oculto y la intención aparecerá como Hermano(a) Anónimo.
          </span>
        </div>
      </label>

      <div style={{ marginTop: '-0.5rem' }}>
        <NacionalCheckbox
          checked={Boolean(newItem.esNacional)}
          onChange={(val) => setNewItem({ ...newItem, esNacional: val })}
        />
      </div>
    </div>
  );
};

export default PeticionesNewModal;
