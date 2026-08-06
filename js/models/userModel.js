/**
 * UserModel: forma canónica de un usuario y su validación de campos.
 * La contraseña se guarda con un hash simple (no reversible) porque
 * este proyecto no cuenta con backend; se documenta la limitación en
 * docs/02-ARQUITECTURA.md.
 */
(function (global) {
  'use strict';

  const { Validators } = global.Finanzas;
  const { ROLES } = global.Finanzas.CONFIG;

  function simpleHash(text) {
    let hash = 0;
    for (let i = 0; i < text.length; i += 1) {
      hash = (hash << 5) - hash + text.charCodeAt(i);
      hash |= 0;
    }
    return `h${Math.abs(hash)}${text.length}`;
  }

  function create({ id, name, email, password, role }) {
    return {
      id,
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      passwordHash: simpleHash(password),
      role: role || ROLES.USER,
      createdAt: new Date().toISOString()
    };
  }

  function validate({ name, email, password, existingUsers, ignoreId }) {
    const nameCheck = Validators.required(name, 'Nombre');
    if (!nameCheck.valid) return nameCheck;

    const emailCheck = Validators.isValidEmail(email);
    if (!emailCheck.valid) return emailCheck;

    const duplicateCheck = Validators.isDuplicateEmail(email, existingUsers || [], ignoreId);
    if (!duplicateCheck.valid) return duplicateCheck;

    if (password !== undefined) {
      const passwordCheck = Validators.isValidPassword(password);
      if (!passwordCheck.valid) return passwordCheck;
    }

    return Validators.ok();
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.UserModel = { create, validate, simpleHash };
})(window);
