import React from 'react';
import FormacionFormFields from './FormacionFormFields';

const FormacionNewModal = ({ newItem, setNewItem }) => (
  <FormacionFormFields
    item={newItem}
    setItem={setNewItem}
    isEdit={false}
  />
);

export default FormacionNewModal;
