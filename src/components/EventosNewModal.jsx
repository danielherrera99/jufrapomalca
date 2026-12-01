import React from 'react';
import EventoFormFields from './EventoFormFields';

const EventosNewModal = ({ newItem, setNewItem, MapPicker }) => (
  <EventoFormFields
    item={newItem}
    setItem={setNewItem}
    MapPicker={MapPicker}
    isEdit={false}
  />
);

export default EventosNewModal;
