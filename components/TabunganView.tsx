
import React, { useState, useEffect } from 'react';
import { PiggyBank, Plus, TrendingUp, TrendingDown, Trash2, History, ShieldCheck, X, Target } from 'lucide-react';
import { SavingsGoal, SavingsTransaction } from '../types';
import * as dataService from '../services/dataService';

const TabunganView: React.FC = () => {
  const [savings, setSavings] = useState<SavingsGoal[]>([]);
  
  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  
  // Transaction State
  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null);
  const [transactionType, setTransactionType] = useState<'deposit' | 'withdraw'>('deposit');

  // Input States
  const [newTitle, setNewTitle] = useState('');
  const [newTarget, setNewTarget] = useState('');
  const [newEmoji, setNewEmoji] = useState('💰');
  
  const [transAmount, setTransAmount] = useState('');
  const [transNote, setTransNote] = useState('');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const data = await dataService.getSavings();
      setSavings(data);
    } catch (e) { console.error("Failed to load savings", e); }
  };

  const openTransactionModal = (goal: SavingsGoal, type: 'deposit' | 'withdraw') => {
      setSelectedGoal(goal);
      setTransactionType(type);
      setTransAmount(''); // Reset input value
      setTransNote('');
      setIsTransactionModalOpen(true);
  };

  const closeTransactionModal = () => {
      setIsTransactionModalOpen(false);
      setSelectedGoal(null);
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newTarget) return;
    
    const targetVal = parseInt(newTarget);
    if (isNaN(targetVal) || targetVal <= 0) {
        alert("Please enter a valid target amount");
        return;
    }

    const newGoal: SavingsGoal = {
      id: crypto.randomUUID(),
      title: newTitle,
      targetAmount: targetVal,
      currentAmount: 0,
      emoji: newEmoji || '💰',
      color: 'bg-emerald-500', 
      history: []
    };
    
    // Optimistic Update
    setSavings(prev => [...prev, newGoal]);
    setIsAddModalOpen(false); 
    setNewTitle(''); setNewTarget(''); setNewEmoji('💰');

    try {
        await dataService.addSavings(newGoal);
    } catch (e) {
        alert("Failed to save goal to server. Please refresh.");
    }
  };

  const handleTransactionSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedGoal || !transAmount) return;

      const amountVal = parseInt(transAmount);
      if (isNaN(amountVal) || amountVal <= 0) {
          alert("Invalid amount");
          return;
      }

      if (transactionType === 'withdraw' && amountVal > selectedGoal.currentAmount) {
          alert("Insufficient funds for withdrawal.");
          return;
      }

      const newTrans: SavingsTransaction = {
          id: crypto.randomUUID(),
          amount: amountVal,
          type: transactionType,
          date: new Date().toISOString(),
          note: transNote || (transactionType === 'deposit' ? 'Top up' : 'Withdrawal')
      };

      const newBalance = transactionType === 'deposit' 
          ? selectedGoal.currentAmount + amountVal 
          : selectedGoal.currentAmount - amountVal;

      const updatedGoal = {
          ...selectedGoal,
          currentAmount: newBalance,
          history: [newTrans, ...(selectedGoal.history || [])]
      };

      setSavings(prev => prev.map(s => s.id === selectedGoal.id ? updatedGoal : s));
      closeTransactionModal();

      try {
          await dataService.updateSavings(updatedGoal);
      } catch (e) {
          console.error("Sync failed", e);
      }
  };

  const deleteGoal = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this savings goal?")) return;
    setSavings(prev => prev.filter(s => s.id !== id));
    try {
      await dataService.deleteSavings(id);
    } catch (e) {
      console.error(e);
    }
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
  };

  return (
    <div className="animate-fade-in max-w-6xl mx-auto pb-20">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-2xl shadow-sm">
            <PiggyBank className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">My Savings</h1>
            <div className="flex items-center gap-2 mt-1">
               <span className="text-sm text-slate-500">Track goals & secure funds.</span>
               <div className="flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                  <ShieldCheck className="w-3 h-3" /> Secure V25
               </div>
            </div>
          </div>
        </div>
        <button 
            onClick={() => setIsAddModalOpen(true)} 
            className="px-5 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold shadow-lg hover:shadow-xl hover:translate-y-[-2px] transition-all flex items-center gap-2"
        >
           <Plus className="w-5 h-5"/> New Goal
        </button>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         {savings.map(s => {
           const percent = s.targetAmount > 0 ? Math.min(100, Math.round((s.currentAmount / s.targetAmount) * 100)) : 0;
           
           return (
             <div key={s.id} className="bg-white dark:bg-[#202020] rounded-3xl border border-slate-200 dark:border-[#2f2f2f] shadow-sm flex flex-col overflow-hidden relative group hover:shadow-xl transition-all duration-300">
                <div className="p-6 flex-1">
                   <div className="flex justify-between items-start mb-4">
                      <div className="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-[#2a2a2a] border border-slate-100 dark:border-[#333] flex items-center justify-center text-3xl shadow-inner">
                        {s.emoji}
                      </div>
                      <button onClick={() => deleteGoal(s.id)} className="text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 p-2 rounded-lg transition-colors">
                          <Trash2 className="w-4 h-4" />
                      </button>
                   </div>
                   
                   <h3 className="font-bold text-xl text-slate-800 dark:text-white mb-1 truncate">{s.title}</h3>
                   <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-6">
                        <Target className="w-3 h-3" /> Target: {formatRupiah(s.targetAmount)}
                   </div>

                   <div className="mb-2 flex justify-between items-end">
                      <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{formatRupiah(s.currentAmount)}</span>
                      <span className="text-xs font-bold bg-emerald-100 text-emerald-700 px-2 py-1 rounded-lg">{percent}%</span>
                   </div>
                   
                   <div className="h-3 bg-slate-100 dark:bg-[#333] rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-1000 ease-out" style={{width: `${percent}%`}}></div>
                   </div>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-[#252525] border-t border-slate-100 dark:border-[#333] grid grid-cols-2 gap-3">
                    <button 
                        onClick={() => openTransactionModal(s, 'deposit')}
                        className="flex items-center justify-center gap-2 py-2.5 bg-white dark:bg-[#2f2f2f] border border-slate-200 dark:border-[#444] rounded-xl text-sm font-bold text-emerald-600 hover:bg-emerald-50 hover:border-emerald-200 transition-all shadow-sm"
                    >
                        <TrendingUp className="w-4 h-4" /> Deposit
                    </button>
                    <button 
                        onClick={() => openTransactionModal(s, 'withdraw')}
                        className="flex items-center justify-center gap-2 py-2.5 bg-white dark:bg-[#2f2f2f] border border-slate-200 dark:border-[#444] rounded-xl text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all shadow-sm"
                    >
                        <TrendingDown className="w-4 h-4" /> Withdraw
                    </button>
                </div>
             </div>
           )
         })}
      </div>

      {savings.length === 0 && (
          <div className="text-center py-20 bg-white dark:bg-[#202020] rounded-3xl border border-dashed border-slate-300 dark:border-[#333]">
              <div className="w-16 h-16 bg-slate-100 dark:bg-[#333] rounded-full flex items-center justify-center mx-auto mb-4">
                  <PiggyBank className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">No Savings Goals Yet</h3>
              <p className="text-sm text-slate-500 mb-6">Start saving for your dreams today.</p>
              <button onClick={() => setIsAddModalOpen(true)} className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition-colors">
                  Create First Goal
              </button>
          </div>
      )}

      {/* --- MODAL: CREATE GOAL --- */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setIsAddModalOpen(false)}>
            <div className="bg-white dark:bg-[#1a1a1a] w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 dark:border-[#333] p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white">Create Savings Goal</h3>
                    <button onClick={() => setIsAddModalOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-[#333] rounded-full text-slate-400 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <form onSubmit={handleCreateGoal} className="space-y-4">
                    <div className="flex gap-4">
                        <div className="w-1/4">
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Icon</label>
                            <input 
                                value={newEmoji} onChange={e=>setNewEmoji(e.target.value)} 
                                className="w-full p-3 text-center text-2xl bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl focus:ring-2 focus:ring-emerald-500/50 outline-none" 
                                placeholder="💰" 
                            />
                        </div>
                        <div className="flex-1">
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Goal Name</label>
                            <input 
                                value={newTitle} onChange={e=>setNewTitle(e.target.value)} 
                                className="w-full p-3 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl focus:ring-2 focus:ring-emerald-500/50 outline-none text-slate-800 dark:text-white" 
                                placeholder="e.g. New Laptop" 
                                autoFocus
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Target Amount (Rp)</label>
                        <input 
                            type="number"
                            value={newTarget} onChange={e=>setNewTarget(e.target.value)} 
                            className="w-full p-3 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl focus:ring-2 focus:ring-emerald-500/50 outline-none font-mono text-lg font-bold text-slate-800 dark:text-white" 
                            placeholder="10000000" 
                        />
                    </div>
                    <button type="submit" className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg hover:shadow-emerald-500/30 transition-all mt-4">
                        Start Saving
                    </button>
                </form>
            </div>
        </div>
      )}

      {/* --- MODAL: TRANSACTION --- */}
      {isTransactionModalOpen && selectedGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in" onClick={closeTransactionModal}>
            <div className="bg-white dark:bg-[#1a1a1a] w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 dark:border-[#333] p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="text-center mb-6">
                    <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-3 ${transactionType === 'deposit' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                        {transactionType === 'deposit' ? <TrendingUp className="w-6 h-6" /> : <TrendingDown className="w-6 h-6" />}
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white capitalize">{transactionType} Funds</h3>
                    <p className="text-sm text-slate-500">{selectedGoal.title} • Current: {formatRupiah(selectedGoal.currentAmount)}</p>
                </div>

                <form onSubmit={handleTransactionSubmit} className="space-y-4">
                    <div>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">Rp</span>
                            <input 
                                type="number"
                                value={transAmount} 
                                onChange={e=>setTransAmount(e.target.value)} 
                                className="w-full pl-10 p-4 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl focus:ring-2 focus:ring-indigo-500/50 outline-none font-mono text-2xl font-bold text-slate-800 dark:text-white text-center" 
                                placeholder="0" 
                                // AutoFocus removed to prevent re-render focus issues, handled by natural tab order
                            />
                        </div>
                    </div>
                    <input 
                        type="text"
                        value={transNote} 
                        onChange={e=>setTransNote(e.target.value)} 
                        className="w-full p-3 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl focus:ring-2 focus:ring-indigo-500/50 outline-none text-center text-sm" 
                        placeholder={transactionType === 'deposit' ? "Note: Monthly savings..." : "Note: Buying something..."}
                    />
                    
                    <div className="grid grid-cols-2 gap-3 mt-6">
                        <button type="button" onClick={closeTransactionModal} className="py-3 text-slate-500 font-bold hover:bg-slate-100 dark:hover:bg-[#252525] rounded-xl transition-colors">
                            Cancel
                        </button>
                        <button type="submit" className={`py-3 text-white font-bold rounded-xl shadow-lg transition-all ${transactionType === 'deposit' ? 'bg-emerald-600 hover:bg-emerald-700 hover:shadow-emerald-500/30' : 'bg-red-600 hover:bg-red-700 hover:shadow-red-500/30'}`}>
                            Confirm
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

    </div>
  );
};

export default TabunganView;
