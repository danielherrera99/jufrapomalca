import React, { useState } from 'react';
import { resolveEtapa } from './views/DashboardView';
import { useFraternidad, POMALCA_ID } from '../context/FraternidadContext';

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
  transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
  boxSizing: 'border-box',
};

const grid2Style = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
  gap: '14px',
  marginBottom: '14px',
};

const dividerStyle = {
  borderTop: '1px solid #f2ebe3',
  margin: '18px 0',
};

const HermanosEditModal = ({ selectedItem, setSelectedItem, isCreating = false }) => {
  const { fraternidades, isSuperAdmin } = useFraternidad();
  const [showPasswordReset, setShowPasswordReset] = useState(isCreating);

  const currentEtapa =
    selectedItem.etapaFormacion ||
    selectedItem.etapa_formacion ||
    (isCreating ? 'aspirante' : resolveEtapa(selectedItem));

  const currentFratId =
    selectedItem.fraternidadId || selectedItem.fraternidad_id || POMALCA_ID;

  return (
    <div>
      {/* Fila 1: Nombre y Apellido */}
      <div style={grid2Style}>
        <div>
          <label style={labelStyle}>Nombre</label>
          <input
            type="text"
            style={inputStyle}
            value={selectedItem.nombre || ''}
            onChange={(e) => setSelectedItem({ ...selectedItem, nombre: e.target.value })}
            placeholder="Ej: Jhon"
            required
          />
        </div>
        <div>
          <label style={labelStyle}>Apellido</label>
          <input
            type="text"
            style={inputStyle}
            value={selectedItem.apellido || ''}
            onChange={(e) => setSelectedItem({ ...selectedItem, apellido: e.target.value })}
            placeholder="Ej: Perez Terrones"
            required
          />
        </div>
      </div>

      {/* Fila 2: Usuario y Correo */}
      <div style={grid2Style}>
        <div>
          <label style={labelStyle}>Nombre de usuario</label>
          <input
            type="text"
            style={inputStyle}
            value={selectedItem.username || ''}
            onChange={(e) => setSelectedItem({ ...selectedItem, username: e.target.value })}
            placeholder="ej: jhonperez"
            required
          />
        </div>
        <div>
          <label style={labelStyle}>Correo electrónico</label>
          <input
            type="email"
            style={inputStyle}
            value={selectedItem.email || ''}
            onChange={(e) => setSelectedItem({ ...selectedItem, email: e.target.value })}
            placeholder="ej: hermano@gmail.com"
          />
        </div>
      </div>

      {/* Fila 3: Teléfono */}
      <div style={grid2Style}>
        <div>
          <label style={labelStyle}>Teléfono / WhatsApp</label>
          <input
            type="text"
            style={inputStyle}
            value={selectedItem.telefono || ''}
            onChange={(e) => setSelectedItem({ ...selectedItem, telefono: e.target.value })}
            placeholder="+51 999 999 999"
          />
        </div>
        {isCreating && (
          <div>
            <label style={labelStyle}>Contraseña inicial (opcional)</label>
            <input
              type="password"
              style={inputStyle}
              value={selectedItem.password || ''}
              onChange={(e) => setSelectedItem({ ...selectedItem, password: e.target.value })}
              placeholder="Por defecto: jufra1234"
            />
          </div>
        )}
      </div>

      <div style={dividerStyle} />

      {/* Fila 4: Contacto de Emergencia */}
      <div style={grid2Style}>
        <div>
          <label style={labelStyle}>Contacto de emergencia (Nombre)</label>
          <input
            type="text"
            style={inputStyle}
            value={selectedItem.nombreContactoEmergencia || selectedItem.nombre_contacto_emergencia || ''}
            onChange={(e) =>
              setSelectedItem({
                ...selectedItem,
                nombreContactoEmergencia: e.target.value,
                nombre_contacto_emergencia: e.target.value,
              })
            }
            placeholder="Ej: María Terrones (Madre)"
          />
        </div>
        <div>
          <label style={labelStyle}>Número de emergencia</label>
          <input
            type="text"
            style={inputStyle}
            value={selectedItem.contactoEmergencia || selectedItem.contacto_emergencia || ''}
            onChange={(e) =>
              setSelectedItem({
                ...selectedItem,
                contactoEmergencia: e.target.value,
                contacto_emergencia: e.target.value,
              })
            }
            placeholder="+51 979 112 340"
          />
        </div>
      </div>

      <div style={dividerStyle} />

      {/* Fila 5: Etapa y Cargo */}
      <div style={grid2Style}>
        <div>
          <label style={labelStyle}>Etapa de formación</label>
          <select
            style={inputStyle}
            value={currentEtapa}
            onChange={(e) =>
              setSelectedItem({
                ...selectedItem,
                etapaFormacion: e.target.value,
                etapa_formacion: e.target.value,
              })
            }
          >
            <option value="aspirante">Aspirante</option>
            <option value="iniciado">Iniciado</option>
            <option value="en_formacion">En Formación</option>
            <option value="promesado">Promesado</option>
          </select>
        </div>
        <div>
          <label style={labelStyle}>Cargo JUFRA</label>
          <select
            style={inputStyle}
            value={selectedItem.cargo || 'ninguno'}
            onChange={(e) => setSelectedItem({ ...selectedItem, cargo: e.target.value })}
          >
            <option value="ninguno">Ninguno (Hermano de Base)</option>
            <option value="coordinador">Coordinador(a) Local</option>
            <option value="vice-coordinador">Vice-Coordinador(a)</option>
            <option value="secretario">Secretario(a)</option>
            <option value="tesorero">Tesorero(a) / Ecónomo(a)</option>
            <option value="formador">Formador(a)</option>
            <option value="animador">Animador(a)</option>
          </select>
        </div>
      </div>

      {/* Fila 6: Rol y Fraternidad */}
      <div style={{ ...grid2Style, marginBottom: '6px' }}>
        <div>
          <label style={labelStyle}>Rol en el sistema</label>
          <select
            style={inputStyle}
            value={selectedItem.rol || 'miembro'}
            onChange={(e) => setSelectedItem({ ...selectedItem, rol: e.target.value })}
          >
            <option value="miembro">Miembro</option>
            <option value="consejo">Consejo</option>
            <option value="admin">Administrador</option>
            {isSuperAdmin && <option value="superadmin">Administrador Nacional</option>}
          </select>
        </div>
        <div>
          <label style={labelStyle}>Fraternidad local</label>
          {isSuperAdmin ? (
            <select
              style={inputStyle}
              value={currentFratId}
              onChange={(e) =>
                setSelectedItem({
                  ...selectedItem,
                  fraternidadId: e.target.value,
                  fraternidad_id: e.target.value,
                })
              }
            >
              {fraternidades &&
                fraternidades.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nombre} ({f.departamento || f.zona || 'Local'})
                  </option>
                ))}
            </select>
          ) : (
            <input
              type="text"
              disabled
              value={
                fraternidades?.find((f) => f.id === currentFratId)?.nombre ||
                'JUFRA Pomalca'
              }
              style={{
                ...inputStyle,
                backgroundColor: '#f7f3ee',
                color: '#78695e',
                cursor: 'not-allowed',
              }}
            />
          )}
        </div>
      </div>

      <div style={dividerStyle} />

      {/* Fila inferior: Cuenta aprobada + Restablecer contraseña */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <label
          htmlFor="activoCheck"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '9px',
            cursor: 'pointer',
            margin: 0,
            fontSize: '0.88rem',
            fontWeight: 500,
            color: '#1c140f',
            userSelect: 'none',
          }}
        >
          <input
            type="checkbox"
            id="activoCheck"
            checked={Boolean(selectedItem.activo)}
            onChange={(e) => setSelectedItem({ ...selectedItem, activo: e.target.checked })}
            style={{
              width: '17px',
              height: '17px',
              accentColor: '#15803d',
              cursor: 'pointer',
              margin: 0,
            }}
          />
          <span>
            {selectedItem.activo
              ? 'Cuenta aprobada y activa'
              : 'Cuenta pendiente / suspendida'}
          </span>
        </label>

        {!isCreating && (
          <button
            type="button"
            onClick={() => setShowPasswordReset((prev) => !prev)}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: '#c2410c',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {showPasswordReset ? 'Ocultar contraseña' : 'Restablecer contraseña'}
          </button>
        )}
      </div>

      {!isCreating && showPasswordReset && (
        <div style={{ marginTop: '14px' }}>
          <label style={labelStyle}>Nueva contraseña (mínimo 6 caracteres)</label>
          <input
            type="password"
            style={inputStyle}
            value={selectedItem.password || ''}
            onChange={(e) => setSelectedItem({ ...selectedItem, password: e.target.value })}
            placeholder="Dejar en blanco para mantener la contraseña actual"
          />
        </div>
      )}
    </div>
  );
};

export default HermanosEditModal;
