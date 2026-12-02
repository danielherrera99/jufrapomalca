import React from 'react';
import MapPicker from './MapPicker';
import { useFraternidad } from '../context/FraternidadContext';

const PRESETS = [
  { label: 'Parroquia Pomalca', lat: -6.769728, lng: -79.773052, lugar: 'Parroquia María del Perpetuo Socorro · Pomalca' },
  { label: 'Sector San Juan', lat: -6.7685, lng: -79.7795, lugar: 'Sector San Juan · Pomalca' },
  { label: 'Basílica Chiclayo', lat: -6.7714, lng: -79.839, lugar: 'Basílica San Antonio · Chiclayo' },
];

const PinIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#15803d"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0 }}
  >
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

const MapaPointModal = ({ isOpen, onClose, form, setForm, onSubmit, saving }) => {
  const { isSuperAdmin } = useFraternidad();

  if (!isOpen) return null;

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

  const labelStyle = {
    fontSize: '0.83rem',
    fontWeight: 600,
    color: '#3b3029',
    marginBottom: '6px',
    display: 'block',
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content animate-fade"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '580px',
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
            <PinIcon />
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1e1610' }}>
              Registrar punto en mapa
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

        <form onSubmit={onSubmit}>
          <div
            style={{
              padding: '1.25rem 1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.95rem',
              maxHeight: '76vh',
              overflowY: 'auto',
            }}
          >
            <div>
              <label htmlFor="puntoTitulo" style={labelStyle}>
                Nombre del lugar o sede *
              </label>
              <input
                id="puntoTitulo"
                type="text"
                required
                value={form.titulo}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                placeholder="Ej: Comedor Solidario San Francisco"
                style={inputStyle}
              />
            </div>

            <div>
              <label htmlFor="puntoLugar" style={labelStyle}>
                Sector o dirección
              </label>
              <input
                id="puntoLugar"
                type="text"
                value={form.lugar}
                onChange={(e) => setForm({ ...form, lugar: e.target.value })}
                placeholder="Ej: Anexo Collud · Pomalca"
                style={inputStyle}
              />
            </div>

            <div>
              <label htmlFor="puntoDescripcion" style={labelStyle}>
                Servicio o actividad realizada
              </label>
              <textarea
                id="puntoDescripcion"
                rows={3}
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                placeholder="Ej: Apoyo escolar y visita a adultos mayores los sábados..."
                style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
              />
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                  marginBottom: '4px',
                }}
              >
                <span style={{ ...labelStyle, marginBottom: 0 }}>Coordenadas</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {PRESETS.map((preset) => {
                    const isSelected =
                      Math.abs(Number(form.lat) - preset.lat) < 0.0005 &&
                      Math.abs(Number(form.lng) - preset.lng) < 0.0005;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            lat: preset.lat,
                            lng: preset.lng,
                            lugar: form.lugar || preset.lugar,
                          })
                        }
                        style={{
                          padding: '4px 10px',
                          borderRadius: '7px',
                          border: isSelected ? '1px solid #c2410c' : '1px solid #e5dcd3',
                          backgroundColor: isSelected ? '#fff5ee' : '#f8f5f1',
                          color: isSelected ? '#c2410c' : '#5c5047',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <MapPicker
                lat={form.lat}
                lng={form.lng}
                height="185px"
                showCoordsBadge={true}
                onChange={(newLat, newLng) => setForm({ ...form, lat: newLat, lng: newLng })}
              />
            </div>

            {isSuperAdmin && (
              <label
                htmlFor="puntoNacionalCheck"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '0.85rem 1rem',
                  borderRadius: '12px',
                  border: form.esNacional ? '1.5px solid #c2410c' : '1px solid #e5dcd3',
                  backgroundColor: form.esNacional ? '#fffaf6' : '#ffffff',
                  cursor: 'pointer',
                  margin: 0,
                }}
              >
                <input
                  id="puntoNacionalCheck"
                  type="checkbox"
                  checked={Boolean(form.esNacional)}
                  onChange={(e) => setForm({ ...form, esNacional: e.target.checked })}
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
                  <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#1e1610', display: 'block' }}>
                    🌐 Visible a nivel Nacional (Todo el Perú)
                  </span>
                  <span style={{ fontSize: '0.78rem', color: '#7a6f67', display: 'block', marginTop: '2px' }}>
                    Comparte este punto pastoral con todas las fraternidades en el mapa nacional.
                  </span>
                </div>
              </label>
            )}
          </div>

          <div
            style={{
              padding: '0.9rem 1.5rem 1.15rem',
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
              disabled={saving}
              style={{
                backgroundColor: '#c2410c',
                border: 'none',
                color: '#ffffff',
                borderRadius: '10px',
                padding: '0.55rem 1.25rem',
                fontSize: '0.88rem',
                fontWeight: 700,
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.75 : 1,
              }}
            >
              {saving ? 'Guardando...' : 'Guardar punto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MapaPointModal;
