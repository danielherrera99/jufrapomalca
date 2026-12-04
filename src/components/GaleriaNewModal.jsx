import React from 'react';
import GaleriaFormFields from './GaleriaFormFields';

const GaleriaNewModal = ({ newItem, setNewItem, isEdit = false }) => (
  <GaleriaFormFields item={newItem} setItem={setNewItem} isEdit={isEdit} />
);

export default GaleriaNewModal;
