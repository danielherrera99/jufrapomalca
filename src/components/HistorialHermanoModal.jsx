import React, { useState } from 'react';

const TABS = [
  { id: 'personales', label: '1. Datos Personales' },
  { id: 'salud', label: '2. Salud y Emergencia' },
  { id: 'franciscana', label: '3. Vida Franciscana' },
  { id: 'control', label: '4. Control y Estado' },
];

function computeLiveAge(fechaNacimiento) {
  if (!fechaNacimiento) return null;
  const match = String(fechaNacimiento).match(/^(\d{4})-(\d{2})-(\d{2})/);
  const d = match ? new Date(`${match[1]}-${match[2]}-${match[3]}T12:00:00`) : new Date(fechaNacimiento);
  if (Number.isNaN(d.getTime())) return null;
  const hoy = new Date();
  let edad = hoy.getFullYear() - d.getFullYear();
  const mDiff = hoy.getMonth() - d.getMonth();
  if (mDiff < 0 || (mDiff === 0 && hoy.getDate() < d.getDate())) edad--;
  return edad >= 0 ? edad : null;
}

const HistorialHermanoModal = ({
  isOpen,
  onClose,
  isEditing,
  form,
  setForm,
  onSubmit,
  saving,
  fraternidades,
  esSuperAdmin,
}) => {
  const [modalTab, setModalTab] = useState('personales');

  if (!isOpen) return null;

  const liveAge = computeLiveAge(form.fechaNacimiento);

  const labelStyle = {
    fontSize: '0.82rem',
    fontWeight: 600,
    color: '#3b3029',
    marginBottom: '5px',
    display: 'block',
  };

  const inputStyle = {
    width: '100%',
    padding: '0.58rem 0.85rem',
    borderRadius: '10px',
    border: '1px solid #dfd6cd',
    backgroundColor: '#ffffff',
    color: '#1e1610',
    fontSize: '0.88rem',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const formatInputDate = (val) => {
    if (!val) return '';
    const match = String(val).match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : '';
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content animate-fade"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '720px',
          width: '95%',
          borderRadius: '18px',
          padding: 0,
          overflow: 'hidden',
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh',
        }}
      >
        <style>{`
          .hist-form-grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 0.85rem;
          }
          .hist-form-grid-3 {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 0.85rem;
          }
          @media (max-width: 640px) {
            .hist-form-grid-2, .hist-form-grid-3 {
              grid-template-columns: 1fr;
            }
          }
        `}</style>

        {/* Header */}
        <div
          style={{
            padding: '1.1rem 1.5rem',
            borderBottom: '1px solid #efe7de',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700, color: '#1e1610' }}>
              {isEditing ? 'Editar ficha del padrón maestro' : 'Registrar hermano en padrón maestro'}
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#7a6f67' }}>
              Los campos básicos se sincronizan automáticamente con la cuenta de acceso si existe.
            </p>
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
              cursor: 'pointer',
            }}
          >
            ×
          </button>
        </div>

        {/* Section Tabs */}
        <div
          style={{
            padding: '0.75rem 1.5rem',
            borderBottom: '1px solid #f1eae2',
            backgroundColor: '#faf7f4',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px',
          }}
        >
          {TABS.map((tab) => {
            const active = modalTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setModalTab(tab.id)}
                style={{
                  border: active ? 'none' : '1px solid #e5dcd3',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontSize: '0.8rem',
                  fontWeight: active ? 700 : 600,
                  backgroundColor: active ? '#2c1e16' : '#ffffff',
                  color: active ? '#ffffff' : '#5c5047',
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div style={{ padding: '1.25rem 1.5rem', overflowY: 'auto', flex: 1 }}>
            {modalTab === 'personales' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div className="hist-form-grid-3">
                  <div>
                    <label style={labelStyle}>DNI *</label>
                    <input
                      type="text"
                      required
                      value={form.dni || ''}
                      onChange={(e) => setForm({ ...form, dni: e.target.value.replace(/\s+/g, '') })}
                      placeholder="Ej: 71234567"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Sexo</label>
                    <select
                      value={form.sexo || ''}
                      onChange={(e) => setForm({ ...form, sexo: e.target.value })}
                      style={inputStyle}
                    >
                      <option value="">Seleccionar...</option>
                      <option value="masculino">Masculino</option>
                      <option value="femenino">Femenino</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Talla de polo</label>
                    <select
                      value={form.tallaPolo || ''}
                      onChange={(e) => setForm({ ...form, tallaPolo: e.target.value })}
                      style={inputStyle}
                    >
                      <option value="">Sin especificar</option>
                      <option value="XS">XS</option>
                      <option value="S">S</option>
                      <option value="M">M</option>
                      <option value="L">L</option>
                      <option value="XL">XL</option>
                      <option value="XXL">XXL</option>
                    </select>
                  </div>
                </div>

                <div className="hist-form-grid-3">
                  <div>
                    <label style={labelStyle}>Nombres *</label>
                    <input
                      type="text"
                      required
                      value={form.nombres || ''}
                      onChange={(e) => setForm({ ...form, nombres: e.target.value })}
                      placeholder="Nombres"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Apellido Paterno *</label>
                    <input
                      type="text"
                      required
                      value={form.apellidoPaterno || ''}
                      onChange={(e) => setForm({ ...form, apellidoPaterno: e.target.value })}
                      placeholder="Apellido paterno"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Apellido Materno</label>
                    <input
                      type="text"
                      value={form.apellidoMaterno || ''}
                      onChange={(e) => setForm({ ...form, apellidoMaterno: e.target.value })}
                      placeholder="Apellido materno"
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div className="hist-form-grid-3">
                  <div>
                    <label style={labelStyle}>
                      Fecha de nacimiento {liveAge !== null ? `(${liveAge} años)` : ''}
                    </label>
                    <input
                      type="date"
                      value={formatInputDate(form.fechaNacimiento)}
                      onChange={(e) => setForm({ ...form, fechaNacimiento: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Correo electrónico</label>
                    <input
                      type="email"
                      value={form.email || ''}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="ejemplo@gmail.com"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Teléfono / WhatsApp</label>
                    <input
                      type="tel"
                      value={form.telefono || ''}
                      onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                      placeholder="+51 999 999 999"
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div className="hist-form-grid-2">
                  <div>
                    <label style={labelStyle}>Dirección</label>
                    <input
                      type="text"
                      value={form.direccion || ''}
                      onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                      placeholder="Ej: Calle San Francisco 123"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Distrito</label>
                    <input
                      type="text"
                      value={form.distrito || ''}
                      onChange={(e) => setForm({ ...form, distrito: e.target.value })}
                      placeholder="Ej: Pomalca"
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div className="hist-form-grid-2">
                  <div>
                    <label style={labelStyle}>Parroquia / Capilla</label>
                    <input
                      type="text"
                      value={form.parroquia || ''}
                      onChange={(e) => setForm({ ...form, parroquia: e.target.value })}
                      placeholder="Ej: Parroquia María del Perpetuo Socorro"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Ocupación (Colegio / Universidad / Trabajo)</label>
                    <input
                      type="text"
                      value={form.ocupacion || ''}
                      onChange={(e) => setForm({ ...form, ocupacion: e.target.value })}
                      placeholder="Ej: Estudiante de Ingeniería"
                      style={inputStyle}
                    />
                  </div>
                </div>
              </div>
            )}

            {modalTab === 'salud' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div className="hist-form-grid-2">
                  <div>
                    <label style={labelStyle}>Tipo de sangre</label>
                    <select
                      value={form.tipoSangre || ''}
                      onChange={(e) => setForm({ ...form, tipoSangre: e.target.value })}
                      style={inputStyle}
                    >
                      <option value="">No especificado</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Alergias</label>
                    <input
                      type="text"
                      value={form.alergias || ''}
                      onChange={(e) => setForm({ ...form, alergias: e.target.value })}
                      placeholder="Ej: Penicilina, polvo, ninguna"
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>Condiciones médicas o medicación</label>
                  <textarea
                    rows={3}
                    value={form.condicionesMedicas || ''}
                    onChange={(e) => setForm({ ...form, condicionesMedicas: e.target.value })}
                    placeholder="Detalles importantes para retiros o campamentos..."
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                </div>

                <div className="hist-form-grid-3">
                  <div>
                    <label style={labelStyle}>Contacto de emergencia</label>
                    <input
                      type="text"
                      value={form.nombreContactoEmergencia || ''}
                      onChange={(e) => setForm({ ...form, nombreContactoEmergencia: e.target.value })}
                      placeholder="Nombre completo"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Teléfono emergencia</label>
                    <input
                      type="tel"
                      value={form.contactoEmergencia || ''}
                      onChange={(e) => setForm({ ...form, contactoEmergencia: e.target.value })}
                      placeholder="999 999 999"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Parentesco</label>
                    <input
                      type="text"
                      value={form.parentescoContactoEmergencia || ''}
                      onChange={(e) => setForm({ ...form, parentescoContactoEmergencia: e.target.value })}
                      placeholder="Madre, Padre, Tío..."
                      style={inputStyle}
                    />
                  </div>
                </div>
              </div>
            )}

            {modalTab === 'franciscana' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div className="hist-form-grid-2">
                  <div>
                    <label style={labelStyle}>Etapa actual *</label>
                    <select
                      value={form.etapaActual || 'aspirante'}
                      onChange={(e) => setForm({ ...form, etapaActual: e.target.value })}
                      style={inputStyle}
                    >
                      <option value="aspirante">Aspirante</option>
                      <option value="iniciado">Iniciado</option>
                      <option value="en_formacion">En Formación (Aceptado)</option>
                      <option value="promesado">Promesado (Comprometido)</option>
                    </select>
                  </div>

                  {esSuperAdmin && (
                    <div>
                      <label style={labelStyle}>Fraternidad</label>
                      <select
                        value={form.fraternidadId || ''}
                        onChange={(e) => setForm({ ...form, fraternidadId: e.target.value })}
                        style={inputStyle}
                      >
                        {(fraternidades || []).map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="hist-form-grid-2">
                  <div>
                    <label style={labelStyle}>Año NIFRA</label>
                    <input
                      type="text"
                      value={form.anioNifra || ''}
                      onChange={(e) => setForm({ ...form, anioNifra: e.target.value })}
                      placeholder="Ej: 2022"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Año ADOFRA</label>
                    <input
                      type="text"
                      value={form.anioAdofra || ''}
                      onChange={(e) => setForm({ ...form, anioAdofra: e.target.value })}
                      placeholder="Ej: 2023"
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div className="hist-form-grid-3">
                  <div>
                    <label style={labelStyle}>Fecha de ingreso</label>
                    <input
                      type="date"
                      value={formatInputDate(form.fechaIngreso)}
                      onChange={(e) => setForm({ ...form, fechaIngreso: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Fecha de iniciación</label>
                    <input
                      type="date"
                      value={formatInputDate(form.fechaIniciacion)}
                      onChange={(e) => setForm({ ...form, fechaIniciacion: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Fecha de aceptación</label>
                    <input
                      type="date"
                      value={formatInputDate(form.fechaAceptacion)}
                      onChange={(e) => setForm({ ...form, fechaAceptacion: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div className="hist-form-grid-2">
                  <div>
                    <label style={labelStyle}>Fecha de compromiso / promesa</label>
                    <input
                      type="date"
                      value={formatInputDate(form.fechaComprometido)}
                      onChange={(e) => setForm({ ...form, fechaComprometido: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Última renovación</label>
                    <input
                      type="date"
                      value={formatInputDate(form.fechaRenovacion)}
                      onChange={(e) => setForm({ ...form, fechaRenovacion: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>Sacramentos recibidos</label>
                  <input
                    type="text"
                    value={form.sacramentos || ''}
                    onChange={(e) => setForm({ ...form, sacramentos: e.target.value })}
                    placeholder="Ej: Bautizo, Primera Comunión, Confirmación"
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Ministerios o talentos</label>
                  <textarea
                    rows={2}
                    value={form.ministeriosTalentos || ''}
                    onChange={(e) => setForm({ ...form, ministeriosTalentos: e.target.value })}
                    placeholder="Ej: Coro, Guitarra, Animación, Liturgia, Diseño..."
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                </div>
              </div>
            )}

            {modalTab === 'control' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div className="hist-form-grid-2">
                  <div>
                    <label style={labelStyle}>Estado actual en JUFRA *</label>
                    <select
                      value={form.estadoActual || 'activo'}
                      onChange={(e) => setForm({ ...form, estadoActual: e.target.value })}
                      style={inputStyle}
                    >
                      <option value="activo">Activo</option>
                      <option value="intermitente">Intermitente</option>
                      <option value="retirado">Retirado</option>
                      <option value="traslado">Traslado a otra fraternidad</option>
                      <option value="ofs">Pasó a OFS</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Fraternidad anterior (si aplica)</label>
                    <input
                      type="text"
                      value={form.fraternidadAnterior || ''}
                      onChange={(e) => setForm({ ...form, fraternidadAnterior: e.target.value })}
                      placeholder="Ej: JUFRA Chiclayo"
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>Fecha / motivo de egreso o traslado</label>
                  <textarea
                    rows={2}
                    value={form.fechaEgresoMotivo || ''}
                    onChange={(e) => setForm({ ...form, fechaEgresoMotivo: e.target.value })}
                    placeholder="Si se retiró, trasladó o pasó a la OFS, indica fecha y motivo..."
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Observaciones del Consejo</label>
                  <textarea
                    rows={3}
                    value={form.observaciones || ''}
                    onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
                    placeholder="Anotaciones históricas o pastorales..."
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div
            style={{
              padding: '0.95rem 1.5rem 1.2rem',
              borderTop: '1px solid #efe7de',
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
                padding: '0.55rem 1.15rem',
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
                padding: '0.55rem 1.3rem',
                fontSize: '0.88rem',
                fontWeight: 700,
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.75 : 1,
              }}
            >
              {saving ? 'Guardando...' : isEditing ? 'Guardar cambios' : 'Registrar ficha'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default HistorialHermanoModal;
