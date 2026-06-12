const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const { query } = require('../config/db');

// ── Token helpers ─────────────────────────────────────────
const signAccess = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });

const signRefresh = (payload) =>
  jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  });

// ── POST /api/auth/register ───────────────────────────────
const register = async (req, res) => {
  const { name, email, password, role = 'staff' } = req.body;

  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const hash = await bcrypt.hash(password, 12);
  const result = await query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at`,
    [name, email, hash, role]
  );

  const user = result.rows[0];
  const accessToken  = signAccess({ id: user.id, email: user.email, role: user.role });
  const refreshToken = signRefresh({ id: user.id });

  res.status(201).json({ user, accessToken, refreshToken });
};

// ── POST /api/auth/login ──────────────────────────────────
const login = async (req, res) => {
  const { email, password } = req.body;

  const result = await query(
    'SELECT id, name, email, password_hash, role FROM users WHERE email = $1',
    [email]
  );
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const { password_hash, ...safeUser } = user;
  const accessToken  = signAccess({ id: user.id, email: user.email, role: user.role });
  const refreshToken = signRefresh({ id: user.id });

  res.json({ user: safeUser, accessToken, refreshToken });
};

// ── POST /api/auth/refresh ────────────────────────────────
const refresh = async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(401).json({ error: 'Refresh token required' });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const result  = await query(
      'SELECT id, email, role FROM users WHERE id = $1',
      [decoded.id]
    );
    const user = result.rows[0];
    if (!user) return res.status(401).json({ error: 'User not found' });

    const accessToken = signAccess({ id: user.id, email: user.email, role: user.role });
    res.json({ accessToken });
  } catch {
    res.status(403).json({ error: 'Invalid or expired refresh token' });
  }
};

// ── GET /api/auth/me ──────────────────────────────────────
const me = async (req, res) => {
  const result = await query(
    'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
    [req.user.id]
  );
  res.json(result.rows[0] || {});
};

module.exports = { register, login, refresh, me };