import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

// ── SVG icon set (inline, no icon-font dependency) ────────
export const Icon = ({ name, size = 16 }) => {
  const paths = {
    dashboard:    'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
    users:        'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm8 4a4 4 0 0 1 0 8M23 21v-2a4 4 0 0 0-3-3.87',
    package:      'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
    cart:         'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z M3 6h18 M16 10a4 4 0 0 1-8 0',
    receipt:      'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8',
    calculator:   'M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M8 6h8 M8 10h2 M12 10h2 M16 10h.01 M8 14h.01 M12 14h2 M16 14h.01 M8 18h.01 M12 18h2 M16 18h.01',
    chart:        'M18 20V10 M12 20V4 M6 20v-6',
    logout:       'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9',
    plus:         'M12 5v14 M5 12h14',
    edit:         'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7 M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
    trash:        'M3 6h18 M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6 M9 6V4h6v2 M10 11v6 M14 11v6',
    x:            'M18 6L6 18 M6 6l12 12',
    download:     'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3',
    check:        'M20 6L9 17l-5-5',
    alert:        'M12 9v4 M12 17h.01 M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z',
    search:       'M21 21l-4.35-4.35 M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z',
    arrow_right:  'M5 12h14 M12 5l7 7-7 7',
    refresh:      'M23 4v6h-6 M1 20v-6h6 M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
    shield:       'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  };
  const d = paths[name] || paths.alert;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      {d.split(' M').map((seg, i) => (
        <path key={i} d={(i === 0 ? '' : 'M') + seg} />
      ))}
    </svg>
  );
};

// ── Status badge ──────────────────────────────────────────
export const StatusBadge = ({ status }) => {
  const map = {
    active: 'green', Active: 'green', paid: 'green', Paid: 'green',
    received: 'green', Received: 'green',
    pending: 'amber', Pending: 'amber', in_transit: 'amber',
    'In Transit': 'amber', on_leave: 'amber', 'On Leave': 'amber',
    overdue: 'red', Overdue: 'red', out_of_stock: 'red', cancelled: 'red',
    draft: 'gray', Draft: 'gray', inactive: 'gray', Low: 'amber',
  };
  return (
    <span className={`badge badge-${map[status] || 'gray'}`}>
      {String(status).replace('_', ' ')}
    </span>
  );
};

// ── Avatar ────────────────────────────────────────────────
const AVATAR_COLORS = [
  ['#E6F1FB','#0C447C'], ['#EAF3DE','#27500A'], ['#FAEEDA','#633806'],
  ['#EEEDFE','#3C3489'], ['#FCEBEB','#791F1F'],
];
export const Avatar = ({ name = '', index = 0, size = 32 }) => {
  const [bg, color] = AVATAR_COLORS[index % AVATAR_COLORS.length];
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="avatar" style={{ background: bg, color, width: size, height: size, fontSize: size * 0.34 }}>
      {initials}
    </div>
  );
};

// ── Modal ─────────────────────────────────────────────────
export const Modal = ({ title, onClose, onSave, saving = false, children, wide = false }) => (
  <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
    <div className="modal" style={wide ? { width: 680 } : {}}>
      <div className="modal-header">
        <span className="modal-title">{title}</span>
        <button className="btn btn-icon btn-sm" onClick={onClose}><Icon name="x" size={14} /></button>
      </div>
      {children}
      <div className="modal-footer">
        <button className="btn" onClick={onClose} disabled={saving}>Cancel</button>
        <button className="btn btn-primary" onClick={onSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  </div>
);

// ── Empty state ───────────────────────────────────────────
export const EmptyState = ({ message = 'No records found.', sub = '' }) => (
  <div className="state-box">
    <div style={{ fontSize: 28 }}>📭</div>
    <strong>{message}</strong>
    {sub && <p>{sub}</p>}
  </div>
);

// ── Loading state ─────────────────────────────────────────
export const LoadingRows = ({ cols = 5, rows = 5 }) => (
  <tbody>
    {Array.from({ length: rows }).map((_, r) => (
      <tr key={r}>
        {Array.from({ length: cols }).map((_, c) => (
          <td key={c}>
            <div style={{ height: 14, borderRadius: 4, background: 'var(--bg-hover)',
                          width: c === 0 ? '60%' : '80%', animation: 'pulse 1.4s infinite' }} />
          </td>
        ))}
      </tr>
    ))}
  </tbody>
);

// ── Sidebar ───────────────────────────────────────────────
const NAV = [
  { to: '/',            icon: 'dashboard',   label: 'Dashboard' },
  { to: '/hr',          icon: 'users',       label: 'HRMS' },
  { to: '/inventory',   icon: 'package',     label: 'Inventory' },
  { to: '/procurement', icon: 'cart',        label: 'Procurement' },
  { to: '/sales',       icon: 'receipt',     label: 'Sales' },
  { to: '/accounting',  icon: 'calculator',  label: 'Accounting' },
  { to: '/reports',     icon: 'chart',       label: 'Reports' },
];

export const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-name">NexusERP</div>
        <div className="sidebar-logo-sub">Enterprise Resource Planning</div>
      </div>
      <nav className="nav-section">
        <div className="nav-label">Modules</div>
        {NAV.map(({ to, icon, label }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) =>
            `nav-item${isActive ? ' active' : ''}`}>
            <Icon name={icon} size={15} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-user">
        <Avatar name={user?.name || 'U'} index={0} size={28} />
        <div>
          <div className="sidebar-user-name">{user?.name || 'User'}</div>
          <div className="sidebar-user-role">{user?.role || 'staff'}</div>
        </div>
        <button className="btn btn-icon btn-sm" style={{ marginLeft: 'auto' }}
                onClick={handleLogout} title="Log out">
          <Icon name="logout" size={14} />
        </button>
      </div>
    </aside>
  );
};

// ── Topbar ────────────────────────────────────────────────
export const Topbar = () => {
  const { user } = useAuth();
  return (
    <header className="topbar">
      <span className="topbar-title" />
      <div className="topbar-chips">
        <span className="badge badge-green"><Icon name="shield" size={10} /> JWT Auth</span>
        <span className="badge badge-blue">Role: {user?.role || '—'}</span>
        <span className="badge badge-gray">REST API</span>
      </div>
    </header>
  );
};

// ── fmt helpers ───────────────────────────────────────────
export const fmt  = (n) => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
export const fmtD = (n) => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });