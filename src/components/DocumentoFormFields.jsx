import React, { useRef } from 'react';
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

const DocumentoFormFields = ({ item, setItem, isEdit = false }) => {
  const fileInputRef = useRef(null);

  const selectedFile = isEdit ? item.nuevaImagenFile : item.archivoFile;
  const hasExistingFile = isEdit && Boolean(item.archivoUrl) && !item.quitarArchivo;

  const handleClearFile = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (isEdit) {
      setItem((prev) => ({
        ...prev,
        nuevaImagenFile: null,
        quitarArchivo: true,
        archivoUrl: null,
        archivoNombre: null,
      }));
    } else {
      setItem((prev) => ({
        ...prev,
        archivoFile: null,
      }));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Título del documento */}
      <div>
        <label style={labelStyle}>Título del documento *</label>
        <input
          type="text"
          style={inputStyle}
          value={item.titulo || ''}
          onChange={(e) => setItem((prev) => ({ ...prev, titulo: e.target.value }))}
          required
          placeholder="Ej: Constituciones Generales de la OFS"
        />
      </div>

      {/* Tipo de biblioteca */}
      <div>
        <label style={labelStyle}>Tipo de biblioteca</label>
        <select
          style={inputStyle}
          value={item.tipo || 'regla'}
          onChange={(e) => setItem((prev) => ({ ...prev, tipo: e.target.value }))}
        >
          <option value="ccgg">Constituciones Generales</option>
          <option value="regla">Regla de Vida / JUFRA</option>
          <option value="estatuto">Estatuto Nacional</option>
          <option value="formacion">Cartas Pastorales</option>
          <option value="otro">Otro Documento</option>
        </select>
      </div>

      {/* Descripción / Resumen */}
      <div>
        <label style={labelStyle}>Descripción / Resumen</label>
        <textarea
          rows="3"
          style={{ ...inputStyle, lineHeight: 1.55, resize: 'vertical' }}
          value={item.descripcion || ''}
          onChange={(e) => setItem((prev) => ({ ...prev, descripcion: e.target.value }))}
          placeholder="Resumen breve del documento normativo o pastoral..."
        />
      </div>

      {/* Archivo adjunto */}
      <div>
        <label style={labelStyle}>
          {isEdit ? 'Reemplazar archivo (Opcional)' : 'Adjuntar archivo (PDF, DOCX, etc.)'}
        </label>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            if (isEdit) {
              setItem((prev) => ({
                ...prev,
                nuevaImagenFile: file,
                quitarArchivo: false,
              }));
            } else {
              setItem((prev) => ({
                ...prev,
                archivoFile: file,
              }));
            }
          }}
        />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            border: '1px solid #e4dbd2',
            borderRadius: '10px',
            padding: '8px 12px',
            backgroundColor: '#ffffff',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid #e7dfd7',
                backgroundColor: '#faf6f2',
                color: '#2c1e16',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6b5e54"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <span>Seleccionar archivo</span>
            </button>

            <span
              style={{
                fontSize: '0.8rem',
                color: selectedFile || hasExistingFile ? '#4a3d33' : '#8a7a6e',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {selectedFile
                ? selectedFile.name
                : hasExistingFile
                  ? `Archivo actual: ${item.archivoNombre || 'documento adjunto'}`
                  : 'Sin archivos seleccionados'}
            </span>
          </div>

          {(selectedFile || hasExistingFile) && (
            <button
              type="button"
              onClick={handleClearFile}
              style={{
                background: 'none',
                border: 'none',
                color: '#c2410c',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                padding: '4px 6px',
                flexShrink: 0,
              }}
            >
              Quitar
            </button>
          )}
        </div>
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

export default DocumentoFormFields;
