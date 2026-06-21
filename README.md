# NexusERP

A full-stack Enterprise Resource Planning system built with React, Node.js/Express, and PostgreSQL. Covers employee management, inventory, procurement, sales, and accounting — with JWT authentication, role-based access control, PDF invoicing, and Excel exports.

![Stack](https://img.shields.io/badge/Frontend-React%2018-61DAFB?logo=react)
![Stack](https://img.shields.io/badge/Backend-Node.js%20%2F%20Express-339933?logo=node.js)
![Stack](https://img.shields.io/badge/Database-PostgreSQL-4169E1?logo=postgresql)
![Stack](https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens)

---

## Features

| Module | Capabilities |
|---|---|
| **Dashboard** | Live KPIs — revenue, headcount, inventory health, sales pipeline |
| **HRMS** | Employee directory, department breakdown, payroll totals, full CRUD |
| **Inventory** | Product catalog, stock adjustments (+/−), low-stock alerts, margin tracking |
| **Procurement** | Purchase order lifecycle (draft → pending → in transit → received), auto stock update on receipt |
| **Sales** | Invoice register, line items, status tracking, PDF export, Excel export |
| **Accounting** | Chart of accounts, double-entry journal, balance sheet, income statement |
| **Reports** | Aggregated analytics, department payroll charts, Excel exports for all modules |

### Technical highlights

- **JWT authentication** — access token (8h) + refresh token (7d) with silent refresh
- **Role-based access control** — `admin`, `manager`, `staff` roles enforced on every route
- **REST API** — clean resource-based endpoints, input validation via `express-validator`
- **PDF invoice generation** — server-side via `pdfmake`, streamed as download
- **Excel export** — server-side via `SheetJS (xlsx)`, streamed as `.xlsx`
- **Double-entry accounting** — balanced journal entries enforced at the API level
- **Audit trail** — stock movements logged with reason and user on every adjustment
- **PostgreSQL transactions** — `withTransaction()` wrapper ensures data consistency

---

## Tech Stack

### Backend
- **Runtime** — Node.js v18+
- **Framework** — Express 4
- **Database** — PostgreSQL 14+ with `pg` connection pool
- **Auth** — `jsonwebtoken` + `bcryptjs`
- **Validation** — `express-validator`
- **Security** — `helmet`, `cors`, `express-rate-limit`
- **PDF** — `pdfmake`
- **Excel** — `xlsx` (SheetJS)
- **Dev** — `nodemon`

### Frontend
- **Framework** — React 18
- **Build tool** — Vite 5
- **Routing** — React Router v6
- **HTTP client** — Axios (with JWT interceptor + auto-refresh)
- **State** — React hooks (`useState`, `useContext`, custom `useFetch`)

---

## Project Structure

```
nexus-erp/
├── backend/
│   ├── src/
│   │   ├── index.js                  # Express app entry point
│   │   ├── config/
│   │   │   └── db.js                 # PostgreSQL pool + helpers
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js    # JWT verify + RBAC
│   │   │   ├── error.middleware.js   # Global error handler
│   │   │   └── validate.middleware.js
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── employee.controller.js
│   │   │   ├── inventory.controller.js
│   │   │   ├── procurement.controller.js
│   │   │   ├── sales.controller.js
│   │   │   ├── accounting.controller.js
│   │   │   └── report.controller.js
│   │   └── routes/
│   │       ├── auth.routes.js
│   │       ├── employee.routes.js
│   │       ├── inventory.routes.js
│   │       ├── procurement.routes.js
│   │       ├── sales.routes.js
│   │       ├── accounting.routes.js
│   │       └── report.routes.js
│   ├── migrations/
│   │   ├── 001_create_tables.sql     # All table definitions
│   │   └── run.js                    # Migration runner
│   ├── scripts/
│   │   └── seed.js                   # Sample data seeder
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx                  # React entry point
        ├── App.jsx                   # Routes + protected layout
        ├── index.css                 # Global styles + design tokens
        ├── api/
        │   ├── axios.js              # Configured instance + interceptors
        │   ├── auth.js
        │   ├── employees.js
        │   ├── inventory.js
        │   ├── procurement.js
        │   ├── sales.js
        │   ├── accounting.js
        │   └── reports.js
        ├── components/
        │   └── index.jsx             # Sidebar, Topbar, Modal, StatusBadge, Icon, Avatar
        ├── context/
        │   └── AuthContext.jsx       # Auth state + login/logout
        ├── hooks/
        │   ├── useAuth.js
        │   └── useFetch.js           # Generic fetch hook with loading/error/refetch
        └── pages/
            ├── Login.jsx
            ├── Dashboard.jsx
            ├── HR.jsx
            ├── Inventory.jsx
            ├── Procurement.jsx
            ├── Sales.jsx
            ├── Accounting.jsx
            └── Reports.jsx
```

---

## Getting Started

### Prerequisites

- Node.js v18 or higher
- PostgreSQL 14 or higher
- npm

### 1 — Clone the repository

```bash
git clone https://github.com/your-username/nexus-erp.git
cd nexus-erp
```

### 2 — Set up the backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` and fill in your values:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=nexus_erp
DB_USER=postgres
DB_PASSWORD=your_postgres_password

JWT_SECRET=a_long_random_string_at_least_64_characters
JWT_EXPIRES_IN=8h
JWT_REFRESH_SECRET=another_long_random_string_for_refresh
JWT_REFRESH_EXPIRES_IN=7d

CLIENT_ORIGIN=http://localhost:3000
```

### 3 — Set up the database

```bash
# Create the database
createdb nexus_erp

# Run migrations (creates all tables)
node migrations/run.js

# Seed sample data
node scripts/seed.js
```

### 4 — Start the backend

```bash
npm run dev
# API running at http://localhost:5000
# Health check: http://localhost:5000/health
```

### 5 — Set up and start the frontend

```bash
cd ../frontend
npm install
npm run dev
# App running at http://localhost:3000
```

### 6 — Log in

| Email | Password | Role |
|---|---|---|
| admin@nexuserp.com | Admin1234! | admin |
| manager@nexuserp.com | Admin1234! | manager |
| staff@nexuserp.com | Staff1234! | staff |

---

## API Reference

All routes except `/api/auth/login` and `/api/auth/register` require a Bearer token:
```
Authorization: Bearer <accessToken>
```

### Auth
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Login, returns tokens |
| POST | `/api/auth/refresh` | Public | Refresh access token |
| GET | `/api/auth/me` | Any | Current user |

### Employees
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/employees` | Any | List with search/filter/pagination |
| GET | `/api/employees/stats` | Any | Headcount + payroll summary |
| GET | `/api/employees/:id` | Any | Single employee |
| POST | `/api/employees` | Manager+ | Create employee |
| PATCH | `/api/employees/:id` | Manager+ | Update employee |
| DELETE | `/api/employees/:id` | Admin | Delete employee |

### Inventory
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/inventory` | Any | List with category/low-stock filter |
| POST | `/api/inventory` | Manager+ | Create product |
| PATCH | `/api/inventory/:id` | Manager+ | Update product |
| PATCH | `/api/inventory/:id/adjust` | Any | Adjust stock `{ delta, reason }` |
| DELETE | `/api/inventory/:id` | Admin | Delete product |

### Procurement
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/procurement` | Any | List purchase orders |
| GET | `/api/procurement/:id` | Any | PO with line items |
| POST | `/api/procurement` | Manager+ | Create PO |
| PATCH | `/api/procurement/:id/advance` | Manager+ | Advance lifecycle stage |

### Sales
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/sales` | Any | List invoices |
| GET | `/api/sales/:id` | Any | Invoice with line items |
| POST | `/api/sales` | Any | Create invoice |
| PATCH | `/api/sales/:id/status` | Manager+ | Update status |
| GET | `/api/sales/:id/pdf` | Any | Download PDF |

### Accounting
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/accounting/accounts` | Any | Chart of accounts |
| GET | `/api/accounting/balance-sheet` | Any | Grouped by type |
| GET | `/api/accounting/income-statement` | Any | Revenue vs expenses |
| POST | `/api/accounting/journal` | Manager+ | Post journal entry |

### Reports
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/reports/dashboard` | Any | Aggregated KPIs |
| GET | `/api/reports/export/employees` | Manager+ | Employees XLSX |
| GET | `/api/reports/export/sales` | Manager+ | Sales XLSX |
| GET | `/api/reports/export/inventory` | Manager+ | Inventory XLSX |

---

## Role Permissions

| Action | Staff | Manager | Admin |
|---|---|---|---|
| View all modules | ✅ | ✅ | ✅ |
| Create employees, inventory, POs | ❌ | ✅ | ✅ |
| Update records | ❌ | ✅ | ✅ |
| Post journal entries | ❌ | ✅ | ✅ |
| Export reports | ❌ | ✅ | ✅ |
| Delete records | ❌ | ❌ | ✅ |

---

## Scripts

### Backend
```bash
npm run dev      # Start with nodemon (hot reload)
npm start        # Start without hot reload (production)
npm run migrate  # Run pending SQL migrations
npm run seed     # Insert sample data
npm test         # Run Jest test suite
```

### Frontend
```bash
npm run dev      # Start Vite dev server
npm run build    # Production build → dist/
npm run preview  # Preview production build locally
```

---

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| `PORT` | Express server port | `5000` |
| `NODE_ENV` | Environment | `development` |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_NAME` | Database name | `nexus_erp` |
| `DB_USER` | Database user | `postgres` |
| `DB_PASSWORD` | Database password | `secret` |
| `JWT_SECRET` | Access token secret (64+ chars) | — |
| `JWT_EXPIRES_IN` | Access token TTL | `8h` |
| `JWT_REFRESH_SECRET` | Refresh token secret (64+ chars) | — |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `7d` |
| `CLIENT_ORIGIN` | CORS allowed origin | `http://localhost:3000` |

---

## License

MIT
