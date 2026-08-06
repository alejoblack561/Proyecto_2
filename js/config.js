/**
 * Configuración global del sistema.
 * Punto único de verdad para claves de almacenamiento, roles y constantes
 * de negocio. Ningún otro módulo debe usar literales de estas claves.
 */
(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    USERS: 'finanzas_users',
    SESSION: 'finanzas_session',
    TRANSACTIONS: 'finanzas_transactions',
    CATEGORIES: 'finanzas_categories',
    BUDGETS: 'finanzas_budgets',
    SEED_VERSION: 'finanzas_seed_version'
  };

  const ROLES = {
    ADMIN: 'admin',
    USER: 'user'
  };

  const TRANSACTION_TYPES = {
    INCOME: 'income',
    EXPENSE: 'expense'
  };

  const BUDGET_ALERT_THRESHOLDS = {
    WARNING: 80,
    DANGER: 100
  };

  const SEED_VERSION = 1;

  const DEFAULT_CATEGORIES = [
    { name: 'Salario', type: TRANSACTION_TYPES.INCOME, color: '#198754' },
    { name: 'Freelance', type: TRANSACTION_TYPES.INCOME, color: '#20c997' },
    { name: 'Inversiones', type: TRANSACTION_TYPES.INCOME, color: '#0dcaf0' },
    { name: 'Otros ingresos', type: TRANSACTION_TYPES.INCOME, color: '#6f42c1' },
    { name: 'Alimentación', type: TRANSACTION_TYPES.EXPENSE, color: '#dc3545' },
    { name: 'Transporte', type: TRANSACTION_TYPES.EXPENSE, color: '#fd7e14' },
    { name: 'Vivienda', type: TRANSACTION_TYPES.EXPENSE, color: '#d63384' },
    { name: 'Salud', type: TRANSACTION_TYPES.EXPENSE, color: '#6610f2' },
    { name: 'Entretenimiento', type: TRANSACTION_TYPES.EXPENSE, color: '#ffc107' },
    { name: 'Educación', type: TRANSACTION_TYPES.EXPENSE, color: '#0d6efd' },
    { name: 'Otros gastos', type: TRANSACTION_TYPES.EXPENSE, color: '#6c757d' }
  ];

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.CONFIG = {
    STORAGE_KEYS,
    ROLES,
    TRANSACTION_TYPES,
    BUDGET_ALERT_THRESHOLDS,
    DEFAULT_CATEGORIES,
    SEED_VERSION
  };
})(window);
