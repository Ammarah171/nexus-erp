import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Icon, Avatar } from './index';

const NAV = [
  { to: '/',            icon: 'dashboard',  label: 'Dashboard'   },
  { to: '/hr',          icon: 'users',      label: 'HRMS'        },
  { to: '/inventory',   icon: 'package',    label: 'Inventory'   },
  { to: '/procurement', icon: 'cart',       label: 'Procurement' },
  { to: '/sales',       icon: 'receipt',    label: 'Sales'       },
  { to: '/accounting',  icon: 'calculator', label: 'Accounting'  },
  { to: '/reports',     icon: 'chart',      label: 'Reports'     },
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
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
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
        <button
          className="btn btn-icon btn-sm"
          style={{ marginLeft: 'auto' }}
          onClick={handleLogout}
          title="Log out"
        >
          <Icon name="logout" size={14} />
        </button>
      </div>
    </aside>
  );
};