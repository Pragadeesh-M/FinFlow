import axios from 'axios';
import { Transaction, Summary, CreateTransactionForm, MonthlySummary } from './types';

const BASE = 'http://localhost:5070/api';

export const api = {
  getTransactions: (params?: Record<string, string>) =>
    axios.get<Transaction[]>(`${BASE}/transactions`, { params }).then(r => r.data),

  getTransaction: (id: number) =>
    axios.get<Transaction>(`${BASE}/transactions/${id}`).then(r => r.data),

  createTransaction: (data: CreateTransactionForm) =>
    axios.post<Transaction>(`${BASE}/transactions`, {
      ...data,
      amount: parseFloat(data.amount),
    }).then(r => r.data),

  updateTransaction: (id: number, data: CreateTransactionForm) =>
    axios.put<Transaction>(`${BASE}/transactions/${id}`, {
      ...data,
      amount: parseFloat(data.amount),
    }).then(r => r.data),

  deleteTransaction: (id: number) =>
    axios.delete(`${BASE}/transactions/${id}`),

  getSummary: () =>
    axios.get<Summary>(`${BASE}/transactions/summary`).then(r => r.data),

  getAiInsight: () =>
    axios.get<{ insight: string }>(`${BASE}/transactions/ai-insight`).then(r => r.data),

  getMonthlySummaries: (year?: number) =>
    axios.get<MonthlySummary[]>(`${BASE}/monthly-summaries`, { params: year ? { year } : {} }).then(r => r.data),

  getYears: () =>
    axios.get<number[]>(`${BASE}/monthly-summaries/years`).then(r => r.data),
};
