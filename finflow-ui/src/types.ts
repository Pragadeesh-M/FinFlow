export interface Transaction {
  id: number;
  description: string;
  amount: number;
  category: string;
  type: 'credit' | 'debit';
  date: string;
  notes?: string;
  createdAt: string;
}

export interface CategorySummary {
  category: string;
  total: number;
  count: number;
}

export interface Summary {
  totalCredits: number;
  totalDebits: number;
  netBalance: number;
  byCategory: CategorySummary[];
}

export interface MonthlySummary {
  year: number;
  month: string;
  monthNum: number;
  food: number;
  groceries: number;
  misc: number;
  rent: number;
  transport: number;
  airport: number;
  totalSpent: number;
  salary: number;
  profit: number;
}

export interface CreateTransactionForm {
  description: string;
  amount: string;
  category: string;
  type: 'credit' | 'debit';
  date: string;
  notes: string;
}
