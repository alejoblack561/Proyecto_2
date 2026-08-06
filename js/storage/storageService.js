/**
 * StorageService: única puerta de entrada a localStorage.
 *
 * Por qué existe: ningún otro módulo debe llamar directamente a
 * localStorage.getItem/setItem. Centralizar el acceso permite:
 *  - Serializar/deserializar JSON en un solo lugar.
 *  - Capturar errores (cuota excedida, JSON corrupto, localStorage
 *    deshabilitado en el navegador) sin romper la aplicación.
 *  - Cambiar el mecanismo de persistencia en el futuro sin tocar
 *    servicios ni controladores (principio de inversión de dependencias).
 */
(function (global) {
  'use strict';

  function isAvailable() {
    try {
      const testKey = '__finanzas_storage_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch (error) {
      return false;
    }
  }

  function getItem(key, fallback) {
    if (!isAvailable()) {
      return fallback;
    }
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null || raw === undefined) {
        return fallback;
      }
      return JSON.parse(raw);
    } catch (error) {
      console.error(`StorageService: no se pudo leer la clave "${key}".`, error);
      return fallback;
    }
  }

  function setItem(key, value) {
    if (!isAvailable()) {
      throw new Error('El almacenamiento local no está disponible en este navegador.');
    }
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`StorageService: no se pudo escribir la clave "${key}".`, error);
      if (error && error.name === 'QuotaExceededError') {
        throw new Error('Se alcanzó el límite de almacenamiento del navegador.');
      }
      throw new Error('Ocurrió un error al guardar la información localmente.');
    }
  }

  function removeItem(key) {
    if (!isAvailable()) {
      return;
    }
    window.localStorage.removeItem(key);
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.StorageService = {
    isAvailable,
    getItem,
    setItem,
    removeItem,
    generateId
  };
})(window);
