import React, { useRef, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';

const RecenterMap = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    const nLat = parseFloat(lat);
    const nLng = parseFloat(lng);
    if (!isNaN(nLat) && !isNaN(nLng)) {
      map.setView([nLat, nLng], map.getZoom(), { animate: true });
    }
  }, [lat, lng, map]);
  return null;
};

const LocationListener = ({ onChange }) => {
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const handlers = useMemo(() => ({
    click(e) {
      if (onChangeRef.current) {
        onChangeRef.current(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      }
    }
  }), []);

  useMapEvents(handlers);
  return null;
};

const MapPicker = ({ lat, lng, onChange, height = '230px', showCoordsBadge = false }) => {
  const defaultPosition = [-6.769728, -79.773052];
  const position = useMemo(() => [lat || defaultPosition[0], lng || defaultPosition[1]], [lat, lng]);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const newPos = marker.getLatLng();
          if (onChangeRef.current) {
            onChangeRef.current(Number(newPos.lat.toFixed(6)), Number(newPos.lng.toFixed(6)));
          }
        }
      },
    }),
    []
  );

  const hasCoords = lat !== null && lat !== undefined && lng !== null && lng !== undefined && !isNaN(parseFloat(lat)) && !isNaN(parseFloat(lng));

  return (
    <div style={{ height, width: '100%', borderRadius: '10px', overflow: 'hidden', border: '1px solid #dfd6cd', marginTop: '0.45rem', position: 'relative' }}>
      <MapContainer center={position} zoom={14} style={{ height: '100%', width: '100%' }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <RecenterMap lat={lat} lng={lng} />
        <LocationListener onChange={onChange} />
        {hasCoords && (
          <Marker 
            position={[parseFloat(lat), parseFloat(lng)]} 
            draggable={true}
            eventHandlers={eventHandlers}
            ref={markerRef}
          />
        )}
      </MapContainer>
      {showCoordsBadge && hasCoords ? (
        <>
          <div
            style={{
              position: 'absolute',
              bottom: '10px',
              left: '10px',
              backgroundColor: 'rgba(255, 255, 255, 0.94)',
              color: '#4a3f37',
              border: '1px solid #e5dcd3',
              padding: '4px 10px',
              fontSize: '0.75rem',
              fontFamily: 'monospace',
              borderRadius: '6px',
              zIndex: 1000,
              pointerEvents: 'none',
              fontWeight: 600,
              boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
            }}
          >
            {Number(lat).toFixed(4)}, {Number(lng).toFixed(4)}
          </div>
          <div
            style={{
              position: 'absolute',
              bottom: '10px',
              right: '10px',
              backgroundColor: 'rgba(255, 255, 255, 0.94)',
              color: '#6b5e54',
              border: '1px solid #e5dcd3',
              padding: '4px 10px',
              fontSize: '0.72rem',
              borderRadius: '6px',
              zIndex: 1000,
              pointerEvents: 'none',
              fontWeight: 500,
              boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
            }}
          >
            Haz clic para ubicar el pin
          </div>
        </>
      ) : (
        <div style={{ position: 'absolute', background: 'rgba(0,0,0,0.7)', color: 'white', padding: '6px 12px', bottom: '10px', left: '10px', fontSize: '11px', borderRadius: '6px', zIndex: 1000, pointerEvents: 'none', fontWeight: 'bold' }}>
          📍 Arrastra el pin o haz clic en cualquier lugar
        </div>
      )}
    </div>
  );
};

export default React.memo(MapPicker);
