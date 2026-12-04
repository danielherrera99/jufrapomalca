import React, { useState, useEffect, useCallback } from 'react';
import {
  Flag,
  Plus,
  Pencil,
  Trash2,
  Calendar,
  MapPin,
  Clock,
  Star,
  ClipboardList,
  Save,
  X,
} from 'lucide-react';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad } from '../../context/FraternidadContext';
import MapPicker from '../MapPicker';

const CARD_SURFACE = {
  backgroundColor: '#ffffff',
  borderRadius: '16px',
  border: '1px solid #e8dfd6',
};

const LABEL_UPPER_STYLE = {
  display: 'block',
  fontSize: '0.7rem',
  fontWeight: 700,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: '#6b5c50',
  marginBottom: '6px',
};

const INPUT_STYLE = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '10px',
  border: '1px solid #e2d7cc',
  fontSize: '0.86rem',
  color: '#1c140f',
  backgroundColor: '#ffffff',
  outline: 'none',
  boxSizing: 'border-box',
};

const QUICK_RULE_ICONS = ['🚩', '📌', '🕊️', '🙏', '🐾', '❤️', '⏰', '📋'];

export default function CampaignsAdminView({ ActivityIndicator }) {
  const { activeFraternidad } = useFraternidad();
  const fratTitle = activeFraternidad?.nombre || 'JUFRA Pomalca';

  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showIconPicker, setShowIconPicker] = useState(false);

  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    fechaHora: '',
    ubicacionTexto: '',
    latitud: '',
    longitud: '',
    isActive: false,
    cronograma: [],
    reglas: [],
  });

  const [newCronograma, setNewCronograma] = useState({ hora: '', actividad: '' });
  const [newRegla, setNewRegla] = useState({ texto: '', icono: '🚩' });

  const fetchCampaigns = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await api.get('/campaigns');
      setCampaigns(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching campaigns:', err);
      setError('Error al cargar las campañas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const handleOpenModal = (campaign = null) => {
    setShowIconPicker(false);
    setNewCronograma({ hora: '', actividad: '' });
    setNewRegla({ texto: '', icono: '🚩' });

    if (campaign) {
      setEditingId(campaign.id);
      setFormData({
        titulo: campaign.titulo || '',
        descripcion: campaign.descripcion || '',
        fechaHora: campaign.fechaHora || '',
        ubicacionTexto: campaign.ubicacionTexto || '',
        latitud: campaign.latitud ?? '',
        longitud: campaign.longitud ?? '',
        isActive: Boolean(campaign.isActive),
        cronograma: Array.isArray(campaign.cronograma) ? campaign.cronograma : [],
        reglas: Array.isArray(campaign.reglas) ? campaign.reglas : [],
      });
    } else {
      setEditingId(null);
      setFormData({
        titulo: '',
        descripcion: '',
        fechaHora: '',
        ubicacionTexto: '',
        latitud: '',
        longitud: '',
        isActive: false,
        cronograma: [],
        reglas: [],
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (saving) return;
    setIsModalOpen(false);
    setEditingId(null);
    setShowIconPicker(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/campaigns/${editingId}`, formData);
      } else {
        await api.post('/campaigns', formData);
      }
      setIsModalOpen(false);
      setEditingId(null);
      await fetchCampaigns();
      Swal.fire({
        icon: 'success',
        title: '¡Guardado!',
        text: 'Campaña guardada correctamente.',
        timer: 1700,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error('Error saving campaign:', err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo guardar la campaña.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: '¿Eliminar campaña?',
      text: 'Esta acción no se puede deshacer.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: '#6b5e53',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (!result.isConfirmed) return;

    try {
      await api.delete(`/campaigns/${id}`);
      await fetchCampaigns();
      Swal.fire({
        icon: 'success',
        title: 'Eliminada',
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error('Error deleting campaign:', err);
      Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo eliminar la campaña.' });
    }
  };

  const addCronograma = () => {
    if (!newCronograma.hora.trim() || !newCronograma.actividad.trim()) return;
    setFormData((prev) => ({
      ...prev,
      cronograma: [
        ...prev.cronograma,
        { hora: newCronograma.hora.trim(), actividad: newCronograma.actividad.trim() },
      ],
    }));
    setNewCronograma({ hora: '', actividad: '' });
  };

  const removeCronograma = (idx) => {
    setFormData((prev) => ({
      ...prev,
      cronograma: prev.cronograma.filter((_, i) => i !== idx),
    }));
  };

  const addRegla = () => {
    if (!newRegla.texto.trim()) return;
    setFormData((prev) => ({
      ...prev,
      reglas: [
        ...prev.reglas,
        { icono: newRegla.icono || '🚩', texto: newRegla.texto.trim() },
      ],
    }));
    setNewRegla({ texto: '', icono: '🚩' });
  };

  const removeRegla = (idx) => {
    setFormData((prev) => ({
      ...prev,
      reglas: prev.reglas.filter((_, i) => i !== idx),
    }));
  };

  if (loading) {
    return ActivityIndicator ? (
      <ActivityIndicator />
    ) : (
      <div style={{ padding: '40px', textAlign: 'center', color: '#8a7a6e' }}>
        Cargando campañas...
      </div>
    );
  }

  const hasValidCoords =
    formData.latitud !== '' &&
    formData.latitud !== null &&
    formData.longitud !== '' &&
    formData.longitud !== null &&
    !Number.isNaN(Number(formData.latitud)) &&
    !Number.isNaN(Number(formData.longitud));

  const coordsDisplay = hasValidCoords
    ? `${Number(formData.latitud).toFixed(4)}, ${Number(formData.longitud).toFixed(4)}`
    : '-6.7714, -79.7728';

  return (
    <div style={{ padding: '4px 2px 32px 2px', color: '#1c140f' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '22px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                backgroundColor: '#fbece6',
                color: '#c2410c',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Flag size={16} />
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: '1.52rem',
                fontWeight: 700,
                color: '#1c140f',
                letterSpacing: '-0.02em',
              }}
            >
              Gestor de Campañas
            </h1>
          </div>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#7a6c60' }}>
            Campañas solidarias, bendiciones y jornadas especiales de {fratTitle}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenModal(null)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#c2410c',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            padding: '10px 18px',
            fontSize: '0.86rem',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(194, 65, 12, 0.24)',
          }}
        >
          <Plus size={16} /> Nueva Campaña
        </button>
      </div>

      {error && (
        <div
          style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            padding: '10px 14px',
            borderRadius: '10px',
            fontSize: '0.85rem',
            marginBottom: '18px',
          }}
        >
          {error}
        </div>
      )}

      {/* Campaigns Grid */}
      {campaigns.length === 0 ? (
        <div
          style={{
            ...CARD_SURFACE,
            padding: '48px 20px',
            textAlign: 'center',
            color: '#8a7a6e',
            borderStyle: 'dashed',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              backgroundColor: '#fbece6',
              color: '#c2410c',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '10px',
            }}
          >
            <Flag size={22} />
          </div>
          <p style={{ margin: '0 0 4px 0', fontWeight: 700, color: '#1c140f' }}>
            No hay campañas creadas
          </p>
          <p style={{ margin: 0, fontSize: '0.84rem' }}>
            Haz clic en &quot;+ Nueva Campaña&quot; para comenzar.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
            gap: '18px',
          }}
        >
          {campaigns.map((camp) => {
            const cronCount = Array.isArray(camp.cronograma) ? camp.cronograma.length : 0;
            return (
              <div
                key={camp.id}
                style={{
                  ...CARD_SURFACE,
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '8px',
                    }}
                  >
                    <h3
                      style={{
                        margin: 0,
                        fontSize: '0.98rem',
                        fontWeight: 700,
                        color: '#1c140f',
                        lineHeight: 1.35,
                      }}
                    >
                      {camp.titulo}
                    </h3>

                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => handleOpenModal(camp)}
                        title="Editar campaña"
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          border: '1px solid #eadfd5',
                          backgroundColor: '#ffffff',
                          color: '#9c5633',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(camp.id)}
                        title="Eliminar campaña"
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          border: '1px solid #eadfd5',
                          backgroundColor: '#ffffff',
                          color: '#b91c1c',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {camp.isActive && (
                    <div style={{ marginBottom: '10px' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          backgroundColor: '#c2410c',
                          color: '#ffffff',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          letterSpacing: '0.04em',
                          padding: '3px 9px',
                          borderRadius: '999px',
                          textTransform: 'uppercase',
                        }}
                      >
                        ACTIVA
                      </span>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px' }}>
                    {camp.fechaHora && (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '7px',
                          fontSize: '0.8rem',
                          color: '#6b5e53',
                        }}
                      >
                        <Calendar size={14} color="#0284c7" style={{ flexShrink: 0 }} />
                        <span>{camp.fechaHora}</span>
                      </div>
                    )}

                    {camp.ubicacionTexto && (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '7px',
                          fontSize: '0.8rem',
                          color: '#6b5e53',
                        }}
                      >
                        <MapPin size={14} color="#c2410c" style={{ flexShrink: 0 }} />
                        <span>{camp.ubicacionTexto}</span>
                      </div>
                    )}
                  </div>

                  {camp.descripcion && (
                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.82rem',
                        color: '#4a3b30',
                        lineHeight: 1.48,
                      }}
                    >
                      {camp.descripcion}
                    </p>
                  )}
                </div>

                {cronCount > 0 && (
                  <div
                    style={{
                      paddingTop: '10px',
                      borderTop: '1px solid #f2ebe3',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.78rem',
                      color: '#8a7a6e',
                    }}
                  >
                    <Clock size={14} color="#8a7a6e" />
                    <span>
                      {cronCount} actividad{cronCount !== 1 ? 'es' : ''}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Nueva / Editar Campaña */}
      {isModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseModal();
          }}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(28, 20, 15, 0.55)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '24px 16px',
            overflowY: 'auto',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '580px',
              backgroundColor: '#ffffff',
              borderRadius: '18px',
              border: '1px solid #e8dfd6',
              boxShadow: '0 24px 60px rgba(28, 20, 15, 0.28)',
              overflow: 'hidden',
              margin: 'auto 0',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 24px',
                borderBottom: '1px solid #f0e8df',
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    backgroundColor: '#fbece6',
                    color: '#c2410c',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {editingId ? <Pencil size={14} /> : <Flag size={14} />}
                </div>
                <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#1c140f' }}>
                  {editingId ? 'Editar Campaña' : 'Nueva Campaña'}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                disabled={saving}
                aria-label="Cerrar modal"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#7c6f65',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ padding: '20px 24px' }}>
              {/* Título */}
              <div style={{ marginBottom: '14px' }}>
                <label style={LABEL_UPPER_STYLE}>Título de la Campaña</label>
                <input
                  type="text"
                  required
                  value={formData.titulo}
                  onChange={(e) => setFormData((p) => ({ ...p, titulo: e.target.value }))}
                  placeholder="Ej: Bendición de Mascotas"
                  style={INPUT_STYLE}
                />
              </div>

              {/* Descripción */}
              <div style={{ marginBottom: '14px' }}>
                <label style={LABEL_UPPER_STYLE}>Descripción breve</label>
                <textarea
                  rows={3}
                  value={formData.descripcion}
                  onChange={(e) => setFormData((p) => ({ ...p, descripcion: e.target.value }))}
                  placeholder="Describe brevemente la campaña..."
                  style={{ ...INPUT_STYLE, resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              {/* Fecha y Ubicación */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: '12px',
                  marginBottom: '16px',
                }}
              >
                <div>
                  <label style={LABEL_UPPER_STYLE}>Fecha y Hora</label>
                  <input
                    type="text"
                    required
                    value={formData.fechaHora}
                    onChange={(e) => setFormData((p) => ({ ...p, fechaHora: e.target.value }))}
                    placeholder="Ej: 11 de Oct, 10:00 AM"
                    style={INPUT_STYLE}
                  />
                </div>
                <div>
                  <label style={LABEL_UPPER_STYLE}>Ubicación (texto)</label>
                  <input
                    type="text"
                    value={formData.ubicacionTexto}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, ubicacionTexto: e.target.value }))
                    }
                    placeholder="Ej: Parroquia San Francisco"
                    style={INPUT_STYLE}
                  />
                </div>
              </div>

              {/* Ubicación en el mapa */}
              <div style={{ marginBottom: '16px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    marginBottom: '4px',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      color: '#6b5c50',
                    }}
                  >
                    <MapPin size={13} color="#c2410c" /> Ubicación en el Mapa (Opcional)
                  </span>
                  <span style={{ fontSize: '0.74rem', color: '#8a7a6e', fontFamily: 'monospace' }}>
                    {coordsDisplay}
                  </span>
                </div>

                <MapPicker
                  lat={formData.latitud}
                  lng={formData.longitud}
                  height="190px"
                  onChange={(lat, lng) =>
                    setFormData((p) => ({ ...p, latitud: lat, longitud: lng }))
                  }
                />
                <small style={{ display: 'block', marginTop: '5px', fontSize: '0.74rem', color: '#8a7a6e' }}>
                  Haz clic en el mapa para establecer la ubicación exacta.
                </small>
              </div>

              {/* Destacada */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '11px 14px',
                  borderRadius: '10px',
                  backgroundColor: '#faf6f1',
                  border: '1px solid #e8dfd6',
                  cursor: 'pointer',
                  marginBottom: '18px',
                }}
              >
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData((p) => ({ ...p, isActive: e.target.checked }))}
                  style={{ width: '16px', height: '16px', accentColor: '#2563eb', cursor: 'pointer' }}
                />
                <Star size={16} color="#d97706" />
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#1c140f' }}>
                  Marcar como Campaña Activa / Destacada
                </span>
              </label>

              {/* Cronograma de Actividades */}
              <div
                style={{
                  paddingTop: '14px',
                  borderTop: '1px solid #f0e8df',
                  marginBottom: '18px',
                }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    color: '#1c140f',
                    marginBottom: '10px',
                  }}
                >
                  <Clock size={15} color="#5c4d42" />
                  <span>Cronograma de Actividades</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
                  {(Array.isArray(formData.cronograma) ? formData.cronograma : []).map(
                    (item, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '9px 12px',
                          borderRadius: '10px',
                          border: '1px solid #e8dfd6',
                          backgroundColor: '#ffffff',
                        }}
                      >
                        <span
                          style={{
                            minWidth: '72px',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            color: '#9a4d18',
                          }}
                        >
                          {item.hora}
                        </span>
                        <span style={{ flex: 1, fontSize: '0.83rem', color: '#1c140f' }}>
                          {item.actividad}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeCronograma(idx)}
                          title="Quitar actividad"
                          style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '7px',
                            border: '1px solid #fecaca',
                            backgroundColor: '#fef2f2',
                            color: '#dc2626',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    )
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="text"
                    placeholder="Hora"
                    value={newCronograma.hora}
                    onChange={(e) =>
                      setNewCronograma((p) => ({ ...p, hora: e.target.value }))
                    }
                    style={{ ...INPUT_STYLE, flex: '0 0 105px' }}
                  />
                  <input
                    type="text"
                    placeholder="Actividad"
                    value={newCronograma.actividad}
                    onChange={(e) =>
                      setNewCronograma((p) => ({ ...p, actividad: e.target.value }))
                    }
                    style={{ ...INPUT_STYLE, flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={addCronograma}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid #e2d7cc',
                      backgroundColor: '#f3ede6',
                      color: '#3c2e24',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    + Añadir
                  </button>
                </div>
              </div>

              {/* Reglas / Indicaciones */}
              <div
                style={{
                  paddingTop: '14px',
                  borderTop: '1px solid #f0e8df',
                  marginBottom: '18px',
                }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    color: '#1c140f',
                    marginBottom: '10px',
                  }}
                >
                  <ClipboardList size={15} color="#5c4d42" />
                  <span>Reglas / Indicaciones</span>
                </div>

                {(Array.isArray(formData.reglas) ? formData.reglas : []).length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
                    {formData.reglas.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '9px 12px',
                          borderRadius: '10px',
                          border: '1px solid #e8dfd6',
                          backgroundColor: '#ffffff',
                        }}
                      >
                        <span style={{ fontSize: '1rem' }}>{item.icono || '🚩'}</span>
                        <span style={{ flex: 1, fontSize: '0.83rem', color: '#1c140f' }}>
                          {item.texto}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeRegla(idx)}
                          title="Quitar regla"
                          style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '7px',
                            border: '1px solid #fecaca',
                            backgroundColor: '#fef2f2',
                            color: '#dc2626',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setShowIconPicker((v) => !v)}
                    title="Elegir ícono de la regla"
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      border: '1px solid #e2d7cc',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      flexShrink: 0,
                      fontSize: '1rem',
                    }}
                  >
                    {newRegla.icono === '🚩' ? (
                      <Flag size={15} color="#c2410c" />
                    ) : (
                      <span>{newRegla.icono}</span>
                    )}
                  </button>

                  {showIconPicker && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '46px',
                        left: 0,
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2d7cc',
                        borderRadius: '10px',
                        padding: '6px',
                        display: 'flex',
                        gap: '4px',
                        boxShadow: '0 8px 24px rgba(28, 20, 15, 0.14)',
                        zIndex: 20,
                      }}
                    >
                      {QUICK_RULE_ICONS.map((iconChar) => (
                        <button
                          key={iconChar}
                          type="button"
                          onClick={() => {
                            setNewRegla((p) => ({ ...p, icono: iconChar }));
                            setShowIconPicker(false);
                          }}
                          style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '7px',
                            border: 'none',
                            backgroundColor:
                              newRegla.icono === iconChar ? '#fbece6' : 'transparent',
                            cursor: 'pointer',
                            fontSize: '0.95rem',
                          }}
                        >
                          {iconChar}
                        </button>
                      ))}
                    </div>
                  )}

                  <input
                    type="text"
                    placeholder="Texto de la regla"
                    value={newRegla.texto}
                    onChange={(e) => setNewRegla((p) => ({ ...p, texto: e.target.value }))}
                    style={{ ...INPUT_STYLE, flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={addRegla}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid #e2d7cc',
                      backgroundColor: '#f3ede6',
                      color: '#3c2e24',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    + Añadir
                  </button>
                </div>
              </div>

              {/* Footer */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  paddingTop: '14px',
                  borderTop: '1px solid #f0e8df',
                }}
              >
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={saving}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '10px',
                    border: '1px solid #e2d7cc',
                    backgroundColor: '#ffffff',
                    color: '#3c2e24',
                    fontSize: '0.85rem',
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
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '9px 18px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#c2410c',
                    color: '#ffffff',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.75 : 1,
                  }}
                >
                  <Save size={15} />
                  {saving ? 'Guardando...' : 'Guardar Campaña'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
