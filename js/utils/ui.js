/**
 * UI: helpers de presentación compartidos (toasts de éxito/error y
 * render de badges de estado). Mantiene fuera de los controladores el
 * detalle de cómo se muestra un mensaje al usuario.
 */
(function (global) {
  'use strict';

  function getOrCreateToastContainer() {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container position-fixed top-0 end-0 p-3';
      container.style.zIndex = '1080';
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, variant) {
    const container = getOrCreateToastContainer();
    const toastEl = document.createElement('div');
    toastEl.className = `toast align-items-center text-bg-${variant} border-0`;
    toastEl.setAttribute('role', 'alert');
    toastEl.setAttribute('aria-live', 'assertive');
    toastEl.setAttribute('aria-atomic', 'true');
    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body">${message}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Cerrar"></button>
      </div>`;
    container.appendChild(toastEl);
    const toast = new bootstrap.Toast(toastEl, { delay: 4000 });
    toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
    toast.show();
  }

  function showSuccess(message) {
    showToast(message, 'success');
  }

  function showError(message) {
    showToast(message, 'danger');
  }

  function showWarning(message) {
    showToast(message, 'warning');
  }

  function budgetAlertVariant(percentage) {
    const { BUDGET_ALERT_THRESHOLDS } = global.Finanzas.CONFIG;
    if (percentage >= BUDGET_ALERT_THRESHOLDS.DANGER) return 'danger';
    if (percentage >= BUDGET_ALERT_THRESHOLDS.WARNING) return 'warning';
    return 'success';
  }

  /**
   * Muestra el modal de confirmación #confirm-modal (debe existir en la
   * página) y ejecuta onConfirm solo si el usuario acepta. Evita usar
   * window.confirm para mantener una apariencia consistente con Bootstrap.
   */
  function confirmAction(message, onConfirm) {
    const modalEl = document.getElementById('confirm-modal');
    if (!modalEl) {
      if (window.confirm(message)) { // eslint-disable-line no-alert
        onConfirm();
      }
      return;
    }

    const bodyEl = modalEl.querySelector('[data-confirm-message]');
    if (bodyEl) {
      bodyEl.textContent = message;
    }

    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    const confirmButton = modalEl.querySelector('[data-action="confirm-accept"]');

    const handler = () => {
      modal.hide();
      confirmButton.removeEventListener('click', handler);
      onConfirm();
    };
    confirmButton.addEventListener('click', handler);
    modal.show();
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.UI = {
    showSuccess,
    showError,
    showWarning,
    budgetAlertVariant,
    confirmAction
  };
})(window);
