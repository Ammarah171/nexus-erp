import { useState } from 'react';
import { useFetch } from '../hooks/useFetch';
import { getDashboardStats, exportEmployeesExcel, exportSalesExcel, exportInventoryExcel } from '../api/reports';
import { Icon, fmt, fmtD } from '../components';

const BAR_COLORS = { paid:'#639922', pending:'#BA7517', overdue:'#E24B4A', draft:'#9A9A94', cancelled:'#c5c5c0' };

export default function Reports() {
  const { data, loading } = useFetch(getDashboardStats, []);
  const [exporting, setExporting] = useState('');

  const doExport = async (key, fn) => {
    setExporting(key);
    try { await fn(); }
    catch { alert('Export failed — ensure you are logged in with manager or admin role.'); }
    finally { setExporting(''); }
  };

  const sales = data?.sales_by_status || [];
  const maxSales = Math.max(...sales.map(s => +s.total), 1);

  const EXPORTS = [
    { key:'employees', label:'Employees', icon:'users',     fn: exportEmployeesExcel },
    { key:'sales',     label:'Sales',     icon:'receipt',   fn: exportSalesExcel },
    { key:'inventory', label:'Inventory', icon:'package',   fn: exportInventoryExcel },
  ];

  return (
    <>
      <div className="page-header">
        <h2>Reports & Analytics</h2>
        <p>Business intelligence and data exports</p>
      </div>

      {/* KPI row */}
      {data && (
        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-card-label">Revenue collected</div>
            <div className="metric-card-value text-blue">{fmt(data.revenue?.collected)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-card-label">Outstanding</div>
            <div className="metric-card-value text-amber">
              {fmt(+data.revenue?.pending + +data.revenue?.overdue)}
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-card-label">Active employees</div>
            <div className="metric-card-value">{data.employees?.active}</div>
            <div className="metric-card-sub">of {data.employees?.total} total</div>
          </div>
          <div className="metric-card">
            <div className="metric-card-label">Inventory alerts</div>
            <div className="metric-card-value text-red">
              {+data.inventory?.low_stock + +data.inventory?.out_of_stock}
            </div>
            <div className="metric-card-sub">{data.inventory?.out_of_stock} out of stock</div>
          </div>
        </div>
      )}

      <div className="two-col">
        {/* Sales by status */}
        <div className="card">
          <div className="card-header"><span className="card-title">Revenue by status</span></div>
          {loading && <div className="state-box"><p>Loading…</p></div>}
          {sales.map(s => (
            <div key={s.status} className="bar-row">
              <label style={{ textTransform:'capitalize' }}>{s.status}</label>
              <div className="bar-track">
                <div className="bar-fill"
                     style={{ width: Math.max(Math.round(+s.total/maxSales*100),2)+'%',
                              background: BAR_COLORS[s.status]||'#aaa' }}>
                  {fmt(s.total)}
                </div>
              </div>
              <span style={{ fontSize:11, color:'var(--text-3)', width:20, textAlign:'right' }}>{s.count}</span>
            </div>
          ))}
        </div>

        {/* Inventory health */}
        <div className="card">
          <div className="card-header"><span className="card-title">Inventory health</span></div>
          {data ? (
            <>
              <div className="acct-row">
                <span>Total products</span>
                <span className="bold">{data.inventory?.total}</span>
              </div>
              <div className="acct-row">
                <span>Healthy stock</span>
                <span className="badge badge-green">
                  {+data.inventory?.total - +data.inventory?.low_stock - +data.inventory?.out_of_stock}
                </span>
              </div>
              <div className="acct-row">
                <span>Low stock</span>
                <span className="badge badge-amber">{data.inventory?.low_stock}</span>
              </div>
              <div className="acct-row">
                <span>Out of stock</span>
                <span className="badge badge-red">{data.inventory?.out_of_stock}</span>
              </div>
              <hr className="divider" />
              {/* Mini stacked bar */}
              <div style={{ height:12, borderRadius:6, overflow:'hidden', display:'flex' }}>
                {[
                  { pct: Math.round((+data.inventory?.total-+data.inventory?.low_stock-+data.inventory?.out_of_stock)/+data.inventory?.total*100)||0, color:'#639922' },
                  { pct: Math.round(+data.inventory?.low_stock/+data.inventory?.total*100)||0, color:'#EF9F27' },
                  { pct: Math.round(+data.inventory?.out_of_stock/+data.inventory?.total*100)||0, color:'#E24B4A' },
                ].map((seg,i) => (
                  <div key={i} style={{ width:seg.pct+'%', background:seg.color, transition:'width 0.4s' }} />
                ))}
              </div>
              <div className="flex gap-8 mt-4" style={{ fontSize:11, color:'var(--text-3)' }}>
                <span style={{ display:'flex', alignItems:'center', gap:4 }}><span style={{width:8,height:8,borderRadius:'50%',background:'#639922',display:'inline-block'}}/> Healthy</span>
                <span style={{ display:'flex', alignItems:'center', gap:4 }}><span style={{width:8,height:8,borderRadius:'50%',background:'#EF9F27',display:'inline-block'}}/> Low</span>
                <span style={{ display:'flex', alignItems:'center', gap:4 }}><span style={{width:8,height:8,borderRadius:'50%',background:'#E24B4A',display:'inline-block'}}/> Out</span>
              </div>
            </>
          ) : <div className="state-box"><p>Loading…</p></div>}
        </div>
      </div>

      {/* Excel exports */}
      <div className="card">
        <div className="card-header"><span className="card-title">Excel exports</span></div>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginBottom:14 }}>
          {EXPORTS.map(({ key, label, icon, fn }) => (
            <button key={key} className="btn" onClick={() => doExport(key, fn)}
                    disabled={!!exporting}>
              <Icon name={exporting===key ? 'refresh' : 'download'} size={14} />
              {exporting === key ? `Exporting ${label}…` : `Export ${label}`}
              <span className="badge badge-gray" style={{ marginLeft:4 }}>XLSX</span>
            </button>
          ))}
        </div>
        <div className="alert alert-info">
          <Icon name="alert" size={15} />
          <span>Excel exports require <strong>manager</strong> or <strong>admin</strong> role. Files are generated server-side using SheetJS and streamed as <code>.xlsx</code>.</span>
        </div>
      </div>
    </>
  );
}