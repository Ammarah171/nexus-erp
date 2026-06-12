require('dotenv').config();
const express  = require('express');
const helmet   = require('helmet');
const cors     = require('cors');
const morgan   = require('morgan');
const rateLimit = require('express-rate-limit');

const authRoutes        = require('./routes/auth.routes');
const employeeRoutes    = require('./routes/employee.routes');
const inventoryRoutes   = require('./routes/inventory.routes');
const procurementRoutes = require('./routes/procurement.routes');
const salesRoutes       = require('./routes/sales.routes');
const accountingRoutes  = require('./routes/accounting.routes');
const reportRoutes      = require('./routes/report.routes');

const { errorHandler } = require('./middleware/error.middleware');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Security ─────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));

// ── Rate limiting ─────────────────────────────────────────
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  max:      parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  standardHeaders: true,
  legacyHeaders:   false,
});
app.use('/api/', limiter);

// ── Body parsing & logging ────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ── Health check ──────────────────────────────────────────
app.get('/health', (_req, res) =>
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
);

// ── API Routes ────────────────────────────────────────────
app.use('/api/auth',        authRoutes);
app.use('/api/employees',   employeeRoutes);
app.use('/api/inventory',   inventoryRoutes);
app.use('/api/procurement', procurementRoutes);
app.use('/api/sales',       salesRoutes);
app.use('/api/accounting',  accountingRoutes);
app.use('/api/reports',     reportRoutes);

// ── 404 fallback ──────────────────────────────────────────
app.use((_req, res) =>
  res.status(404).json({ error: 'Route not found' })
);

// ── Global error handler ──────────────────────────────────
app.use(errorHandler);

app.listen(PORT, () =>
  console.log(`✅  NexusERP API running on http://localhost:${PORT}`)
);

module.exports = app; // for supertest