import React from 'react';
import AnuncioFormFields from './AnuncioFormFields';

const AnunciosEditModal = ({ selectedItem, setSelectedItem, MapPicker }) => (
  <AnuncioFormFields
    item={selectedItem}
    setItem={setSelectedItem}
    MapPicker={MapPicker}
    isEdit={true}
  />
);

export default AnunciosEditModal;
