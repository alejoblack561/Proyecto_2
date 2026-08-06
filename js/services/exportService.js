/**
 * ExportService: genera el reporte general de administración en Excel
 * (.xlsx, vía SheetJS) o PDF (vía jsPDF + AutoTable). Reutiliza los
 * mismos datos que ya pinta adminController.js (ReportService), para
 * que el archivo exportado nunca pueda mostrar números distintos a los
 * que el administrador ve en pantalla.
 */
(function (global) {
  'use strict';

  const { ReportService, Calculations, Formatters } = global.Finanzas;

  function buildReportData(monthKey) {
    const monthKeyToUse = monthKey || Calculations.currentMonthKey();
    return {
      monthKey: monthKeyToUse,
      monthLabel: Formatters.formatMonthLabel(monthKeyToUse),
      globalStats: ReportService.getGlobalStats(monthKeyToUse),
      userSummaries: ReportService.getAllUserSummaries(monthKeyToUse),
      overBudgetUsers: ReportService.getUsersOverBudget(monthKeyToUse)
    };
  }

  function buildFileName(extension, monthKey) {
    return `reporte-finanzas-${monthKey}.${extension}`;
  }

  // ---------------------------------------------------------------
  // Excel (.xlsx)
  // ---------------------------------------------------------------

  function exportToExcel(monthKey) {
    const report = buildReportData(monthKey);
    const workbook = XLSX.utils.book_new();

    const summaryRows = [
      ['Reporte general de finanzas', report.monthLabel],
      [],
      ['Usuarios registrados', report.globalStats.totalUsers],
      ['Ingresos totales', report.globalStats.totalIncome],
      ['Gastos totales', report.globalStats.totalExpense],
      ['Balance global', report.globalStats.totalBalance],
      ['Usuarios que excedieron su presupuesto', report.globalStats.usersOverBudget]
    ];
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Resumen');

    const userRows = [
      ['Nombre', 'Correo', 'Ingresos', 'Gastos', 'Balance', 'Movimientos']
    ].concat(report.userSummaries.map((summary) => [
      summary.name,
      summary.email,
      summary.totalIncome,
      summary.totalExpense,
      summary.balance,
      summary.transactionCount
    ]));
    const usersSheet = XLSX.utils.aoa_to_sheet(userRows);
    XLSX.utils.book_append_sheet(workbook, usersSheet, 'Usuarios');

    const alertRows = [
      ['Nombre', 'Correo', 'Presupuesto', 'Gastado', '% Consumido']
    ].concat(report.overBudgetUsers.map((summary) => [
      summary.name,
      summary.email,
      summary.budgetAmount,
      summary.monthExpense,
      summary.budgetUsagePercentage
    ]));
    const alertsSheet = XLSX.utils.aoa_to_sheet(alertRows);
    XLSX.utils.book_append_sheet(workbook, alertsSheet, 'Alertas de presupuesto');

    XLSX.writeFile(workbook, buildFileName('xlsx', report.monthKey));
  }

  // ---------------------------------------------------------------
  // PDF
  // ---------------------------------------------------------------

  function exportToPDF(monthKey) {
    const report = buildReportData(monthKey);
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.text('Reporte general de finanzas', 14, 18);
    doc.setFontSize(11);
    doc.text(`Mes: ${report.monthLabel}`, 14, 26);

    doc.setFontSize(10);
    const summaryLines = [
      `Usuarios registrados: ${report.globalStats.totalUsers}`,
      `Ingresos totales: ${Formatters.formatCurrency(report.globalStats.totalIncome)}`,
      `Gastos totales: ${Formatters.formatCurrency(report.globalStats.totalExpense)}`,
      `Balance global: ${Formatters.formatCurrency(report.globalStats.totalBalance)}`,
      `Usuarios que excedieron su presupuesto: ${report.globalStats.usersOverBudget}`
    ];
    doc.text(summaryLines, 14, 34);

    doc.autoTable({
      startY: 34 + summaryLines.length * 5 + 4,
      head: [['Nombre', 'Correo', 'Ingresos', 'Gastos', 'Balance', 'Movimientos']],
      body: report.userSummaries.map((summary) => [
        summary.name,
        summary.email,
        Formatters.formatCurrency(summary.totalIncome),
        Formatters.formatCurrency(summary.totalExpense),
        Formatters.formatCurrency(summary.balance),
        String(summary.transactionCount)
      ]),
      headStyles: { fillColor: [13, 110, 253] },
      styles: { fontSize: 8 }
    });

    const alertsStartY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 12 : 100;
    doc.setFontSize(12);
    doc.text('Usuarios que excedieron el presupuesto mensual', 14, alertsStartY - 4);

    doc.autoTable({
      startY: alertsStartY,
      head: [['Nombre', 'Correo', 'Presupuesto', 'Gastado', '% Consumido']],
      body: report.overBudgetUsers.length > 0
        ? report.overBudgetUsers.map((summary) => [
          summary.name,
          summary.email,
          Formatters.formatCurrency(summary.budgetAmount),
          Formatters.formatCurrency(summary.monthExpense),
          Formatters.formatPercentage(summary.budgetUsagePercentage)
        ])
        : [['Ningún usuario ha superado su presupuesto este mes.', '', '', '', '']],
      headStyles: { fillColor: [220, 53, 69] },
      styles: { fontSize: 8 }
    });

    doc.save(buildFileName('pdf', report.monthKey));
  }

  global.Finanzas = global.Finanzas || {};
  global.Finanzas.ExportService = { buildReportData, exportToExcel, exportToPDF };
})(window);
