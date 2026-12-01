import React from 'react';
import EventoFormFields from './EventoFormFields';

const EventosEditModal = ({
  selectedItem,
  setSelectedItem,
  MapPicker,
  getSafeDateForInput,
}) => (
  <EventoFormFields
    item={selectedItem}
    setItem={setSelectedItem}
    MapPicker={MapPicker}
    getSafeDateForInput={getSafeDateForInput}
    isEdit={true}
  />
);

export default EventosEditModal;
