/**
 * UserService: acceso a la colección de usuarios en localStorage.
 * Es la única capa que lee/escribe la clave STORAGE_KEYS.USERS.
 */
(function (global) {
  'use strict';

  const { StorageService, UserModel } = global.Finanzas;
  const { STORAGE_KEYS } = global.Finanzas.CONFIG;

  function getAll() {
    return StorageService.getItem(STORAGE_KEYS.USERS, []);
  }

  function saveAll(users) {
    StorageService.setItem(STORAGE_KEYS.USERS, users);
  }

  function getById(userId) {
    return getAll().find((user) => user.id === userId) || null;
  }

  function getByEmail(email) {
    const normalized = String(email).trim().toLowerCase();
    return getAll().find((user) => user.email === normalized) || null;
  }

  function register({ name, email, password, role }) {
    const users = getAll();
    const validation = UserModel.validate({ name, email, password, existingUsers: users });
    if (!validation.valid) {
      throw new Error(validation.message);
    }

    const newUser = UserModel.create({
      id: StorageService.generateId('user'),
      name,
      email,
      password,
      role
    });

    users.push(newUser);
    saveAll(users);
    return newUser;
  }

  function getAllPublic() {
    return getAll().map(({ passwordHash, ...publicFields }) => publicFields);
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.UserService = {
    getAll,
    saveAll,
    getById,
    getByEmail,
    register,
    getAllPublic
  };
})(window);
