const { query } = require('../config/db');
const XLSX = require('xlsx');

// ── GET /api/reports/dashboard ────────────────────────────
const dashboard = async (_req, res) => {
  const [revenue, employees, inventory, sales] = await Promise.all([
    query(`SELECT
             COALESCE(SUM(total) FILTER (WHERE status='paid'), 0)    AS collected,
             COALESCE(SUM(total) FILTER (WHERE status='pending'), 0) AS pending,
             COALESCE(SUM(total) FILTER (WHERE status='overdue'), 0) AS overdue
           FROM invoices`),
    query(`SELECT COUNT(*) AS total,
             COUNT(*) FILTER (WHERE status='active') AS active,
             COUNT(DISTINCT department) AS departments
           FROM employees`),
    query(`SELECT COUNT(*) AS total,
             COUNT(*) FILTER (WHERE stock_qty <= min_stock) AS low_stock,
             COUNT(*) FILTER (WHERE stock_qty = 0)          AS out_of_stock
           FROM inventory`),
    query(`SELECT status, COUNT(*) AS count, COALESCE(SUM(total),0) AS total
           FROM invoices GROUP BY status`),
  ]);

  res.json({
    revenue:   revenue.rows[0],
    employees: employees.rows[0],
    inventory: inventory.rows[0],
    sales_by_status: sales.rows,
  });
};

// ── GET /api/reports/export/employees ─────────────────────
// Returns an .xlsx file
const exportEmployees = async (_req, res) => {
  const result = await query(
    'SELECT name, email, department, role, salary, status, joined_at FROM employees ORDER BY name'
  );
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(result.rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Employees');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', 'attachment; filename=employees.xlsx');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
};

// ── GET /api/reports/export/sales ────────────────────────
const exportSales = async (_req, res) => {
  const result = await query(`
    SELECT i.id, i.customer_name, e.name AS salesperson,
           i.invoice_date, i.due_date, i.subtotal, i.tax, i.total, i.status
    FROM invoices i
    LEFT JOIN employees e ON e.id = i.salesperson_id
    ORDER BY i.invoice_date DESC
  `);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(result.rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Sales');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', 'attachment; filename=sales.xlsx');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
};

// ── GET /api/reports/export/inventory ────────────────────
const exportInventory = async (_req, res) => {
  const result = await query(
    `SELECT name, sku, category, stock_qty, min_stock,
            unit_cost, unit_price,
            ROUND((unit_price - unit_cost) / unit_price * 100, 1) AS margin_pct,
            supplier FROM inventory ORDER BY name`
  );
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(result.rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Inventory');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', 'attachment; filename=inventory.xlsx');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
};

module.exports = { dashboard, exportEmployees, exportSales, exportInventory };