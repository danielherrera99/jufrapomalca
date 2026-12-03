import React from 'react';
import ServicioFormFields from './ServicioFormFields';

const ServiciosNewModal = ({ newItem, setNewItem, MapPicker }) => (
  <ServicioFormFields
    item={newItem}
    setItem={setNewItem}
    MapPicker={MapPicker}
    isEdit={false}
  />
);

export default ServiciosNewModal;
