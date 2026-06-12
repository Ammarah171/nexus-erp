import { useState } from 'react';
import { useFetch } from '../hooks/useFetch';
import { getInvoices, createInvoice, updateInvoiceStatus, downloadInvoicePdf } from '../api/sales';
import { getInventory } from '../api/inventory';
import { getEmployees } from '../api/employees';
import { Modal, StatusBadge, Icon, EmptyState, LoadingRows, fmt, fmtD } from '../components';

const STATUSES = ['draft','pending','paid','overdue','cancelled'];
const BLANK_ITEM = { product_id:'', quantity:1, unit_price:'' };

const STATUS_NEXT = { draft:'pending', pending:'paid', overdue:'paid' };

export default function Sales() {
  const [statusFlt, setStatusFlt] = useState('');
  const [modal,     setModal]     = useState(false);
  const [detail,    setDetail]    = useState(null);
  const [form,      setForm]      = useState({ customer_name:'', salesperson_id:'', due_date:'', items:[{...BLANK_ITEM}] });
  const [err,       setErr]       = useState('');
  const [saving,    setSaving]    = useState(false);
  const [downloading, setDownloading] = useState(null);

  const { data: invoices = [], loading, refetch } = useFetch(
    () => getInvoices({ status: statusFlt }),
    [statusFlt]
  );
  const { data: products = [] } = useFetch(getInventory, []);
  const { data: empRes }        = useFetch(() => getEmployees({ dept:'Sales' }), []);
  const employees = empRes?.data || [];

  const collected = invoices.filter(i => i.status === 'paid').reduce((s,i) => s + +i.total, 0);
  const outstanding = invoices.filter(i => ['pending','overdue'].includes(i.status)).reduce((s,i) => s + +i.total, 0);

  const setItem = (i, field, val) => {
    const items = [...form.items];
    items[i] = { ...items[i], [field]: val };
    if (field === 'product_id') {
      const prod = products.find(p => p.id === +val);
      if (prod) items[i].unit_price = prod.unit_price;
    }
    setForm({ ...form, items });
  };

  const save = async () => {
    if (!form.customer_name) { setErr('Customer name is required.'); return; }
    if (form.items.some(i => !i.product_id || !i.quantity || !i.unit_price)) {
      setErr('All line items need a product, quantity and price.'); return;
    }
    setSaving(true); setErr('');
    try {
      await createInvoice({
        ...form,
        salesperson_id: form.salesperson_id ? +form.salesperson_id : undefined,
        items: form.items.map(i => ({ product_id:+i.product_id, quantity:+i.quantity, unit_price:+i.unit_price })),
      });
      setModal(false);
      setForm({ customer_name:'', salesperson_id:'', due_date:'', items:[{...BLANK_ITEM}] });
      refetch();
    } catch (e) { setErr(e?.response?.data?.error || 'Failed to create invoice.'); }
    finally { setSaving(false); }
  };

  const markStatus = async (id, status) => {
    await updateInvoiceStatus(id, status); refetch();
  };

  const downloadPdf = async (id) => {
    setDownloading(id);
    try { await downloadInvoicePdf(id); }
    catch { alert('PDF download failed'); }
    finally { setDownloading(null); }
  };

  return (
    <>
      <div className="page-header">
        <h2>Sales Management</h2>
        <p>Invoices and revenue tracking</p>
      </div>

      <div className="metrics-row">
        <div className="metric-card">
          <div className="metric-card-label">Collected</div>
          <div className="metric-card-value text-blue">{fmt(collected)}</div>
          <div className="metric-card-sub">from paid invoices</div>
        </div>
        <div className="metric-card">
          <div className="metric-card-label">Outstanding</div>
          <div className="metric-card-value text-amber">{fmt(outstanding)}</div>
          <div className="metric-card-sub">pending + overdue</div>
        </div>
        <div className="metric-card">
          <div className="metric-card-label">Total invoices</div>
          <div className="metric-card-value">{invoices.length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-card-label">Avg invoice</div>
          <div className="metric-card-value">
            {invoices.length ? fmt(invoices.reduce((s,i)=>s+ +i.total,0)/invoices.length) : '—'}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Invoice register</span>
          <div className="card-actions">
            <select value={statusFlt} onChange={e => setStatusFlt(e.target.value)} style={{ width:140 }}>
              <option value="">All statuses</option>
              {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
            </select>
            <button className="btn btn-primary" onClick={() => { setErr(''); setModal(true); }}>
              <Icon name="plus" size={14} /> New invoice
            </button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Invoice</th><th>Customer</th><th>Salesperson</th><th>Date</th><th>Due</th><th className="right">Total</th><th>Status</th><th></th></tr>
            </thead>
            {loading ? <LoadingRows cols={8} /> : (
              <tbody>
                {invoices.length === 0 && <tr><td colSpan={8}><EmptyState message="No invoices found." /></td></tr>}
                {invoices.map(inv => (
                  <tr key={inv.id}>
                    <td>
                      <span className="text-blue bold" style={{ cursor:'pointer' }}
                            onClick={() => setDetail(inv)}>INV-{String(inv.id).padStart(4,'0')}</span>
                    </td>
                    <td className="bold">{inv.customer_name}</td>
                    <td className="muted">{inv.salesperson_name || '—'}</td>
                    <td className="muted">{inv.invoice_date?.slice(0,10)}</td>
                    <td className="muted">{inv.due_date?.slice(0,10) || '—'}</td>
                    <td className="right bold">{fmtD(inv.total)}</td>
                    <td><StatusBadge status={inv.status} /></td>
                    <td>
                      <div className="flex gap-6">
                        {STATUS_NEXT[inv.status] && (
                          <button className="btn btn-sm btn-primary"
                                  onClick={() => markStatus(inv.id, STATUS_NEXT[inv.status])}>
                            Mark {STATUS_NEXT[inv.status]}
                          </button>
                        )}
                        <button className="btn btn-sm" onClick={() => downloadPdf(inv.id)}
                                disabled={downloading === inv.id} title="Download PDF">
                          {downloading === inv.id ? '…' : <Icon name="download" size={13} />}
                        </button>
                        <button className="btn btn-sm" onClick={() => setDetail(inv)}>
                          <Icon name="search" size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {/* Detail modal */}
      {detail && (
        <div className="modal-backdrop" onClick={() => setDetail(null)}>
          <div className="modal" style={{ width: 540 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">INV-{String(detail.id).padStart(4,'0')} · {detail.customer_name}</span>
              <button className="btn btn-icon btn-sm" onClick={() => setDetail(null)}><Icon name="x" size={14} /></button>
            </div>
            <div className="form-row">
              <div><div className="muted" style={{fontSize:12}}>Status</div><StatusBadge status={detail.status} /></div>
              <div><div className="muted" style={{fontSize:12}}>Salesperson</div><div>{detail.salesperson_name || '—'}</div></div>
            </div>
            <div className="form-row">
              <div><div className="muted" style={{fontSize:12}}>Invoice date</div><div>{detail.invoice_date?.slice(0,10)}</div></div>
              <div><div className="muted" style={{fontSize:12}}>Due date</div><div>{detail.due_date?.slice(0,10) || '—'}</div></div>
            </div>
            <hr className="divider" />
            <div className="acct-row"><span className="muted">Subtotal</span><span>{fmtD(detail.subtotal)}</span></div>
            <div className="acct-row"><span className="muted">Tax (15%)</span><span>{fmtD(detail.tax)}</span></div>
            <div className="acct-row"><span className="bold">Total</span><span className="bold" style={{fontSize:18}}>{fmtD(detail.total)}</span></div>
            <div className="modal-footer">
              <button className="btn" onClick={() => setDetail(null)}>Close</button>
              <button className="btn" onClick={() => downloadPdf(detail.id)} disabled={downloading === detail.id}>
                <Icon name="download" size={13} /> {downloading === detail.id ? 'Downloading…' : 'PDF'}
              </button>
              {STATUS_NEXT[detail.status] && (
                <button className="btn btn-primary"
                        onClick={() => { markStatus(detail.id, STATUS_NEXT[detail.status]); setDetail(null); }}>
                  Mark {STATUS_NEXT[detail.status]}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create modal */}
      {modal && (
        <Modal title="New invoice" onClose={() => setModal(false)} onSave={save} saving={saving} wide>
          {err && <div className="alert alert-err">{err}</div>}
          <div className="form-row">
            <div className="form-group"><label>Customer name *</label>
              <input value={form.customer_name} onChange={e => setForm({...form,customer_name:e.target.value})} placeholder="Company or person name" /></div>
            <div className="form-group"><label>Salesperson</label>
              <select value={form.salesperson_id} onChange={e => setForm({...form,salesperson_id:e.target.value})}>
                <option value="">— optional —</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label>Due date</label>
              <input type="date" value={form.due_date} onChange={e => setForm({...form,due_date:e.target.value})} /></div>
          </div>

          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: 8 }}>
            <span className="bold" style={{ fontSize:13 }}>Line items</span>
            <button className="btn btn-sm" onClick={() => setForm({...form, items:[...form.items,{...BLANK_ITEM}]})}>
              <Icon name="plus" size={12} /> Add item
            </button>
          </div>

          {form.items.map((item, i) => (
            <div key={i} style={{ display:'grid', gridTemplateColumns:'1fr 70px 110px 32px', gap:8, marginBottom:8, alignItems:'end' }}>
              <div className="form-group" style={{ marginBottom:0 }}>
                {i === 0 && <label>Product</label>}
                <select value={item.product_id} onChange={e => setItem(i,'product_id',e.target.value)}>
                  <option value="">— select —</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom:0 }}>
                {i === 0 && <label>Qty</label>}
                <input type="number" min="1" value={item.quantity} onChange={e => setItem(i,'quantity',e.target.value)} />
              </div>
              <div className="form-group" style={{ marginBottom:0 }}>
                {i === 0 && <label>Unit price ($)</label>}
                <input type="number" min="0" step="0.01" value={item.unit_price} onChange={e => setItem(i,'unit_price',e.target.value)} placeholder="0.00" />
              </div>
              <button className="btn btn-icon btn-sm btn-danger" style={{ marginTop: i===0?20:0 }}
                      onClick={() => setForm({...form,items:form.items.filter((_,j)=>j!==i)})}
                      disabled={form.items.length===1}>
                <Icon name="trash" size={12} />
              </button>
            </div>
          ))}

          <div style={{ textAlign:'right', fontSize:13, marginTop:4 }}>
            <span className="muted">Subtotal: </span>
            <span className="bold">{fmtD(form.items.reduce((s,i)=>s+(+i.quantity||0)*(+i.unit_price||0),0))}</span>
            <span className="muted" style={{ marginLeft:12 }}>+15% tax → </span>
            <span className="bold text-blue">
              {fmtD(form.items.reduce((s,i)=>s+(+i.quantity||0)*(+i.unit_price||0),0)*1.15)}
            </span>
          </div>
        </Modal>
      )}
    </>
  );
}