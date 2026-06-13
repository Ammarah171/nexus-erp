import api from './axios';

/**
 * GET /api/reports/dashboard
 * Returns aggregated KPIs: revenue totals, employee counts,
 * inventory health, and sales breakdown by status.
 */
export const getDashboardStats = async () => {
  const { data } = await api.get('/reports/dashboard');
  return data;
};

/**
 * Shared helper — fetches a blob and triggers a browser download.
 * @param {string} endpoint  e.g. '/reports/export/employees'
 * @param {string} filename  e.g. 'employees.xlsx'
 */
const downloadExcel = async (endpoint, filename) => {
  const { data: blob } = await api.get(endpoint, { responseType: 'blob' });
  const url  = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href     = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

/** GET /api/reports/export/employees  → employees.xlsx */
export const exportEmployeesExcel = () =>
  downloadExcel('/reports/export/employees', 'employees.xlsx');

/** GET /api/reports/export/sales  → sales.xlsx */
export const exportSalesExcel = () =>
  downloadExcel('/reports/export/sales', 'sales.xlsx');

/** GET /api/reports/export/inventory  → inventory.xlsx */
export const exportInventoryExcel = () =>
  downloadExcel('/reports/export/inventory', 'inventory.xlsx');