import { useState } from 'react';
import { useFetch } from '../hooks/useFetch';
import { getEmployees, getEmployeeStats, createEmployee, updateEmployee, deleteEmployee } from '../api/employees';
import { Modal, StatusBadge, Avatar, Icon, EmptyState, LoadingRows, fmt } from '../components';

const DEPTS   = ['Engineering','Sales','HR','Finance','Operations','Marketing'];
const STATUSES = ['active','on_leave','inactive'];

const BLANK = { name:'', email:'', department:'Engineering', role:'', salary:'', status:'active', joined_at:'' };

export default function HR() {
  const [search,  setSearch]  = useState('');
  const [deptFlt, setDeptFlt] = useState('');
  const [modal,   setModal]   = useState(false);
  const [editing, setEditing] = useState(null);   // null = create, obj = edit
  const [form,    setForm]    = useState(BLANK);
  const [saving,  setSaving]  = useState(false);
  const [err,     setErr]     = useState('');

  const { data: stats, refetch: refetchStats } = useFetch(getEmployeeStats, []);
  const { data: res, loading, refetch } = useFetch(
    () => getEmployees({ search, dept: deptFlt }),
    [search, deptFlt]
  );
  const employees = res?.data || [];

  const openCreate = () => { setEditing(null); setForm(BLANK); setErr(''); setModal(true); };
  const openEdit   = (emp) => {
    setEditing(emp);
    setForm({ name: emp.name, email: emp.email, department: emp.department,
              role: emp.role, salary: emp.salary, status: emp.status,
              joined_at: emp.joined_at?.slice(0, 10) || '' });
    setErr(''); setModal(true);
  };

  const save = async () => {
    if (!form.name || !form.email || !form.role || !form.salary) {
      setErr('Name, email, role and salary are required.'); return;
    }
    setSaving(true); setErr('');
    try {
      const payload = { ...form, salary: parseFloat(form.salary) };
      editing ? await updateEmployee(editing.id, payload)
              : await createEmployee(payload);
      setModal(false); refetch(); refetchStats();
    } catch (e) {
      setErr(e?.response?.data?.error || 'Save failed.');
    } finally { setSaving(false); }
  };

  const remove = async (emp) => {
    if (!window.confirm(`Remove ${emp.name}? This cannot be undone.`)) return;
    await deleteEmployee(emp.id);
    refetch(); refetchStats();
  };

  return (
    <>
      <div className="page-header">
        <h2>Employee Management</h2>
        <p>HRMS — manage your workforce across departments</p>
      </div>

      {stats && (
        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-card-label">Total employees</div>
            <div className="metric-card-value">{stats.total}</div>
            <div className="metric-card-sub">{stats.active} active</div>
          </div>
          <div className="metric-card">
            <div className="metric-card-label">Departments</div>
            <div className="metric-card-value">{stats.departments}</div>
          </div>
          <div className="metric-card">
            <div className="metric-card-label">Monthly payroll</div>
            <div className="metric-card-value" style={{ color: 'var(--blue)' }}>
              {fmt(stats.monthly_payroll)}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <span className="card-title">Employee directory</span>
          <div className="card-actions">
            <div style={{ position:'relative' }}>
              <span style={{ position:'absolute', left:9, top:8, color:'var(--text-3)' }}>
                <Icon name="search" size={13} />
              </span>
              <input className="search-input" placeholder="Search name or email…"
                     value={search} onChange={e => setSearch(e.target.value)}
                     style={{ paddingLeft: 28 }} />
            </div>
            <select value={deptFlt} onChange={e => setDeptFlt(e.target.value)} style={{ width: 140 }}>
              <option value="">All departments</option>
              {DEPTS.map(d => <option key={d}>{d}</option>)}
            </select>
            <button className="btn btn-primary" onClick={openCreate}>
              <Icon name="plus" size={14} /> Add employee
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Employee</th><th>Department</th><th>Role</th>
                <th>Salary</th><th>Joined</th><th>Status</th><th></th>
              </tr>
            </thead>
            {loading ? <LoadingRows cols={7} /> : (
              <tbody>
                {employees.length === 0 && (
                  <tr><td colSpan={7}><EmptyState message="No employees found." /></td></tr>
                )}
                {employees.map((emp, i) => (
                  <tr key={emp.id}>
                    <td>
                      <div className="flex-center gap-8">
                        <Avatar name={emp.name} index={i} />
                        <div>
                          <div className="bold">{emp.name}</div>
                          <div className="muted" style={{ fontSize: 12 }}>{emp.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{emp.department}</td>
                    <td>{emp.role}</td>
                    <td className="bold">{fmt(emp.salary)}<span className="muted" style={{fontSize:11}}>/yr</span></td>
                    <td className="muted">{emp.joined_at?.slice(0,10)}</td>
                    <td><StatusBadge status={emp.status} /></td>
                    <td>
                      <div className="flex gap-6">
                        <button className="btn btn-icon btn-sm" onClick={() => openEdit(emp)} title="Edit">
                          <Icon name="edit" size={13} />
                        </button>
                        <button className="btn btn-icon btn-sm btn-danger" onClick={() => remove(emp)} title="Delete">
                          <Icon name="trash" size={13} />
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

      {modal && (
        <Modal title={editing ? 'Edit employee' : 'Add employee'}
               onClose={() => setModal(false)} onSave={save} saving={saving}>
          {err && <div className="alert alert-err">{err}</div>}
          <div className="form-row">
            <div className="form-group">
              <label>Full name *</label>
              <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Full name" />
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="email@corp.com" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Department *</label>
              <select value={form.department} onChange={e => setForm({...form, department: e.target.value})}>
                {DEPTS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Role / Job title *</label>
              <input value={form.role} onChange={e => setForm({...form, role: e.target.value})} placeholder="e.g. Senior Developer" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Annual salary (USD) *</label>
              <input type="number" min="0" value={form.salary} onChange={e => setForm({...form, salary: e.target.value})} placeholder="60000" />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                {STATUSES.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Start date</label>
            <input type="date" value={form.joined_at} onChange={e => setForm({...form, joined_at: e.target.value})} />
          </div>
        </Modal>
      )}
    </>
  );
}