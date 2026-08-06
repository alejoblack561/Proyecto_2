/**
 * LoginController: wiring de la página de inicio de sesión y registro.
 * No contiene reglas de negocio: delega en AuthService y solo traduce
 * eventos del DOM en llamadas de servicio y mensajes de UI.
 */
(function (global) {
  'use strict';

  const { App, AuthService, Validators, UI } = global.Finanzas;

  function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
      const session = AuthService.login(email, password);
      UI.showSuccess(`Bienvenido, ${session.name}.`);
      setTimeout(() => {
        window.location.href = session.role === 'admin' ? 'admin.html' : 'dashboard.html';
      }, 400);
    } catch (error) {
      UI.showError(error.message);
    }
  }

  function handleRegister(event) {
    event.preventDefault();
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const passwordConfirm = document.getElementById('register-password-confirm').value;

    const nameCheck = Validators.required(name, 'Nombre');
    if (!nameCheck.valid) {
      UI.showError(nameCheck.message);
      return;
    }

    if (password !== passwordConfirm) {
      UI.showError('Las contraseñas no coinciden.');
      return;
    }

    try {
      const session = AuthService.register({ name, email, password });
      UI.showSuccess('Cuenta creada correctamente. Iniciando sesión...');
      setTimeout(() => {
        window.location.href = session.role === 'admin' ? 'admin.html' : 'dashboard.html';
      }, 400);
    } catch (error) {
      UI.showError(error.message);
    }
  }

  App.init(App.PAGES.LOGIN, () => {
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
  });
})(window);
