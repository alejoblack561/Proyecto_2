/**
 * ReportService: cálculos agregados de solo lectura para el panel de
 * administrador (todos los usuarios) y para las estadísticas del
 * panel de usuario (un solo usuario). No modifica datos: solo los lee
 * y combina usando Calculations.
 */
(function (global) {
  'use strict';

  const {
    UserService,
    TransactionService,
    BudgetService,
    Calculations
  } = global.Finanzas;
  const { ROLES } = global.Finanzas.CONFIG;

  function buildUserSummary(user, monthKey) {
    const monthKeyToUse = monthKey || Calculations.currentMonthKey();
    const allTransactions = TransactionService.getByUser(user.id);
    const monthTransactions = TransactionService.getByUserAndMonth(user.id, monthKeyToUse);
    const budget = BudgetService.getByUserAndMonth(user.id, monthKeyToUse);

    const income = Calculations.totalIncome(allTransactions);
    const expense = Calculations.totalExpense(allTransactions);
    const monthExpense = Calculations.totalExpense(monthTransactions);
    const budgetAmount = budget ? budget.amount : 0;

    return {
      userId: user.id,
      name: user.name,
      email: user.email,
      totalIncome: income,
      totalExpense: expense,
      balance: Calculations.balance(allTransactions),
      monthKey: monthKeyToUse,
      monthExpense,
      budgetAmount,
      budgetUsagePercentage: Calculations.budgetUsagePercentage(monthExpense, budgetAmount),
      isOverBudget: Calculations.isOverBudget(monthExpense, budgetAmount),
      transactionCount: allTransactions.length
    };
  }

  function getAllUserSummaries(monthKey) {
    return UserService.getAll()
      .filter((user) => user.role === ROLES.USER)
      .map((user) => buildUserSummary(user, monthKey));
  }

  function getUsersOverBudget(monthKey) {
    return getAllUserSummaries(monthKey).filter((summary) => summary.isOverBudget);
  }

  function getGlobalStats(monthKey) {
    const summaries = getAllUserSummaries(monthKey);
    const totalUsers = summaries.length;
    const totalIncome = Calculations.round2(summaries.reduce((acc, s) => acc + s.totalIncome, 0));
    const totalExpense = Calculations.round2(summaries.reduce((acc, s) => acc + s.totalExpense, 0));
    const usersOverBudget = summaries.filter((s) => s.isOverBudget).length;

    return {
      totalUsers,
      totalIncome,
      totalExpense,
      totalBalance: Calculations.round2(totalIncome - totalExpense),
      usersOverBudget
    };
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.ReportService = {
    buildUserSummary,
    getAllUserSummaries,
    getUsersOverBudget,
    getGlobalStats
  };
})(window);
