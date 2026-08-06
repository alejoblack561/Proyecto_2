/**
 * Formatters: presentación de moneda, fechas y porcentajes.
 * Aísla el formato regional (es-CO) del resto de la aplicación.
 */
(function (global) {
  'use strict';

  const currencyFormatter = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });

  function formatCurrency(value) {
    return currencyFormatter.format(Number(value) || 0);
  }

  function formatPercentage(value) {
    return `${Number(value).toFixed(1)}%`;
  }

  function formatDate(isoDate) {
    if (!isoDate) return '';
    const [year, month, day] = isoDate.split('-');
    return `${day}/${month}/${year}`;
  }

  function formatMonthLabel(monthKey) {
    const [year, month] = monthKey.split('-');
    const months = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    return `${months[Number(month) - 1]} ${year}`;
  }

  function capitalize(text) {
    if (!text) return '';
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.Formatters = {
    formatCurrency,
    formatPercentage,
    formatDate,
    formatMonthLabel,
    capitalize
  };
})(window);
