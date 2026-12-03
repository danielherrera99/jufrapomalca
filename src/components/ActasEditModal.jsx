import React from 'react';
import ActaFormFields from './ActaFormFields';

const ActasEditModal = ({ selectedItem, setSelectedItem, getSafeDateForInput }) => (
  <ActaFormFields
    item={selectedItem}
    setItem={setSelectedItem}
    getSafeDateForInput={getSafeDateForInput}
  />
);

export default ActasEditModal;
