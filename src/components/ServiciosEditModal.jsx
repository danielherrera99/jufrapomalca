import React from 'react';
import ServicioFormFields from './ServicioFormFields';

const ServiciosEditModal = ({ selectedItem, setSelectedItem, MapPicker }) => (
  <ServicioFormFields
    item={selectedItem}
    setItem={setSelectedItem}
    MapPicker={MapPicker}
    isEdit={true}
  />
);

export default ServiciosEditModal;
