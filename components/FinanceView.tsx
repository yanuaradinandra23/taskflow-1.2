
import React, { useState, useEffect, useMemo } from 'react';
import { Wallet, Plus, ArrowUpRight, ArrowDownLeft, Trash2, CalendarDays, TrendingUp, DollarSign, ShieldCheck, ScanLine } from 'lucide-react';
import { FinanceTransaction } from '../types';
import * as dataService from '../services/dataService';
import ReceiptScanner from './ReceiptScanner';

const FinanceView: React.FC = () => {
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('General');
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const categories = ['Food', 'Transport', 'Entertainment', 'Bills', 'Salary', 'Freelance', 'Shopping', 'Health', 'General'];

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const data = await dataService.getFinanceTransactions();
      setTransactions(data || []);
    } catch (e) { console.error(e); }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !desc) return;

    const newItem: FinanceTransaction = {
      id: crypto.randomUUID(),
      amount: parseInt(amount),
      description: desc,
      category,
      type,
      date
    };

    // Optimistic
    setTransactions([newItem, ...transactions]);
    setShowAdd(false); setAmount(''); setDesc(''); 

    try {
      await dataService.addFinanceTransaction(newItem);
    } catch (e) { 
      console.error(e);
      // Don't revert, as offline mode should have handled it.
      alert("Note: Saved locally (Offline Mode)");
    }
  };

  const handleScanComplete = async (newTransaction: FinanceTransaction) => {
      // Add to UI immediately
      setTransactions(prev => [newTransaction, ...prev]);
      
      // IMPORTANT: Explicitly save to backend/cache. 
      // The scanner endpoint generates the object but doesn't persist it to the 'finance' table in offline mode reliably via the generic handler.
      // We must treat this as a new addition.
      try {
          await dataService.addFinanceTransaction(newTransaction);
      } catch (e) {
          console.warn("Could not persist scanned transaction", e);
      }
  };

  const handleDelete = async (id: string) => {
    if(!confirm("Delete this transaction?")) return;
    const original = [...transactions];
    setTransactions(transactions.filter(t => t.id !== id));
    try { await dataService.deleteFinanceTransaction(id); } catch (e) { 
        // Offline delete handled by api.ts
    }
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
  };

  const summary = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const calc = (filterFn: (t: FinanceTransaction) => boolean) => {
        const filtered = transactions.filter(filterFn);
        const income = filtered.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
        const expense = filtered.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
        return { income, expense, balance: income - expense };
    };

    return {
        today: calc(t => t.date === todayStr),
        month: calc(t => new Date(t.date) >= startOfMonth),
        total: calc(() => true)
    };
  }, [transactions]);

  return (
    <div className="animate-fade-in max-w-5xl mx-auto pb-20 relative">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-xl">
            <Wallet className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Daily Finance</h1>
            <div className="flex items-center gap-2 mt-1">
               <span className="text-sm text-slate-500">Track your cashflow.</span>
               <div className="flex items-center gap-1 text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
                  <ShieldCheck className="w-3 h-3" /> Private & Isolated
               </div>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
            <button 
                onClick={() => setShowScanner(true)}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium shadow-md flex items-center gap-2 transition-all"
            >
                <ScanLine className="w-4 h-4"/> Scan Receipt
            </button>
            <button onClick={() => setShowAdd(!showAdd)} className="px-4 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-lg font-medium shadow-md flex items-center gap-2">
               {showAdd ? 'Cancel' : <><Plus className="w-4 h-4"/> Add Record</>}
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
         <div className="bg-white dark:bg-[#202020] p-5 rounded-xl border border-slate-200 dark:border-[#2f2f2f] shadow-sm">
            <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">
                <CalendarDays className="w-3 h-3" /> Today
            </div>
            <div className="flex justify-between items-end">
                <div>
                    <span className="text-xs text-slate-400 block">Expense</span>
                    <span className="text-red-500 font-bold">{formatRupiah(summary.today.expense)}</span>
                </div>
                <div className="text-right">
                    <span className="text-xs text-slate-400 block">Income</span>
                    <span className="text-green-500 font-bold">{formatRupiah(summary.today.income)}</span>
                </div>
            </div>
         </div>
         <div className="bg-white dark:bg-[#202020] p-5 rounded-xl border border-slate-200 dark:border-[#2f2f2f] shadow-sm">
            <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">
                <CalendarDays className="w-3 h-3" /> This Month
            </div>
            <div className="flex justify-between items-end">
                <div>
                    <span className="text-xs text-slate-400 block">Net Balance</span>
                    <span className={`font-bold text-lg ${summary.month.balance >= 0 ? 'text-slate-800 dark:text-white' : 'text-red-500'}`}>
                        {formatRupiah(summary.month.balance)}
                    </span>
                </div>
                <div className="flex gap-2">
                    <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded flex items-center"><TrendingUp className="w-3 h-3 mr-1"/>{formatRupiah(summary.month.income)}</span>
                </div>
            </div>
         </div>
         <div className="bg-gradient-to-br from-slate-800 to-slate-900 text-white p-5 rounded-xl shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10"><Wallet className="w-24 h-24" /></div>
            <div className="relative z-10">
                <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">
                    <Wallet className="w-3 h-3" /> Total Wallet
                </div>
                <h2 className="text-3xl font-bold tracking-tight">{formatRupiah(summary.total.balance)}</h2>
                <p className="text-xs text-slate-400 mt-1">Lifetime isolated balance</p>
            </div>
         </div>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="bg-white dark:bg-[#202020] p-6 rounded-xl border border-slate-200 dark:border-[#333] shadow-lg mb-8 animate-slide-up">
           <div className="flex gap-2 mb-4 bg-slate-100 dark:bg-[#333] p-1 rounded-lg">
              <button type="button" onClick={() => setType('expense')} className={`flex-1 py-2 rounded-md text-sm font-bold transition-all ${type === 'expense' ? 'bg-white shadow text-red-600' : 'text-slate-500'}`}>Expense</button>
              <button type="button" onClick={() => setType('income')} className={`flex-1 py-2 rounded-md text-sm font-bold transition-all ${type === 'income' ? 'bg-white shadow text-green-600' : 'text-slate-500'}`}>Income</button>
           </div>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                 <label className="text-xs text-slate-500 block mb-1">Amount</label>
                 <input type="number" value={amount} onChange={e=>setAmount(e.target.value)} className="w-full p-3 border rounded-lg bg-transparent font-bold text-lg dark:border-[#444] dark:text-white" placeholder="Rp" required autoFocus />
              </div>
              <div>
                 <label className="text-xs text-slate-500 block mb-1">Date</label>
                 <input type="date" value={date} onChange={e=>setDate(e.target.value)} className="w-full p-3 border rounded-lg bg-transparent dark:border-[#444] dark:text-white" required />
              </div>
           </div>
           <div className="flex gap-4 mb-4">
              <input value={desc} onChange={e=>setDesc(e.target.value)} className="flex-1 p-3 border rounded-lg bg-transparent dark:border-[#444] dark:text-white" placeholder="Description (e.g. Lunch)" required />
              <select value={category} onChange={e=>setCategory(e.target.value)} className="p-3 border rounded-lg bg-transparent dark:border-[#444] dark:text-white">
                 {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
           </div>
           <button type="submit" className="w-full py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-md transition-colors">Save Transaction</button>
        </form>
      )}

      <div className="bg-white dark:bg-[#202020] rounded-xl border border-slate-200 dark:border-[#2f2f2f] shadow-sm overflow-hidden">
         <div className="divide-y divide-slate-100 dark:divide-[#333]">
            {transactions.length === 0 ? (
                <div className="p-10 text-center text-slate-400 text-sm">No transactions found.</div>
            ) : (
                transactions.map(t => (
                    <div key={t.id} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-[#252525] transition-colors group">
                       <div className="flex items-center gap-4">
                          <div className={`p-2.5 rounded-full ${t.type === 'income' ? 'bg-green-100 text-green-600 dark:bg-green-900/30' : 'bg-red-100 text-red-600 dark:bg-red-900/30'}`}>
                             {t.type === 'income' ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                          </div>
                          <div>
                             <h4 className="font-bold text-slate-800 dark:text-white">{t.description}</h4>
                             <p className="text-xs text-slate-500">{new Date(t.date).toLocaleDateString()} • {t.category}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-4">
                          <span className={`font-bold font-mono ${t.type === 'income' ? 'text-green-600' : 'text-slate-800 dark:text-slate-200'}`}>
                             {t.type === 'income' ? '+' : '-'}{formatRupiah(t.amount)}
                          </span>
                          <button onClick={() => handleDelete(t.id)} className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                             <Trash2 className="w-4 h-4" />
                          </button>
                       </div>
                    </div>
                ))
            )}
         </div>
      </div>

      {/* SCANNER MODAL */}
      {showScanner && (
          <ReceiptScanner 
            onClose={() => setShowScanner(false)} 
            onScanComplete={handleScanComplete}
          />
      )}
    </div>
  );
};

export default FinanceView;
