import React from 'react';
import FormacionFormFields from './FormacionFormFields';

const FormacionEditModal = ({ selectedItem, setSelectedItem }) => (
  <FormacionFormFields
    item={selectedItem}
    setItem={setSelectedItem}
    isEdit={true}
  />
);

export default FormacionEditModal;
