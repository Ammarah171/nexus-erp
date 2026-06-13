import { useAuth } from '../hooks/useAuth';
import { Icon } from './index';

export const Topbar = () => {
  const { user } = useAuth();
  return (
    <header className="topbar">
      <span className="topbar-title" />
      <div className="topbar-chips">
        <span className="badge badge-green">
          <Icon name="shield" size={10} /> JWT Auth
        </span>
        <span className="badge badge-blue">Role: {user?.role || '—'}</span>
        <span className="badge badge-gray">REST API</span>
      </div>
    </header>
  );
};