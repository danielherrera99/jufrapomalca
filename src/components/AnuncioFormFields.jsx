import React, { useRef } from 'react';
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
    lugar: 'Sector San Juan · Pomalca',
    lat: -6.7745,
    lng: -79.7689,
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

const AnuncioFormFields = ({ item, setItem, MapPicker, isEdit = false }) => {
  const fileInputRef = useRef(null);

  const latVal = item.ubicacion?.lat ?? item.lat ?? '';
  const lngVal = item.ubicacion?.lng ?? item.lng ?? '';

  const updateCoords = (newLat, newLng) => {
    setItem({
      ...item,
      lat: newLat,
      lng: newLng,
      ubicacion: { ...(item.ubicacion || {}), lat: newLat, lng: newLng },
    });
  };

  const fechaExpiracionValue = item.fechaExpiracion
    ? String(item.fechaExpiracion).slice(0, 10)
    : '';

  const previewImg =
    item.previewImagen ||
    item.previewImagenEdit ||
    item.imagen ||
    '';

  const fileName =
    item.imagenFile?.name ||
    item.nuevaImagenFile?.name ||
    (item.imagen ? 'Imagen actual adjunta ✓' : '');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Fila 1: Título + Fecha o vigencia */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(200px, 2fr) minmax(140px, 1fr)',
          gap: '12px',
        }}
      >
        <div>
          <label style={labelStyle}>Título del anuncio</label>
          <input
            type="text"
            style={inputStyle}
            value={item.titulo || ''}
            onChange={(e) => setItem({ ...item, titulo: e.target.value })}
            required
            placeholder="Ej. Encuentro semanal este domingo a las 5:00 PM"
          />
        </div>
        <div>
          <label style={labelStyle}>Fecha o vigencia (opcional)</label>
          <input
            type="date"
            style={inputStyle}
            value={fechaExpiracionValue}
            onChange={(e) => setItem({ ...item, fechaExpiracion: e.target.value })}
          />
        </div>
      </div>

      {/* Contenido */}
      <div>
        <label style={labelStyle}>Contenido</label>
        <textarea
          rows="4"
          style={{ ...inputStyle, lineHeight: 1.5, resize: 'vertical' }}
          value={item.contenido || ''}
          onChange={(e) => setItem({ ...item, contenido: e.target.value })}
          required
          placeholder="Escribe el comunicado oficial para los hermanos..."
        />
      </div>

      {/* Fila 2: Prioridad + Tipo / Categoría */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
        }}
      >
        <div>
          <label style={labelStyle}>Prioridad</label>
          <select
            style={inputStyle}
            value={item.prioridad || 'normal'}
            onChange={(e) => setItem({ ...item, prioridad: e.target.value })}
          >
            <option value="normal">Normal</option>
            <option value="alta">Alta (Urgente)</option>
          </select>
        </div>

        <div>
          <label style={labelStyle}>Tipo / Categoría</label>
          <select
            style={inputStyle}
            value={item.tipo || 'general'}
            onChange={(e) => setItem({ ...item, tipo: e.target.value })}
          >
            <option value="general">General</option>
            <option value="urgente">Urgente</option>
            <option value="evento">Eventos</option>
            <option value="formacion">Formación</option>
            <option value="apostolado">Apostolado</option>
          </select>
        </div>
      </div>

      {/* Fila 3: Público destino + Imagen de portada */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
        }}
      >
        <div>
          <label style={labelStyle}>Público destino</label>
          <select
            style={inputStyle}
            value={item.destinatarios || 'todos'}
            onChange={(e) => setItem({ ...item, destinatarios: e.target.value })}
          >
            <option value="todos">Toda la Fraternidad</option>
            <option value="consejo">Solo Consejo</option>
            <option value="formacion">Equipo Formación</option>
            <option value="promesados">Promesados</option>
          </select>
        </div>

        <div>
          <label style={labelStyle}>Imagen de portada (opcional)</label>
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
                  previewImagenEdit: previewUrl,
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
            height: '120px',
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

      <div style={{ borderTop: '1px solid #f2ebe3', margin: '4px 0' }} />

      {/* Ubicación geográfica con MapPicker REAL */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.82rem',
            fontWeight: 600,
            color: '#2c1e16',
            marginBottom: '10px',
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
          <span>Ubicación geográfica (elige un punto o haz clic en el mapa)</span>
        </div>

        {/* Presets rápidos */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '10px',
          }}
        >
          {LOCATION_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                setItem({
                  ...item,
                  lugar: preset.lugar,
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
                padding: '5px 12px',
                borderRadius: '8px',
                border: '1px solid #e4dbd2',
                backgroundColor: '#f7f3ee',
                color: '#4a3d33',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Mapa Leaflet Real */}
        <MapPicker lat={latVal} lng={lngVal} onChange={updateCoords} />

        {/* Lugar / Latitud / Longitud */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(180px, 1.4fr) 1fr 1fr',
            gap: '10px',
            marginTop: '12px',
          }}
        >
          <div>
            <label style={labelStyle}>Lugar / referencia</label>
            <input
              type="text"
              style={inputStyle}
              value={item.lugar || ''}
              onChange={(e) => setItem({ ...item, lugar: e.target.value })}
              placeholder="Ej. Parroquia María del Perpetuo"
            />
          </div>
          <div>
            <label style={labelStyle}>Latitud</label>
            <input
              type="number"
              step="any"
              style={inputStyle}
              value={latVal}
              onChange={(e) => updateCoords(e.target.value, lngVal)}
              placeholder="-6.7714"
            />
          </div>
          <div>
            <label style={labelStyle}>Longitud</label>
            <input
              type="number"
              step="any"
              style={inputStyle}
              value={lngVal}
              onChange={(e) => updateCoords(latVal, e.target.value)}
              placeholder="-79.7728"
            />
          </div>
        </div>
      </div>

      <div style={{ borderTop: '1px solid #f2ebe3', margin: '4px 0' }} />

      {/* Checkboxes inferiores: Destacado + Publicar inmediatamente */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px',
        }}
      >
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            margin: 0,
            fontSize: '0.86rem',
            fontWeight: 500,
            color: '#1c140f',
          }}
        >
          <input
            type="checkbox"
            checked={Boolean(item.destacado)}
            onChange={(e) => setItem({ ...item, destacado: e.target.checked })}
            style={{ width: '16px', height: '16px', accentColor: '#c2410c', margin: 0 }}
          />
          <span>Marcar como Destacado</span>
        </label>

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            margin: 0,
            fontSize: '0.86rem',
            fontWeight: 500,
            color: '#1c140f',
          }}
        >
          <input
            type="checkbox"
            checked={item.publicado !== false}
            onChange={(e) => setItem({ ...item, publicado: e.target.checked })}
            style={{ width: '16px', height: '16px', accentColor: '#15803d', margin: 0 }}
          />
          <span>Publicar inmediatamente</span>
        </label>
      </div>

      <NacionalCheckbox
        checked={Boolean(item.esNacional || item.es_nacional)}
        onChange={(val) =>
          setItem({ ...item, esNacional: val, es_nacional: val })
        }
      />
    </div>
  );
};

export default AnuncioFormFields;
