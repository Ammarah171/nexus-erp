import api from './axios';

/**
 * GET /api/sales
 * @param {{ status?, salesperson_id?, from?, to?, page?, limit? }} params
 */
export const getInvoices = async (params = {}) => {
  const { data } = await api.get('/sales', { params });
  return data;
};

/**
 * GET /api/sales/:id
 * Returns the invoice with its line items.
 */
export const getInvoice = async (id) => {
  const { data } = await api.get(`/sales/${id}`);
  return data;
};

/**
 * POST /api/sales
 * @param {{
 *   customer_name: string,
 *   salesperson_id?: number,
 *   invoice_date?: string,
 *   due_date?: string,
 *   status?: string,
 *   items: Array<{ product_id, quantity, unit_price }>
 * }} payload
 */
export const createInvoice = async (payload) => {
  const { data } = await api.post('/sales', payload);
  return data;
};

/**
 * PATCH /api/sales/:id/status
 * @param {number} id
 * @param {'draft'|'pending'|'paid'|'overdue'|'cancelled'} status
 */
export const updateInvoiceStatus = async (id, status) => {
  const { data } = await api.patch(`/sales/${id}/status`, { status });
  return data;
};

/**
 * GET /api/sales/:id/pdf
 * Triggers a browser download of the invoice PDF.
 * Uses a direct window.open so the browser handles the file save dialog.
 */
export const downloadInvoicePdf = (id) => {
  const token = localStorage.getItem('accessToken');
  // Build a URL and open it — the server streams back application/pdf
  const url = `${api.defaults.baseURL}/sales/${id}/pdf`;

  // Fetch as blob so we can attach the Authorization header
  return api
    .get(`/sales/${id}/pdf`, { responseType: 'blob' })
    .then(({ data: blob }) => {
      const objectUrl = URL.createObjectURL(blob);
      const link      = document.createElement('a');
      link.href        = objectUrl;
      link.download    = `invoice-${id}.pdf`;
      link.click();
      URL.revokeObjectURL(objectUrl);
    });
};