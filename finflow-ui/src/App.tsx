import React, { useEffect, useState, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { PlusCircle, Trash2, Pencil, Sparkles, TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import { api } from './api';
import { Transaction, Summary, CreateTransactionForm } from './types';
import './App.css';

const CATEGORIES = ['Income', 'Groceries', 'Utilities', 'Entertainment', 'Food & Dining', 'Health', 'Transport', 'Other'];
const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#14b8a6', '#8b5cf6', '#f97316', '#64748b'];

const emptyForm: CreateTransactionForm = {
  description: '', amount: '', category: 'Groceries', type: 'debit',
  date: new Date().toISOString().split('T')[0], notes: ''
};

export default function App() {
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
    if (editId !== null) {
      await api.updateTransaction(editId, form);
    } else {
      await api.createTransaction(form);
    }
    setShowForm(false);
    setEditId(null);
    setForm(emptyForm);
    load();
  };

  const handleEdit = (t: Transaction) => {
    setForm({
      description: t.description, amount: String(t.amount),
      category: t.category, type: t.type,
      date: t.date.split('T')[0], notes: t.notes ?? ''
    });
    setEditId(t.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this transaction?')) {
      await api.deleteTransaction(id);
      load();
    }
  };

  const loadAiInsight = async () => {
    setAiLoading(true);
    const { insight } = await api.getAiInsight();
    setAiInsight(insight);
    setAiLoading(false);
  };

  const chartData = summary?.byCategory
    .filter(c => c.category !== 'Income')
    .sort((a, b) => b.total - a.total) ?? [];

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <Wallet size={24} />
            <span>FinFlow</span>
          </div>
          <p className="tagline">Personal Banking Dashboard</p>
        </div>
      </header>

      <main className="main">
        {summary && (
          <div className="cards">
            <div className="card card-green">
              <TrendingUp size={20} />
              <div>
                <p className="card-label">Total Credits</p>
                <p className="card-value">${summary.totalCredits.toFixed(2)}</p>
              </div>
            </div>
            <div className="card card-red">
              <TrendingDown size={20} />
              <div>
                <p className="card-label">Total Debits</p>
                <p className="card-value">${summary.totalDebits.toFixed(2)}</p>
              </div>
            </div>
            <div className={`card ${summary.netBalance >= 0 ? 'card-blue' : 'card-red'}`}>
              <Wallet size={20} />
              <div>
                <p className="card-label">Net Balance</p>
                <p className="card-value">${summary.netBalance.toFixed(2)}</p>
              </div>
            </div>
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
                  {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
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
          {!aiInsight && !aiLoading && (
            <p className="ai-placeholder">Click "Analyse My Spending" to get a personalised insight powered by Claude AI.</p>
          )}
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

          {loading ? (
            <p className="loading">Loading...</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th><th>Description</th><th>Category</th><th>Type</th><th>Amount</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map(t => (
                    <tr key={t.id}>
                      <td>{new Date(t.date).toLocaleDateString('en-AU')}</td>
                      <td>{t.description}</td>
                      <td><span className="badge">{t.category}</span></td>
                      <td>
                        <span className={`type-badge ${t.type}`}>
                          {t.type === 'credit' ? '+' : '-'} {t.type}
                        </span>
                      </td>
                      <td className={t.type === 'credit' ? 'amount-credit' : 'amount-debit'}>
                        {t.type === 'credit' ? '+' : '-'}${t.amount.toFixed(2)}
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
      </main>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>{editId ? 'Edit Transaction' : 'New Transaction'}</h3>
            <form onSubmit={handleSubmit} className="form">
              <label>Description
                <input required value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </label>
              <div className="form-row">
                <label>Amount
                  <input type="number" required min="0.01" step="0.01" value={form.amount}
                    onChange={e => setForm({ ...form, amount: e.target.value })} />
                </label>
                <label>Type
                  <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as 'credit' | 'debit' })}>
                    <option value="debit">Debit</option>
                    <option value="credit">Credit</option>
                  </select>
                </label>
              </div>
              <div className="form-row">
                <label>Category
                  <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label>Date
                  <input type="date" required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
                </label>
              </div>
              <label>Notes (optional)
                <input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </label>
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
