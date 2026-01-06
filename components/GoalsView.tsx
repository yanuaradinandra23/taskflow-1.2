
import React, { useState, useEffect } from 'react';
import { Target, Plus, Trash2, CheckCircle2, ChevronDown, Trophy, X, Loader2 } from 'lucide-react';
import { Goal, Milestone } from '../types';
import * as dataService from '../services/dataService';

const GoalsView: React.FC = () => {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // Form State
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<Goal['category']>('Personal');
  const [newTargetDate, setNewTargetDate] = useState('');
  
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);

  useEffect(() => { loadGoals(); }, []);

  const loadGoals = async () => {
    setIsLoading(true);
    try {
      const data = await dataService.getGoals();
      setGoals(data || []);
    } catch (e) { 
        console.error("Failed to load goals", e); 
        setGoals([]);
    } finally {
        setIsLoading(false);
    }
  };

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    
    const tempId = crypto.randomUUID();
    const initialMilestones: Milestone[] = [
      { id: crypto.randomUUID(), text: 'Planning Phase', isCompleted: false },
      { id: crypto.randomUUID(), text: 'First Action Step', isCompleted: false },
    ];

    const newGoal: Goal = {
      id: tempId,
      title: newTitle,
      category: newCategory,
      progress: 0,
      targetDate: newTargetDate,
      milestones: initialMilestones
    };

    // 1. Optimistic UI Update
    const prevGoals = [...goals];
    setGoals(prev => [newGoal, ...prev]);
    
    // 2. Reset Form
    setNewTitle('');
    setNewTargetDate('');
    setIsAdding(false);
    setExpandedGoalId(tempId);

    // 3. API Call (Will echo back or save to local cache if offline)
    try {
      const saved = await dataService.addGoal(newGoal);
      // Update ID if server returned a different one
      if (saved && saved.id) {
          setGoals(prev => prev.map(g => g.id === tempId ? saved : g));
      }
    } catch (e) { 
        console.error("Save failed, keeping local copy.", e);
        // Do NOT revert. API.ts handles the caching.
    }
  };

  const deleteGoal = async (id: string) => {
    if (!confirm("Delete this goal?")) return;
    setGoals(prev => prev.filter(g => g.id !== id));
    try {
        await dataService.deleteGoal(id);
    } catch (e) {
        console.error("Delete failed, handled by cache.");
    }
  };

  const toggleMilestone = async (goal: Goal, milestoneId: string) => {
    const updatedMilestones = goal.milestones?.map(m => 
      m.id === milestoneId ? { ...m, isCompleted: !m.isCompleted } : m
    ) || [];

    const completedCount = updatedMilestones.filter(m => m.isCompleted).length;
    const totalCount = updatedMilestones.length;
    const newProgress = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

    const updatedGoal = { ...goal, milestones: updatedMilestones, progress: newProgress };
    
    setGoals(prev => prev.map(g => g.id === goal.id ? updatedGoal : g));
    try {
        await dataService.updateGoal(updatedGoal);
    } catch (e) { console.error(e); }
  };

  const addMilestone = async (goal: Goal, text: string) => {
      const newMilestone = { id: crypto.randomUUID(), text, isCompleted: false };
      const updatedMilestones = [...(goal.milestones || []), newMilestone];
      
      const completedCount = updatedMilestones.filter(m => m.isCompleted).length;
      const totalCount = updatedMilestones.length;
      const newProgress = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

      const updatedGoal = { ...goal, milestones: updatedMilestones, progress: newProgress };
      
      setGoals(prev => prev.map(g => g.id === goal.id ? updatedGoal : g));
      try {
        await dataService.updateGoal(updatedGoal);
      } catch (e) { console.error(e); }
  };

  const categoryBadge = (cat: string) => {
      const styles: Record<string, string> = {
          Personal: 'bg-purple-50 text-purple-600 border-purple-100',
          Career: 'bg-blue-50 text-blue-600 border-blue-100',
          Financial: 'bg-emerald-50 text-emerald-600 border-emerald-100',
          Health: 'bg-rose-50 text-rose-600 border-rose-100'
      };
      return (
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider border ${styles[cat] || styles.Personal}`}>
              {cat}
          </span>
      );
  };

  return (
    <div className="animate-fade-in max-w-5xl mx-auto pb-20">
      
      {/* Header */}
      <div className="flex items-end justify-between mb-8">
        <div>
           <div className="flex items-center gap-2 text-slate-400 mb-1">
              <Trophy className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Objectives</span>
           </div>
           <h2 className="text-3xl font-bold text-slate-800 dark:text-white">Life Goals</h2>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold shadow-lg hover:translate-y-[-2px] transition-all"
        >
          <Plus className="w-4 h-4" /> New Goal
        </button>
      </div>

      {isLoading && <div className="text-center py-10 text-slate-400"><Loader2 className="w-6 h-6 animate-spin mx-auto"/> Syncing goals...</div>}

      {!isLoading && goals.length === 0 && (
          <div className="text-center py-20 bg-white dark:bg-[#202020] rounded-2xl border border-dashed border-slate-300 dark:border-[#333]">
              <div className="w-16 h-16 bg-slate-50 dark:bg-[#252525] rounded-full flex items-center justify-center mx-auto mb-4">
                  <Target className="w-8 h-8 text-slate-300" />
              </div>
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">No Goals Yet</h3>
              <p className="text-sm text-slate-500 mb-6">Create your first goal to get started.</p>
          </div>
      )}

      <div className="space-y-4">
        {goals.map(goal => {
            const isExpanded = expandedGoalId === goal.id;
            return (
              <div key={goal.id} className="bg-white dark:bg-[#202020] rounded-2xl border border-slate-200 dark:border-[#2f2f2f] shadow-sm hover:shadow-md transition-all overflow-hidden group">
                <div 
                  className="p-6 flex items-center gap-6 cursor-pointer"
                  onClick={() => setExpandedGoalId(isExpanded ? null : goal.id)}
                >
                    <div className="relative w-14 h-14 flex-shrink-0">
                       <svg className="w-full h-full transform -rotate-90" viewBox="0 0 48 48">
                         <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-slate-100 dark:text-[#333]" />
                         <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" 
                           strokeDasharray={125.6} 
                           strokeDashoffset={125.6 - (125.6 * goal.progress) / 100} 
                           className={`${goal.progress === 100 ? 'text-green-500' : 'text-indigo-600'} transition-all duration-1000 ease-out`} 
                           strokeLinecap="round"
                         />
                       </svg>
                       <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-slate-700 dark:text-white">
                         {goal.progress}%
                       </span>
                    </div>

                    <div className="flex-1 min-w-0">
                       <div className="flex items-center gap-3 mb-1.5">
                          {categoryBadge(goal.category)}
                          {goal.targetDate && (
                              <span className="text-[10px] text-slate-400 font-medium">Due: {new Date(goal.targetDate).toLocaleDateString()}</span>
                          )}
                       </div>
                       <h3 className={`text-lg font-bold text-slate-800 dark:text-white truncate ${goal.progress === 100 ? 'line-through opacity-50' : ''}`}>{goal.title}</h3>
                    </div>

                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                            onClick={(e) => { e.stopPropagation(); deleteGoal(goal.id); }} 
                            className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        >
                           <Trash2 className="w-4 h-4" />
                        </button>
                        <div className={`transform transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
                             <ChevronDown className="w-5 h-5 text-slate-400" />
                        </div>
                    </div>
                </div>

                {isExpanded && (
                  <div className="bg-slate-50 dark:bg-[#151515] border-t border-slate-100 dark:border-[#2f2f2f] p-6 animate-slide-up">
                      <div className="space-y-2 mb-4">
                        {goal.milestones?.map((milestone) => (
                           <div key={milestone.id} 
                             onClick={() => toggleMilestone(goal, milestone.id)}
                             className="flex items-center gap-3 p-3 bg-white dark:bg-[#202020] rounded-xl border border-slate-200 dark:border-[#333] cursor-pointer hover:border-indigo-300 dark:hover:border-indigo-700 transition-all group/ms"
                           >
                              <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors ${milestone.isCompleted ? 'bg-green-500 border-green-500' : 'bg-transparent border-slate-300 dark:border-slate-500 group-hover/ms:border-indigo-400'}`}>
                                  {milestone.isCompleted && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                              </div>
                              <span className={`text-sm font-medium transition-all ${milestone.isCompleted ? 'text-slate-400 line-through' : 'text-slate-700 dark:text-slate-200'}`}>
                                {milestone.text}
                              </span>
                           </div>
                        ))}
                      </div>

                      <div className="flex gap-2">
                          <input 
                            type="text" 
                            placeholder="Add new milestone..."
                            className="flex-1 bg-white dark:bg-[#202020] border border-slate-200 dark:border-[#333] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    addMilestone(goal, e.currentTarget.value);
                                    e.currentTarget.value = '';
                                }
                            }}
                          />
                      </div>
                  </div>
                )}
              </div>
            );
        })}
      </div>

      {isAdding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setIsAdding(false)}>
            <div className="bg-white dark:bg-[#1a1a1a] w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-[#333] p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white">New Life Goal</h3>
                    <button onClick={() => setIsAdding(false)} className="p-1 text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={addGoal} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Goal Title</label>
                        <input 
                            value={newTitle} onChange={e=>setNewTitle(e.target.value)} 
                            className="w-full p-3 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl focus:ring-2 focus:ring-indigo-500/50 outline-none text-slate-800 dark:text-white" 
                            placeholder="e.g. Run a Marathon" 
                            autoFocus
                            required
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Category</label>
                            <select 
                                value={newCategory} onChange={e=>setNewCategory(e.target.value as any)}
                                className="w-full p-3 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl focus:outline-none text-sm"
                            >
                                <option value="Personal">Personal</option>
                                <option value="Career">Career</option>
                                <option value="Financial">Financial</option>
                                <option value="Health">Health</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Target Date</label>
                            <input 
                                type="date"
                                value={newTargetDate} onChange={e=>setNewTargetDate(e.target.value)}
                                className="w-full p-3 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl focus:outline-none text-sm text-slate-600 dark:text-slate-300"
                            />
                        </div>
                    </div>
                    <div className="pt-4 flex justify-end gap-3">
                        <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2.5 text-slate-500 font-bold hover:bg-slate-100 rounded-xl">Cancel</button>
                        <button type="submit" className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg">Create Goal</button>
                    </div>
                </form>
            </div>
        </div>
      )}

    </div>
  );
};

export default GoalsView;
