import React from 'react';
import DocumentoFormFields from './DocumentoFormFields';

const DocumentosNewModal = ({ newItem, setNewItem }) => (
  <DocumentoFormFields
    item={newItem}
    setItem={setNewItem}
    isEdit={false}
  />
);

export default DocumentosNewModal;
