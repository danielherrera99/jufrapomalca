import React from 'react';
import NacionalCheckbox from './NacionalCheckbox';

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
  fontSize: '0.88rem',
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};

const EspirituEditModal = ({ selectedItem, setSelectedItem }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div>
        <label style={labelStyle}>Título del contenido</label>
        <input
          type="text"
          style={inputStyle}
          value={selectedItem.titulo || ''}
          onChange={(e) =>
            setSelectedItem({ ...selectedItem, titulo: e.target.value })
          }
          required
          placeholder="Ej. Oración por las vocaciones franciscanas"
        />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '14px',
        }}
      >
        <div>
          <label style={labelStyle}>Sección</label>
          <select
            style={inputStyle}
            value={selectedItem.tipo || 'oracion'}
            onChange={(e) =>
              setSelectedItem({ ...selectedItem, tipo: e.target.value })
            }
          >
            <option value="oracion">Oraciones Franciscanas</option>
            <option value="carisma">Carisma Franciscano</option>
          </select>
        </div>

        <div>
          <label style={labelStyle}>Categoría</label>
          <input
            type="text"
            style={inputStyle}
            value={selectedItem.categoria || ''}
            onChange={(e) =>
              setSelectedItem({ ...selectedItem, categoria: e.target.value })
            }
            placeholder="Ej. Oración de Paz, Discernimiento..."
          />
        </div>
      </div>

      <div>
        <label style={labelStyle}>Fuente o referencia (opcional)</label>
        <input
          type="text"
          style={inputStyle}
          value={selectedItem.fuente || ''}
          onChange={(e) =>
            setSelectedItem({ ...selectedItem, fuente: e.target.value })
          }
          placeholder="Ej. Fuentes Franciscanas 263, Laudato Si' § 11"
        />
      </div>

      <div>
        <label style={labelStyle}>Contenido</label>
        <textarea
          rows="8"
          style={{ ...inputStyle, lineHeight: 1.55, resize: 'vertical' }}
          value={selectedItem.contenido || ''}
          onChange={(e) =>
            setSelectedItem({ ...selectedItem, contenido: e.target.value })
          }
          required
          placeholder="Escribe aquí el texto completo de la oración o reflexión..."
        />
      </div>

      <NacionalCheckbox
        checked={Boolean(selectedItem.esNacional || selectedItem.es_nacional)}
        onChange={(val) =>
          setSelectedItem({ ...selectedItem, esNacional: val, es_nacional: val })
        }
      />
    </div>
  );
};

export default EspirituEditModal;
