/**
 * AdminController: lógica de la vista de administrador (admin.html).
 * Es de solo lectura sobre los datos de otros usuarios: el
 * administrador consulta reportes y alertas, pero no puede crear,
 * editar ni eliminar movimientos, categorías o presupuestos ajenos
 * (esas acciones no existen en esta vista).
 */
(function (global) {
  'use strict';

  const { App, ReportService, Calculations, Formatters, UI, ExportService } = global.Finanzas;

  let globalChart = null;

  function renderGlobalStats() {
    const monthKey = Calculations.currentMonthKey();
    const stats = ReportService.getGlobalStats(monthKey);

    document.getElementById('admin-total-users').textContent = stats.totalUsers;
    document.getElementById('admin-total-income').textContent = Formatters.formatCurrency(stats.totalIncome);
    document.getElementById('admin-total-expense').textContent = Formatters.formatCurrency(stats.totalExpense);
    document.getElementById('admin-total-balance').textContent = Formatters.formatCurrency(stats.totalBalance);
    document.getElementById('admin-users-over-budget').textContent = stats.usersOverBudget;
    document.getElementById('admin-month-label').textContent = Formatters.formatMonthLabel(monthKey);
  }

  function renderUsersTable() {
    const monthKey = Calculations.currentMonthKey();
    const summaries = ReportService.getAllUserSummaries(monthKey);
    const tbody = document.getElementById('admin-users-table-body');

    if (summaries.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">No hay usuarios registrados todavía.</td></tr>';
      return;
    }

    tbody.innerHTML = summaries.map((summary) => `
      <tr>
        <td>${summary.name}</td>
        <td>${summary.email}</td>
        <td class="text-success fw-semibold">${Formatters.formatCurrency(summary.totalIncome)}</td>
        <td class="text-danger fw-semibold">${Formatters.formatCurrency(summary.totalExpense)}</td>
        <td class="fw-semibold">${Formatters.formatCurrency(summary.balance)}</td>
        <td>${summary.transactionCount}</td>
      </tr>
    `).join('');
  }

  function renderBudgetAlertsTable() {
    const monthKey = Calculations.currentMonthKey();
    const overBudgetUsers = ReportService.getUsersOverBudget(monthKey);
    const tbody = document.getElementById('admin-alerts-table-body');

    if (overBudgetUsers.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-3">Ningún usuario ha superado su presupuesto este mes.</td></tr>';
      return;
    }

    tbody.innerHTML = overBudgetUsers.map((summary) => `
      <tr>
        <td>${summary.name}</td>
        <td>${summary.email}</td>
        <td>${Formatters.formatCurrency(summary.budgetAmount)}</td>
        <td class="text-danger fw-semibold">${Formatters.formatCurrency(summary.monthExpense)}</td>
        <td><span class="badge text-bg-danger">${Formatters.formatPercentage(summary.budgetUsagePercentage)}</span></td>
      </tr>
    `).join('');
  }

  function renderGlobalChart() {
    const monthKey = Calculations.currentMonthKey();
    const summaries = ReportService.getAllUserSummaries(monthKey);
    const canvas = document.getElementById('chart-global-users');
    if (!canvas) return;

    if (globalChart) {
      globalChart.destroy();
    }

    if (summaries.length === 0) {
      globalChart = null;
      return;
    }

    globalChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: summaries.map((summary) => summary.name),
        datasets: [
          { label: 'Ingresos totales', data: summaries.map((summary) => summary.totalIncome), backgroundColor: '#198754' },
          { label: 'Gastos totales', data: summaries.map((summary) => summary.totalExpense), backgroundColor: '#dc3545' }
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'bottom' } },
        scales: { y: { beginAtZero: true } }
      }
    });
  }

  function refreshAll() {
    try {
      renderGlobalStats();
      renderUsersTable();
      renderBudgetAlertsTable();
      renderGlobalChart();
    } catch (error) {
      UI.showError('Ocurrió un error al cargar los reportes administrativos.');
      console.error(error);
    }
  }

  function handleExportExcel() {
    try {
      ExportService.exportToExcel(Calculations.currentMonthKey());
      UI.showSuccess('Reporte Excel generado correctamente.');
    } catch (error) {
      UI.showError('No se pudo generar el reporte en Excel.');
      console.error(error);
    }
  }

  function handleExportPDF() {
    try {
      ExportService.exportToPDF(Calculations.currentMonthKey());
      UI.showSuccess('Reporte PDF generado correctamente.');
    } catch (error) {
      UI.showError('No se pudo generar el reporte en PDF.');
      console.error(error);
    }
  }

  function bindEvents() {
    document.getElementById('btn-export-excel').addEventListener('click', handleExportExcel);
    document.getElementById('btn-export-pdf').addEventListener('click', handleExportPDF);
  }

  App.init(App.PAGES.ADMIN, () => {
    bindEvents();
    refreshAll();
  });
})(window);
