import React from 'react';
import CantoFormFields from './CantoFormFields';

const CantosEditModal = ({ selectedItem, setSelectedItem }) => {
  return <CantoFormFields item={selectedItem} setItem={setSelectedItem} isEdit={true} />;
};

export default CantosEditModal;
