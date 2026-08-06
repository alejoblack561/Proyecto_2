/**
 * SeedData: crea el administrador por defecto y un usuario demo con
 * datos de ejemplo la primera vez que se abre la aplicación en un
 * navegador. Se controla con SEED_VERSION para no duplicar datos en
 * cargas posteriores y para poder re-sembrar si el modelo cambia.
 */
(function (global) {
  'use strict';

  const {
    StorageService,
    UserService,
    UserModel,
    CategoryService,
    TransactionService,
    BudgetService,
    Calculations
  } = global.Finanzas;
  const { STORAGE_KEYS, ROLES, SEED_VERSION, TRANSACTION_TYPES } = global.Finanzas.CONFIG;

  function createSeedUser({ name, email, password, role }) {
    const users = UserService.getAll();
    const user = UserModel.create({
      id: StorageService.generateId('user'),
      name,
      email,
      password,
      role
    });
    users.push(user);
    UserService.saveAll(users);
    return user;
  }

  function seedDemoTransactions(userId, categories) {
    const monthKey = Calculations.currentMonthKey();
    const incomeCategory = categories.find((c) => c.type === TRANSACTION_TYPES.INCOME);
    const foodCategory = categories.find((c) => c.name === 'Alimentación');
    const transportCategory = categories.find((c) => c.name === 'Transporte');
    const entertainmentCategory = categories.find((c) => c.name === 'Entretenimiento');

    const sampleTransactions = [
      { type: TRANSACTION_TYPES.INCOME, amount: 2500, categoryId: incomeCategory.id, description: 'Salario mensual', date: `${monthKey}-01` },
      { type: TRANSACTION_TYPES.EXPENSE, amount: 320, categoryId: foodCategory.id, description: 'Mercado del mes', date: `${monthKey}-03` },
      { type: TRANSACTION_TYPES.EXPENSE, amount: 150, categoryId: transportCategory.id, description: 'Gasolina y transporte público', date: `${monthKey}-05` },
      { type: TRANSACTION_TYPES.EXPENSE, amount: 90, categoryId: entertainmentCategory.id, description: 'Cine y salidas', date: `${monthKey}-10` }
    ];

    sampleTransactions.forEach((transaction) => TransactionService.create(userId, transaction));
  }

  function run() {
    const currentVersion = StorageService.getItem(STORAGE_KEYS.SEED_VERSION, 0);
    if (currentVersion >= SEED_VERSION) {
      return;
    }

    const existingUsers = UserService.getAll();
    if (existingUsers.length === 0) {
      const admin = createSeedUser({
        name: 'Administrador General',
        email: 'admin@finanzas.com',
        password: 'Admin123',
        role: ROLES.ADMIN
      });
      CategoryService.seedDefaultsForUser(admin.id);

      const demoUser = createSeedUser({
        name: 'Usuario Demo',
        email: 'usuario@finanzas.com',
        password: 'Usuario123',
        role: ROLES.USER
      });
      const demoCategories = CategoryService.seedDefaultsForUser(demoUser.id);
      seedDemoTransactions(demoUser.id, demoCategories);
      BudgetService.setBudget(demoUser.id, { month: Calculations.currentMonthKey(), amount: 1200 });
    }

    StorageService.setItem(STORAGE_KEYS.SEED_VERSION, SEED_VERSION);
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.SeedData = { run };
})(window);
