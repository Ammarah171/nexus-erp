const { query, withTransaction } = require('../config/db');

const getAll = async (req, res) => {
  const { category, low_stock, search } = req.query;
  const conditions = [];
  const params = [];

  if (category) { params.push(category); conditions.push(`category = $${params.length}`); }
  if (low_stock === 'true') conditions.push('stock_qty <= min_stock');
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(name ILIKE $${params.length} OR sku ILIKE $${params.length})`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `SELECT *, ROUND((unit_price - unit_cost) / unit_price * 100, 1) AS margin_pct
     FROM inventory ${where} ORDER BY name`,
    params
  );
  res.json(result.rows);
};

const getOne = async (req, res) => {
  const result = await query('SELECT * FROM inventory WHERE id = $1', [req.params.id]);
  if (!result.rows.length) return res.status(404).json({ error: 'Product not found' });
  res.json(result.rows[0]);
};

const create = async (req, res) => {
  const { name, sku, category, stock_qty = 0, min_stock = 5, unit_cost, unit_price, supplier } = req.body;
  const result = await query(
    `INSERT INTO inventory (name, sku, category, stock_qty, min_stock, unit_cost, unit_price, supplier)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [name, sku, category, stock_qty, min_stock, unit_cost, unit_price, supplier]
  );
  res.status(201).json(result.rows[0]);
};

const update = async (req, res) => {
  const fields = ['name','sku','category','stock_qty','min_stock','unit_cost','unit_price','supplier'];
  const updates = [];
  const params  = [];
  fields.forEach(f => {
    if (req.body[f] !== undefined) { params.push(req.body[f]); updates.push(`${f} = $${params.length}`); }
  });
  if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
  params.push(req.params.id);
  const result = await query(
    `UPDATE inventory SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${params.length} RETURNING *`,
    params
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Product not found' });
  res.json(result.rows[0]);
};

const remove = async (req, res) => {
  const result = await query('DELETE FROM inventory WHERE id = $1 RETURNING id', [req.params.id]);
  if (!result.rows.length) return res.status(404).json({ error: 'Product not found' });
  res.json({ message: 'Product deleted' });
};

// ── PATCH /api/inventory/:id/adjust ──────────────────────
// Body: { delta: +5 | -3, reason: "sale" | "damage" | "restock" }
const adjustStock = async (req, res) => {
  const { delta, reason = 'manual' } = req.body;
  if (typeof delta !== 'number') return res.status(400).json({ error: 'delta must be a number' });

  const result = await withTransaction(async (client) => {
    const item = await client.query(
      'SELECT * FROM inventory WHERE id = $1 FOR UPDATE', [req.params.id]
    );
    if (!item.rows.length) throw { statusCode: 404, message: 'Product not found' };

    const newQty = item.rows[0].stock_qty + delta;
    if (newQty < 0) throw { statusCode: 400, message: 'Insufficient stock' };

    const updated = await client.query(
      'UPDATE inventory SET stock_qty = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [newQty, req.params.id]
    );
    // Audit log
    await client.query(
      `INSERT INTO stock_movements (inventory_id, delta, reason, performed_by)
       VALUES ($1, $2, $3, $4)`,
      [req.params.id, delta, reason, req.user.id]
    );
    return updated.rows[0];
  });

  res.json(result);
};

module.exports = { getAll, getOne, create, update, remove, adjustStock };