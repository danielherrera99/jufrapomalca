import React from 'react';
import CantoFormFields from './CantoFormFields';

const CantosNewModal = ({ newItem, setNewItem }) => {
  return <CantoFormFields item={newItem} setItem={setNewItem} isEdit={false} />;
};

export default CantosNewModal;
