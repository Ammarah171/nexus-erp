import api from './axios';

/**
 * GET /api/employees
 * @param {{ dept?, status?, search?, page?, limit? }} params
 * @returns {{ data: Employee[], total, page, limit }}
 */
export const getEmployees = async (params = {}) => {
  const { data } = await api.get('/employees', { params });
  return data;
};

/**
 * GET /api/employees/stats
 * @returns {{ total, active, departments, monthly_payroll, by_department }}
 */
export const getEmployeeStats = async () => {
  const { data } = await api.get('/employees/stats');
  return data;
};

/**
 * GET /api/employees/:id
 */
export const getEmployee = async (id) => {
  const { data } = await api.get(`/employees/${id}`);
  return data;
};

/**
 * POST /api/employees
 * @param {{ name, email, department, role, salary, status?, joined_at? }} payload
 */
export const createEmployee = async (payload) => {
  const { data } = await api.post('/employees', payload);
  return data;
};

/**
 * PATCH /api/employees/:id
 * Send only the fields you want to change.
 */
export const updateEmployee = async (id, payload) => {
  const { data } = await api.patch(`/employees/${id}`, payload);
  return data;
};

/**
 * DELETE /api/employees/:id
 */
export const deleteEmployee = async (id) => {
  const { data } = await api.delete(`/employees/${id}`);
  return data;
};