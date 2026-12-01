import React, { useRef } from 'react';
import NacionalCheckbox from './NacionalCheckbox';

export const CATEGORIAS_CANTO = [
  { value: 'franciscano', label: 'Franciscano' },
  { value: 'mariano', label: 'Mariano' },
  { value: 'entrada', label: 'Entrada' },
  { value: 'animacion', label: 'Animación' },
  { value: 'adoracion', label: 'Adoración' },
  { value: 'ofertorio', label: 'Ofertorio' },
  { value: 'comunion', label: 'Comunión' },
  { value: 'salida', label: 'Salida' },
  { value: 'otro', label: 'Otro' },
];

const TONALIDADES_COMUNES = [
  'Do Mayor (C)',
  'Re Mayor (D)',
  'Mi Mayor (E)',
  'Mi Menor (Em)',
  'Fa Mayor (F)',
  'Sol Mayor (G)',
  'La Mayor (A)',
  'La Menor (Am)',
  'Si Menor (Bm)',
];

const FileBadgeIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#5c5047"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0 }}
  >
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);

const CantoFormFields = ({ item, setItem, isEdit = false }) => {
  const fileInputRef = useRef(null);

  const selectedFile = isEdit ? item.nuevaImagenFile : item.archivoFile;
  const authorValue = item.autor !== undefined ? item.autor : item.artista || '';
  const letraValue = item.letra !== undefined ? item.letra : item.contenido || '';

  const labelStyle = {
    fontSize: '0.83rem',
    fontWeight: 600,
    color: '#3b3029',
    marginBottom: '6px',
    display: 'block',
  };

  const inputStyle = {
    width: '100%',
    padding: '0.62rem 0.9rem',
    borderRadius: '10px',
    border: '1px solid #dfd6cd',
    backgroundColor: '#ffffff',
    color: '#1e1610',
    fontSize: '0.9rem',
    outline: 'none',
    boxSizing: 'border-box',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <style>{`
        .canto-meta-grid {
          display: grid;
          grid-template-columns: 1.15fr 1fr 1fr;
          gap: 0.75rem;
        }
        @media (max-width: 640px) {
          .canto-meta-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div>
        <label htmlFor="cantoTitulo" style={labelStyle}>
          Título del canto *
        </label>
        <input
          id="cantoTitulo"
          type="text"
          required
          value={item.titulo || ''}
          onChange={(e) => setItem({ ...item, titulo: e.target.value })}
          placeholder="Ej: Cántico de las Criaturas"
          style={inputStyle}
        />
      </div>

      <div className="canto-meta-grid">
        <div>
          <label htmlFor="cantoAutor" style={labelStyle}>
            Artista o autor (Opcional)
          </label>
          <input
            id="cantoAutor"
            type="text"
            value={authorValue}
            onChange={(e) =>
              setItem({ ...item, autor: e.target.value, artista: e.target.value })
            }
            placeholder="Ej: Kairoi"
            style={inputStyle}
          />
        </div>

        <div>
          <label htmlFor="cantoCategoria" style={labelStyle}>
            Categoría litúrgica
          </label>
          <select
            id="cantoCategoria"
            value={item.categoria || 'franciscano'}
            onChange={(e) => setItem({ ...item, categoria: e.target.value })}
            style={inputStyle}
          >
            {CATEGORIAS_CANTO.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="cantoTonalidad" style={labelStyle}>
            Tonalidad / Acordes
          </label>
          <input
            id="cantoTonalidad"
            type="text"
            list="tonalidades-comunes"
            value={item.tonalidad || ''}
            onChange={(e) => setItem({ ...item, tonalidad: e.target.value })}
            placeholder="Do Mayor (C)"
            style={inputStyle}
          />
          <datalist id="tonalidades-comunes">
            {TONALIDADES_COMUNES.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>
      </div>

      <div>
        <label htmlFor="cantoLetra" style={labelStyle}>
          Letra del canto *
        </label>
        <textarea
          id="cantoLetra"
          rows={7}
          required
          value={letraValue}
          onChange={(e) =>
            setItem({ ...item, letra: e.target.value, contenido: e.target.value })
          }
          placeholder="Escribe las estrofas y el coro aquí..."
          style={{
            ...inputStyle,
            minHeight: '150px',
            resize: 'vertical',
            lineHeight: 1.55,
          }}
        />
      </div>

      <div>
        <span style={labelStyle}>
          {isEdit ? 'Reemplazar audio o acordes PDF (Opcional)' : 'Subir MP3 o acordes PDF (Opcional)'}
        </span>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '0.6rem 0.85rem',
            borderRadius: '11px',
            border: '1px solid #e5dcd3',
            backgroundColor: '#ffffff',
            flexWrap: 'wrap',
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,application/pdf"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              if (isEdit) {
                setItem({ ...item, nuevaImagenFile: file });
              } else {
                setItem({ ...item, archivoFile: file });
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid #e5dcd3',
              backgroundColor: '#f7f2ec',
              color: '#3b3029',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <FileBadgeIcon />
            <span>Seleccionar archivo</span>
          </button>

          <span style={{ fontSize: '0.82rem', color: '#7a6f67', flex: 1, minWidth: '160px' }}>
            {selectedFile
              ? selectedFile.name
              : isEdit && item.archivoUrl
                ? `Archivo actual: ${item.archivoNombre || 'Acordes / Audio adjunto'}`
                : 'Sin archivos seleccionados'}
          </span>
        </div>
      </div>

      <div style={{ marginTop: '-0.5rem' }}>
        <NacionalCheckbox
          checked={Boolean(item.esNacional || item.es_nacional)}
          onChange={(val) => setItem({ ...item, esNacional: val })}
        />
      </div>
    </div>
  );
};

export default CantoFormFields;
