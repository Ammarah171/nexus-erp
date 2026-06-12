import api from './axios';

/**
 * GET /api/inventory
 * @param {{ category?, low_stock?, search? }} params
 */
export const getInventory = async (params = {}) => {
  const { data } = await api.get('/inventory', { params });
  return data;
};

/**
 * GET /api/inventory/:id
 */
export const getInventoryItem = async (id) => {
  const { data } = await api.get(`/inventory/${id}`);
  return data;
};

/**
 * POST /api/inventory
 * @param {{ name, sku, category?, stock_qty?, min_stock?, unit_cost, unit_price, supplier? }} payload
 */
export const createInventoryItem = async (payload) => {
  const { data } = await api.post('/inventory', payload);
  return data;
};

/**
 * PATCH /api/inventory/:id
 */
export const updateInventoryItem = async (id, payload) => {
  const { data } = await api.patch(`/inventory/${id}`, payload);
  return data;
};

/**
 * PATCH /api/inventory/:id/adjust
 * @param {number} id
 * @param {number} delta   Positive = stock in, negative = stock out
 * @param {string} reason  e.g. "sale" | "damage" | "restock" | "manual"
 */
export const adjustStock = async (id, delta, reason = 'manual') => {
  const { data } = await api.patch(`/inventory/${id}/adjust`, { delta, reason });
  return data;
};

/**
 * DELETE /api/inventory/:id
 */
export const deleteInventoryItem = async (id) => {
  const { data } = await api.delete(`/inventory/${id}`);
  return data;
};