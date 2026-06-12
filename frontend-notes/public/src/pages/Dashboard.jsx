import { useFetch } from '../hooks/useFetch';
import { getDashboardStats } from '../api/reports';
import { StatusBadge, Icon, fmt } from '../components';

const MetricCard = ({ label, value, sub, color }) => (
  <div className="metric-card">
    <div className="metric-card-label">{label}</div>
    <div className="metric-card-value" style={color ? { color } : {}}>{value}</div>
    {sub && <div className="metric-card-sub">{sub}</div>}
  </div>
);

const BAR_COLORS = { paid: '#639922', pending: '#BA7517', overdue: '#E24B4A', draft: '#999', cancelled: '#bbb' };

export default function Dashboard() {
  const { data, loading } = useFetch(getDashboardStats, []);

  if (loading || !data) return (
    <div>
      <div className="page-header"><h2>Dashboard</h2><p>Loading overview…</p></div>
      <div className="metrics-row">
        {[1,2,3,4].map(i => <div key={i} className="metric-card"><div style={{ height: 60, background:'var(--bg-hover)', borderRadius: 6 }} /></div>)}
      </div>
    </div>
  );

  const { revenue, employees, inventory, sales_by_status = [] } = data;
  const maxSales = Math.max(...sales_by_status.map(s => +s.total), 1);

  return (
    <>
      <div className="page-header">
        <h2>Dashboard</h2>
        <p>Live overview — {new Date().toLocaleDateString('en-GB', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</p>
      </div>

      <div className="metrics-row">
        <MetricCard label="Revenue collected"  value={fmt(revenue?.collected)}  color="var(--blue)"  sub="from paid invoices" />
        <MetricCard label="Outstanding"         value={fmt(+revenue?.pending + +revenue?.overdue)} color="var(--amber)" sub="pending + overdue" />
        <MetricCard label="Active employees"    value={employees?.active}        sub={`of ${employees?.total} total · ${employees?.departments} depts`} />
        <MetricCard label="Low / out of stock"  value={+inventory?.low_stock + +inventory?.out_of_stock} color={+inventory?.out_of_stock > 0 ? 'var(--red)' : undefined} sub={`${inventory?.out_of_stock} out of stock`} />
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-header"><span className="card-title">Sales by status</span></div>
          {sales_by_status.map(s => (
            <div key={s.status} className="bar-row">
              <label style={{ textTransform: 'capitalize' }}>{s.status}</label>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: Math.max(Math.round(+s.total / maxSales * 100), 2) + '%', background: BAR_COLORS[s.status] || '#aaa' }}>
                  {fmt(s.total)}
                </div>
              </div>
              <span style={{ fontSize: 12, color: 'var(--text-3)', width: 24, textAlign: 'right' }}>{s.count}</span>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">Inventory health</span></div>
          <div className="acct-row">
            <span>Total products</span>
            <span className="bold">{inventory?.total}</span>
          </div>
          <div className="acct-row">
            <span>Low stock</span>
            <span className="badge badge-amber">{inventory?.low_stock}</span>
          </div>
          <div className="acct-row">
            <span>Out of stock</span>
            <span className="badge badge-red">{inventory?.out_of_stock}</span>
          </div>
          <hr className="divider" />
          <div className="acct-row">
            <span>Revenue — collected</span>
            <span className="text-green bold">{fmt(revenue?.collected)}</span>
          </div>
          <div className="acct-row">
            <span>Revenue — pending</span>
            <span className="text-amber bold">{fmt(revenue?.pending)}</span>
          </div>
          <div className="acct-row">
            <span>Revenue — overdue</span>
            <span className="text-red bold">{fmt(revenue?.overdue)}</span>
          </div>
        </div>
      </div>
    </>
  );
}