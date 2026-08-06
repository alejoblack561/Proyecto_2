/**
 * BudgetModel: presupuesto mensual de un usuario. Un usuario tiene a
 * lo sumo un presupuesto por mes (userId + month es única).
 */
(function (global) {
  'use strict';

  const { Validators } = global.Finanzas;

  function create({ id, userId, month, amount }) {
    return {
      id,
      userId,
      month,
      amount: Number(amount),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  function validate({ month, amount }) {
    const monthCheck = Validators.isValidMonth(month);
    if (!monthCheck.valid) return monthCheck;

    const amountCheck = Validators.isPositiveNumber(amount, 'Presupuesto');
    if (!amountCheck.valid) return amountCheck;

    return Validators.ok();
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.BudgetModel = { create, validate };
})(window);
