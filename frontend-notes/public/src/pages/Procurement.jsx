import { useState } from 'react';
import { useFetch } from '../hooks/useFetch';
import { getPurchaseOrders, createPurchaseOrder, advancePurchaseOrder } from '../api/procurement';
import { getInventory } from '../api/inventory';
import { Modal, StatusBadge, Icon, EmptyState, LoadingRows, fmt, fmtD } from '../components';

const FLOW_LABEL = { draft:'Submit', pending:'Mark in transit', in_transit:'Mark received' };
const BLANK_ITEM = { product_id:'', quantity:1, unit_cost:'' };

export default function Procurement() {
  const [modal,   setModal]   = useState(false);
  const [detail,  setDetail]  = useState(null);
  const [form,    setForm]    = useState({ supplier:'', expected_date:'', notes:'', items:[{ ...BLANK_ITEM }] });
  const [err,     setErr]     = useState('');
  const [saving,  setSaving]  = useState(false);
  const [advancing, setAdvancing] = useState(null);

  const { data: orders = [], loading, refetch } = useFetch(getPurchaseOrders, []);
  const { data: products = [] } = useFetch(getInventory, []);

  const totals = ['draft','pending','in_transit','received']
    .map(s => ({ status: s, count: orders.filter(o => o.status === s).length }));

  const setItem = (i, field, val) => {
    const items = [...form.items];
    items[i] = { ...items[i], [field]: val };
    if (field === 'product_id') {
      const prod = products.find(p => p.id === +val);
      if (prod) items[i].unit_cost = prod.unit_cost;
    }
    setForm({ ...form, items });
  };

  const save = async () => {
    if (!form.supplier) { setErr('Supplier is required.'); return; }
    if (form.items.some(i => !i.product_id || !i.quantity || !i.unit_cost)) {
      setErr('All line items need a product, quantity and cost.'); return;
    }
    setSaving(true); setErr('');
    try {
      await createPurchaseOrder({
        ...form,
        items: form.items.map(i => ({ product_id: +i.product_id, quantity: +i.quantity, unit_cost: +i.unit_cost })),
      });
      setModal(false);
      setForm({ supplier:'', expected_date:'', notes:'', items:[{ ...BLANK_ITEM }] });
      refetch();
    } catch (e) { setErr(e?.response?.data?.error || 'Failed to create PO.'); }
    finally { setSaving(false); }
  };

  const advance = async (id) => {
    setAdvancing(id);
    try { await advancePurchaseOrder(id); refetch(); }
    catch (e) { alert(e?.response?.data?.error || 'Advance failed'); }
    finally { setAdvancing(null); }
  };

  return (
    <>
      <div className="page-header">
        <h2>Procurement</h2>
        <p>Purchase orders and supplier management</p>
      </div>

      <div className="metrics-row">
        {totals.map(({ status, count }) => (
          <div key={status} className="metric-card">
            <div className="metric-card-label" style={{ textTransform:'capitalize' }}>{status.replace('_',' ')}</div>
            <div className="metric-card-value">{count}</div>
            <div className="metric-card-sub">purchase orders</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Purchase orders</span>
          <button className="btn btn-primary" onClick={() => { setErr(''); setModal(true); }}>
            <Icon name="plus" size={14} /> New PO
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>PO Number</th><th>Supplier</th><th>Order date</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr>
            </thead>
            {loading ? <LoadingRows cols={7} /> : (
              <tbody>
                {orders.length === 0 && <tr><td colSpan={7}><EmptyState message="No purchase orders yet." sub="Create your first PO above." /></td></tr>}
                {orders.map(po => (
                  <tr key={po.id}>
                    <td>
                      <span className="text-blue bold" style={{ cursor:'pointer' }}
                            onClick={() => setDetail(po)}>PO-{String(po.id).padStart(4,'0')}</span>
                    </td>
                    <td>{po.supplier}</td>
                    <td className="muted">{po.order_date?.slice(0,10)}</td>
                    <td>{po.item_count}</td>
                    <td className="bold">{fmtD(po.total_amount)}</td>
                    <td><StatusBadge status={po.status} /></td>
                    <td>
                      <div className="flex gap-6">
                        <button className="btn btn-sm" onClick={() => setDetail(po)}>
                          <Icon name="search" size={12} /> View
                        </button>
                        {FLOW_LABEL[po.status] && (
                          <button className="btn btn-sm btn-primary"
                                  onClick={() => advance(po.id)}
                                  disabled={advancing === po.id}>
                            {advancing === po.id ? '…' : FLOW_LABEL[po.status]}
                            <Icon name="arrow_right" size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {/* Detail drawer */}
      {detail && (
        <div className="modal-backdrop" onClick={() => setDetail(null)}>
          <div className="modal" style={{ width: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">PO-{String(detail.id).padStart(4,'0')} · {detail.supplier}</span>
              <button className="btn btn-icon btn-sm" onClick={() => setDetail(null)}><Icon name="x" size={14} /></button>
            </div>
            <div className="form-row">
              <div><div className="muted" style={{fontSize:12}}>Status</div><StatusBadge status={detail.status} /></div>
              <div><div className="muted" style={{fontSize:12}}>Order date</div><div>{detail.order_date?.slice(0,10)}</div></div>
            </div>
            <div className="form-row">
              <div><div className="muted" style={{fontSize:12}}>Expected</div><div>{detail.expected_date?.slice(0,10) || '—'}</div></div>
              <div><div className="muted" style={{fontSize:12}}>Total</div><div className="bold">{fmtD(detail.total_amount)}</div></div>
            </div>
            {detail.status !== 'received' && (
              <div className="alert alert-info" style={{ marginTop: 8 }}>
                <Icon name="alert" size={14} />
                Line items load from <span className="mono">GET /api/procurement/{detail.id}</span>. Wire <code>getPurchaseOrder(id)</code> here for full breakdown.
              </div>
            )}
            <div className="modal-footer">
              <button className="btn" onClick={() => setDetail(null)}>Close</button>
              {FLOW_LABEL[detail.status] && (
                <button className="btn btn-primary" onClick={() => { advance(detail.id); setDetail(null); }}>
                  {FLOW_LABEL[detail.status]} <Icon name="arrow_right" size={13} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create modal */}
      {modal && (
        <Modal title="New purchase order" onClose={() => setModal(false)} onSave={save} saving={saving} wide>
          {err && <div className="alert alert-err">{err}</div>}
          <div className="form-row">
            <div className="form-group"><label>Supplier *</label>
              <input value={form.supplier} onChange={e => setForm({...form,supplier:e.target.value})} placeholder="Supplier name" /></div>
            <div className="form-group"><label>Expected delivery</label>
              <input type="date" value={form.expected_date} onChange={e => setForm({...form,expected_date:e.target.value})} /></div>
          </div>
          <div className="form-group" style={{ marginBottom: 14 }}><label>Notes</label>
            <textarea rows={2} value={form.notes} onChange={e => setForm({...form,notes:e.target.value})} placeholder="Optional notes…" /></div>

          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom: 8 }}>
            <span className="bold" style={{ fontSize: 13 }}>Line items</span>
            <button className="btn btn-sm" onClick={() => setForm({...form, items:[...form.items, {...BLANK_ITEM}]})}>
              <Icon name="plus" size={12} /> Add item
            </button>
          </div>

          {form.items.map((item, i) => (
            <div key={i} style={{ display:'grid', gridTemplateColumns:'1fr 80px 100px 32px', gap:8, marginBottom:8, alignItems:'end' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                {i === 0 && <label>Product</label>}
                <select value={item.product_id} onChange={e => setItem(i, 'product_id', e.target.value)}>
                  <option value="">— select product —</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                {i === 0 && <label>Qty</label>}
                <input type="number" min="1" value={item.quantity}
                       onChange={e => setItem(i, 'quantity', e.target.value)} />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                {i === 0 && <label>Unit cost</label>}
                <input type="number" min="0" step="0.01" value={item.unit_cost}
                       onChange={e => setItem(i, 'unit_cost', e.target.value)} placeholder="0.00" />
              </div>
              <button className="btn btn-icon btn-sm btn-danger" style={{ marginTop: i === 0 ? 20 : 0 }}
                      onClick={() => setForm({...form, items: form.items.filter((_,j)=>j!==i)})
                      } disabled={form.items.length === 1}>
                <Icon name="trash" size={12} />
              </button>
            </div>
          ))}

          <div style={{ textAlign:'right', marginTop: 4, fontSize: 13 }}>
            <span className="muted">Total: </span>
            <span className="bold">
              {fmtD(form.items.reduce((s,i) => s + (+i.quantity||0) * (+i.unit_cost||0), 0))}
            </span>
          </div>
        </Modal>
      )}
    </>
  );
}