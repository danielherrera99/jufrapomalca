import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Swal from 'sweetalert2';
import api from '../../config/api';
import { useFraternidad, POMALCA_ID } from '../../context/FraternidadContext';
import MapaPointModal from '../MapaPointModal';

const DEFAULT_CENTER = [-6.769728, -79.773052];

const EMPTY_POINT_FORM = {
  titulo: '',
  lugar: '',
  descripcion: '',
  lat: -6.769728,
  lng: -79.773052,
  esNacional: false,
};

const TYPE_META = {
  evento: {
    label: 'Eventos',
    color: '#d97706',
    tabKey: 'Eventos',
    svgPath:
      '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>',
  },
  anuncio: {
    label: 'Anuncios',
    color: '#c2410c',
    tabKey: 'Anuncios',
    svgPath:
      '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path>',
  },
  servicio: {
    label: 'Servicios',
    color: '#15803d',
    tabKey: 'Servicios',
    svgPath:
      '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path><circle cx="12" cy="10" r="3"></circle>',
  },
};

function buildMarkerIcon(type, isSelected) {
  const meta = TYPE_META[type] || TYPE_META.servicio;
  const size = isSelected ? 38 : 32;
  const border = isSelected ? '3px solid #1e1610' : '2.5px solid #ffffff';
  const shadow = isSelected
    ? '0 4px 12px rgba(30, 22, 16, 0.42), 0 0 0 3px rgba(255,255,255,0.9)'
    : '0 2px 7px rgba(0, 0, 0, 0.28)';

  return L.divIcon({
    className: 'jufra-custom-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${meta.color};border:${border};box-shadow:${shadow};display:flex;align-items:center;justify-content:center;color:#ffffff;transition:all 0.15s ease;">
      <svg width="${isSelected ? 17 : 15}" height="${isSelected ? 17 : 15}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${meta.svgPath}</svg>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    tooltipAnchor: [0, -(size / 2 + 4)],
  });
}

function formatMarkerDate(item) {
  const raw = item.fecha || item.createdAt || item.created_at;
  if (!raw) return '';
  const str = String(raw);
  const datePart = str.includes('T') ? str.split('T')[0] : str.slice(0, 10);
  const hora = item.hora ? ` · ${item.hora}` : '';
  return `${datePart}${hora}`;
}

const MapViewportController = ({ selectedMarker, markers, fitNonce, onZoomChange }) => {
  const map = useMap();

  useMapEvents({
    zoomend() {
      if (onZoomChange) onZoomChange(map.getZoom());
    },
  });

  useEffect(() => {
    if (selectedMarker && selectedMarker.lat && selectedMarker.lng) {
      map.flyTo([selectedMarker.lat, selectedMarker.lng], Math.max(map.getZoom(), 14), {
        duration: 0.45,
      });
    }
  }, [selectedMarker?.uid, map]);

  useEffect(() => {
    if (fitNonce === 0) return;
    if (markers && markers.length > 1) {
      const bounds = L.latLngBounds(markers.map((m) => [m.lat, m.lng]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15, animate: true });
    } else if (markers && markers.length === 1) {
      map.flyTo([markers[0].lat, markers[0].lng], 14, { duration: 0.45 });
    } else {
      map.flyTo(DEFAULT_CENTER, 13, { duration: 0.45 });
    }
  }, [fitNonce, map]);

  return null;
};

const SearchIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#9a8d82"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0 }}
  >
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const MapaView = ({ user, ActivityIndicator, setActiveTab }) => {
  const storedUser = useMemo(() => {
    if (user) return user;
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, [user]);

  const esSuperAdmin = ['superadmin', 'admin_nacional'].includes(storedUser?.rol);
  const esConsejo =
    esSuperAdmin ||
    ['admin', 'consejo'].includes(storedUser?.rol) ||
    ['coordinador', 'vice-coordinador', 'secretario', 'tesorero', 'formador', 'animador'].includes(
      storedUser?.cargo
    );

  const { selectedFraternidadId, activeFraternidad, fraternidades } = useFraternidad();

  const [rawData, setRawData] = useState({ eventos: [], anuncios: [], servicios: [] });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('todos'); // 'todos' | 'evento' | 'anuncio' | 'servicio'
  const [selectedUid, setSelectedUid] = useState(null);
  const [fitNonce, setFitNonce] = useState(0);
  const [currentZoom, setCurrentZoom] = useState(13);

  const [isPointModalOpen, setIsPointModalOpen] = useState(false);
  const [pointForm, setPointForm] = useState(EMPTY_POINT_FORM);
  const [savingPoint, setSavingPoint] = useState(false);

  const fratMap = useMemo(() => {
    const map = {};
    (fraternidades || []).forEach((f) => {
      map[f.id] = f.nombre;
    });
    map[POMALCA_ID] = map[POMALCA_ID] || 'JUFRA Pomalca';
    return map;
  }, [fraternidades]);

  const headerFratTitle = useMemo(() => {
    if (selectedFraternidadId === 'all-peru' || selectedFraternidadId === 'all') {
      return 'todo el Perú';
    }
    return (
      activeFraternidad?.nombre ||
      fratMap[selectedFraternidadId] ||
      fratMap[storedUser?.fraternidadId] ||
      'JUFRA Pomalca'
    );
  }, [selectedFraternidadId, activeFraternidad, fratMap, storedUser]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [eventosRes, anunciosRes, serviciosRes] = await Promise.all([
        api.get('/eventos'),
        api.get('/anuncios'),
        api.get('/servicios'),
      ]);
      setRawData({
        eventos: eventosRes.data.eventos || [],
        anuncios: anunciosRes.data.anuncios || [],
        servicios: serviciosRes.data.servicios || [],
      });
      setFitNonce((n) => n + 1);
    } catch (error) {
      console.error('Error fetching mapa data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedFraternidadId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const handleFratChange = () => fetchData();
    window.addEventListener('fraternidad_changed', handleFratChange);
    return () => window.removeEventListener('fraternidad_changed', handleFratChange);
  }, [fetchData]);

  const allMarkers = useMemo(() => {
    const list = [];

    (rawData.eventos || []).forEach((ev) => {
      const lat = parseFloat(ev.ubicacion?.lat ?? ev.latitud);
      const lng = parseFloat(ev.ubicacion?.lng ?? ev.longitud);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        list.push({
          uid: `evento-${ev._id || ev.id}`,
          type: 'evento',
          lat,
          lng,
          titulo: ev.titulo,
          lugar: ev.lugar || 'Ubicación del evento',
          submeta: [ev.tipo || 'Evento', formatMarkerDate(ev)].filter(Boolean).join(' · '),
          descripcion: ev.descripcion || '',
          raw: ev,
        });
      }
    });

    (rawData.anuncios || []).forEach((an) => {
      const lat = parseFloat(an.ubicacion?.lat ?? an.latitud);
      const lng = parseFloat(an.ubicacion?.lng ?? an.longitud);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        list.push({
          uid: `anuncio-${an._id || an.id}`,
          type: 'anuncio',
          lat,
          lng,
          titulo: an.titulo,
          lugar: an.lugar || 'Punto de comunicado',
          submeta: [an.categoria || 'Anuncio', formatMarkerDate(an)].filter(Boolean).join(' · '),
          descripcion: an.contenido || '',
          raw: an,
        });
      }
    });

    (rawData.servicios || []).forEach((sv) => {
      const lat = parseFloat(sv.ubicacion?.lat ?? sv.latitud);
      const lng = parseFloat(sv.ubicacion?.lng ?? sv.longitud);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        list.push({
          uid: `servicio-${sv._id || sv.id}`,
          type: 'servicio',
          lat,
          lng,
          titulo: sv.titulo,
          lugar: sv.lugar || 'Sede o punto fraterno',
          submeta: ['Servicio fraterno', formatMarkerDate(sv)].filter(Boolean).join(' · '),
          descripcion: sv.descripcion || '',
          raw: sv,
        });
      }
    });

    return list;
  }, [rawData]);

  const counts = useMemo(() => {
    return {
      todos: allMarkers.length,
      eventos: allMarkers.filter((m) => m.type === 'evento').length,
      anuncios: allMarkers.filter((m) => m.type === 'anuncio').length,
      servicios: allMarkers.filter((m) => m.type === 'servicio').length,
    };
  }, [allMarkers]);

  const filteredMarkers = useMemo(() => {
    const byType =
      typeFilter === 'todos' ? allMarkers : allMarkers.filter((m) => m.type === typeFilter);

    if (!searchTerm.trim()) return byType;

    const normalize = (str) =>
      typeof str === 'string'
        ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        : '';
    const term = normalize(searchTerm).trim();

    return byType.filter((m) =>
      normalize(`${m.titulo} ${m.lugar} ${m.descripcion} ${m.submeta}`).includes(term)
    );
  }, [allMarkers, typeFilter, searchTerm]);

  const selectedMarker = useMemo(() => {
    if (filteredMarkers.length === 0) return null;
    return filteredMarkers.find((m) => m.uid === selectedUid) || filteredMarkers[0];
  }, [filteredMarkers, selectedUid]);

  const handleSavePoint = async (e) => {
    e.preventDefault();
    if (!pointForm.titulo.trim()) return;
    setSavingPoint(true);
    try {
      const response = await api.post('/servicios', {
        titulo: pointForm.titulo.trim(),
        lugar: pointForm.lugar.trim() || 'Pomalca',
        descripcion: pointForm.descripcion.trim() || 'Punto pastoral registrado en el mapa.',
        fecha: new Date().toISOString().split('T')[0],
        cupoMaximo: 0,
        lat: Number(pointForm.lat),
        lng: Number(pointForm.lng),
        esNacional: Boolean(pointForm.esNacional),
      });
      const created = response.data?.servicio;
      setIsPointModalOpen(false);
      setPointForm(EMPTY_POINT_FORM);
      await fetchData();
      if (created) {
        setTypeFilter('todos');
        setSelectedUid(`servicio-${created._id || created.id}`);
      }
      Swal.fire({
        icon: 'success',
        title: 'Punto guardado',
        text: 'La ubicación ya aparece en el mapa pastoral.',
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo guardar el punto',
        text: error.response?.data?.message || error.message,
      });
    } finally {
      setSavingPoint(false);
    }
  };

  const tabs = [
    { key: 'todos', label: `Todos (${counts.todos})` },
    { key: 'evento', label: `Eventos (${counts.eventos})` },
    { key: 'anuncio', label: `Anuncios (${counts.anuncios})` },
    { key: 'servicio', label: `Servicios (${counts.servicios})` },
  ];

  const selectedMeta = selectedMarker ? TYPE_META[selectedMarker.type] || TYPE_META.servicio : null;

  return (
    <div className="fade-in" style={{ paddingBottom: '2rem' }}>
      <style>{`
        .mapa-layout-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.85fr) minmax(320px, 1fr);
          gap: 1.1rem;
          align-items: stretch;
        }
        @media (max-width: 980px) {
          .mapa-layout-grid {
            grid-template-columns: 1fr;
          }
        }
        .leaflet-tooltip.jufra-map-pill {
          background-color: #1e1610;
          color: #ffffff;
          border: none;
          border-radius: 7px;
          padding: 4px 10px;
          font-size: 0.76rem;
          font-weight: 700;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.22);
          white-space: nowrap;
        }
        .leaflet-tooltip.jufra-map-pill::before {
          border-top-color: #1e1610;
        }
        .jufra-custom-pin {
          background: transparent !important;
          border: none !important;
        }
      `}</style>

      {/* Cabecera */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.1rem',
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: '1.55rem',
              fontWeight: 800,
              color: '#1e1610',
              letterSpacing: '-0.02em',
            }}
          >
            Mapa Pastoral y de Actividades · {headerFratTitle}
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#7a6f67' }}>
            Geolocalización de eventos, anuncios y puntos de servicio fraterno en {headerFratTitle}.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#ffffff',
              border: '1px solid #e6ddd3',
              borderRadius: '10px',
              padding: '0 12px',
              height: '40px',
              minWidth: '240px',
            }}
          >
            <SearchIcon />
            <input
              type="text"
              placeholder="Buscar parroquia, sede o evento..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: '0.88rem',
                color: '#1e1610',
                width: '100%',
                padding: 0,
              }}
            />
          </div>

          {esConsejo && (
            <button
              type="button"
              onClick={() => {
                setPointForm(EMPTY_POINT_FORM);
                setIsPointModalOpen(true);
              }}
              style={{
                backgroundColor: '#c2410c',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '0 16px',
                height: '40px',
                fontWeight: 700,
                fontSize: '0.88rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 1px 3px rgba(194, 65, 12, 0.25)',
              }}
            >
              <span>+</span>
              <span>Nuevo punto</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs + Contador */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.15rem',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            gap: '4px',
            backgroundColor: '#f4efe9',
            border: '1px solid #e8dfd6',
            borderRadius: '11px',
            padding: '4px',
          }}
        >
          {tabs.map((tab) => {
            const isActive = typeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setTypeFilter(tab.key)}
                style={{
                  border: 'none',
                  borderRadius: '8px',
                  padding: '6px 13px',
                  fontSize: '0.82rem',
                  fontWeight: isActive ? 700 : 600,
                  backgroundColor: isActive ? '#2c1e16' : 'transparent',
                  color: isActive ? '#ffffff' : '#5c5047',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div style={{ fontSize: '0.84rem', color: '#7a6f67' }}>
          Mostrando <strong style={{ color: '#1e1610' }}>{filteredMarkers.length}</strong>{' '}
          ubicaciones en mapa
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#7a6f67' }}>
          {ActivityIndicator ? <ActivityIndicator /> : <div className="spinner" />}
          <div style={{ marginTop: '0.75rem' }}>Cargando ubicaciones del mapa...</div>
        </div>
      ) : (
        <div className="mapa-layout-grid">
          {/* Izquierda: Mapa real Leaflet + barra de leyenda */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e8dfd6',
              borderRadius: '16px',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 1px 3px rgba(44, 30, 22, 0.03)',
            }}
          >
            <div style={{ position: 'relative', height: '500px', width: '100%' }}>
              <MapContainer
                center={selectedMarker ? [selectedMarker.lat, selectedMarker.lng] : DEFAULT_CENTER}
                zoom={13}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                <MapViewportController
                  selectedMarker={selectedMarker}
                  markers={filteredMarkers}
                  fitNonce={fitNonce}
                  onZoomChange={setCurrentZoom}
                />

                {filteredMarkers.map((marker) => {
                  const isSelected = selectedMarker?.uid === marker.uid;
                  const shortTitle =
                    marker.titulo && marker.titulo.length > 26
                      ? `${marker.titulo.slice(0, 24)}...`
                      : marker.titulo;

                  return (
                    <Marker
                      key={marker.uid}
                      position={[marker.lat, marker.lng]}
                      icon={buildMarkerIcon(marker.type, isSelected)}
                      zIndexOffset={isSelected ? 500 : 0}
                      eventHandlers={{
                        click: () => setSelectedUid(marker.uid),
                      }}
                    >
                      {isSelected && (
                        <Tooltip
                          direction="top"
                          offset={[0, -6]}
                          opacity={1}
                          permanent
                          className="jufra-map-pill"
                        >
                          {shortTitle}
                        </Tooltip>
                      )}
                    </Marker>
                  );
                })}
              </MapContainer>

              <button
                type="button"
                onClick={() => setFitNonce((n) => n + 1)}
                title="Centrar todos los puntos"
                aria-label="Centrar todos los puntos"
                style={{
                  position: 'absolute',
                  top: '82px',
                  left: '10px',
                  zIndex: 800,
                  width: '32px',
                  height: '32px',
                  borderRadius: '6px',
                  backgroundColor: '#ffffff',
                  border: '2px solid rgba(0, 0, 0, 0.2)',
                  color: '#3b3029',
                  fontSize: '1rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
                }}
              >
                ↺
              </button>
            </div>

            {/* Leyenda inferior */}
            <div
              style={{
                padding: '0.75rem 1.15rem',
                borderTop: '1px solid #efe7de',
                backgroundColor: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                fontSize: '0.78rem',
                color: '#5c5047',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '1.1rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: '#d97706',
                    }}
                  />
                  Eventos ({counts.eventos})
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: '#c2410c',
                    }}
                  />
                  Anuncios ({counts.anuncios})
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: '#15803d',
                    }}
                  />
                  Servicios y Sedes ({counts.servicios})
                </span>
              </div>

              <span style={{ color: '#8a7e75', fontSize: '0.76rem' }}>Zoom {currentZoom}x</span>
            </div>
          </div>

          {/* Derecha: Tarjeta detalle + Ubicaciones registradas */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 }}>
            {/* Detalle del punto seleccionado */}
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e8dfd6',
                borderRadius: '14px',
                padding: '1.15rem 1.25rem',
                boxShadow: '0 1px 3px rgba(44, 30, 22, 0.03)',
              }}
            >
              {selectedMarker && selectedMeta ? (
                <>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '6px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: selectedMeta.color,
                      }}
                    >
                      {selectedMeta.label}
                    </span>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        color: '#8a7e75',
                        fontFamily: 'monospace',
                      }}
                    >
                      {selectedMarker.lat.toFixed(4)}, {selectedMarker.lng.toFixed(4)}
                    </span>
                  </div>

                  <h3
                    style={{
                      margin: '0 0 8px 0',
                      fontSize: '1.12rem',
                      fontWeight: 800,
                      color: '#1e1610',
                      lineHeight: 1.3,
                    }}
                  >
                    {selectedMarker.titulo}
                  </h3>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.82rem',
                      color: '#5c5047',
                    }}
                  >
                    <span style={{ color: '#c2410c' }}>📍</span>
                    <span>{selectedMarker.lugar}</span>
                  </div>

                  {selectedMarker.submeta && (
                    <div
                      style={{
                        fontSize: '0.78rem',
                        color: '#8a7e75',
                        marginTop: '4px',
                      }}
                    >
                      {selectedMarker.submeta}
                    </div>
                  )}

                  {selectedMarker.descripcion && (
                    <p
                      style={{
                        margin: '0.85rem 0 0 0',
                        paddingTop: '0.8rem',
                        borderTop: '1px solid #f1eae2',
                        fontSize: '0.86rem',
                        lineHeight: 1.55,
                        color: '#4a3f37',
                      }}
                    >
                      {selectedMarker.descripcion}
                    </p>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                      marginTop: '1rem',
                    }}
                  >
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${selectedMarker.lat},${selectedMarker.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        backgroundColor: '#c2410c',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '9px',
                        padding: '0.52rem 0.95rem',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <span>↗ Abrir en Google Maps</span>
                    </a>

                    {setActiveTab && (
                      <button
                        type="button"
                        onClick={() => setActiveTab(selectedMeta.tabKey)}
                        style={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #dfd6cd',
                          color: '#3b3029',
                          borderRadius: '9px',
                          padding: '0.5rem 0.95rem',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Ver módulo
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem', color: '#7a6f67', fontSize: '0.9rem' }}>
                  No hay ubicaciones registradas con los filtros actuales.
                </div>
              )}
            </div>

            {/* Lista de ubicaciones registradas */}
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e8dfd6',
                borderRadius: '14px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                boxShadow: '0 1px 3px rgba(44, 30, 22, 0.03)',
              }}
            >
              <div
                style={{
                  padding: '0.85rem 1.15rem',
                  borderBottom: '1px solid #efe7de',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#1e1610' }}>
                  Ubicaciones registradas
                </span>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#8a7e75' }}>
                  {filteredMarkers.length}
                </span>
              </div>

              <div style={{ maxHeight: '265px', overflowY: 'auto' }}>
                {filteredMarkers.length === 0 ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', color: '#8a7e75', fontSize: '0.84rem' }}>
                    Sin puntos para mostrar.
                  </div>
                ) : (
                  filteredMarkers.map((item) => {
                    const isSelected = selectedMarker?.uid === item.uid;
                    const meta = TYPE_META[item.type] || TYPE_META.servicio;
                    return (
                      <button
                        key={item.uid}
                        type="button"
                        onClick={() => setSelectedUid(item.uid)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          border: 'none',
                          borderBottom: '1px solid #f4ede6',
                          backgroundColor: isSelected ? '#f2ebe3' : '#ffffff',
                          padding: '0.72rem 1.1rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '10px',
                          transition: 'background-color 0.12s ease',
                        }}
                      >
                        <span
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: meta.color,
                            marginTop: '6px',
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontSize: '0.84rem',
                              fontWeight: 700,
                              color: '#1e1610',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {item.titulo}
                          </div>
                          <div
                            style={{
                              fontSize: '0.76rem',
                              color: '#7a6f67',
                              marginTop: '2px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {meta.label} · {item.lugar}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Registrar punto en mapa */}
      <MapaPointModal
        isOpen={isPointModalOpen}
        onClose={() => setIsPointModalOpen(false)}
        form={pointForm}
        setForm={setPointForm}
        onSubmit={handleSavePoint}
        saving={savingPoint}
      />
    </div>
  );
};

export default MapaView;
