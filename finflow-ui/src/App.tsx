import React, { useEffect, useState, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  LineChart, Line, Legend, CartesianGrid, ReferenceLine
} from 'recharts';
import { PlusCircle, Trash2, Pencil, Sparkles, TrendingUp, TrendingDown, Wallet, BarChart2 } from 'lucide-react';
import { api } from './api';
import { Transaction, Summary, CreateTransactionForm, MonthlySummary } from './types';
import './App.css';

const CATEGORIES = ['Income', 'Groceries', 'Utilities', 'Entertainment', 'Food & Dining', 'Health', 'Transport', 'Other'];
const CAT_COLORS: Record<string, string> = {
  Food: '#f59e0b', Groceries: '#22c55e', Misc: '#8b5cf6',
  Rent: '#ef4444', Transport: '#3b82f6', Airport: '#14b8a6',
};
const STACK_COLORS = ['#f59e0b','#22c55e','#8b5cf6','#ef4444','#3b82f6','#14b8a6'];

const emptyForm: CreateTransactionForm = {
  description: '', amount: '', category: 'Groceries', type: 'debit',
  date: new Date().toISOString().split('T')[0], notes: ''
};

// ─── Expense Overview (real data tab) ────────────────────────────────────────
function ExpenseOverview() {
  const [years, setYears] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [summaries, setSummaries] = useState<MonthlySummary[]>([]);
  const [allData, setAllData] = useState<MonthlySummary[]>([]);

  useEffect(() => {
    api.getYears().then(y => {
      setYears(y);
      setSelectedYear(y[y.length - 1]);
    });
    api.getMonthlySummaries().then(setAllData);
  }, []);

  useEffect(() => {
    if (selectedYear) {
      api.getMonthlySummaries(selectedYear).then(setSummaries);
    }
  }, [selectedYear]);

  const chartData = summaries.map(m => ({
    name: m.month,
    Food: m.food, Groceries: m.groceries, Misc: m.misc,
    Rent: m.rent, Transport: m.transport, Airport: m.airport,
    Salary: m.salary, Total: m.totalSpent, Profit: m.profit,
  }));

  // Year-over-year total spend line chart
  const yoyData = allData
    .filter(m => m.totalSpent > 0)
    .map(m => ({
      name: `${m.month} ${m.year}`,
      shortName: m.month,
      yearMonth: `${m.year}-${String(m.monthNum).padStart(2,'0')}`,
      Total: m.totalSpent,
      Salary: m.salary,
      Profit: m.profit,
    }))
    .sort((a, b) => a.yearMonth.localeCompare(b.yearMonth));

  // Year totals
  const yearTotals = years.map(y => {
    const yd = allData.filter(m => m.year === y);
    return {
      year: y,
      spent: yd.reduce((s, m) => s + m.totalSpent, 0),
      salary: yd.reduce((s, m) => s + m.salary, 0),
      profit: yd.reduce((s, m) => s + m.profit, 0),
    };
  });

  const cats = ['Food','Groceries','Misc','Rent','Transport','Airport'] as const;

  return (
    <div className="overview-wrap">
      {/* Year summary cards */}
      <div className="year-cards">
        {yearTotals.map(yt => (
          <div
            key={yt.year}
            className={`year-card ${selectedYear === yt.year ? 'year-card-active' : ''}`}
            onClick={() => setSelectedYear(yt.year)}
          >
            <div className="year-label">{yt.year}</div>
            <div className="year-spent">${yt.spent.toFixed(0)}</div>
            <div className="year-sal">Earned ${yt.salary.toFixed(0)}</div>
            <div className={`year-profit ${yt.profit < 0 ? 'neg' : 'pos'}`}>
              {yt.profit < 0 ? '−' : '+'}${Math.abs(yt.profit).toFixed(0)}
            </div>
          </div>
        ))}
      </div>

      {/* Month-by-month stacked bar for selected year */}
      {selectedYear && chartData.length > 0 && (
        <div className="section">
          <div className="section-title-row">
            <h2>Monthly Breakdown — {selectedYear}</h2>
            <div className="year-tabs">
              {years.map(y => (
                <button
                  key={y}
                  className={`year-btn ${selectedYear === y ? 'year-btn-active' : ''}`}
                  onClick={() => setSelectedYear(y)}
                >{y}</button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${v}`} />
              <Tooltip formatter={(v) => v != null ? `$${Number(v).toFixed(2)}` : ''} />
              <Legend />
              {cats.map((cat, i) => (
                <Bar key={cat} dataKey={cat} stackId="a" fill={STACK_COLORS[i]} />
              ))}
            </BarChart>
          </ResponsiveContainer>

          {/* Salary vs Spend line */}
          <ResponsiveContainer width="100%" height={180} style={{ marginTop: 12 }}>
            <LineChart data={chartData} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${v}`} />
              <Tooltip formatter={(v) => v != null ? `$${Number(v).toFixed(2)}` : ''} />
              <Legend />
              <ReferenceLine y={0} stroke="#94a3b8" />
              <Line type="monotone" dataKey="Salary" stroke="#22c55e" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Total" stroke="#ef4444" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Profit" stroke="#3b82f6" strokeWidth={2} dot={false} strokeDasharray="4 2" />
            </LineChart>
          </ResponsiveContainer>

          {/* Month table */}
          <div className="table-wrap" style={{ marginTop: 16 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Month</th>
                  {cats.map(c => <th key={c}>{c}</th>)}
                  <th>Total Spent</th><th>Salary</th><th>Profit/Loss</th>
                </tr>
              </thead>
              <tbody>
                {summaries.map(m => (
                  <tr key={m.month}>
                    <td style={{ fontWeight: 600 }}>{m.month}</td>
                    {cats.map(cat => (
                      <td key={cat} style={{ color: '#64748b' }}>
                        ${Number(m[cat.toLowerCase() as keyof MonthlySummary] ?? 0).toFixed(0)}
                      </td>
                    ))}
                    <td style={{ fontWeight: 600 }}>${m.totalSpent.toFixed(2)}</td>
                    <td style={{ color: '#22c55e', fontWeight: 600 }}>${m.salary.toFixed(2)}</td>
                    <td style={{ color: m.profit < 0 ? '#ef4444' : '#22c55e', fontWeight: 600 }}>
                      {m.profit < 0 ? '-' : '+'}${Math.abs(m.profit).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* All-time trend */}
      {yoyData.length > 0 && (
        <div className="section">
          <h2>All-Time Spending Trend (Feb 2024 – Present)</h2>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={yoyData} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 9 }} interval={2} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${v}`} />
              <Tooltip formatter={(v) => v != null ? `$${Number(v).toFixed(2)}` : ''} />
              <Legend />
              <ReferenceLine y={0} stroke="#94a3b8" />
              <Line type="monotone" dataKey="Salary" stroke="#22c55e" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Total" stroke="#ef4444" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState<'overview' | 'transactions'>('overview');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [aiInsight, setAiInsight] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<CreateTransactionForm>(emptyForm);
  const [filterType, setFilterType] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (filterType) params.type = filterType;
    const [txns, summ] = await Promise.all([api.getTransactions(params), api.getSummary()]);
    setTransactions(txns);
    setSummary(summ);
    setLoading(false);
  }, [filterType]);

  useEffect(() => { load(); }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editId !== null) await api.updateTransaction(editId, form);
    else await api.createTransaction(form);
    setShowForm(false);
    setEditId(null);
    setForm(emptyForm);
    load();
  };

  const handleEdit = (t: Transaction) => {
    setForm({ description: t.description, amount: String(t.amount), category: t.category,
               type: t.type, date: t.date.split('T')[0], notes: t.notes ?? '' });
    setEditId(t.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this transaction?')) { await api.deleteTransaction(id); load(); }
  };

  const loadAiInsight = async () => {
    setAiLoading(true);
    const { insight } = await api.getAiInsight();
    setAiInsight(insight);
    setAiLoading(false);
  };

  const chartData = summary?.byCategory.filter(c => c.category !== 'Income')
    .sort((a, b) => b.total - a.total) ?? [];

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo"><Wallet size={24} /><span>FinFlow</span></div>
          <p className="tagline">Personal Finance Dashboard — Prag</p>
          <nav className="nav-tabs">
            <button className={`nav-tab ${tab === 'overview' ? 'nav-tab-active' : ''}`}
              onClick={() => setTab('overview')}>
              <BarChart2 size={15} /> Expense Overview
            </button>
            <button className={`nav-tab ${tab === 'transactions' ? 'nav-tab-active' : ''}`}
              onClick={() => setTab('transactions')}>
              <Wallet size={15} /> Transactions
            </button>
          </nav>
        </div>
      </header>

      <main className="main">
        {tab === 'overview' && <ExpenseOverview />}

        {tab === 'transactions' && (
          <>
            {summary && (
              <div className="cards">
                <div className="card card-green"><TrendingUp size={20} /><div>
                  <p className="card-label">Total Credits</p>
                  <p className="card-value">${summary.totalCredits.toFixed(2)}</p>
                </div></div>
                <div className="card card-red"><TrendingDown size={20} /><div>
                  <p className="card-label">Total Debits</p>
                  <p className="card-value">${summary.totalDebits.toFixed(2)}</p>
                </div></div>
                <div className={`card ${summary.netBalance >= 0 ? 'card-blue' : 'card-red'}`}>
                  <Wallet size={20} /><div>
                  <p className="card-label">Net Balance</p>
                  <p className="card-value">${summary.netBalance.toFixed(2)}</p>
                </div></div>
              </div>
            )}

            {chartData.length > 0 && (
              <div className="section">
                <h2>Spending by Category</h2>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                    <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => v != null ? `$${Number(v).toFixed(2)}` : ''} />
                    <Bar dataKey="total" radius={[4, 4, 0, 0]}>
                      {chartData.map((_, i) => <Cell key={i} fill={['#6366f1','#22c55e','#f59e0b','#ef4444','#14b8a6','#8b5cf6','#f97316','#64748b'][i % 8]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="section ai-section">
              <div className="ai-header">
                <h2><Sparkles size={18} style={{ display: 'inline', marginRight: 6 }} />AI Spending Insight</h2>
                <button className="btn btn-ai" onClick={loadAiInsight} disabled={aiLoading}>
                  {aiLoading ? 'Analysing...' : 'Analyse My Spending'}
                </button>
              </div>
              {aiInsight && <p className="ai-text">{aiInsight}</p>}
              {!aiInsight && !aiLoading && <p className="ai-placeholder">Click "Analyse My Spending" for a personalised insight powered by Claude AI.</p>}
            </div>

            <div className="section">
              <div className="table-header">
                <h2>Transactions</h2>
                <div className="table-actions">
                  <select value={filterType} onChange={e => setFilterType(e.target.value)} className="select">
                    <option value="">All</option>
                    <option value="credit">Credits</option>
                    <option value="debit">Debits</option>
                  </select>
                  <button className="btn btn-primary" onClick={() => { setForm(emptyForm); setEditId(null); setShowForm(true); }}>
                    <PlusCircle size={16} /> Add
                  </button>
                </div>
              </div>
              {loading ? <p className="loading">Loading...</p> : (
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Type</th><th>Amount</th><th>Actions</th></tr></thead>
                    <tbody>
                      {transactions.map(t => (
                        <tr key={t.id}>
                          <td>{new Date(t.date).toLocaleDateString('en-AU')}</td>
                          <td>{t.description}</td>
                          <td><span className="badge">{t.category}</span></td>
                          <td><span className={`type-badge ${t.type}`}>{t.type === 'credit' ? '+' : '-'} {t.type}</span></td>
                          <td className={t.type === 'credit' ? 'amount-credit' : 'amount-debit'}>
                            {t.type === 'credit' ? '+' : '-'}${Number(t.amount).toFixed(2)}
                          </td>
                          <td className="actions-cell">
                            <button className="icon-btn" onClick={() => handleEdit(t)}><Pencil size={15} /></button>
                            <button className="icon-btn icon-btn-red" onClick={() => handleDelete(t.id)}><Trash2 size={15} /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>{editId ? 'Edit Transaction' : 'New Transaction'}</h3>
            <form onSubmit={handleSubmit} className="form">
              <label>Description<input required value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
              <div className="form-row">
                <label>Amount<input type="number" required min="0.01" step="0.01" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></label>
                <label>Type
                  <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as 'credit' | 'debit' })}>
                    <option value="debit">Debit</option><option value="credit">Credit</option>
                  </select>
                </label>
              </div>
              <div className="form-row">
                <label>Category
                  <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label>Date<input type="date" required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
              </div>
              <label>Notes (optional)<input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></label>
              <div className="form-btns">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editId ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
