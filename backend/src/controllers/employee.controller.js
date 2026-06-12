const { query } = require('../config/db');

// ── GET /api/employees ────────────────────────────────────
const getAll = async (req, res) => {
  const { dept, status, search, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;
  const conditions = [];
  const params = [];

  if (dept)   { params.push(dept);   conditions.push(`department = $${params.length}`); }
  if (status) { params.push(status); conditions.push(`status = $${params.length}`); }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length})`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  params.push(limit, offset);

  const [rows, count] = await Promise.all([
    query(
      `SELECT id, name, email, department, role, salary, status, joined_at
       FROM employees ${where}
       ORDER BY name
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    ),
    query(`SELECT COUNT(*) FROM employees ${where}`, params.slice(0, -2)),
  ]);

  res.json({
    data:  rows.rows,
    total: parseInt(count.rows[0].count, 10),
    page:  parseInt(page, 10),
    limit: parseInt(limit, 10),
  });
};

// ── GET /api/employees/:id ────────────────────────────────
const getOne = async (req, res) => {
  const result = await query(
    'SELECT * FROM employees WHERE id = $1', [req.params.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Employee not found' });
  res.json(result.rows[0]);
};

// ── POST /api/employees ───────────────────────────────────
const create = async (req, res) => {
  const { name, email, department, role, salary, status = 'active', joined_at } = req.body;
  const result = await query(
    `INSERT INTO employees (name, email, department, role, salary, status, joined_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     RETURNING *`,
    [name, email, department, role, salary, status, joined_at || new Date()]
  );
  res.status(201).json(result.rows[0]);
};

// ── PATCH /api/employees/:id ──────────────────────────────
const update = async (req, res) => {
  const fields = ['name','email','department','role','salary','status'];
  const updates = [];
  const params  = [];

  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      params.push(req.body[f]);
      updates.push(`${f} = $${params.length}`);
    }
  });

  if (!updates.length) return res.status(400).json({ error: 'No fields to update' });

  params.push(req.params.id);
  const result = await query(
    `UPDATE employees SET ${updates.join(', ')}, updated_at = NOW()
     WHERE id = $${params.length} RETURNING *`,
    params
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Employee not found' });
  res.json(result.rows[0]);
};

// ── DELETE /api/employees/:id ─────────────────────────────
const remove = async (req, res) => {
  const result = await query(
    'DELETE FROM employees WHERE id = $1 RETURNING id', [req.params.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Employee not found' });
  res.json({ message: 'Employee deleted', id: req.params.id });
};

// ── GET /api/employees/stats/summary ─────────────────────
const summary = async (_req, res) => {
  const result = await query(`
    SELECT
      COUNT(*)                                           AS total,
      COUNT(*) FILTER (WHERE status = 'active')         AS active,
      COUNT(DISTINCT department)                         AS departments,
      COALESCE(SUM(salary) / 12, 0)                    AS monthly_payroll,
      json_object_agg(department, dept_count)            AS by_department
    FROM employees,
    LATERAL (
      SELECT COUNT(*) AS dept_count
      FROM employees e2 WHERE e2.department = employees.department
    ) sub
    GROUP BY ()
  `);
  res.json(result.rows[0]);
};

module.exports = { getAll, getOne, create, update, remove, summary };