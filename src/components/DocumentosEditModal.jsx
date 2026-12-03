import React from 'react';
import DocumentoFormFields from './DocumentoFormFields';

const DocumentosEditModal = ({ selectedItem, setSelectedItem }) => (
  <DocumentoFormFields
    item={selectedItem}
    setItem={setSelectedItem}
    isEdit={true}
  />
);

export default DocumentosEditModal;
