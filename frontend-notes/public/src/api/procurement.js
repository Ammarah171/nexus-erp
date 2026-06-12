import api from './axios';

/**
 * GET /api/procurement
 * @param {{ status?, supplier? }} params
 */
export const getPurchaseOrders = async (params = {}) => {
  const { data } = await api.get('/procurement', { params });
  return data;
};

/**
 * GET /api/procurement/:id
 * Returns the PO with its line items.
 */
export const getPurchaseOrder = async (id) => {
  const { data } = await api.get(`/procurement/${id}`);
  return data;
};

/**
 * POST /api/procurement
 * @param {{
 *   supplier: string,
 *   items: Array<{ product_id, quantity, unit_cost }>,
 *   expected_date?: string,   // ISO date
 *   notes?: string
 * }} payload
 */
export const createPurchaseOrder = async (payload) => {
  const { data } = await api.post('/procurement', payload);
  return data;
};

/**
 * PATCH /api/procurement/:id/advance
 * Moves the PO one step forward in the lifecycle:
 *   draft → pending → in_transit → received
 * On "received" the backend automatically adds stock to inventory.
 */
export const advancePurchaseOrder = async (id) => {
  const { data } = await api.patch(`/procurement/${id}/advance`);
  return data;
};