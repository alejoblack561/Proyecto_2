/**
 * Calculations: todas las fórmulas financieras del sistema en un único
 * lugar, para que dashboard, reportes y estadísticas usen exactamente
 * la misma lógica y nunca diverjan.
 */
(function (global) {
  'use strict';

  const { TRANSACTION_TYPES } = global.Finanzas.CONFIG;

  function round2(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  function sumByType(transactions, type) {
    const total = transactions
      .filter((transaction) => transaction.type === type)
      .reduce((accumulator, transaction) => accumulator + Number(transaction.amount), 0);
    return round2(total);
  }

  function totalIncome(transactions) {
    return sumByType(transactions, TRANSACTION_TYPES.INCOME);
  }

  function totalExpense(transactions) {
    return sumByType(transactions, TRANSACTION_TYPES.EXPENSE);
  }

  function balance(transactions) {
    return round2(totalIncome(transactions) - totalExpense(transactions));
  }

  function budgetUsagePercentage(spent, budgetAmount) {
    if (!budgetAmount || budgetAmount <= 0) {
      return 0;
    }
    return round2((spent / budgetAmount) * 100);
  }

  function budgetRemaining(spent, budgetAmount) {
    return round2(budgetAmount - spent);
  }

  function isOverBudget(spent, budgetAmount) {
    return budgetAmount > 0 && spent > budgetAmount;
  }

  function groupByCategory(transactions, categories) {
    const categoryMap = new Map(categories.map((category) => [category.id, category]));
    const totals = new Map();

    transactions.forEach((transaction) => {
      const key = transaction.categoryId;
      const current = totals.get(key) || 0;
      totals.set(key, round2(current + Number(transaction.amount)));
    });

    return Array.from(totals.entries()).map(([categoryId, total]) => {
      const category = categoryMap.get(categoryId);
      return {
        categoryId,
        categoryName: category ? category.name : 'Sin categoría',
        color: category ? category.color : '#6c757d',
        total
      };
    });
  }

  function groupByMonth(transactions) {
    const totals = new Map();
    transactions.forEach((transaction) => {
      const month = transaction.date.slice(0, 7);
      const bucket = totals.get(month) || { income: 0, expense: 0 };
      if (transaction.type === TRANSACTION_TYPES.INCOME) {
        bucket.income = round2(bucket.income + Number(transaction.amount));
      } else {
        bucket.expense = round2(bucket.expense + Number(transaction.amount));
      }
      totals.set(month, bucket);
    });
    return Array.from(totals.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, values]) => ({ month, ...values }));
  }

  function currentMonthKey(date) {
    const target = date || new Date();
    const year = target.getFullYear();
    const month = String(target.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.Calculations = {
    round2,
    totalIncome,
    totalExpense,
    balance,
    budgetUsagePercentage,
    budgetRemaining,
    isOverBudget,
    groupByCategory,
    groupByMonth,
    currentMonthKey
  };
})(window);
