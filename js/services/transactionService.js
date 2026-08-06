/**
 * TransactionService: CRUD de movimientos (ingresos/gastos), siempre
 * acotado al usuario dueño. Incluye filtrado dinámico por fecha y
 * categoría, usado por el historial del dashboard.
 */
(function (global) {
  'use strict';

  const { StorageService, TransactionModel } = global.Finanzas;
  const { STORAGE_KEYS } = global.Finanzas.CONFIG;

  function getAllRaw() {
    return StorageService.getItem(STORAGE_KEYS.TRANSACTIONS, []);
  }

  function saveAll(transactions) {
    StorageService.setItem(STORAGE_KEYS.TRANSACTIONS, transactions);
  }

  function getByUser(userId) {
    return getAllRaw().filter((transaction) => transaction.userId === userId);
  }

  function getByUserAndMonth(userId, monthKey) {
    return getByUser(userId).filter((transaction) => transaction.date.slice(0, 7) === monthKey);
  }

  function countByCategory(categoryId) {
    return getAllRaw().filter((transaction) => transaction.categoryId === categoryId).length;
  }

  function filter(userId, { startDate, endDate, categoryId, type } = {}) {
    return getByUser(userId).filter((transaction) => {
      if (startDate && transaction.date < startDate) return false;
      if (endDate && transaction.date > endDate) return false;
      if (categoryId && transaction.categoryId !== categoryId) return false;
      if (type && transaction.type !== type) return false;
      return true;
    });
  }

  function create(userId, { type, amount, categoryId, description, date }) {
    const validation = TransactionModel.validate({ type, amount, categoryId, date });
    if (!validation.valid) {
      throw new Error(validation.message);
    }

    const transactions = getAllRaw();
    const newTransaction = TransactionModel.create({
      id: StorageService.generateId('txn'),
      userId,
      type,
      amount,
      categoryId,
      description,
      date
    });

    transactions.push(newTransaction);
    saveAll(transactions);
    return newTransaction;
  }

  function update(userId, transactionId, { type, amount, categoryId, description, date }) {
    const validation = TransactionModel.validate({ type, amount, categoryId, date });
    if (!validation.valid) {
      throw new Error(validation.message);
    }

    const transactions = getAllRaw();
    const index = transactions.findIndex(
      (transaction) => transaction.id === transactionId && transaction.userId === userId
    );
    if (index === -1) {
      throw new Error('El movimiento no existe o no pertenece al usuario actual.');
    }

    transactions[index] = {
      ...transactions[index],
      type,
      amount: Number(amount),
      categoryId,
      description: String(description || '').trim(),
      date,
      updatedAt: new Date().toISOString()
    };
    saveAll(transactions);
    return transactions[index];
  }

  function remove(userId, transactionId) {
    const transactions = getAllRaw();
    const index = transactions.findIndex(
      (transaction) => transaction.id === transactionId && transaction.userId === userId
    );
    if (index === -1) {
      throw new Error('El movimiento no existe o no pertenece al usuario actual.');
    }
    transactions.splice(index, 1);
    saveAll(transactions);
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.TransactionService = {
    getByUser,
    getByUserAndMonth,
    countByCategory,
    filter,
    create,
    update,
    remove
  };
})(window);
