
import React, { useState, useEffect } from 'react';
import { Activity, Check, Plus, Trash2, Flame } from 'lucide-react';
import * as dataService from '../services/dataService';
import { Habit } from '../types';

const HabitTracker: React.FC = () => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [newHabit, setNewHabit] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => { loadHabits(); }, []);

  const loadHabits = async () => {
    try {
      const data = await dataService.getHabits();
      // Ensure data is array and has history
      const validData = Array.isArray(data) ? data : [];
      const enriched = validData.map(h => ({
        ...h,
        history: h.history || Array(6).fill(false)
      }));
      setHabits(enriched);
    } catch (e) { 
        setHabits([]); 
    }
  };

  const toggleHabit = async (habit: Habit) => {
    const updated = {
      ...habit,
      completedToday: !habit.completedToday,
      streak: !habit.completedToday ? habit.streak + 1 : Math.max(0, habit.streak - 1)
    };
    setHabits(prev => prev.map(h => h.id === habit.id ? updated : h));
    try {
        await dataService.updateHabit(updated);
    } catch (e) { console.error(e); }
  };

  const addHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabit.trim() || isAdding) return;
    
    setIsAdding(true);
    const tempId = crypto.randomUUID();
    const newItem: Habit = { 
        id: tempId, 
        name: newHabit, 
        streak: 0, 
        completedToday: false, 
        history: [false,false,false,false,false,false] 
    };
    
    setHabits(prev => [newItem, ...prev]);
    setNewHabit('');

    try {
        const saved = await dataService.addHabit(newItem);
        // Sync ID if changed
        if (saved && saved.id) {
            setHabits(prev => prev.map(h => h.id === tempId ? { ...saved, history: newItem.history } : h));
        }
    } catch (e) { 
        console.error("Save habit failed", e);
    } finally {
        setIsAdding(false);
    }
  };

  const deleteHabit = async (id: string) => {
    if(!confirm("Stop tracking this habit?")) return;
    setHabits(prev => prev.filter(h => h.id !== id));
    try {
        await dataService.deleteHabit(id);
    } catch (e) { console.error(e); }
  };

  const days = Array.from({length: 6}, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return {
          name: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
          date: d.getDate()
      };
  });

  return (
    <div className="animate-fade-in max-w-5xl mx-auto pb-20">
      <div className="flex items-end justify-between mb-8">
         <div>
            <div className="flex items-center gap-2 text-slate-400 mb-1">
               <Activity className="w-4 h-4" />
               <span className="text-xs font-bold uppercase tracking-wider">Consistency</span>
            </div>
            <h2 className="text-3xl font-bold text-slate-800 dark:text-white">Habit Tracker</h2>
         </div>
         <div className="hidden md:flex items-center gap-4 text-xs font-bold text-slate-400 bg-white dark:bg-[#202020] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#333]">
             <span className="flex items-center gap-1"><Flame className="w-3 h-3 text-orange-500" /> Current Streak</span>
         </div>
      </div>

       <div className="bg-white dark:bg-[#202020] rounded-2xl border border-slate-200 dark:border-[#2f2f2f] shadow-sm overflow-hidden">
         <div className="grid grid-cols-[1.5fr_1fr_auto] md:grid-cols-[2fr_2fr_100px] gap-4 p-4 border-b border-slate-100 dark:border-[#2f2f2f] bg-slate-50/50 dark:bg-[#252525] items-center">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-2">Habit Name</div>
            <div className="hidden md:grid grid-cols-7 gap-2 text-center">
               {days.map((d, i) => (
                   <div key={i} className="flex flex-col items-center">
                       <span className="text-[10px] font-bold text-slate-400">{d.name}</span>
                       <span className="text-[10px] text-slate-300">{d.date}</span>
                   </div>
               ))}
               <div className="flex flex-col items-center">
                   <span className="text-[10px] font-bold text-rose-500">Today</span>
               </div>
            </div>
            <div className="text-right text-xs font-bold text-slate-400 uppercase tracking-wider pr-2">Streak</div>
         </div>

         <div className="p-3 border-b border-slate-100 dark:border-[#2f2f2f] bg-white dark:bg-[#202020]">
           <form onSubmit={addHabit} className="flex gap-3">
             <div className="relative flex-1">
                <Plus className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                    type="text" 
                    value={newHabit}
                    onChange={(e) => setNewHabit(e.target.value)}
                    placeholder="Add a new habit..."
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/50 transition-all"
                    disabled={isAdding}
                    required
                />
             </div>
             <button type="submit" disabled={!newHabit || isAdding} className="px-4 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm rounded-xl hover:shadow-md disabled:opacity-50">
               {isAdding ? 'Adding...' : 'Add'}
             </button>
           </form>
         </div>

         <div className="divide-y divide-slate-100 dark:divide-[#2f2f2f]">
           {habits.map(habit => (
             <div key={habit.id} className="grid grid-cols-[1.5fr_1fr_auto] md:grid-cols-[2fr_2fr_100px] gap-4 p-4 items-center hover:bg-slate-50 dark:hover:bg-[#252525] group transition-colors">
               <div className="flex items-center justify-between pr-4 pl-2">
                 <span className={`font-semibold text-sm ${habit.completedToday ? 'text-slate-400 line-through decoration-slate-300' : 'text-slate-800 dark:text-slate-200'}`}>
                    {habit.name}
                 </span>
                 <button onClick={() => deleteHabit(habit.id)} className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1">
                    <Trash2 className="w-4 h-4" />
                 </button>
               </div>

               <div className="hidden md:grid grid-cols-7 gap-2 justify-items-center">
                  {habit.history?.map((done, idx) => (
                    <div key={idx} className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${done ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-500' : 'bg-slate-100 dark:bg-[#333] text-slate-300'}`}>
                       {done ? <Check className="w-4 h-4" /> : <div className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-[#444]" />}
                    </div>
                  ))}
                  <button 
                    onClick={() => toggleHabit(habit)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all shadow-sm ${habit.completedToday ? 'bg-rose-500 text-white scale-110' : 'bg-slate-200 dark:bg-[#333] hover:bg-slate-300 dark:hover:bg-[#444] text-slate-400'}`}
                  >
                    <Check className="w-4 h-4" />
                  </button>
               </div>

               <div className="md:hidden flex justify-center">
                  <button 
                    onClick={() => toggleHabit(habit)}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${habit.completedToday ? 'bg-rose-500 text-white shadow-md' : 'bg-slate-100 dark:bg-[#333]'}`}
                  >
                    <Check className="w-5 h-5" />
                  </button>
               </div>

               <div className="text-right flex items-center justify-end gap-1.5 pr-2">
                  <Flame className={`w-4 h-4 ${habit.streak > 2 ? 'text-orange-500 fill-orange-500 animate-pulse' : 'text-slate-300'}`} />
                  <span className={`font-mono font-bold text-sm ${habit.streak > 0 ? 'text-slate-800 dark:text-white' : 'text-slate-400'}`}>{habit.streak}</span>
               </div>
             </div>
           ))}
           {habits.length === 0 && (
               <div className="p-8 text-center text-slate-400 text-sm">No habits yet.</div>
           )}
         </div>
       </div>
    </div>
  );
};

export default HabitTracker;
