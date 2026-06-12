import { useState } from 'react';
import { useFetch } from '../hooks/useFetch';
import { getAccounts, getBalanceSheet, getIncomeStatement, postJournalEntry } from '../api/accounting';
import { Modal, Icon, fmt, fmtD } from '../components';

const TYPE_COLORS = { Asset:'blue', Liability:'red', Equity:'purple', Revenue:'green', Expense:'amber' };

export default function Accounting() {
  const [tab, setTab] = useState('coa');   // coa | bs | is | journal
  const [modal,   setModal]  = useState(false);
  const [jForm,   setJForm]  = useState({ description:'', date:'', entries:[
    { account_id:'', debit:'', credit:'' },
    { account_id:'', debit:'', credit:'' },
  ]});
  const [err,     setErr]    = useState('');
  const [saving,  setSaving] = useState(false);

  const { data: accounts = [],  refetch: refetchAccounts } = useFetch(getAccounts,        []);
  const { data: bs      = [],   refetch: refetchBs }       = useFetch(getBalanceSheet,    [tab]);
  const { data: is,             refetch: refetchIs }       = useFetch(getIncomeStatement, [tab]);

  const accountMap = Object.fromEntries(accounts.map(a => [a.id, a]));

  const setEntry = (i, field, val) => {
    const entries = [...jForm.entries];
    entries[i] = { ...entries[i], [field]: val };
    setJForm({ ...jForm, entries });
  };

  const totalDebit  = jForm.entries.reduce((s,e) => s + (+e.debit  || 0), 0);
  const totalCredit = jForm.entries.reduce((s,e) => s + (+e.credit || 0), 0);
  const balanced    = Math.abs(totalDebit - totalCredit) < 0.01;

  const saveJournal = async () => {
    if (!jForm.description) { setErr('Description is required.'); return; }
    if (!balanced)          { setErr('Journal entry is unbalanced — debits must equal credits.'); return; }
    setSaving(true); setErr('');
    try {
      await postJournalEntry({
        ...jForm,
        entries: jForm.entries
          .filter(e => e.account_id)
          .map(e => ({ account_id: +e.account_id, debit: +e.debit || 0, credit: +e.credit || 0 })),
      });
      setModal(false);
      setJForm({ description:'', date:'', entries:[
        { account_id:'', debit:'', credit:'' },
        { account_id:'', debit:'', credit:'' },
      ]});
      refetchAccounts(); refetchBs(); refetchIs();
    } catch (e) { setErr(e?.response?.data?.error || 'Journal post failed.'); }
    finally { setSaving(false); }
  };

  const TABS = [
    { key:'coa',     label:'Chart of accounts' },
    { key:'bs',      label:'Balance sheet' },
    { key:'is',      label:'Income statement' },
  ];

  return (
    <>
      <div className="page-header">
        <h2>Accounting</h2>
        <p>Chart of accounts, financial statements, and journal entries</p>
      </div>

      {/* Tab bar + action */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
        <div className="flex gap-6">
          {TABS.map(t => (
            <button key={t.key} className={`btn ${tab===t.key?'btn-primary':''}`}
                    onClick={() => setTab(t.key)}>{t.label}</button>
          ))}
        </div>
        <button className="btn btn-primary" onClick={() => { setErr(''); setModal(true); }}>
          <Icon name="plus" size={14} /> Post journal entry
        </button>
      </div>

      {/* ── Chart of accounts ── */}
      {tab === 'coa' && (
        <div className="card mb-0">
          <div className="card-header"><span className="card-title">Chart of accounts</span></div>
          {['Asset','Liability','Equity','Revenue','Expense'].map(type => {
            const group = accounts.filter(a => a.type === type);
            if (!group.length) return null;
            const subtotal = group.reduce((s,a) => s + +a.balance, 0);
            return (
              <div key={type} style={{ marginBottom: 20 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                              marginBottom: 6, paddingBottom: 4, borderBottom:'0.5px solid var(--border)' }}>
                  <span style={{ fontSize:11, fontWeight:600, textTransform:'uppercase',
                                 letterSpacing:'0.06em', color:'var(--text-3)' }}>{type}</span>
                  <span className={`badge badge-${TYPE_COLORS[type]}`}>{fmtD(subtotal)}</span>
                </div>
                {group.map(acc => (
                  <div key={acc.id} className="acct-row">
                    <div className="flex-center gap-8">
                      <span className="mono muted">{acc.code}</span>
                      <span>{acc.name}</span>
                    </div>
                    <span className="bold">{fmtD(acc.balance)}</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Balance sheet ── */}
      {tab === 'bs' && (
        <div className="two-col">
          {bs.map(group => (
            <div key={group.type} className="card">
              <div className="card-header">
                <span className="card-title">{group.type}</span>
                <span className={`badge badge-${TYPE_COLORS[group.type]}`}>{fmtD(group.total)}</span>
              </div>
              {group.accounts?.map(acc => (
                <div key={acc.code} className="acct-row">
                  <div className="flex-center gap-8">
                    <span className="mono muted">{acc.code}</span>
                    <span>{acc.name}</span>
                  </div>
                  <span>{fmtD(acc.balance)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* ── Income statement ── */}
      {tab === 'is' && is && (
        <div className="card" style={{ maxWidth: 480 }}>
          <div className="card-header"><span className="card-title">Income statement</span></div>
          <div className="acct-row">
            <span>Revenue</span>
            <span className="text-green bold">{fmtD(is.revenue)}</span>
          </div>
          <div className="acct-row">
            <span>Total expenses</span>
            <span className="text-red">({fmtD(is.expenses)})</span>
          </div>
          <hr className="divider" />
          <div className="acct-row">
            <span className="bold" style={{ fontSize:15 }}>Net income</span>
            <span className={`bold`} style={{ fontSize:20, color: +is.net_income >= 0 ? 'var(--green)' : 'var(--red)' }}>
              {fmtD(is.net_income)}
            </span>
          </div>
          <div style={{ marginTop:14 }}>
            <div className="progress-track" style={{ height:8 }}>
              <div className="progress-fill"
                   style={{ width: is.revenue > 0 ? Math.round(+is.net_income/+is.revenue*100)+'%' : '0%',
                            background: +is.net_income >= 0 ? 'var(--green)' : 'var(--red)' }} />
            </div>
            <div className="muted mt-4" style={{ fontSize:12 }}>
              Profit margin: {is.revenue > 0 ? Math.round(+is.net_income/+is.revenue*100) : 0}%
            </div>
          </div>
        </div>
      )}

      {/* Journal entry modal */}
      {modal && (
        <Modal title="Post journal entry" onClose={() => setModal(false)} onSave={saveJournal} saving={saving} wide>
          {err && <div className="alert alert-err">{err}</div>}
          <div className="form-row">
            <div className="form-group"><label>Description *</label>
              <input value={jForm.description} onChange={e => setJForm({...jForm,description:e.target.value})} placeholder="e.g. Cash sale to Skyline Corp" /></div>
            <div className="form-group"><label>Date</label>
              <input type="date" value={jForm.date} onChange={e => setJForm({...jForm,date:e.target.value})} /></div>
          </div>

          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
            <span className="bold" style={{ fontSize:13 }}>Journal lines</span>
            <button className="btn btn-sm" onClick={() => setJForm({...jForm,entries:[...jForm.entries,{account_id:'',debit:'',credit:''}]})}>
              <Icon name="plus" size={12} /> Add line
            </button>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 110px 110px 32px', gap:8, marginBottom:6 }}>
            <span style={{ fontSize:11, fontWeight:600, color:'var(--text-3)', textTransform:'uppercase', letterSpacing:'0.05em' }}>Account</span>
            <span style={{ fontSize:11, fontWeight:600, color:'var(--text-3)', textTransform:'uppercase', letterSpacing:'0.05em' }}>Debit ($)</span>
            <span style={{ fontSize:11, fontWeight:600, color:'var(--text-3)', textTransform:'uppercase', letterSpacing:'0.05em' }}>Credit ($)</span>
            <span />
          </div>

          {jForm.entries.map((entry, i) => (
            <div key={i} style={{ display:'grid', gridTemplateColumns:'1fr 110px 110px 32px', gap:8, marginBottom:8, alignItems:'center' }}>
              <select value={entry.account_id} onChange={e => setEntry(i,'account_id',e.target.value)}>
                <option value="">— select account —</option>
                {accounts.map(a => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}
              </select>
              <input type="number" min="0" step="0.01" value={entry.debit}
                     onChange={e => setEntry(i,'debit',e.target.value)} placeholder="0.00" />
              <input type="number" min="0" step="0.01" value={entry.credit}
                     onChange={e => setEntry(i,'credit',e.target.value)} placeholder="0.00" />
              <button className="btn btn-icon btn-sm btn-danger"
                      onClick={() => setJForm({...jForm,entries:jForm.entries.filter((_,j)=>j!==i)})}
                      disabled={jForm.entries.length<=2}>
                <Icon name="trash" size={12} />
              </button>
            </div>
          ))}

          <hr className="divider" />
          <div style={{ display:'grid', gridTemplateColumns:'1fr 110px 110px 32px', gap:8, fontSize:13 }}>
            <span className="bold">Totals</span>
            <span className="bold text-blue">{fmtD(totalDebit)}</span>
            <span className="bold text-blue">{fmtD(totalCredit)}</span>
            <span>{balanced
              ? <span className="badge badge-green"><Icon name="check" size={11} /></span>
              : <span className="badge badge-red">!</span>}
            </span>
          </div>
          {!balanced && totalDebit > 0 && (
            <div className="muted mt-4" style={{ fontSize:12 }}>
              Difference: {fmtD(Math.abs(totalDebit - totalCredit))} — must be zero to post.
            </div>
          )}
        </Modal>
      )}
    </>
  );
}