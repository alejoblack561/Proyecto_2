/**
 * Validators: reglas de validación reutilizables para todo el sistema.
 * Cada función retorna { valid: boolean, message: string }.
 * Existen para centralizar reglas de negocio y evitar duplicidad entre
 * los formularios de usuario, categorías, movimientos y presupuestos.
 */
(function (global) {
  'use strict';

  function ok() {
    return { valid: true, message: '' };
  }

  function fail(message) {
    return { valid: false, message };
  }

  function isEmpty(value) {
    return value === null || value === undefined || String(value).trim() === '';
  }

  function required(value, fieldName) {
    if (isEmpty(value)) {
      return fail(`El campo "${fieldName}" es obligatorio.`);
    }
    return ok();
  }

  function isValidEmail(email) {
    if (isEmpty(email)) {
      return fail('El correo electrónico es obligatorio.');
    }
    const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!pattern.test(email)) {
      return fail('El correo electrónico no tiene un formato válido.');
    }
    return ok();
  }

  function isValidPassword(password) {
    if (isEmpty(password)) {
      return fail('La contraseña es obligatoria.');
    }
    if (String(password).length < 6) {
      return fail('La contraseña debe tener al menos 6 caracteres.');
    }
    return ok();
  }

  function isPositiveNumber(value, fieldName) {
    const number = Number(value);
    if (isEmpty(value) || Number.isNaN(number)) {
      return fail(`El campo "${fieldName}" debe ser un número válido.`);
    }
    if (number <= 0) {
      return fail(`El campo "${fieldName}" debe ser mayor que cero.`);
    }
    return ok();
  }

  function isValidDate(value, fieldName) {
    if (isEmpty(value)) {
      return fail(`La fecha "${fieldName}" es obligatoria.`);
    }
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) {
      return fail(`La fecha "${fieldName}" no es válida.`);
    }
    return ok();
  }

  function isValidMonth(value) {
    if (isEmpty(value)) {
      return fail('El mes es obligatorio.');
    }
    const pattern = /^\d{4}-(0[1-9]|1[0-2])$/;
    if (!pattern.test(value)) {
      return fail('El mes debe tener el formato AAAA-MM.');
    }
    return ok();
  }

  function isDuplicateCategoryName(name, type, existingCategories, ignoreId) {
    const normalized = String(name).trim().toLowerCase();
    const duplicate = existingCategories.some((category) => {
      if (ignoreId && category.id === ignoreId) {
        return false;
      }
      return category.type === type && category.name.trim().toLowerCase() === normalized;
    });
    if (duplicate) {
      return fail(`Ya existe una categoría de ${type === 'income' ? 'ingreso' : 'gasto'} con ese nombre.`);
    }
    return ok();
  }

  function isDuplicateEmail(email, existingUsers, ignoreId) {
    const normalized = String(email).trim().toLowerCase();
    const duplicate = existingUsers.some((user) => {
      if (ignoreId && user.id === ignoreId) {
        return false;
      }
      return user.email.trim().toLowerCase() === normalized;
    });
    if (duplicate) {
      return fail('Ya existe una cuenta registrada con ese correo electrónico.');
    }
    return ok();
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.Validators = {
    ok,
    fail,
    isEmpty,
    required,
    isValidEmail,
    isValidPassword,
    isPositiveNumber,
    isValidDate,
    isValidMonth,
    isDuplicateCategoryName,
    isDuplicateEmail
  };
})(window);
