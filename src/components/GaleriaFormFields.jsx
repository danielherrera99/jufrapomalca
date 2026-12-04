import React from 'react';
import NacionalCheckbox from './NacionalCheckbox';
import { GALERIA_CATEGORIAS, normalizeGaleriaCategory } from './GaleriaCoverArt';

const labelStyle = {
  display: 'block',
  fontSize: '0.8rem',
  fontWeight: 600,
  color: '#4a3d33',
  marginBottom: '6px',
};

const inputStyle = {
  width: '100%',
  padding: '10px 13px',
  borderRadius: '10px',
  border: '1px solid #e4dbd2',
  backgroundColor: '#ffffff',
  color: '#1c140f',
  fontSize: '0.86rem',
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};

function defaultDateInput(raw) {
  if (!raw) return '';
  const match = String(raw).match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  try {
    const d = new Date(raw);
    return isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
  } catch {
    return '';
  }
}

const GaleriaFormFields = ({ item, setItem, isEdit = false }) => {
  const dateValue = defaultDateInput(item.fecha);
  const selectedName = item.archivoFile?.name || '';
  const existingUrl = item.archivoUrl && !item.quitarArchivo ? item.archivoUrl : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div>
        <label style={labelStyle}>Título de la Foto/Video *</label>
        <input
          type="text"
          required
          style={inputStyle}
          placeholder="Ej: Procesión Jueves Santo"
          value={item.titulo || ''}
          onChange={(e) => setItem((prev) => ({ ...prev, titulo: e.target.value }))}
        />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px',
        }}
      >
        <div>
          <label style={labelStyle}>Fecha del recuerdo</label>
          <input
            type="date"
            style={inputStyle}
            value={dateValue}
            onChange={(e) => setItem((prev) => ({ ...prev, fecha: e.target.value }))}
          />
        </div>

        <div>
          <label style={labelStyle}>Categoría</label>
          <select
            style={inputStyle}
            value={normalizeGaleriaCategory(item.categoria)}
            onChange={(e) => setItem((prev) => ({ ...prev, categoria: e.target.value }))}
          >
            {GALERIA_CATEGORIAS.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label style={labelStyle}>Descripción (Opcional)</label>
        <textarea
          rows={3}
          style={{ ...inputStyle, resize: 'vertical', minHeight: '78px' }}
          placeholder="Breve historia de este momento..."
          value={item.descripcion || ''}
          onChange={(e) => setItem((prev) => ({ ...prev, descripcion: e.target.value }))}
        />
      </div>

      <div>
        <label style={labelStyle}>Archivo (Imagen o Video)</label>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            padding: '10px 13px',
            borderRadius: '10px',
            border: '1px solid #e4dbd2',
            backgroundColor: '#ffffff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: 1 }}>
            <label
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                border: '1px solid #e4dbd2',
                backgroundColor: '#f8f4ef',
                color: '#2c1e16',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              Seleccionar archivo
              <input
                type="file"
                accept="image/*,video/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setItem((prev) => ({ ...prev, archivoFile: f, quitarArchivo: false }));
                }}
              />
            </label>

            <span style={{ fontSize: '0.8rem', color: '#6b5e54' }}>
              {selectedName
                ? selectedName
                : existingUrl
                  ? 'Archivo actual adjunto'
                  : 'Sin archivos seleccionados'}
            </span>
          </div>

          {isEdit && (selectedName || existingUrl) && (
            <button
              type="button"
              onClick={() =>
                setItem((prev) => ({ ...prev, archivoFile: null, quitarArchivo: true }))
              }
              style={{
                background: 'none',
                border: 'none',
                color: '#c2410c',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Quitar
            </button>
          )}
        </div>
        <p style={{ margin: '6px 0 0', fontSize: '0.74rem', color: '#78716c', lineHeight: 1.4 }}>
          Límite sugerido: 50MB para videos. Si no adjuntas archivo se mostrará una portada franciscana.
        </p>
      </div>

      <NacionalCheckbox
        checked={Boolean(item.esNacional ?? item.es_nacional)}
        onChange={(checked) =>
          setItem((prev) => ({ ...prev, esNacional: checked, es_nacional: checked }))
        }
        title="🌐 Publicar a nivel Nacional (Todo el Perú)"
        description="Si marcas esta opción, todas las fraternidades del país podrán ver este recuerdo en su galería."
      />
    </div>
  );
};

export default GaleriaFormFields;
