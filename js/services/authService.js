/**
 * AuthService: inicio de sesión, registro de nuevas cuentas y manejo
 * de la sesión activa. La sesión se guarda en localStorage (no
 * sessionStorage) porque el proyecto exige persistencia total: el
 * usuario sigue autenticado aunque cierre y reabra el navegador,
 * hasta que ejecute "Cerrar sesión".
 */
(function (global) {
  'use strict';

  const { StorageService, UserService, UserModel, CategoryService } = global.Finanzas;
  const { STORAGE_KEYS, ROLES } = global.Finanzas.CONFIG;

  function getSession() {
    return StorageService.getItem(STORAGE_KEYS.SESSION, null);
  }

  function isAuthenticated() {
    return getSession() !== null;
  }

  function login(email, password) {
    const user = UserService.getByEmail(email);
    if (!user) {
      throw new Error('No existe una cuenta registrada con ese correo electrónico.');
    }

    const passwordHash = UserModel.simpleHash(password);
    if (passwordHash !== user.passwordHash) {
      throw new Error('La contraseña ingresada es incorrecta.');
    }

    const session = {
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      loginAt: new Date().toISOString()
    };
    StorageService.setItem(STORAGE_KEYS.SESSION, session);
    return session;
  }

  function register({ name, email, password }) {
    const newUser = UserService.register({ name, email, password, role: ROLES.USER });
    CategoryService.seedDefaultsForUser(newUser.id);
    return login(email, password);
  }

  function logout() {
    StorageService.removeItem(STORAGE_KEYS.SESSION);
  }

  function requireSession() {
    const session = getSession();
    if (!session) {
      throw new Error('Sesión inválida o expirada.');
    }
    return session;
  }

  function requireRole(role) {
    const session = requireSession();
    if (session.role !== role) {
      throw new Error('No tiene permisos suficientes para acceder a esta sección.');
    }
    return session;
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.AuthService = {
    getSession,
    isAuthenticated,
    login,
    register,
    logout,
    requireSession,
    requireRole
  };
})(window);
