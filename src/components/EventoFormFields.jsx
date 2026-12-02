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
    label: 'Plaza Pomalca',
    lugar: 'Plaza Principal de Pomalca',
    lat: -6.7705,
    lng: -79.7745,
  },
  {
    label: 'Basílica Chiclayo',
    lugar: 'Basílica San Antonio · Chiclayo',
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

function defaultSafeDateForInput(raw) {
  if (!raw) return '';
  const match = String(raw).match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  try {
    return new Date(raw).toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

const EventoFormFields = ({ item, setItem, MapPicker, getSafeDateForInput, isEdit = false }) => {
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

  const dateValue =
    typeof getSafeDateForInput === 'function'
      ? getSafeDateForInput(item.fecha)
      : defaultSafeDateForInput(item.fecha);

  const previewImg = item.previewImagen || item.imagenUrl || '';
  const fileName =
    item.nuevaImagenFile?.name ||
    item.imagenFile?.name ||
    (item.imagenUrl ? 'Imagen actual adjunta ✓' : '');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Título principal */}
      <div>
        <label style={labelStyle}>Título principal</label>
        <input
          type="text"
          style={inputStyle}
          value={item.titulo || ''}
          onChange={(e) => setItem({ ...item, titulo: e.target.value })}
          required
          placeholder="Ej. Misa en honor a San Francisco de Asís"
        />
      </div>

      {/* Fecha y Hora */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
        }}
      >
        <div>
          <label style={labelStyle}>Fecha del evento</label>
          <input
            type="date"
            style={inputStyle}
            value={dateValue}
            onChange={(e) => setItem({ ...item, fecha: e.target.value })}
            required
          />
        </div>
        <div>
          <label style={labelStyle}>Hora</label>
          <input
            type="time"
            style={inputStyle}
            value={item.hora || '18:00'}
            onChange={(e) => setItem({ ...item, hora: e.target.value })}
          />
        </div>
      </div>

      {/* Tipo y Visibilidad */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
        }}
      >
        <div>
          <label style={labelStyle}>Tipo de evento</label>
          <select
            style={inputStyle}
            value={item.tipo || 'reunion'}
            onChange={(e) => setItem({ ...item, tipo: e.target.value })}
          >
            <option value="reunion">Reunión</option>
            <option value="misa">Misa</option>
            <option value="formacion">Formación</option>
            <option value="retiro">Retiro</option>
            <option value="fraternidad">Fraternidad</option>
            <option value="otro">Otro</option>
          </select>
        </div>

        <div>
          <label style={labelStyle}>Visibilidad</label>
          <select
            style={inputStyle}
            value={item.visibilidad || 'todos'}
            onChange={(e) => setItem({ ...item, visibilidad: e.target.value })}
          >
            <option value="todos">Ambos (App y Web)</option>
            <option value="app">Solo App (Interno)</option>
            <option value="web">Solo Web (Público)</option>
            <option value="consejo">Solo Consejo</option>
          </select>
        </div>
      </div>

      {/* Tarjeta checkbox Publicar en Web Principal */}
      <div
        style={{
          padding: '12px 14px',
          borderRadius: '11px',
          border: item.publicar_web ? '1.5px solid #c2410c' : '1px solid #e4dbd2',
          backgroundColor: item.publicar_web ? '#fffaf7' : '#ffffff',
          transition: 'all 0.15s ease',
        }}
      >
        <label
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            cursor: 'pointer',
            margin: 0,
          }}
        >
          <input
            type="checkbox"
            checked={Boolean(item.publicar_web)}
            onChange={(e) => setItem({ ...item, publicar_web: e.target.checked })}
            style={{
              marginTop: '3px',
              width: '16px',
              height: '16px',
              accentColor: '#15803d',
              cursor: 'pointer',
            }}
          />
          <div>
            <span style={{ fontWeight: 700, fontSize: '0.86rem', color: '#1c140f', display: 'block' }}>
              Publicar en la Web Principal (Próximos Encuentros)
            </span>
            <span style={{ fontSize: '0.76rem', color: '#78695e', display: 'block', marginTop: '2px' }}>
              Mostrar este evento en la cartelera pública para visitantes y nuevos jóvenes.
            </span>
          </div>
        </label>
      </div>

      {/* Lugar e Imagen promocional */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
        }}
      >
        <div>
          <label style={labelStyle}>Lugar</label>
          <input
            type="text"
            style={inputStyle}
            value={item.lugar || ''}
            onChange={(e) => setItem({ ...item, lugar: e.target.value })}
            placeholder="Ej. Parroquia María del Perpetuo Socorro"
            required
          />
        </div>

        <div>
          <label style={labelStyle}>Imagen promocional (opcional)</label>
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
                setItem({
                  ...item,
                  nuevaImagenFile: file,
                  previewImagen: previewUrl,
                });
              } else {
                setItem({
                  ...item,
                  imagenFile: file,
                  previewImagen: previewUrl,
                });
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
              {fileName || 'Seleccionar imagen'}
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
            alt="Vista previa"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      )}

      {/* Descripción */}
      <div>
        <label style={labelStyle}>Descripción del evento</label>
        <textarea
          rows="4"
          style={{ ...inputStyle, lineHeight: 1.5, resize: 'vertical' }}
          value={item.descripcion ?? item.contenido ?? ''}
          onChange={(e) =>
            setItem({ ...item, descripcion: e.target.value, contenido: e.target.value })
          }
          required
          placeholder="Escribe los detalles del evento aquí..."
        />
      </div>

      {/* Ubicación en mapa con MapPicker REAL */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '8px',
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
                  setItem({
                    ...item,
                    lugar: item.lugar || preset.lugar,
                    lat: preset.lat,
                    lng: preset.lng,
                    ubicacion: {
                      ...(item.ubicacion || {}),
                      lat: preset.lat,
                      lng: preset.lng,
                    },
                  })
                }
                style={{
                  padding: '4px 10px',
                  borderRadius: '8px',
                  border: '1px solid #e4dbd2',
                  backgroundColor: '#f7f3ee',
                  color: '#4a3d33',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mapa Leaflet Real */}
        <MapPicker lat={latVal} lng={lngVal} onChange={handleMapChange} />

        <div
          style={{
            marginTop: '6px',
            fontSize: '0.75rem',
            color: '#8a7a6e',
            fontFamily: 'monospace',
          }}
        >
          Coordenadas: {Number(latVal).toFixed(4)}, {Number(lngVal).toFixed(4)}
        </div>
      </div>

      <NacionalCheckbox
        checked={Boolean(item.esNacional || item.es_nacional)}
        onChange={(val) => setItem({ ...item, esNacional: val, es_nacional: val })}
      />
    </div>
  );
};

export default EventoFormFields;
