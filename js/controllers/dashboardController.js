/**
 * DashboardController: lógica de la vista de usuario (dashboard.html).
 * Orquesta CRUD de movimientos, categorías, presupuesto y las
 * estadísticas del usuario autenticado. Todo el estado vive en
 * localStorage a través de los servicios; este controlador solo lee,
 * pinta el DOM y reacciona a eventos.
 */
(function (global) {
  'use strict';

  const {
    App,
    AuthService,
    TransactionService,
    CategoryService,
    BudgetService,
    ReportService,
    Calculations,
    Formatters,
    Validators,
    UI
  } = global.Finanzas;
  const { TRANSACTION_TYPES } = global.Finanzas.CONFIG;

  let currentSession = null;
  let categoryChart = null;
  let trendChart = null;
  let currentFilters = {};

  // ---------------------------------------------------------------
  // Categorías: selects y tabla
  // ---------------------------------------------------------------

  function populateCategorySelect(selectEl, type, selectedId) {
    const categories = type
      ? CategoryService.getByUserAndType(currentSession.userId, type)
      : CategoryService.getByUser(currentSession.userId);

    selectEl.innerHTML = categories
      .map((category) => `<option value="${category.id}">${category.name}</option>`)
      .join('');

    if (selectedId) {
      selectEl.value = selectedId;
    }
  }

  function populateFilterCategorySelect() {
    const select = document.getElementById('filter-category');
    const categories = CategoryService.getByUser(currentSession.userId);
    select.innerHTML = '<option value="">Todas las categorías</option>' +
      categories.map((category) => `<option value="${category.id}">${category.name}</option>`).join('');
  }

  function renderCategoriesTable() {
    const categories = CategoryService.getByUser(currentSession.userId);
    const tbody = document.getElementById('categories-table-body');

    if (categories.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-3">No hay categorías registradas.</td></tr>';
      return;
    }

    tbody.innerHTML = categories.map((category) => `
      <tr>
        <td><span class="badge rounded-pill" style="background-color:${category.color}">&nbsp;</span> ${category.name}</td>
        <td>${category.type === TRANSACTION_TYPES.INCOME ? 'Ingreso' : 'Gasto'}</td>
        <td>${category.isDefault ? '<span class="badge text-bg-secondary">Predefinida</span>' : '<span class="badge text-bg-light border">Personalizada</span>'}</td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-primary me-1" data-action="edit-category" data-id="${category.id}">Editar</button>
          <button class="btn btn-sm btn-outline-danger" data-action="delete-category" data-id="${category.id}">Eliminar</button>
        </td>
      </tr>
    `).join('');
  }

  function openCategoryModal(category) {
    const form = document.getElementById('category-form');
    form.reset();
    document.getElementById('category-id').value = category ? category.id : '';
    document.getElementById('category-modal-title').textContent = category ? 'Editar categoría' : 'Nueva categoría';
    if (category) {
      document.getElementById('category-name').value = category.name;
      document.getElementById('category-type').value = category.type;
      document.getElementById('category-color').value = category.color;
    } else {
      document.getElementById('category-color').value = '#0d6efd';
    }
    bootstrap.Modal.getOrCreateInstance(document.getElementById('category-modal')).show();
  }

  function handleCategoryFormSubmit(event) {
    event.preventDefault();
    const id = document.getElementById('category-id').value;
    const name = document.getElementById('category-name').value;
    const type = document.getElementById('category-type').value;
    const color = document.getElementById('category-color').value;

    try {
      if (id) {
        CategoryService.update(currentSession.userId, id, { name, type, color });
        UI.showSuccess('Categoría actualizada correctamente.');
      } else {
        CategoryService.create(currentSession.userId, { name, type, color });
        UI.showSuccess('Categoría creada correctamente.');
      }
      bootstrap.Modal.getOrCreateInstance(document.getElementById('category-modal')).hide();
      refreshAll();
    } catch (error) {
      UI.showError(error.message);
    }
  }

  function handleCategoriesTableClick(event) {
    const editButton = event.target.closest('[data-action="edit-category"]');
    const deleteButton = event.target.closest('[data-action="delete-category"]');

    if (editButton) {
      const category = CategoryService.getById(editButton.dataset.id);
      openCategoryModal(category);
      return;
    }

    if (deleteButton) {
      const categoryId = deleteButton.dataset.id;
      UI.confirmAction('¿Desea eliminar esta categoría? Esta acción no se puede deshacer.', () => {
        try {
          const usageCount = TransactionService.countByCategory(categoryId);
          CategoryService.remove(currentSession.userId, categoryId, usageCount);
          UI.showSuccess('Categoría eliminada correctamente.');
          refreshAll();
        } catch (error) {
          UI.showError(error.message);
        }
      });
    }
  }

  // ---------------------------------------------------------------
  // Movimientos: tabla, filtros y modal
  // ---------------------------------------------------------------

  function getFilteredTransactions() {
    return TransactionService.filter(currentSession.userId, currentFilters)
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  function renderTransactionsTable() {
    const transactions = getFilteredTransactions();
    const categories = CategoryService.getByUser(currentSession.userId);
    const categoryMap = new Map(categories.map((category) => [category.id, category]));
    const tbody = document.getElementById('transactions-table-body');

    if (transactions.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">No hay movimientos que coincidan con los filtros.</td></tr>';
      return;
    }

    tbody.innerHTML = transactions.map((transaction) => {
      const category = categoryMap.get(transaction.categoryId);
      const isIncome = transaction.type === TRANSACTION_TYPES.INCOME;
      return `
        <tr>
          <td>${Formatters.formatDate(transaction.date)}</td>
          <td><span class="badge ${isIncome ? 'text-bg-success' : 'text-bg-danger'}">${isIncome ? 'Ingreso' : 'Gasto'}</span></td>
          <td>${category ? category.name : 'Sin categoría'}</td>
          <td>${transaction.description || '<span class="text-muted">Sin descripción</span>'}</td>
          <td class="text-end fw-semibold ${isIncome ? 'text-success' : 'text-danger'}">${isIncome ? '+' : '-'}${Formatters.formatCurrency(transaction.amount)}</td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-primary me-1" data-action="edit-transaction" data-id="${transaction.id}">Editar</button>
            <button class="btn btn-sm btn-outline-danger" data-action="delete-transaction" data-id="${transaction.id}">Eliminar</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function openTransactionModal(transaction) {
    const form = document.getElementById('transaction-form');
    form.reset();
    document.getElementById('transaction-id').value = transaction ? transaction.id : '';
    document.getElementById('transaction-modal-title').textContent = transaction ? 'Editar movimiento' : 'Nuevo movimiento';

    const typeSelect = document.getElementById('transaction-type');
    const categorySelect = document.getElementById('transaction-category');

    if (transaction) {
      typeSelect.value = transaction.type;
      populateCategorySelect(categorySelect, transaction.type, transaction.categoryId);
      document.getElementById('transaction-amount').value = transaction.amount;
      document.getElementById('transaction-date').value = transaction.date;
      document.getElementById('transaction-description').value = transaction.description;
    } else {
      typeSelect.value = TRANSACTION_TYPES.EXPENSE;
      populateCategorySelect(categorySelect, TRANSACTION_TYPES.EXPENSE);
      document.getElementById('transaction-date').value = new Date().toISOString().slice(0, 10);
    }

    bootstrap.Modal.getOrCreateInstance(document.getElementById('transaction-modal')).show();
  }

  function handleTransactionTypeChange() {
    const type = document.getElementById('transaction-type').value;
    populateCategorySelect(document.getElementById('transaction-category'), type);
  }

  function handleTransactionFormSubmit(event) {
    event.preventDefault();
    const id = document.getElementById('transaction-id').value;
    const payload = {
      type: document.getElementById('transaction-type').value,
      amount: document.getElementById('transaction-amount').value,
      categoryId: document.getElementById('transaction-category').value,
      description: document.getElementById('transaction-description').value,
      date: document.getElementById('transaction-date').value
    };

    try {
      if (id) {
        TransactionService.update(currentSession.userId, id, payload);
        UI.showSuccess('Movimiento actualizado correctamente.');
      } else {
        TransactionService.create(currentSession.userId, payload);
        UI.showSuccess('Movimiento registrado correctamente.');
      }
      bootstrap.Modal.getOrCreateInstance(document.getElementById('transaction-modal')).hide();
      refreshAll();
    } catch (error) {
      UI.showError(error.message);
    }
  }

  function handleTransactionsTableClick(event) {
    const editButton = event.target.closest('[data-action="edit-transaction"]');
    const deleteButton = event.target.closest('[data-action="delete-transaction"]');

    if (editButton) {
      const transaction = TransactionService.getByUser(currentSession.userId).find((t) => t.id === editButton.dataset.id);
      openTransactionModal(transaction);
      return;
    }

    if (deleteButton) {
      const transactionId = deleteButton.dataset.id;
      UI.confirmAction('¿Desea eliminar este movimiento? Esta acción no se puede deshacer.', () => {
        try {
          TransactionService.remove(currentSession.userId, transactionId);
          UI.showSuccess('Movimiento eliminado correctamente.');
          refreshAll();
        } catch (error) {
          UI.showError(error.message);
        }
      });
    }
  }

  function handleFiltersApply(event) {
    event.preventDefault();
    currentFilters = {
      startDate: document.getElementById('filter-start-date').value || undefined,
      endDate: document.getElementById('filter-end-date').value || undefined,
      categoryId: document.getElementById('filter-category').value || undefined,
      type: document.getElementById('filter-type').value || undefined
    };
    renderTransactionsTable();
  }

  function handleFiltersClear() {
    document.getElementById('filters-form').reset();
    currentFilters = {};
    renderTransactionsTable();
  }

  // ---------------------------------------------------------------
  // Presupuesto
  // ---------------------------------------------------------------

  function renderBudgetSection() {
    const monthKey = Calculations.currentMonthKey();
    const summary = ReportService.buildUserSummary({ id: currentSession.userId, name: currentSession.name, email: currentSession.email }, monthKey);

    document.getElementById('budget-month-label').textContent = Formatters.formatMonthLabel(monthKey);
    document.getElementById('budget-current-amount').textContent = Formatters.formatCurrency(summary.budgetAmount);
    document.getElementById('budget-current-spent').textContent = Formatters.formatCurrency(summary.monthExpense);
    document.getElementById('budget-current-remaining').textContent = Formatters.formatCurrency(Calculations.budgetRemaining(summary.monthExpense, summary.budgetAmount));
    document.getElementById('budget-current-percentage').textContent = Formatters.formatPercentage(summary.budgetUsagePercentage);

    const progressBar = document.getElementById('budget-progress-bar');
    const percentage = Math.min(summary.budgetUsagePercentage, 100);
    const variant = UI.budgetAlertVariant(summary.budgetUsagePercentage);
    progressBar.style.width = `${percentage}%`;
    progressBar.className = `progress-bar bg-${variant}`;
    progressBar.setAttribute('aria-valuenow', String(percentage));

    const alertBox = document.getElementById('budget-alert-box');
    if (summary.budgetAmount <= 0) {
      alertBox.className = 'alert alert-secondary';
      alertBox.textContent = 'Aún no ha definido un presupuesto para este mes.';
      alertBox.classList.remove('d-none');
    } else if (summary.isOverBudget) {
      alertBox.className = 'alert alert-danger';
      alertBox.textContent = `Ha superado su presupuesto mensual en ${Formatters.formatCurrency(summary.monthExpense - summary.budgetAmount)}.`;
      alertBox.classList.remove('d-none');
    } else if (summary.budgetUsagePercentage >= 80) {
      alertBox.className = 'alert alert-warning';
      alertBox.textContent = 'Está cerca de alcanzar su presupuesto mensual.';
      alertBox.classList.remove('d-none');
    } else {
      alertBox.classList.add('d-none');
    }

    document.getElementById('budget-form').dataset.month = monthKey;
  }

  function handleBudgetFormSubmit(event) {
    event.preventDefault();
    const month = Calculations.currentMonthKey();
    const amount = document.getElementById('budget-amount').value;

    try {
      BudgetService.setBudget(currentSession.userId, { month, amount });
      UI.showSuccess('Presupuesto mensual actualizado correctamente.');
      document.getElementById('budget-form').reset();
      refreshAll();
    } catch (error) {
      UI.showError(error.message);
    }
  }

  // ---------------------------------------------------------------
  // Resumen y estadísticas (gráficas)
  // ---------------------------------------------------------------

  function renderSummaryCards() {
    const transactions = TransactionService.getByUser(currentSession.userId);
    document.getElementById('summary-balance').textContent = Formatters.formatCurrency(Calculations.balance(transactions));
    document.getElementById('summary-income').textContent = Formatters.formatCurrency(Calculations.totalIncome(transactions));
    document.getElementById('summary-expense').textContent = Formatters.formatCurrency(Calculations.totalExpense(transactions));
  }

  function renderCategoryChart() {
    const monthKey = Calculations.currentMonthKey();
    const monthTransactions = TransactionService.getByUserAndMonth(currentSession.userId, monthKey)
      .filter((transaction) => transaction.type === TRANSACTION_TYPES.EXPENSE);
    const categories = CategoryService.getByUser(currentSession.userId);
    const grouped = Calculations.groupByCategory(monthTransactions, categories);

    const canvas = document.getElementById('chart-expenses-by-category');
    if (!canvas) return;

    if (categoryChart) {
      categoryChart.destroy();
    }

    if (grouped.length === 0) {
      categoryChart = null;
      return;
    }

    categoryChart = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: grouped.map((item) => item.categoryName),
        datasets: [{
          data: grouped.map((item) => item.total),
          backgroundColor: grouped.map((item) => item.color)
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'bottom' } }
      }
    });
  }

  function renderTrendChart() {
    const transactions = TransactionService.getByUser(currentSession.userId);
    const grouped = Calculations.groupByMonth(transactions).slice(-6);
    const canvas = document.getElementById('chart-monthly-trend');
    if (!canvas) return;

    if (trendChart) {
      trendChart.destroy();
    }

    trendChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: grouped.map((item) => Formatters.formatMonthLabel(item.month)),
        datasets: [
          { label: 'Ingresos', data: grouped.map((item) => item.income), backgroundColor: '#198754' },
          { label: 'Gastos', data: grouped.map((item) => item.expense), backgroundColor: '#dc3545' }
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'bottom' } },
        scales: { y: { beginAtZero: true } }
      }
    });
  }

  // ---------------------------------------------------------------
  // Orquestación
  // ---------------------------------------------------------------

  function refreshAll() {
    populateFilterCategorySelect();
    renderTransactionsTable();
    renderCategoriesTable();
    renderBudgetSection();
    renderSummaryCards();
    renderCategoryChart();
    renderTrendChart();
  }

  function bindEvents() {
    document.getElementById('btn-new-transaction').addEventListener('click', () => openTransactionModal(null));
    document.getElementById('transaction-form').addEventListener('submit', handleTransactionFormSubmit);
    document.getElementById('transaction-type').addEventListener('change', handleTransactionTypeChange);
    document.getElementById('transactions-table-body').addEventListener('click', handleTransactionsTableClick);
    document.getElementById('filters-form').addEventListener('submit', handleFiltersApply);
    document.getElementById('btn-clear-filters').addEventListener('click', handleFiltersClear);

    document.getElementById('btn-new-category').addEventListener('click', () => openCategoryModal(null));
    document.getElementById('category-form').addEventListener('submit', handleCategoryFormSubmit);
    document.getElementById('categories-table-body').addEventListener('click', handleCategoriesTableClick);

    document.getElementById('budget-form').addEventListener('submit', handleBudgetFormSubmit);

    // Chart.js necesita medir un contenedor visible: si los gráficos se
    // crean mientras la pestaña Estadísticas está oculta, quedan con
    // tamaño 0. Los volvemos a dibujar justo cuando la pestaña se activa.
    const statsTabButton = document.querySelector('[data-bs-target="#tab-estadisticas"]');
    if (statsTabButton) {
      statsTabButton.addEventListener('shown.bs.tab', () => {
        renderCategoryChart();
        renderTrendChart();
      });
    }
  }

  App.init(App.PAGES.DASHBOARD, (session) => {
    currentSession = session;
    bindEvents();
    refreshAll();
  });
})(window);
