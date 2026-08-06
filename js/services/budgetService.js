/**
 * BudgetService: presupuesto mensual por usuario. Un usuario tiene a
 * lo sumo un registro por mes (userId + month); definir un nuevo monto
 * para un mes ya existente actualiza el registro en lugar de duplicarlo.
 */
(function (global) {
  'use strict';

  const { StorageService, BudgetModel } = global.Finanzas;
  const { STORAGE_KEYS } = global.Finanzas.CONFIG;

  function getAllRaw() {
    return StorageService.getItem(STORAGE_KEYS.BUDGETS, []);
  }

  function saveAll(budgets) {
    StorageService.setItem(STORAGE_KEYS.BUDGETS, budgets);
  }

  function getByUser(userId) {
    return getAllRaw().filter((budget) => budget.userId === userId);
  }

  function getByUserAndMonth(userId, month) {
    return getAllRaw().find((budget) => budget.userId === userId && budget.month === month) || null;
  }

  function setBudget(userId, { month, amount }) {
    const validation = BudgetModel.validate({ month, amount });
    if (!validation.valid) {
      throw new Error(validation.message);
    }

    const budgets = getAllRaw();
    const existingIndex = budgets.findIndex((budget) => budget.userId === userId && budget.month === month);

    if (existingIndex !== -1) {
      budgets[existingIndex] = {
        ...budgets[existingIndex],
        amount: Number(amount),
        updatedAt: new Date().toISOString()
      };
      saveAll(budgets);
      return budgets[existingIndex];
    }

    const newBudget = BudgetModel.create({
      id: StorageService.generateId('budget'),
      userId,
      month,
      amount
    });
    budgets.push(newBudget);
    saveAll(budgets);
    return newBudget;
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.BudgetService = {
    getByUser,
    getByUserAndMonth,
    setBudget
  };
})(window);
