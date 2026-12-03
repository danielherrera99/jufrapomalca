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

const ActaFormFields = ({ item, setItem, getSafeDateForInput }) => {
  const dateValue =
    typeof getSafeDateForInput === 'function'
      ? getSafeDateForInput(item.fecha)
      : defaultDateInput(item.fecha);

  const acuerdosTextValue =
    item.acuerdoTexto !== undefined
      ? item.acuerdoTexto
      : Array.isArray(item.acuerdos)
        ? item.acuerdos.map((a) => a.descripcion || '').filter(Boolean).join('\n')
        : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Título del acta */}
      <div>
        <label style={labelStyle}>Título del acta *</label>
        <input
          type="text"
          style={inputStyle}
          value={item.titulo || ''}
          onChange={(e) => setItem((prev) => ({ ...prev, titulo: e.target.value }))}
          required
          placeholder="Ej: Reunión Ordinaria Marzo"
        />
      </div>

      {/* Fecha y Tipo de reunión */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '12px',
        }}
      >
        <div>
          <label style={labelStyle}>Fecha de la reunión</label>
          <input
            type="date"
            style={inputStyle}
            value={dateValue}
            onChange={(e) => setItem((prev) => ({ ...prev, fecha: e.target.value }))}
            required
          />
        </div>

        <div>
          <label style={labelStyle}>Tipo de reunión</label>
          <select
            style={inputStyle}
            value={item.tipoReunion || 'consejo'}
            onChange={(e) => setItem((prev) => ({ ...prev, tipoReunion: e.target.value }))}
            required
          >
            <option value="consejo">Consejo</option>
            <option value="fraternidad">Fraternidad</option>
            <option value="formacion">Formación</option>
            <option value="extraordinaria">Extraordinaria</option>
          </select>
        </div>
      </div>

      {/* Contenido */}
      <div>
        <label style={labelStyle}>Contenido del acta (Desarrollo y puntos tratados) *</label>
        <textarea
          rows="6"
          style={{ ...inputStyle, lineHeight: 1.55, resize: 'vertical' }}
          value={item.contenido || ''}
          onChange={(e) => setItem((prev) => ({ ...prev, contenido: e.target.value }))}
          required
          placeholder="Escribe aquí todo lo desarrollado en la reunión..."
        />
      </div>

      {/* Acuerdos tomados */}
      <div>
        <label style={labelStyle}>
          Acuerdos tomados (Opcional — escribe cada acuerdo en una nueva línea)
        </label>
        <textarea
          rows="3"
          style={{ ...inputStyle, lineHeight: 1.55, resize: 'vertical' }}
          value={acuerdosTextValue}
          onChange={(e) => setItem((prev) => ({ ...prev, acuerdoTexto: e.target.value }))}
          placeholder={'Ej:\nPintar la iglesia este domingo\nComprar sillas para la fraternidad'}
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

export default ActaFormFields;
