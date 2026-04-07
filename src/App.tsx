import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  Wallet, 
  TrendingDown, 
  PieChart as PieChartIcon, 
  Calendar, 
  Tag, 
  Loader2,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip, 
  Legend 
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Expense {
  id: number;
  user_id: number;
  category_id: number | null;
  amount: number;
  date: string;
  description: string;
  category_name?: string;
  color_code?: string;
}

interface Category {
  id: number;
  name: string;
  color_code: string;
}

export default function App() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const userId = 1; // Demo user

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [expRes, catRes] = await Promise.all([
        fetch(`/api/expenses/${userId}`),
        fetch(`/api/categories/${userId}`)
      ]);
      
      if (!expRes.ok || !catRes.ok) throw new Error('Failed to fetch data');
      
      const expData = await expRes.json();
      const catData = await catRes.json();
      
      setExpenses(expData);
      setCategories(catData);
      setError(null);
    } catch (err) {
      setError('Could not connect to the server. Please ensure the backend is running.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !categoryId) return;

    setAdding(true);
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          category_id: parseInt(categoryId),
          amount: parseFloat(amount),
          date,
          description
        })
      });

      if (!res.ok) throw new Error('Failed to add expense');
      
      // Reset form
      setAmount('');
      setDescription('');
      setCategoryId('');
      
      await fetchData();
    } catch (err) {
      setError('Failed to add expense');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteExpense = async (id: number) => {
    try {
      const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      setExpenses(expenses.filter(e => e.id !== id));
    } catch (err) {
      setError('Failed to delete expense');
    }
  };

  const totalSpending = useMemo(() => expenses.reduce((sum, e) => sum + e.amount, 0), [expenses]);

  const chartData = useMemo(() => {
    const data: Record<string, { name: string; value: number; color: string }> = {};
    expenses.forEach(e => {
      if (e.category_name) {
        if (!data[e.category_name]) {
          data[e.category_name] = { name: e.category_name, value: 0, color: e.color_code || '#cbd5e1' };
        }
        data[e.category_name].value += e.amount;
      }
    });
    return Object.values(data);
  }, [expenses]);

  if (loading && expenses.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100">
      <div className="max-w-6xl mx-auto px-4 py-8 md:py-12">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Expense Dashboard</h1>
            <p className="text-slate-500 mt-1">Real-time overview of your personal finances.</p>
          </div>
          
          <div className="flex items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
            <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Spending</p>
              <p className="text-2xl font-bold text-slate-900">₹{totalSpending.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </header>

        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-red-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Top Row: Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="md:col-span-2 bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row items-center gap-8">
            <div className="w-full md:w-1/2 h-64">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                <PieChartIcon className="w-4 h-4" />
                Spending by Category
              </h3>
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      formatter={(value: number) => `₹${value.toFixed(2)}`}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center border-2 border-dashed border-slate-100 rounded-2xl text-slate-300 italic text-sm">
                  No data to display
                </div>
              )}
            </div>
            <div className="w-full md:w-1/2 space-y-4">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Breakdown</h3>
              <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
                {chartData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-sm font-medium text-slate-600">{item.name}</span>
                    </div>
                    <span className="text-sm font-bold text-slate-900">₹{item.value.toFixed(2)}</span>
                  </div>
                ))}
                {chartData.length === 0 && <p className="text-sm text-slate-400">Add expenses to see breakdown.</p>}
              </div>
            </div>
          </div>

          <div className="bg-indigo-600 p-8 rounded-3xl shadow-xl shadow-indigo-100 text-white flex flex-col justify-between relative overflow-hidden">
            <div className="relative z-10">
              <p className="text-indigo-100 text-sm font-medium opacity-80 mb-1">Monthly Budget Status</p>
              <h3 className="text-3xl font-bold mb-4">On Track</h3>
              <div className="w-full bg-indigo-500/30 h-2 rounded-full mb-2">
                <div className="bg-white h-full rounded-full" style={{ width: '45%' }} />
              </div>
              <p className="text-xs text-indigo-100">45% of your monthly limit used</p>
            </div>
            <div className="absolute -right-4 -bottom-4 opacity-10">
              <TrendingDown className="w-32 h-32" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Add Expense Form */}
          <section className="lg:col-span-4">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 sticky top-8">
              <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-600" />
                Log Transaction
              </h2>
              
              <form onSubmit={handleAddExpense} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Amount</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">₹</span>
                    <input 
                      type="number" 
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={amount}
                      onChange={e => setAmount(e.target.value)}
                      className="w-full pl-9 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none font-semibold text-lg"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Category</label>
                  <select 
                    required
                    value={categoryId}
                    onChange={e => setCategoryId(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none appearance-none font-medium"
                  >
                    <option value="">Select category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Date</label>
                  <input 
                    type="date" 
                    required
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Description</label>
                  <input 
                    type="text"
                    placeholder="e.g. Grocery shopping"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none font-medium"
                  />
                </div>

                <button 
                  type="submit"
                  disabled={adding}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-2xl shadow-lg shadow-slate-200 transition-all flex items-center justify-center gap-2 disabled:opacity-70 active:scale-[0.98]"
                >
                  {adding ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                  Save Transaction
                </button>
              </form>
            </div>
          </section>

          {/* Expenses List */}
          <section className="lg:col-span-8 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <TrendingDown className="w-6 h-6 text-indigo-600" />
                Recent Transactions
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Sort by:</span>
                <button className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">Newest</button>
              </div>
            </div>

            <div className="space-y-4">
              <AnimatePresence initial={false}>
                {expenses.length === 0 ? (
                  <div className="text-center py-20 bg-white rounded-[2rem] border border-dashed border-slate-200">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <PieChartIcon className="w-8 h-8 text-slate-300" />
                    </div>
                    <p className="text-slate-500 font-medium">No transactions found.</p>
                  </div>
                ) : (
                  expenses.map((expense) => (
                    <motion.div
                      key={expense.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      layout
                      className="group bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center justify-between hover:shadow-md hover:border-indigo-100 transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div 
                          className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${expense.color_code}15`, color: expense.color_code }}
                        >
                          <Tag className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900">{expense.description || 'Untitled Transaction'}</h3>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600">
                              {expense.category_name}
                            </span>
                            <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(expense.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-lg font-black text-slate-900">
                            -₹{expense.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </p>
                        </div>
                        <button 
                          onClick={() => handleDeleteExpense(expense.id)}
                          className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
