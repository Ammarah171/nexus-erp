import api from './axios';

/**
 * GET /api/accounting/accounts
 * Returns the full chart of accounts.
 */
export const getAccounts = async () => {
  const { data } = await api.get('/accounting/accounts');
  return data;
};

/**
 * GET /api/accounting/balance-sheet
 * Returns accounts grouped by type with subtotals.
 */
export const getBalanceSheet = async () => {
  const { data } = await api.get('/accounting/balance-sheet');
  return data;
};

/**
 * GET /api/accounting/income-statement
 * @param {{ from?: string, to?: string }} params  ISO date strings
 */
export const getIncomeStatement = async (params = {}) => {
  const { data } = await api.get('/accounting/income-statement', { params });
  return data;
};

/**
 * POST /api/accounting/journal
 * Double-entry: debits must equal credits or the server returns 400.
 *
 * @param {{
 *   description: string,
 *   date?: string,
 *   entries: Array<{ account_id: number, debit?: number, credit?: number }>
 * }} payload
 *
 * Example — record a $1 000 sale (Revenue + Cash):
 *   postJournalEntry({
 *     description: 'Cash sale to Skyline Corp',
 *     entries: [
 *       { account_id: 1, debit: 1000 },   // Cash
 *       { account_id: 9, credit: 1000 },  // Revenue
 *     ],
 *   })
 */
export const postJournalEntry = async (payload) => {
  const { data } = await api.post('/accounting/journal', payload);
  return data;
};