// src/config/gemini.js
// Gestor opcional de API Key propia del usuario (el flujo principal usa el proxy seguro /api/ia/* en el servidor)

export const getGeminiApiKey = () => {
  try {
    const localKey = localStorage.getItem('gemini_api_key');
    if (localKey && localKey.trim().length > 10) {
      return localKey.trim();
    }
  } catch (e) {
    // LocalStorage no disponible o restringido
  }

  return '';
};
