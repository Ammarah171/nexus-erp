import api from './axios';

/**
 * POST /api/auth/login
 * Stores tokens in localStorage on success.
 * Returns { user, accessToken, refreshToken }
 */
export const login = async (email, password) => {
  const { data } = await api.post('/auth/login', { email, password });
  localStorage.setItem('accessToken',  data.accessToken);
  localStorage.setItem('refreshToken', data.refreshToken);
  return data;
};

/**
 * POST /api/auth/register
 * @param {{ name, email, password, role? }} payload
 */
export const register = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  localStorage.setItem('accessToken',  data.accessToken);
  localStorage.setItem('refreshToken', data.refreshToken);
  return data;
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated user.
 */
export const getMe = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

/**
 * Clears local tokens — call on logout.
 */
export const logout = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
};