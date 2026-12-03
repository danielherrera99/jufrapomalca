import React from 'react';
import NacionalCheckbox from './NacionalCheckbox';

export const FINANZA_CATEGORIAS = {
  actividad: { label: 'Actividades Pro-Fondos' },
  compras: { label: 'Compras' },
  diezmo: { label: 'Aporte Fraterno' },
  servicios: { label: 'Servicios' },
  donacion: { label: 'Donación' },
  otros: { label: 'Otros' },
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

const FinanzaFormFields = ({ item, setItem, getSafeDateForInput }) => {
  const isIngreso = item.tipo !== 'egreso';
  const dateValue =
    typeof getSafeDateForInput === 'function'
      ? getSafeDateForInput(item.fecha)
      : defaultDateInput(item.fecha);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div>
        <label style={labelStyle}>Tipo de Transacción *</label>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '10px',
          }}
        >
          <button
            type="button"
            onClick={() => setItem((prev) => ({ ...prev, tipo: 'ingreso' }))}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px',
              padding: '10px 12px',
              borderRadius: '10px',
              border: isIngreso ? '1.5px solid #16a34a' : '1px solid #e4dbd2',
              backgroundColor: isIngreso ? '#ecfdf5' : '#ffffff',
              color: isIngreso ? '#15803d' : '#5a4d43',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
              <polyline points="17 6 23 6 23 12" />
            </svg>
            Ingreso (+)
          </button>

          <button
            type="button"
            onClick={() => setItem((prev) => ({ ...prev, tipo: 'egreso' }))}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px',
              padding: '10px 12px',
              borderRadius: '10px',
              border: !isIngreso ? '1.5px solid #c2410c' : '1px solid #e4dbd2',
              backgroundColor: !isIngreso ? '#fff1f2' : '#ffffff',
              color: !isIngreso ? '#c2410c' : '#5a4d43',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
              <polyline points="17 18 23 18 23 12" />
            </svg>
            Egreso (-)
          </button>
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
          <label style={labelStyle}>Monto (S/) *</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            style={inputStyle}
            placeholder="0.00"
            value={item.monto ?? ''}
            onChange={(e) => setItem((prev) => ({ ...prev, monto: e.target.value }))}
            required
          />
        </div>

        <div>
          <label style={labelStyle}>Fecha *</label>
          <input
            type="date"
            style={inputStyle}
            value={dateValue}
            onChange={(e) => setItem((prev) => ({ ...prev, fecha: e.target.value }))}
            required
          />
        </div>
      </div>

      <div>
        <label style={labelStyle}>Descripción / Concepto *</label>
        <input
          type="text"
          style={inputStyle}
          placeholder="Ej: Rifa pro-fondos jornada navideña JUFRA"
          value={item.descripcion || ''}
          onChange={(e) => setItem((prev) => ({ ...prev, descripcion: e.target.value }))}
          required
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
            value={item.categoria || 'actividad'}
            onChange={(e) => setItem((prev) => ({ ...prev, categoria: e.target.value }))}
            required
          >
            {Object.entries(FINANZA_CATEGORIAS).map(([key, cfg]) => (
              <option key={key} value={key}>
                {cfg.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={labelStyle}>Comprobante (URL opcional)</label>
          <input
            type="url"
            style={inputStyle}
            placeholder="https://..."
            value={item.comprobante_url ?? item.comprobanteUrl ?? ''}
            onChange={(e) =>
              setItem((prev) => ({
                ...prev,
                comprobante_url: e.target.value,
                comprobanteUrl: e.target.value,
              }))
            }
          />
        </div>
      </div>

      <NacionalCheckbox
        checked={Boolean(item.esNacional ?? item.es_nacional)}
        onChange={(checked) =>
          setItem((prev) => ({ ...prev, esNacional: checked, es_nacional: checked }))
        }
      />
    </div>
  );
};

export default FinanzaFormFields;
