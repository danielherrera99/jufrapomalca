import React from 'react';
import NacionalCheckbox from './NacionalCheckbox';

export const INVENTARIO_CATEGORIAS = {
  musica: { label: 'Música y Sonido' },
  campamento: { label: 'Campamento y Retiros' },
  biblioteca: { label: 'Biblioteca Franciscana' },
  liturgia: { label: 'Liturgia y Símbolos' },
  otros: { label: 'Otros Enseres' },
};

export const INVENTARIO_ESTADOS = {
  disponible: { label: 'Disponible' },
  prestado: { label: 'En Préstamo' },
  mantenimiento: { label: 'En Mantenimiento' },
};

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

const InventarioFormFields = ({ item, setItem }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
    <div>
      <label style={labelStyle}>Nombre del artículo *</label>
      <input
        type="text"
        required
        style={inputStyle}
        placeholder="Ej: Guitarra Yamaha acústica, Carpa 4 personas..."
        value={item.nombre || ''}
        onChange={(e) => setItem((prev) => ({ ...prev, nombre: e.target.value }))}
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
        <label style={labelStyle}>Categoría</label>
        <select
          style={inputStyle}
          value={item.categoria || 'musica'}
          onChange={(e) => setItem((prev) => ({ ...prev, categoria: e.target.value }))}
        >
          {Object.entries(INVENTARIO_CATEGORIAS).map(([key, cfg]) => (
            <option key={key} value={key}>
              {cfg.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label style={labelStyle}>Código interno</label>
        <input
          type="text"
          style={inputStyle}
          placeholder="Ej: EQ-001, LIB-05"
          value={item.codigo || ''}
          onChange={(e) => setItem((prev) => ({ ...prev, codigo: e.target.value }))}
        />
      </div>
    </div>

    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '12px',
      }}
    >
      <div>
        <label style={labelStyle}>Ubicación</label>
        <input
          type="text"
          style={inputStyle}
          placeholder="Ej: Armario 1, Sacristía..."
          value={item.ubicacion || ''}
          onChange={(e) => setItem((prev) => ({ ...prev, ubicacion: e.target.value }))}
        />
      </div>

      <div>
        <label style={labelStyle}>Estado</label>
        <select
          style={inputStyle}
          value={item.estado || 'disponible'}
          onChange={(e) => setItem((prev) => ({ ...prev, estado: e.target.value }))}
        >
          {Object.entries(INVENTARIO_ESTADOS).map(([key, cfg]) => (
            <option key={key} value={key}>
              {cfg.label}
            </option>
          ))}
        </select>
      </div>
    </div>

    <div>
      <label style={labelStyle}>Descripción / Observaciones</label>
      <textarea
        rows={3}
        style={{ ...inputStyle, resize: 'vertical', minHeight: '78px' }}
        placeholder="Detalles sobre el estado físico, accesorios o características..."
        value={item.descripcion || ''}
        onChange={(e) => setItem((prev) => ({ ...prev, descripcion: e.target.value }))}
      />
    </div>

    <NacionalCheckbox
      checked={Boolean(item.esNacional ?? item.es_nacional)}
      onChange={(checked) =>
        setItem((prev) => ({ ...prev, esNacional: checked, es_nacional: checked }))
      }
      title="🌐 Bien de inventario Nacional (Todo el Perú)"
      description="Visible para consulta y coordinación desde todas las fraternidades del país."
    />
  </div>
);

export default InventarioFormFields;
