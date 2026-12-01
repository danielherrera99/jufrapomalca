import React from 'react';
import AnuncioFormFields from './AnuncioFormFields';

const AnunciosNewModal = ({ newItem, setNewItem, MapPicker }) => (
  <AnuncioFormFields
    item={newItem}
    setItem={setNewItem}
    MapPicker={MapPicker}
    isEdit={false}
  />
);

export default AnunciosNewModal;
