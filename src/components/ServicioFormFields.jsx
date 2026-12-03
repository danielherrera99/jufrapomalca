import React, { useCallback, useRef } from 'react';
import NacionalCheckbox from './NacionalCheckbox';

const LOCATION_PRESETS = [
  {
    label: 'Parroquia Pomalca',
    lugar: 'Parroquia María del Perpetuo Socorro · Pomalca',
    lat: -6.769728,
    lng: -79.773052,
  },
  {
    label: 'Sector San Juan',
    lugar: 'Capilla San Juan · Pomalca',
    lat: -6.7662,
    lng: -79.7695,
  },
  {
    label: 'Chiclayo',
    lugar: 'Chiclayo · Centro',
    lat: -6.7717,
    lng: -79.8397,
  },
];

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

function safeDateInputValue(raw) {
  if (!raw) return '';
  const match = String(raw).match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  try {
    return new Date(raw).toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

const ServicioFormFields = ({ item, setItem, MapPicker, isEdit = false }) => {
  const fileInputRef = useRef(null);

  const handleMapChange = useCallback(
    (lat, lng) => {
      setItem((prev) => ({
        ...prev,
        lat,
        lng,
        ubicacion: { ...(prev?.ubicacion || {}), lat, lng },
      }));
    },
    [setItem]
  );

  const latVal = item.ubicacion?.lat ?? item.lat ?? -6.7714;
  const lngVal = item.ubicacion?.lng ?? item.lng ?? -79.7728;
  const descValue = item.descripcion ?? item.contenido ?? '';
  const dateValue = safeDateInputValue(item.fecha);
  const previewImg = item.previewImagen || item.imagen || '';
  const fileName =
    item.nuevaImagenFile?.name ||
    item.imagenFile?.name ||
    (item.imagen ? 'Imagen actual adjunta ✓' : '');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Título principal */}
      <div>
        <label style={labelStyle}>Título principal *</label>
        <input
          type="text"
          style={inputStyle}
          value={item.titulo || ''}
          onChange={(e) => setItem((prev) => ({ ...prev, titulo: e.target.value }))}
          required
          placeholder="Ej: Olla común solidaria y visita fraterna"
        />
      </div>

      {/* Contenido / Descripción */}
      <div>
        <label style={labelStyle}>Contenido / Descripción *</label>
        <textarea
          rows="4"
          style={{ ...inputStyle, lineHeight: 1.5, resize: 'vertical' }}
          value={descValue}
          onChange={(e) =>
            setItem((prev) => ({
              ...prev,
              descripcion: e.target.value,
              contenido: e.target.value,
            }))
          }
          required
          placeholder="Describe el objetivo, materiales necesarios y punto de encuentro..."
        />
      </div>

      {/* Fecha y Lugar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '12px',
        }}
      >
        <div>
          <label style={labelStyle}>Fecha de la actividad</label>
          <input
            type="date"
            style={inputStyle}
            value={dateValue}
            onChange={(e) => setItem((prev) => ({ ...prev, fecha: e.target.value }))}
            required
          />
        </div>
        <div>
          <label style={labelStyle}>Lugar</label>
          <input
            type="text"
            style={inputStyle}
            value={item.lugar || ''}
            onChange={(e) => setItem((prev) => ({ ...prev, lugar: e.target.value }))}
            required
            placeholder="Comedor Parroquial · Pomalca"
          />
        </div>
      </div>

      {/* Cupo máximo e Imagen portada */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '12px',
        }}
      >
        <div>
          <label style={labelStyle}>Cupo máximo (0 = sin límite)</label>
          <input
            type="number"
            min="0"
            style={inputStyle}
            value={item.cupoMaximo ?? 0}
            onChange={(e) =>
              setItem((prev) => ({ ...prev, cupoMaximo: e.target.value }))
            }
          />
        </div>

        <div>
          <label style={labelStyle}>Imagen portada (Opcional)</label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const previewUrl = URL.createObjectURL(file);
              if (isEdit) {
                setItem((prev) => ({
                  ...prev,
                  nuevaImagenFile: file,
                  previewImagen: previewUrl,
                }));
              } else {
                setItem((prev) => ({
                  ...prev,
                  imagenFile: file,
                  previewImagen: previewUrl,
                }));
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={{
              ...inputStyle,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer',
              color: '#4a3d33',
              fontWeight: 500,
              backgroundColor: '#faf8f6',
            }}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#6b5e54"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ flexShrink: 0 }}
            >
              <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
            </svg>
            <span
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {fileName || 'Seleccionar archivo'}
            </span>
          </button>
        </div>
      </div>

      {previewImg && (
        <div
          style={{
            width: '100%',
            height: '125px',
            borderRadius: '10px',
            overflow: 'hidden',
            border: '1px solid #e4dbd2',
          }}
        >
          <img
            src={previewImg}
            alt="Vista previa portada"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      )}

      {/* Ubicación en mapa */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '6px',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: '#2c1e16',
            }}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#c2410c"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>Ubicación en mapa</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {LOCATION_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  setItem((prev) => ({
                    ...prev,
                    lugar: prev.lugar || preset.lugar,
                    lat: preset.lat,
                    lng: preset.lng,
                    ubicacion: { lat: preset.lat, lng: preset.lng },
                  }))
                }
                style={{
                  padding: '4px 10px',
                  borderRadius: '8px',
                  border: '1px solid #e7dfd7',
                  backgroundColor: '#faf6f2',
                  color: '#574a40',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <MapPicker
          lat={latVal}
          lng={lngVal}
          onChange={handleMapChange}
          height="175px"
          showCoordsBadge={true}
        />
      </div>

      <NacionalCheckbox
        checked={Boolean(item.esNacional ?? item.es_nacional)}
        onChange={(val) =>
          setItem((prev) => ({ ...prev, esNacional: val, es_nacional: val }))
        }
      />
    </div>
  );
};

export default ServicioFormFields;
