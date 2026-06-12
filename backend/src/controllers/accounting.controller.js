const { query, withTransaction } = require('../config/db');

// ── GET /api/accounting/accounts ─────────────────────────
const getAccounts = async (_req, res) => {
  const result = await query(
    `SELECT * FROM accounts ORDER BY code`
  );
  res.json(result.rows);
};

// ── POST /api/accounting/journal ─────────────────────────
// Double-entry: body = { description, entries: [{account_id, debit, credit}] }
const postJournal = async (req, res) => {
  const { description, entries, date } = req.body;

  // Validate balanced entry
  const totalDebit  = entries.reduce((s, e) => s + (e.debit  || 0), 0);
  const totalCredit = entries.reduce((s, e) => s + (e.credit || 0), 0);
  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    return res.status(400).json({ error: 'Journal entry is not balanced (debits ≠ credits)' });
  }

  const result = await withTransaction(async (client) => {
    const journal = await client.query(
      `INSERT INTO journal_entries (description, entry_date, created_by)
       VALUES ($1, $2, $3) RETURNING *`,
      [description, date || new Date(), req.user.id]
    );
    const jId = journal.rows[0].id;

    for (const entry of entries) {
      await client.query(
        `INSERT INTO journal_lines (journal_id, account_id, debit, credit)
         VALUES ($1,$2,$3,$4)`,
        [jId, entry.account_id, entry.debit || 0, entry.credit || 0]
      );
      // Update account balance
      const net = (entry.debit || 0) - (entry.credit || 0);
      await client.query(
        `UPDATE accounts SET balance = balance + $1 WHERE id = $2`,
        [net, entry.account_id]
      );
    }
    return journal.rows[0];
  });

  res.status(201).json(result);
};

// ── GET /api/accounting/balance-sheet ────────────────────
const balanceSheet = async (_req, res) => {
  const result = await query(`
    SELECT type, json_agg(json_build_object(
      'code', code, 'name', name, 'balance', balance
    ) ORDER BY code) AS accounts,
    SUM(balance) AS total
    FROM accounts
    GROUP BY type
    ORDER BY CASE type
      WHEN 'Asset' THEN 1 WHEN 'Liability' THEN 2
      WHEN 'Equity' THEN 3 WHEN 'Revenue' THEN 4
      ELSE 5 END
  `);
  res.json(result.rows);
};

// ── GET /api/accounting/income-statement ─────────────────
const incomeStatement = async (req, res) => {
  const { from, to } = req.query;
  // Simplified: read from accounts table balances
  const result = await query(`
    SELECT
      SUM(balance) FILTER (WHERE type = 'Revenue') AS revenue,
      SUM(balance) FILTER (WHERE type = 'Expense') AS expenses,
      SUM(balance) FILTER (WHERE type = 'Revenue') -
        SUM(balance) FILTER (WHERE type = 'Expense') AS net_income
    FROM accounts
  `);
  res.json(result.rows[0]);
};

module.exports = { getAccounts, postJournal, balanceSheet, incomeStatement };