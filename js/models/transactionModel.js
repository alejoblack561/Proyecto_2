/**
 * TransactionModel: forma canónica de un movimiento financiero
 * (ingreso o gasto) y sus reglas de validación.
 */
(function (global) {
  'use strict';

  const { Validators } = global.Finanzas;
  const { TRANSACTION_TYPES } = global.Finanzas.CONFIG;

  function create({ id, userId, type, amount, categoryId, description, date }) {
    return {
      id,
      userId,
      type,
      amount: Number(amount),
      categoryId,
      description: String(description || '').trim(),
      date,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  function validate({ type, amount, categoryId, date }) {
    if (type !== TRANSACTION_TYPES.INCOME && type !== TRANSACTION_TYPES.EXPENSE) {
      return Validators.fail('El tipo de movimiento debe ser ingreso o gasto.');
    }

    const amountCheck = Validators.isPositiveNumber(amount, 'Monto');
    if (!amountCheck.valid) return amountCheck;

    const categoryCheck = Validators.required(categoryId, 'Categoría');
    if (!categoryCheck.valid) return categoryCheck;

    const dateCheck = Validators.isValidDate(date, 'fecha del movimiento');
    if (!dateCheck.valid) return dateCheck;

    return Validators.ok();
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.TransactionModel = { create, validate };
})(window);
