const { query, withTransaction } = require('../config/db');

const FLOW = { draft: 'pending', pending: 'in_transit', in_transit: 'received' };

const getAll = async (req, res) => {
  const { status, supplier } = req.query;
  const conditions = [];
  const params = [];
  if (status)   { params.push(status);         conditions.push(`status = $${params.length}`); }
  if (supplier) { params.push(`%${supplier}%`); conditions.push(`supplier ILIKE $${params.length}`); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `SELECT po.*, COUNT(poi.id)::int AS item_count
     FROM purchase_orders po
     LEFT JOIN po_items poi ON poi.po_id = po.id
     ${where} GROUP BY po.id ORDER BY po.order_date DESC`,
    params
  );
  res.json(result.rows);
};

const getOne = async (req, res) => {
  const [po, items] = await Promise.all([
    query('SELECT * FROM purchase_orders WHERE id = $1', [req.params.id]),
    query(
      `SELECT poi.*, p.name AS product_name, p.sku
       FROM po_items poi JOIN inventory p ON p.id = poi.product_id
       WHERE poi.po_id = $1`,
      [req.params.id]
    ),
  ]);
  if (!po.rows.length) return res.status(404).json({ error: 'PO not found' });
  res.json({ ...po.rows[0], items: items.rows });
};

const create = async (req, res) => {
  const { supplier, items = [], expected_date, notes } = req.body;
  const result = await withTransaction(async (client) => {
    const total = items.reduce((s, i) => s + i.quantity * i.unit_cost, 0);
    const po = await client.query(
      `INSERT INTO purchase_orders (supplier, total_amount, status, expected_date, notes, created_by)
       VALUES ($1,$2,'draft',$3,$4,$5) RETURNING *`,
      [supplier, total, expected_date, notes, req.user.id]
    );
    const poId = po.rows[0].id;
    for (const item of items) {
      await client.query(
        `INSERT INTO po_items (po_id, product_id, quantity, unit_cost, line_total)
         VALUES ($1,$2,$3,$4,$5)`,
        [poId, item.product_id, item.quantity, item.unit_cost, item.quantity * item.unit_cost]
      );
    }
    return po.rows[0];
  });
  res.status(201).json(result);
};

// ── PATCH /api/procurement/:id/advance ───────────────────
// Moves PO through the lifecycle; on "received" updates inventory
const advance = async (req, res) => {
  const result = await withTransaction(async (client) => {
    const po = await client.query(
      'SELECT * FROM purchase_orders WHERE id = $1 FOR UPDATE', [req.params.id]
    );
    if (!po.rows.length) throw { statusCode: 404, message: 'PO not found' };
    const current = po.rows[0].status;
    const next    = FLOW[current];
    if (!next) throw { statusCode: 400, message: `Cannot advance from status: ${current}` };

    await client.query(
      `UPDATE purchase_orders SET status = $1, updated_at = NOW() WHERE id = $2`,
      [next, req.params.id]
    );

    // When goods are received, update inventory stock
    if (next === 'received') {
      const items = await client.query(
        'SELECT * FROM po_items WHERE po_id = $1', [req.params.id]
      );
      for (const item of items.rows) {
        await client.query(
          `UPDATE inventory SET stock_qty = stock_qty + $1, updated_at = NOW() WHERE id = $2`,
          [item.quantity, item.product_id]
        );
        await client.query(
          `INSERT INTO stock_movements (inventory_id, delta, reason, performed_by)
           VALUES ($1, $2, 'po_received', $3)`,
          [item.product_id, item.quantity, req.user.id]
        );
      }
    }

    return (await client.query('SELECT * FROM purchase_orders WHERE id = $1', [req.params.id])).rows[0];
  });
  res.json(result);
};

module.exports = { getAll, getOne, create, advance };