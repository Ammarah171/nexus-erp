const { query, withTransaction } = require('../config/db');

const STATUSES = ['draft', 'pending', 'paid', 'overdue', 'cancelled'];

const getAll = async (req, res) => {
  const { status, salesperson_id, from, to, page = 1, limit = 20 } = req.query;
  const conditions = [];
  const params = [];

  if (status)         { params.push(status);         conditions.push(`i.status = $${params.length}`); }
  if (salesperson_id) { params.push(salesperson_id); conditions.push(`i.salesperson_id = $${params.length}`); }
  if (from)           { params.push(from);           conditions.push(`i.invoice_date >= $${params.length}`); }
  if (to)             { params.push(to);             conditions.push(`i.invoice_date <= $${params.length}`); }

  const where  = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const offset = (page - 1) * limit;
  params.push(limit, offset);

  const result = await query(
    `SELECT i.*,
            e.name AS salesperson_name,
            COUNT(ii.id)::int AS item_count
     FROM invoices i
     LEFT JOIN employees e  ON e.id = i.salesperson_id
     LEFT JOIN invoice_items ii ON ii.invoice_id = i.id
     ${where}
     GROUP BY i.id, e.name
     ORDER BY i.invoice_date DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  res.json(result.rows);
};

const getOne = async (req, res) => {
  const [inv, items] = await Promise.all([
    query(
      `SELECT i.*, e.name AS salesperson_name
       FROM invoices i
       LEFT JOIN employees e ON e.id = i.salesperson_id
       WHERE i.id = $1`,
      [req.params.id]
    ),
    query(
      `SELECT ii.*, p.name AS product_name, p.sku
       FROM invoice_items ii
       JOIN inventory p ON p.id = ii.product_id
       WHERE ii.invoice_id = $1`,
      [req.params.id]
    ),
  ]);
  if (!inv.rows.length) return res.status(404).json({ error: 'Invoice not found' });
  res.json({ ...inv.rows[0], items: items.rows });
};

const create = async (req, res) => {
  const { customer_name, salesperson_id, invoice_date, due_date, status = 'draft', items = [] } = req.body;

  const result = await withTransaction(async (client) => {
    // Calculate totals
    const subtotal = items.reduce((s, i) => s + i.quantity * i.unit_price, 0);
    const tax      = subtotal * 0.15; // 15% VAT — adjust as needed
    const total    = subtotal + tax;

    const inv = await client.query(
      `INSERT INTO invoices (customer_name, salesperson_id, invoice_date, due_date, status, subtotal, tax, total)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [customer_name, salesperson_id, invoice_date || new Date(), due_date, status, subtotal, tax, total]
    );
    const invoiceId = inv.rows[0].id;

    for (const item of items) {
      await client.query(
        `INSERT INTO invoice_items (invoice_id, product_id, quantity, unit_price, line_total)
         VALUES ($1,$2,$3,$4,$5)`,
        [invoiceId, item.product_id, item.quantity, item.unit_price, item.quantity * item.unit_price]
      );
    }
    return inv.rows[0];
  });

  res.status(201).json(result);
};

const updateStatus = async (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` });
  }
  const result = await query(
    `UPDATE invoices SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
    [status, req.params.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Invoice not found' });
  res.json(result.rows[0]);
};

// ── GET /api/sales/:id/pdf ────────────────────────────────
const exportPdf = async (req, res) => {
  const [inv, items] = await Promise.all([
    query('SELECT * FROM invoices WHERE id = $1', [req.params.id]),
    query(
      `SELECT ii.*, p.name AS product_name FROM invoice_items ii
       JOIN inventory p ON p.id = ii.product_id WHERE ii.invoice_id = $1`,
      [req.params.id]
    ),
  ]);
  if (!inv.rows.length) return res.status(404).json({ error: 'Invoice not found' });

  const invoice = inv.rows[0];
  const PdfPrinter = require('pdfmake');
  const fonts = {
    Roboto: {
      normal:      'node_modules/pdfmake/build/vfs_fonts.js',
      bold:        'node_modules/pdfmake/build/vfs_fonts.js',
      italics:     'node_modules/pdfmake/build/vfs_fonts.js',
      bolditalics: 'node_modules/pdfmake/build/vfs_fonts.js',
    },
  };

  const printer = new PdfPrinter(fonts);
  const docDefinition = {
    content: [
      { text: 'NexusERP', style: 'header' },
      { text: `Invoice #${invoice.id}`, style: 'subheader' },
      { text: `Customer: ${invoice.customer_name}` },
      { text: `Date: ${new Date(invoice.invoice_date).toLocaleDateString()}` },
      { text: '\n' },
      {
        table: {
          widths: ['*', 'auto', 'auto', 'auto'],
          body: [
            ['Product', 'Qty', 'Unit Price', 'Total'],
            ...items.rows.map(i => [
              i.product_name,
              i.quantity,
              `$${parseFloat(i.unit_price).toFixed(2)}`,
              `$${parseFloat(i.line_total).toFixed(2)}`,
            ]),
            ['', '', 'Subtotal', `$${parseFloat(invoice.subtotal).toFixed(2)}`],
            ['', '', 'Tax (15%)', `$${parseFloat(invoice.tax).toFixed(2)}`],
            ['', '', 'Total',    `$${parseFloat(invoice.total).toFixed(2)}`],
          ],
        },
      },
    ],
    styles: {
      header:    { fontSize: 22, bold: true, margin: [0, 0, 0, 8] },
      subheader: { fontSize: 16, bold: true, margin: [0, 0, 0, 4] },
    },
  };

  const pdfDoc = printer.createPdfKitDocument(docDefinition);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=invoice-${invoice.id}.pdf`);
  pdfDoc.pipe(res);
  pdfDoc.end();
};

module.exports = { getAll, getOne, create, updateStatus, exportPdf };