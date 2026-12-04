import React, { useState, useEffect, useCallback } from 'react';
import Swal from 'sweetalert2';
import { Eye, EyeOff, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import api, { getImageUrl } from '../config/api';

const EMPTY_SLIDE = {
  orden: 1,
  activo: true,
  brandKicker: 'JUFRA POMALCA · FRATERNIDAD',
  title: '',
  statusHighlight: '',
  description: '',
  primaryLabel: 'Únete a la fraternidad',
  primaryAction: 'modal-unete',
  secondaryNote: 'Salones de la Parroquia de Pomalca',
  footerNote: 'Domingos 5:00 PM · Pomalca',
  infoTarget: '#mision',
  modalCategoria: 'Encuentros',
  modalSubtitulo: 'Entrada libre',
  modalTitulo: '',
  modalDescripcion: '',
  modalFecha: 'Todos los domingos',
  modalHorario: '17:00 - 19:00',
  modalLugar: 'Salones de la Parroquia de Pomalca',
  modalResponsable: 'Consejo Local · JUFRA Pomalca',
  modalCtaLabel: 'Confirmar asistencia',
  imageUrl: '',
  imageAlt: '',
};

const ACTION_OPTIONS = [
  { value: 'modal-unete', label: 'Abrir formulario "Únete"' },
  { value: '#eventos', label: 'Ir a sección Actividades (#eventos)' },
  { value: '#mision', label: 'Ir a sección Misión (#mision)' },
  { value: '#historia', label: 'Ir a sección Camino / Historia (#historia)' },
  { value: '#nacional', label: 'Ir a sección JUFRA Perú (#nacional)' },
  { value: '/jufra-peru', label: 'Abrir directorio /jufra-peru' },
];

const INFO_TARGETS = [
  { value: '#mision', label: 'Sección Misión y Valores (#mision)' },
  { value: '#historia', label: 'Sección Camino / Historia (#historia)' },
  { value: '#quienes-somos', label: 'Sección Nosotros (#quienes-somos)' },
  { value: '#eventos', label: 'Sección Actividades y Eventos (#eventos)' },
  { value: '#nacional', label: 'Sección JUFRA Perú (#nacional)' },
  { value: '#contacto', label: 'Sección Contacto (#contacto)' },
];

const HeroSlidesManager = () => {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState(null);
  const [form, setForm] = useState(EMPTY_SLIDE);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [orientationHint, setOrientationHint] = useState('');

  const fetchSlides = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/web-config/hero-slides/admin');
      if (res.data?.success) {
        setSlides(res.data.slides || []);
      }
    } catch (err) {
      console.error('Error al cargar slides:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSlides();
  }, [fetchSlides]);

  const openModal = (slide = null) => {
    setSelectedFile(null);
    setOrientationHint('');
    if (slide) {
      setEditingSlide(slide);
      setForm({
        orden: slide.orden ?? 1,
        activo: slide.activo !== false,
        brandKicker: slide.brandKicker || '',
        title: slide.title || '',
        statusHighlight: slide.statusHighlight || '',
        description: slide.description || '',
        primaryLabel: slide.primaryLabel || 'Únete a la fraternidad',
        primaryAction: slide.primaryAction || 'modal-unete',
        secondaryNote: slide.secondaryNote || '',
        footerNote: slide.footerNote || 'Domingos 5:00 PM · Pomalca',
        infoTarget: slide.infoTarget || '#mision',
        modalCategoria: slide.modalCategoria || 'Encuentros',
        modalSubtitulo: slide.modalSubtitulo || '',
        modalTitulo: slide.modalTitulo || '',
        modalDescripcion: slide.modalDescripcion || '',
        modalFecha: slide.modalFecha || '',
        modalHorario: slide.modalHorario || '',
        modalLugar: slide.modalLugar || '',
        modalResponsable: slide.modalResponsable || '',
        modalCtaLabel: slide.modalCtaLabel || 'Confirmar asistencia',
        imageUrl: slide.imageUrl || '',
        imageAlt: slide.imageAlt || '',
      });
      setPreviewUrl(
        slide.imageUrl?.startsWith('/') ? slide.imageUrl : getImageUrl(slide.imageUrl || '')
      );
    } else {
      setEditingSlide(null);
      setForm({
        ...EMPTY_SLIDE,
        orden: slides.length + 1,
      });
      setPreviewUrl('');
    }
    setIsModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setOrientationHint('');
  };

  const handleSaveSlide = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      Swal.fire({ icon: 'warning', title: 'Falta título', text: 'Ingresa el título del slide.', confirmButtonColor: '#c2410c' });
      return;
    }
    if (!selectedFile && !form.imageUrl.trim()) {
      Swal.fire({ icon: 'warning', title: 'Falta imagen', text: 'Sube una imagen o pega una URL.', confirmButtonColor: '#c2410c' });
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        fd.append(k, v === undefined || v === null ? '' : String(v));
      });
      if (selectedFile) {
        fd.append('imageFile', selectedFile);
      }

      if (editingSlide) {
        await api.put(`/web-config/hero-slides/${editingSlide.id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/web-config/hero-slides', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      setIsModalOpen(false);
      await fetchSlides();
      Swal.fire({
        icon: 'success',
        title: editingSlide ? 'Slide actualizado' : 'Slide creado',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar slide',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#c2410c',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSlide = async (slide) => {
    try {
      await api.patch(`/web-config/hero-slides/${slide.id}/toggle`, {
        activo: !slide.activo,
      });
      await fetchSlides();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo cambiar el estado',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#c2410c',
      });
    }
  };

  const handleDeleteSlide = async (slide) => {
    const res = await Swal.fire({
      title: '¿Eliminar slide?',
      text: `Se quitará "${slide.title}" del carrusel de portada.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: '#6b5e54',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });
    if (!res.isConfirmed) return;

    try {
      await api.delete(`/web-config/hero-slides/${slide.id}`);
      await fetchSlides();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al eliminar',
        text: err.response?.data?.message || err.message,
        confirmButtonColor: '#c2410c',
      });
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e8dfd6',
        borderRadius: '16px',
        padding: '24px',
        marginBottom: '2rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#1c140f' }}>
            🎞️ Slides del Carrusel Principal (Portada)
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#6b5e54' }}>
            Sube fotos verticales u horizontales, edita textos, botones y activa o pausa cada slide.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openModal(null)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '9px 16px',
            borderRadius: '10px',
            border: 'none',
            backgroundColor: '#c2410c',
            color: '#ffffff',
            fontSize: '0.84rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <Plus size={16} />
          <span>Nuevo slide</span>
        </button>
      </div>

      {loading ? (
        <p style={{ color: '#6b5e54', fontSize: '0.85rem' }}>Cargando slides...</p>
      ) : slides.length === 0 ? (
        <div
          style={{
            padding: '28px',
            textAlign: 'center',
            backgroundColor: '#fcfaf8',
            borderRadius: '12px',
            border: '1px dashed #dfd3c6',
            color: '#6b5e54',
            fontSize: '0.86rem',
          }}
        >
          No hay slides registrados. Crea el primero para mostrarlo en la portada.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {slides.map((slide) => {
            const thumb = slide.imageUrl?.startsWith('/')
              ? slide.imageUrl
              : getImageUrl(slide.imageUrl);

            return (
              <div
                key={slide.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid #ece3da',
                  backgroundColor: slide.activo ? '#ffffff' : '#faf7f4',
                  opacity: slide.activo ? 1 : 0.72,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 280px' }}>
                  <img
                    src={thumb}
                    alt={slide.title}
                    style={{
                      width: '86px',
                      height: '54px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      border: '1px solid #e4dbd2',
                      flexShrink: 0,
                      backgroundColor: '#120b08',
                    }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          color: '#6b5e54',
                          backgroundColor: '#f3ede6',
                          padding: '2px 7px',
                          borderRadius: '6px',
                        }}
                      >
                        #{slide.orden ?? 0}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: '0.92rem', color: '#1c140f' }}>
                        {slide.title}
                      </span>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: slide.activo ? '#ecfdf5' : '#f3f4f6',
                          color: slide.activo ? '#15803d' : '#6b7280',
                        }}
                      >
                        {slide.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.77rem', color: '#6b5e54', marginTop: '3px' }}>
                      {slide.brandKicker || 'Sin etiqueta'} · Botón: "{slide.primaryLabel || 'Únete'}"
                    </div>
                  </div>
                </div>

                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => handleToggleSlide(slide)}
                    title={slide.activo ? 'Desactivar slide' : 'Activar slide'}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '6px 11px',
                      borderRadius: '8px',
                      border: '1px solid #e4dbd2',
                      backgroundColor: '#fcfaf8',
                      color: '#3f342c',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {slide.activo ? <EyeOff size={14} /> : <Eye size={14} />}
                    <span>{slide.activo ? 'Pausar' : 'Activar'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openModal(slide)}
                    title="Editar slide"
                    style={iconBtnStyle}
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteSlide(slide)}
                    title="Eliminar slide"
                    style={{ ...iconBtnStyle, color: '#b91c1c' }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL CREAR / EDITAR SLIDE */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1300,
            backgroundColor: 'rgba(28, 20, 15, 0.5)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '680px',
              maxHeight: '92vh',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e8dfd6',
              boxShadow: '0 24px 55px rgba(28, 20, 15, 0.28)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 22px',
                borderBottom: '1px solid #f0e8e0',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#1c140f' }}>
                {editingSlide ? 'Editar slide de portada' : 'Nuevo slide de portada'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b5e54', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSaveSlide}
              style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}
            >
              <div style={{ padding: '20px 22px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* Imagen + Preview */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '12px',
                    padding: '12px',
                    borderRadius: '12px',
                    backgroundColor: '#fcfaf8',
                    border: '1px solid #ece3da',
                  }}
                >
                  <div>
                    <label style={labelStyle}>Subir imagen (JPG / PNG / WEBP)</label>
                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '7px',
                        padding: '9px 14px',
                        borderRadius: '9px',
                        border: '1px solid #e4dbd2',
                        backgroundColor: '#ffffff',
                        color: '#2c1e16',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <Upload size={15} />
                      <span>Elegir archivo</span>
                      <input type="file" accept="image/*" onChange={handleFileChange} hidden />
                    </label>
                    <input
                      type="text"
                      style={{ ...inputStyle, marginTop: '8px' }}
                      placeholder="O pega URL de imagen..."
                      value={form.imageUrl}
                      onChange={(e) => {
                        setForm({ ...form, imageUrl: e.target.value });
                        setPreviewUrl(e.target.value);
                      }}
                    />
                  </div>

                  <div
                    style={{
                      position: 'relative',
                      height: '120px',
                      borderRadius: '10px',
                      backgroundColor: '#120b08',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Vista previa"
                        onLoad={(e) => {
                          const img = e.currentTarget;
                          setOrientationHint(
                            img.naturalHeight > img.naturalWidth
                              ? 'Formato vertical (se activará fondo difuminado)'
                              : 'Formato horizontal (pantalla completa)'
                          );
                        }}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <span style={{ color: '#a89a8e', fontSize: '0.78rem' }}>Sin imagen seleccionada</span>
                    )}
                    {orientationHint && (
                      <span
                        style={{
                          position: 'absolute',
                          bottom: '6px',
                          left: '6px',
                          padding: '2px 7px',
                          borderRadius: '6px',
                          backgroundColor: 'rgba(0,0,0,0.72)',
                          color: '#ffffff',
                          fontSize: '0.68rem',
                        }}
                      >
                        {orientationHint}
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: '12px', alignItems: 'end' }}>
                  <div>
                    <label style={labelStyle}>Etiqueta superior (Kicker)</label>
                    <input
                      type="text"
                      style={inputStyle}
                      value={form.brandKicker}
                      onChange={(e) => setForm({ ...form, brandKicker: e.target.value })}
                      placeholder="Ej: JUFRA POMALCA · ENCUENTRO"
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Orden</label>
                    <input
                      type="number"
                      min="1"
                      style={inputStyle}
                      value={form.orden}
                      onChange={(e) => setForm({ ...form, orden: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>Título principal *</label>
                  <input
                    type="text"
                    required
                    style={inputStyle}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Ej: Juventud Franciscana en Camino"
                  />
                </div>

                <div>
                  <label style={labelStyle}>Línea destacada en verde</label>
                  <input
                    type="text"
                    style={inputStyle}
                    value={form.statusHighlight}
                    onChange={(e) => setForm({ ...form, statusHighlight: e.target.value })}
                    placeholder="Ej: Encuentro Semanal Fraterno · Domingos 5:00 PM"
                  />
                </div>

                <div>
                  <label style={labelStyle}>Descripción principal</label>
                  <textarea
                    rows={2}
                    style={inputStyle}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={labelStyle}>Texto del botón principal</label>
                    <input
                      type="text"
                      style={inputStyle}
                      value={form.primaryLabel}
                      onChange={(e) => setForm({ ...form, primaryLabel: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Acción del botón principal</label>
                    <select
                      style={inputStyle}
                      value={form.primaryAction}
                      onChange={(e) => setForm({ ...form, primaryAction: e.target.value })}
                    >
                      {ACTION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={labelStyle}>Nota de ubicación (con pin)</label>
                    <input
                      type="text"
                      style={inputStyle}
                      value={form.secondaryNote}
                      onChange={(e) => setForm({ ...form, secondaryNote: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Destino del botón (i)</label>
                    <select
                      style={inputStyle}
                      value={form.infoTarget}
                      onChange={(e) => setForm({ ...form, infoTarget: e.target.value })}
                    >
                      {INFO_TARGETS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Sección Detalles del Modal (+) */}
                <div
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    backgroundColor: '#faf7f4',
                    border: '1px solid #ece3da',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#c2410c' }}>
                    Ventana rápida del botón (+)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <input
                      type="text"
                      style={inputStyle}
                      placeholder="Categoría (ej: Encuentros)"
                      value={form.modalCategoria}
                      onChange={(e) => setForm({ ...form, modalCategoria: e.target.value })}
                    />
                    <input
                      type="text"
                      style={inputStyle}
                      placeholder="Subtítulo (ej: 30 cupos abiertos)"
                      value={form.modalSubtitulo}
                      onChange={(e) => setForm({ ...form, modalSubtitulo: e.target.value })}
                    />
                  </div>
                  <input
                    type="text"
                    style={inputStyle}
                    placeholder="Título del modal (si queda vacío usa el título del slide)"
                    value={form.modalTitulo}
                    onChange={(e) => setForm({ ...form, modalTitulo: e.target.value })}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <input
                      type="text"
                      style={inputStyle}
                      placeholder="Fecha (ej: Todos los domingos)"
                      value={form.modalFecha}
                      onChange={(e) => setForm({ ...form, modalFecha: e.target.value })}
                    />
                    <input
                      type="text"
                      style={inputStyle}
                      placeholder="Horario (ej: 17:00 - 19:00)"
                      value={form.modalHorario}
                      onChange={(e) => setForm({ ...form, modalHorario: e.target.value })}
                    />
                    <input
                      type="text"
                      style={inputStyle}
                      placeholder="Lugar"
                      value={form.modalLugar}
                      onChange={(e) => setForm({ ...form, modalLugar: e.target.value })}
                    />
                    <input
                      type="text"
                      style={inputStyle}
                      placeholder="Responsable"
                      value={form.modalResponsable}
                      onChange={(e) => setForm({ ...form, modalResponsable: e.target.value })}
                    />
                  </div>
                </div>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: '#1c140f' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.activo)}
                    onChange={(e) => setForm({ ...form, activo: e.target.checked })}
                    style={{ width: '16px', height: '16px', accentColor: '#c2410c' }}
                  />
                  <span>Slide activo y visible en la página principal</span>
                </label>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  padding: '14px 22px',
                  borderTop: '1px solid #f0e8e0',
                  backgroundColor: '#fcfaf8',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '9px',
                    border: '1px solid #e4dbd2',
                    backgroundColor: '#ffffff',
                    color: '#4a3d33',
                    fontSize: '0.84rem',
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
                    padding: '9px 20px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: '#c2410c',
                    color: '#ffffff',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {saving ? 'Guardando...' : editingSlide ? 'Guardar cambios' : 'Crear slide'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const iconBtnStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '32px',
  height: '32px',
  borderRadius: '8px',
  border: '1px solid #e4dbd2',
  backgroundColor: '#ffffff',
  color: '#4a3d33',
  cursor: 'pointer',
};

const labelStyle = {
  display: 'block',
  fontSize: '0.78rem',
  fontWeight: 600,
  color: '#4a3d33',
  marginBottom: '5px',
};

const inputStyle = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '9px',
  border: '1px solid #e4dbd2',
  backgroundColor: '#ffffff',
  color: '#1c140f',
  fontSize: '0.84rem',
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};

export default HeroSlidesManager;
