import { useState } from 'react';
import { useFetch } from '../hooks/useFetch';
import { getInventory, createInventoryItem, updateInventoryItem, deleteInventoryItem, adjustStock } from '../api/inventory';
import { Modal, Icon, EmptyState, LoadingRows, fmt } from '../components';

const CATS  = ['Electronics','Furniture','Office Supplies','Other'];
const BLANK = { name:'', sku:'', category:'Electronics', stock_qty:'0', min_stock:'5', unit_cost:'', unit_price:'', supplier:'' };

const StockIndicator = ({ qty, min }) => {
  const pct = min > 0 ? Math.min(Math.round(qty / (min * 3) * 100), 100) : 100;
  const color = qty === 0 ? 'var(--red)' : qty <= min ? '#EF9F27' : 'var(--green)';
  return (
    <div style={{ minWidth: 90 }}>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom: 3 }}>
        <span style={{ fontSize: 12, fontWeight: 500, color }}>{qty}</span>
        <span style={{ fontSize: 11, color:'var(--text-3)' }}>min {min}</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: pct+'%', background: color }} />
      </div>
    </div>
  );
};

export default function Inventory() {
  const [catFlt,  setCatFlt]  = useState('');
  const [lowFlt,  setLowFlt]  = useState(false);
  const [search,  setSearch]  = useState('');
  const [modal,   setModal]   = useState(false);
  const [editing, setEditing] = useState(null);
  const [form,    setForm]    = useState(BLANK);
  const [err,     setErr]     = useState('');
  const [saving,  setSaving]  = useState(false);

  const { data: items = [], loading, refetch } = useFetch(
    () => getInventory({ category: catFlt, low_stock: lowFlt || undefined, search }),
    [catFlt, lowFlt, search]
  );

  const lowCount = items.filter(i => i.stock_qty <= i.min_stock).length;

  const openCreate = () => { setEditing(null); setForm(BLANK); setErr(''); setModal(true); };
  const openEdit   = (item) => {
    setEditing(item);
    setForm({ name: item.name, sku: item.sku, category: item.category,
              stock_qty: item.stock_qty, min_stock: item.min_stock,
              unit_cost: item.unit_cost, unit_price: item.unit_price, supplier: item.supplier || '' });
    setErr(''); setModal(true);
  };

  const save = async () => {
    if (!form.name || !form.sku || !form.unit_cost || !form.unit_price) {
      setErr('Name, SKU, cost and price are required.'); return;
    }
    setSaving(true); setErr('');
    try {
      const p = { ...form, stock_qty: +form.stock_qty, min_stock: +form.min_stock,
                  unit_cost: +form.unit_cost, unit_price: +form.unit_price };
      editing ? await updateInventoryItem(editing.id, p) : await createInventoryItem(p);
      setModal(false); refetch();
    } catch (e) { setErr(e?.response?.data?.error || 'Save failed.'); }
    finally { setSaving(false); }
  };

  const adjust = async (item, delta) => {
    try { await adjustStock(item.id, delta, delta > 0 ? 'restock' : 'adjustment'); refetch(); }
    catch (e) { alert(e?.response?.data?.error || 'Adjust failed'); }
  };

  const remove = async (item) => {
    if (!window.confirm(`Remove ${item.name}?`)) return;
    await deleteInventoryItem(item.id); refetch();
  };

  return (
    <>
      <div className="page-header">
        <h2>Inventory Management</h2>
        <p>{items.length} products — {items.reduce((a,i) => a + i.stock_qty, 0)} total units</p>
      </div>

      {lowCount > 0 && (
        <div className="alert alert-warn">
          <Icon name="alert" size={15} />
          <span><strong>{lowCount} item{lowCount > 1 ? 's' : ''}</strong> at or below minimum stock level.</span>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <span className="card-title">Product catalog</span>
          <div className="card-actions">
            <div style={{ position:'relative' }}>
              <span style={{ position:'absolute', left:9, top:8, color:'var(--text-3)' }}><Icon name="search" size={13} /></span>
              <input className="search-input" value={search} onChange={e => setSearch(e.target.value)}
                     placeholder="Search name or SKU…" style={{ paddingLeft: 28 }} />
            </div>
            <select value={catFlt} onChange={e => setCatFlt(e.target.value)} style={{ width: 150 }}>
              <option value="">All categories</option>
              {CATS.map(c => <option key={c}>{c}</option>)}
            </select>
            <label className="flex-center gap-6" style={{ fontSize: 13, cursor:'pointer' }}>
              <input type="checkbox" checked={lowFlt} onChange={e => setLowFlt(e.target.checked)} />
              Low stock only
            </label>
            <button className="btn btn-primary" onClick={openCreate}>
              <Icon name="plus" size={14} /> Add product
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product</th><th>SKU</th><th>Category</th><th>Stock</th>
                <th>Unit cost</th><th>Unit price</th><th>Margin</th><th>Supplier</th><th></th>
              </tr>
            </thead>
            {loading ? <LoadingRows cols={9} /> : (
              <tbody>
                {items.length === 0 && <tr><td colSpan={9}><EmptyState message="No products found." /></td></tr>}
                {items.map(item => {
                  const margin = item.unit_price > 0
                    ? Math.round((item.unit_price - item.unit_cost) / item.unit_price * 100) : 0;
                  return (
                    <tr key={item.id}>
                      <td className="bold">{item.name}</td>
                      <td><span className="mono muted">{item.sku}</span></td>
                      <td><span className="badge badge-gray">{item.category}</span></td>
                      <td><StockIndicator qty={item.stock_qty} min={item.min_stock} /></td>
                      <td>{fmt(item.unit_cost)}</td>
                      <td>{fmt(item.unit_price)}</td>
                      <td><span style={{ color: margin >= 30 ? 'var(--green)' : margin >= 15 ? 'var(--amber)' : 'var(--red)' }}>{margin}%</span></td>
                      <td className="muted">{item.supplier || '—'}</td>
                      <td>
                        <div className="flex gap-6">
                          <button className="btn btn-icon btn-sm" title="Add 1" onClick={() => adjust(item, 1)}>+</button>
                          <button className="btn btn-icon btn-sm" title="Remove 1" onClick={() => adjust(item, -1)} disabled={item.stock_qty === 0}>−</button>
                          <button className="btn btn-icon btn-sm" onClick={() => openEdit(item)} title="Edit"><Icon name="edit" size={13} /></button>
                          <button className="btn btn-icon btn-sm btn-danger" onClick={() => remove(item)} title="Delete"><Icon name="trash" size={13} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {modal && (
        <Modal title={editing ? 'Edit product' : 'Add product'}
               onClose={() => setModal(false)} onSave={save} saving={saving}>
          {err && <div className="alert alert-err">{err}</div>}
          <div className="form-row">
            <div className="form-group"><label>Product name *</label>
              <input value={form.name} onChange={e => setForm({...form,name:e.target.value})} placeholder="Product name" /></div>
            <div className="form-group"><label>SKU *</label>
              <input value={form.sku} onChange={e => setForm({...form,sku:e.target.value})} placeholder="ABC-001" /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label>Category</label>
              <select value={form.category} onChange={e => setForm({...form,category:e.target.value})}>
                {CATS.map(c => <option key={c}>{c}</option>)}
              </select></div>
            <div className="form-group"><label>Supplier</label>
              <input value={form.supplier} onChange={e => setForm({...form,supplier:e.target.value})} placeholder="Supplier name" /></div>
          </div>
          <div className="form-row-3">
            <div className="form-group"><label>Initial stock</label>
              <input type="number" min="0" value={form.stock_qty} onChange={e => setForm({...form,stock_qty:e.target.value})} /></div>
            <div className="form-group"><label>Min stock</label>
              <input type="number" min="0" value={form.min_stock} onChange={e => setForm({...form,min_stock:e.target.value})} /></div>
            <div className="form-group"><label>Unit cost ($) *</label>
              <input type="number" min="0" step="0.01" value={form.unit_cost} onChange={e => setForm({...form,unit_cost:e.target.value})} placeholder="0.00" /></div>
          </div>
          <div className="form-group"><label>Unit price ($) *</label>
            <input type="number" min="0" step="0.01" value={form.unit_price} onChange={e => setForm({...form,unit_price:e.target.value})} placeholder="0.00" /></div>
        </Modal>
      )}
    </>
  );
}