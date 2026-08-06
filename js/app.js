/**
 * App: arranque de la aplicación y protección de rutas.
 * Se ejecuta en cada página (index.html, dashboard.html, admin.html).
 * Lee el atributo data-page del <body> para saber qué página es y
 * decide si debe redirigir según la sesión y el rol actuales.
 *
 * Este es el "portero" de la aplicación: ninguna vista de usuario o
 * administrador se renderiza sin pasar primero por este guard.
 */
(function (global) {
  'use strict';

  const { AuthService, SeedData, UI } = global.Finanzas;
  const { ROLES } = global.Finanzas.CONFIG;

  const PAGES = {
    LOGIN: 'login',
    DASHBOARD: 'dashboard',
    ADMIN: 'admin'
  };

  function redirectHome(session) {
    if (session.role === ROLES.ADMIN) {
      window.location.replace('admin.html');
    } else {
      window.location.replace('dashboard.html');
    }
  }

  function guardPage(page) {
    const session = AuthService.getSession();

    if (page === PAGES.LOGIN) {
      if (session) {
        redirectHome(session);
      }
      return null;
    }

    if (!session) {
      window.location.replace('index.html');
      return null;
    }

    if (page === PAGES.DASHBOARD && session.role !== ROLES.USER) {
      window.location.replace('admin.html');
      return null;
    }

    if (page === PAGES.ADMIN && session.role !== ROLES.ADMIN) {
      window.location.replace('dashboard.html');
      return null;
    }

    return session;
  }

  function wireCommonNavbar(session) {
    const userNameEl = document.querySelector('[data-user-name]');
    if (userNameEl && session) {
      userNameEl.textContent = session.name;
    }

    const logoutButtons = document.querySelectorAll('[data-action="logout"]');
    logoutButtons.forEach((button) => {
      button.addEventListener('click', () => {
        AuthService.logout();
        window.location.replace('index.html');
      });
    });
  }

  function init(page, onReady) {
    document.addEventListener('DOMContentLoaded', () => {
      try {
        SeedData.run();
      } catch (error) {
        console.error('Error inicializando datos de ejemplo:', error);
        UI.showError('No se pudo inicializar el almacenamiento local del navegador.');
        return;
      }

      const session = guardPage(page);
      if (page !== PAGES.LOGIN && !session) {
        return;
      }

      wireCommonNavbar(session);

      if (typeof onReady === 'function') {
        onReady(session);
      }
    });
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.App = { init, PAGES };
})(window);
