require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('../src/config/db');

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    console.log('🌱  Seeding NexusERP database...\n');

    // ── Users ───────────────────────────────────────────────
    const adminHash = await bcrypt.hash('Admin1234!', 12);
    const staffHash = await bcrypt.hash('Staff1234!', 12);

    await client.query(`
      INSERT INTO users (name, email, password_hash, role) VALUES
        ('System Admin',    'admin@nexuserp.com',   $1, 'admin'),
        ('Sarah Manager',   'manager@nexuserp.com', $1, 'manager'),
        ('John Staff',      'staff@nexuserp.com',   $2, 'staff')
      ON CONFLICT (email) DO NOTHING
    `, [adminHash, staffHash]);

    console.log('  ✅  Users seeded');

    // ── Employees ────────────────────────────────────────────
    await client.query(`
      INSERT INTO employees (name, email, department, role, salary, status, joined_at) VALUES
        ('Ayesha Rahman',    'a.rahman@corp.com',    'Engineering', 'Senior Developer',  95000, 'active',   '2022-03-15'),
        ('Tanvir Hossain',   't.hossain@corp.com',   'Sales',       'Account Manager',   65000, 'active',   '2021-07-01'),
        ('Nadia Islam',      'n.islam@corp.com',     'HR',          'HR Manager',        72000, 'active',   '2020-01-10'),
        ('Rahim Chowdhury',  'r.chowdhury@corp.com', 'Engineering', 'Junior Developer',  48000, 'active',   '2023-06-01'),
        ('Sumaiya Begum',    's.begum@corp.com',     'Finance',     'Accountant',        60000, 'on_leave', '2019-11-20'),
        ('Karim Uddin',      'k.uddin@corp.com',     'Operations',  'Ops Lead',          70000, 'active',   '2021-03-08'),
        ('Farhana Akter',    'f.akter@corp.com',     'Sales',       'Sales Rep',         55000, 'active',   '2022-09-15'),
        ('Mostofa Kamal',    'm.kamal@corp.com',     'Engineering', 'DevOps Engineer',   88000, 'active',   '2020-05-20')
      ON CONFLICT (email) DO NOTHING
    `);
    console.log('  ✅  Employees seeded');

    // ── Inventory ────────────────────────────────────────────
    await client.query(`
      INSERT INTO inventory (name, sku, category, stock_qty, min_stock, unit_cost, unit_price, supplier) VALUES
        ('Laptop Pro X',        'LPX-001', 'Electronics',    24,  5,  850.00, 1299.00, 'TechCorp'),
        ('Office Chair Ergo',   'OCE-042', 'Furniture',       3,  5,  120.00,  249.00, 'FurnitureHub'),
        ('USB-C Hub 7-port',    'UCH-007', 'Electronics',    58, 10,   22.00,   49.00, 'TechCorp'),
        ('A4 Paper Ream 500',   'APR-500', 'Office Supplies',200, 50,    4.00,    8.00, 'OfficeWorld'),
        ('Wireless Mouse',      'WM-203',  'Electronics',     0, 10,   18.00,   39.00, 'TechCorp'),
        ('Standing Desk',       'SD-110',  'Furniture',       8,  3,  320.00,  599.00, 'FurnitureHub'),
        ('Monitor 27-inch 4K',  'MON-027', 'Electronics',    15,  5,  380.00,  649.00, 'TechCorp'),
        ('Mechanical Keyboard', 'MKB-101', 'Electronics',    30,  8,   55.00,  119.00, 'TechCorp'),
        ('Whiteboard 120cm',    'WBD-120', 'Office Supplies', 6,  2,   40.00,   85.00, 'OfficeWorld'),
        ('Desk Lamp LED',       'DLM-500', 'Office Supplies',45, 10,   12.00,   28.00, 'OfficeWorld')
      ON CONFLICT (sku) DO NOTHING
    `);
    console.log('  ✅  Inventory seeded');

    // ── Chart of accounts ────────────────────────────────────
    await client.query(`
      INSERT INTO accounts (code, name, type, balance) VALUES
        ('1001', 'Cash & Bank',           'Asset',     245800.00),
        ('1200', 'Accounts Receivable',   'Asset',      92340.00),
        ('1500', 'Inventory',             'Asset',     180600.00),
        ('1600', 'Prepaid Expenses',      'Asset',       8200.00),
        ('2001', 'Accounts Payable',      'Liability',  38200.00),
        ('2100', 'Salaries Payable',      'Liability',  44000.00),
        ('2200', 'Tax Payable',           'Liability',  12400.00),
        ('3001', 'Owner Equity',          'Equity',    436540.00),
        ('3100', 'Retained Earnings',     'Equity',     58000.00),
        ('4001', 'Product Revenue',       'Revenue',   284000.00),
        ('4100', 'Service Revenue',       'Revenue',    32000.00),
        ('5001', 'Cost of Goods Sold',    'Expense',   128000.00),
        ('5100', 'Salaries Expense',      'Expense',    96000.00),
        ('5200', 'Rent & Utilities',      'Expense',    18000.00),
        ('5300', 'Marketing & Ads',       'Expense',    14000.00),
        ('5400', 'Depreciation',          'Expense',     8000.00)
      ON CONFLICT (code) DO NOTHING
    `);
    console.log('  ✅  Chart of accounts seeded');

    // ── Purchase orders ──────────────────────────────────────
    const poResult = await client.query(`
      INSERT INTO purchase_orders (supplier, status, total_amount, order_date, expected_date) VALUES
        ('TechCorp',     'received',   4250.00, '2025-05-20', '2025-05-27'),
        ('OfficeWorld',  'pending',     820.00, '2025-05-28', '2025-06-05'),
        ('FurnitureHub', 'in_transit', 1440.00, '2025-06-01', '2025-06-10'),
        ('TechCorp',     'draft',       340.00, '2025-06-05', NULL)
      RETURNING id
    `);
    const [po1, po2, po3, po4] = poResult.rows;

    // Get inventory IDs
    const inv = await client.query('SELECT id, sku FROM inventory');
    const invMap = Object.fromEntries(inv.rows.map(r => [r.sku, r.id]));

    await client.query(`
      INSERT INTO po_items (po_id, product_id, quantity, unit_cost, line_total) VALUES
        ($1, $5, 3, 850.00, 2550.00),
        ($1, $6, 2, 380.00, 760.00),
        ($2, $7, 200, 4.00,  800.00),
        ($2, $8, 1,   20.00,  20.00),
        ($3, $9, 4,  120.00, 480.00),
        ($3, $10, 6,  320.00, 1920.00),
        ($4, $11, 10,  18.00,  180.00),
        ($4, $12, 10,  22.00,  220.00)
    `, [
      po1.id, po2.id, po3.id, po4.id,
      invMap['LPX-001'], invMap['MON-027'], invMap['APR-500'],
      invMap['WM-203'],  invMap['OCE-042'], invMap['SD-110'],
      invMap['WM-203'],  invMap['UCH-007'],
    ]);
    console.log('  ✅  Purchase orders seeded');

    // ── Invoices ─────────────────────────────────────────────
    const empResult = await client.query('SELECT id, name FROM employees');
    const empMap = Object.fromEntries(empResult.rows.map(r => [r.name, r.id]));

    const invResult = await client.query(`
      INSERT INTO invoices (customer_name, salesperson_id, invoice_date, due_date, status, subtotal, tax, total)
      VALUES
        ('Dhaka Tech Ltd',  $1, '2025-06-01', '2025-06-15', 'paid',    2475.00, 371.25, 2846.25),
        ('Bengal Exports',  $1, '2025-06-03', '2025-06-17', 'pending', 5391.30, 808.70, 6200.00),
        ('Skyline Corp',    $2, '2025-06-05', '2025-06-19', 'paid',    1129.57, 169.43, 1299.00),
        ('Greenfield LLC',  $1, '2025-05-20', '2025-06-03', 'overdue', 3382.61, 507.39, 3890.00),
        ('Metro Systems',   $3, '2025-06-09', '2025-06-23', 'draft',    859.13, 128.87,  988.00)
      RETURNING id
    `, [
      empMap['Tanvir Hossain'],
      empMap['Nadia Islam'],
      empMap['Rahim Chowdhury'],
    ]);

    const [inv1, inv2, inv3, inv4, inv5] = invResult.rows;
    await client.query(`
      INSERT INTO invoice_items (invoice_id, product_id, quantity, unit_price, line_total) VALUES
        ($1, $6, 1, 1299.00, 1299.00),
        ($1, $7, 3,   49.00,  147.00),
        ($2, $6, 3, 1299.00, 3897.00),
        ($2, $8, 2,  119.00,  238.00),
        ($3, $6, 1, 1299.00, 1299.00),
        ($4, $9, 2,  649.00, 1298.00),
        ($4, $10,4,   49.00,  196.00),
        ($5, $7, 2,  249.00,  498.00),
        ($5, $11,1,  119.00,  119.00)
    `, [
      inv1.id, inv2.id, inv3.id, inv4.id, inv5.id,
      invMap['LPX-001'], invMap['UCH-007'], invMap['MKB-101'],
      invMap['MON-027'], invMap['UCH-007'], invMap['MKB-101'],
    ]);
    console.log('  ✅  Invoices seeded');

    await client.query('COMMIT');
    console.log('\n🎉  Database seeded successfully!\n');
    console.log('  Login credentials:');
    console.log('  ┌─────────────────────────────────────────────┐');
    console.log('  │  admin@nexuserp.com     / Admin1234!  (admin)   │');
    console.log('  │  manager@nexuserp.com   / Admin1234!  (manager) │');
    console.log('  │  staff@nexuserp.com     / Staff1234!  (staff)   │');
    console.log('  └─────────────────────────────────────────────┘\n');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌  Seed failed:', err.message);
    console.error(err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();