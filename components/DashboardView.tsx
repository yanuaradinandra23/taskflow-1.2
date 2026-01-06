
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Activity, Briefcase, Target, Book, 
  CheckCircle2, ChevronRight, Clock, CloudSun, TrendingUp, TrendingDown, PiggyBank, Plus, ArrowRight
} from 'lucide-react';
import { Todo, PageType, Goal, Project, Book as BookType, UserProfile, FinanceTransaction, PriorityLevel } from '../types';
import * as dataService from '../services/dataService';

interface DashboardViewProps {
  todos: Todo[];
  navigateTo: (page: PageType) => void;
  user: UserProfile;
  onAddTodo: (text: string, priority: PriorityLevel, dueDate: string | undefined, tags: string[], description: string) => Promise<void>;
  onToggleTodo: (todo: Todo) => void;
}

const DashboardView: React.FC<DashboardViewProps> = ({ todos, navigateTo, user, onAddTodo, onToggleTodo }) => {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [reading, setReading] = useState<BookType | null>(null);
  const [habitStreak, setHabitStreak] = useState(0);
  const [financeSummary, setFinanceSummary] = useState({ income: 0, expense: 0, savings: 0 });
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Quick Add State
  const [quickTask, setQuickTask] = useState('');
  const [isAddingTask, setIsAddingTask] = useState(false);

  // Live Clock Effect
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        // Parallel Data Fetching
        const [goalsData, projectsData, booksData, habitsData, financeData, savingsData] = await Promise.all([
            dataService.getGoals(),
            dataService.getProjects(),
            dataService.getBooks(),
            dataService.getHabits(),
            dataService.getFinanceTransactions(),
            dataService.getSavings()
        ]);

        setGoals(goalsData.filter(g => g.progress < 100).slice(0, 2));
        setProjects(projectsData.filter(p => p.status === 'active' || p.status === 'planning').slice(0, 3));
        setReading(booksData.find(b => b.status === 'reading') || null);
        
        const maxStreak = habitsData.length > 0 ? Math.max(...habitsData.map(h => h.streak)) : 0;
        setHabitStreak(maxStreak);

        // Calc Finance Today
        const todayStr = new Date().toISOString().split('T')[0];
        const todayTrans = financeData.filter(t => t.date === todayStr);
        const income = todayTrans.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
        const expense = todayTrans.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
        const totalSavings = savingsData.reduce((sum, s) => sum + s.currentAmount, 0);

        setFinanceSummary({ income, expense, savings: totalSavings });

      } catch (error) { 
          console.warn("Dashboard data sync issue (Offline?)", error);
      }
    };

    loadDashboardData();
  }, []);

  const activeTasks = todos.filter(t => t.status !== 'done');
  const highPriorityTasks = activeTasks.filter(t => t.priority === 'high');
  
  const hour = currentTime.getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';
  const formatTime = (date: Date) => date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const formatDate = (date: Date) => date.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const formatRupiah = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);

  const handleQuickAdd = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!quickTask.trim()) return;
      setIsAddingTask(true);
      await onAddTodo(quickTask, 'high', undefined, ['Dashboard'], 'Added via Quick Capture');
      setQuickTask('');
      setIsAddingTask(false);
  };

  return (
    <div className="animate-fade-in w-full pb-12">
      
      {/* 1. HERO HEADER (Contextual) */}
      <div className="bg-white dark:bg-[#202020] rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 dark:border-[#2f2f2f] mb-6 flex flex-col md:flex-row justify-between items-center relative overflow-hidden">
         {/* Background Decor */}
         <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/10 dark:to-purple-900/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

         <div className="relative z-10 w-full md:w-auto">
            <p className="text-slate-500 dark:text-slate-400 font-medium mb-1 flex items-center gap-2">
                <CloudSun className="w-4 h-4 text-orange-400" /> 
                <span>Jakarta, 28°C</span>
            </p>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-800 dark:text-white tracking-tight mb-2">
                {greeting}, {user.name.split(' ')[0]}.
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
                You have <strong className="text-indigo-600 dark:text-indigo-400">{activeTasks.length} pending tasks</strong> today. 
                Keep your momentum going!
            </p>
         </div>

         <div className="relative z-10 flex flex-col items-end mt-6 md:mt-0 w-full md:w-auto text-right">
             <div className="text-4xl md:text-5xl font-mono font-bold text-slate-800 dark:text-white tracking-tighter">
                 {formatTime(currentTime)}
             </div>
             <div className="text-sm font-medium text-indigo-600 dark:text-indigo-400 mt-1 bg-indigo-50 dark:bg-indigo-900/20 px-3 py-1 rounded-full">
                 {formatDate(currentTime)}
             </div>
         </div>
      </div>

      {/* 2. THE PULSE (Quick Stats Row) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* Tasks */}
          <div onClick={() => navigateTo('tasks')} className="bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/20 p-4 rounded-2xl cursor-pointer hover:shadow-md transition-all group">
              <div className="flex justify-between items-start mb-2">
                  <div className="p-2 bg-white dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform"><CheckCircle2 className="w-5 h-5" /></div>
                  <ArrowRight className="w-4 h-4 text-blue-300 group-hover:text-blue-600 transition-colors" />
              </div>
              <div className="text-2xl font-bold text-slate-800 dark:text-white">{activeTasks.length}</div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Tasks</div>
          </div>

          {/* Finance Today */}
          <div onClick={() => navigateTo('finance')} className="bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/20 p-4 rounded-2xl cursor-pointer hover:shadow-md transition-all group">
              <div className="flex justify-between items-start mb-2">
                  <div className="p-2 bg-white dark:bg-emerald-900/30 rounded-xl text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform"><TrendingDown className="w-5 h-5" /></div>
                  <span className="text-[10px] bg-white dark:bg-emerald-900/30 px-2 py-0.5 rounded-full text-emerald-600 font-bold">Today</span>
              </div>
              <div className="text-xl font-bold text-slate-800 dark:text-white truncate">{formatRupiah(financeSummary.expense)}</div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Daily Spend</div>
          </div>

          {/* Savings Total */}
          <div onClick={() => navigateTo('savings')} className="bg-indigo-50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-900/20 p-4 rounded-2xl cursor-pointer hover:shadow-md transition-all group">
              <div className="flex justify-between items-start mb-2">
                  <div className="p-2 bg-white dark:bg-indigo-900/30 rounded-xl text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform"><PiggyBank className="w-5 h-5" /></div>
                  <ArrowRight className="w-4 h-4 text-indigo-300 group-hover:text-indigo-600 transition-colors" />
              </div>
              <div className="text-xl font-bold text-slate-800 dark:text-white truncate">{formatRupiah(financeSummary.savings)}</div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Savings</div>
          </div>

          {/* Habits */}
          <div onClick={() => navigateTo('habits')} className="bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-900/20 p-4 rounded-2xl cursor-pointer hover:shadow-md transition-all group">
              <div className="flex justify-between items-start mb-2">
                  <div className="p-2 bg-white dark:bg-rose-900/30 rounded-xl text-rose-600 dark:text-rose-400 group-hover:scale-110 transition-transform"><Activity className="w-5 h-5" /></div>
                  <ArrowRight className="w-4 h-4 text-rose-300 group-hover:text-rose-600 transition-colors" />
              </div>
              <div className="text-2xl font-bold text-slate-800 dark:text-white">{habitStreak} <span className="text-sm font-normal text-slate-400">days</span></div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Best Streak</div>
          </div>
      </div>

      {/* 3. MAIN CONTENT GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* LEFT COL: FOCUS & ACTION */}
          <div className="lg:col-span-2 space-y-6">
              
              {/* Focus Zone + Quick Add */}
              <div className="bg-white dark:bg-[#202020] rounded-2xl p-6 border border-slate-200 dark:border-[#2f2f2f] shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                          <Target className="w-5 h-5 text-red-500" /> Focus Zone
                      </h3>
                      <button onClick={() => navigateTo('tasks')} className="text-xs font-bold text-indigo-600 hover:underline">See All Tasks</button>
                  </div>

                  {/* Quick Add Input */}
                  <form onSubmit={handleQuickAdd} className="relative mb-5 group">
                      <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                          <Plus className="w-5 h-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                      </div>
                      <input 
                          type="text" 
                          value={quickTask}
                          onChange={(e) => setQuickTask(e.target.value)}
                          placeholder="What needs to be done right now?" 
                          className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all text-slate-800 dark:text-white placeholder-slate-400"
                          disabled={isAddingTask}
                      />
                      <div className="absolute inset-y-0 right-3 flex items-center">
                          <span className="text-[10px] text-slate-400 bg-white dark:bg-[#333] px-1.5 py-0.5 rounded border border-slate-200 dark:border-[#444]">Enter ↵</span>
                      </div>
                  </form>

                  {/* High Priority Tasks */}
                  <div className="space-y-3">
                      {highPriorityTasks.length > 0 ? highPriorityTasks.slice(0, 3).map(todo => (
                          <div key={todo.id} className="flex items-center gap-3 p-3 bg-white dark:bg-[#252525] border border-slate-100 dark:border-[#333] rounded-xl hover:border-red-200 dark:hover:border-red-900/50 transition-colors group">
                              <button 
                                onClick={() => onToggleTodo(todo)}
                                className="w-5 h-5 rounded-full border-2 border-slate-300 dark:border-slate-500 hover:border-indigo-500 flex items-center justify-center transition-all flex-shrink-0"
                              >
                                  <div className="w-2.5 h-2.5 bg-transparent rounded-full group-hover:bg-indigo-500 transition-colors"></div>
                              </button>
                              <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{todo.text}</p>
                                  <p className="text-[10px] text-red-500 font-bold uppercase mt-0.5">High Priority</p>
                              </div>
                              <Clock className="w-4 h-4 text-slate-300" />
                          </div>
                      )) : (
                          <div className="p-6 text-center border-2 border-dashed border-slate-100 dark:border-[#333] rounded-xl">
                              <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-2 opacity-50" />
                              <p className="text-sm text-slate-500">Focus zone clear! Great job.</p>
                          </div>
                      )}
                  </div>
              </div>

              {/* Active Projects Snapshot */}
              <div className="bg-white dark:bg-[#202020] rounded-2xl p-6 border border-slate-200 dark:border-[#2f2f2f] shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                          <Briefcase className="w-5 h-5 text-blue-500" /> Projects at a Glance
                      </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {projects.length > 0 ? projects.map(p => (
                          <div key={p.id} className="p-4 bg-slate-50 dark:bg-[#252525] rounded-xl border border-slate-100 dark:border-[#333]">
                              <div className="flex justify-between items-start mb-3">
                                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${p.status === 'active' ? 'bg-blue-100 text-blue-600' : 'bg-slate-200 text-slate-500'}`}>
                                      {p.status}
                                  </span>
                                  <span className="text-xs font-bold text-slate-400">{p.progress}%</span>
                              </div>
                              <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-2 truncate">{p.name}</h4>
                              <div className="h-1.5 bg-slate-200 dark:bg-[#333] rounded-full overflow-hidden">
                                  <div className="h-full bg-blue-500" style={{width: `${p.progress}%`}}></div>
                              </div>
                          </div>
                      )) : (
                          <div className="col-span-2 text-center text-sm text-slate-400 py-4">No active projects.</div>
                      )}
                  </div>
              </div>
          </div>

          {/* RIGHT COL: OVERVIEW & PERSONAL */}
          <div className="space-y-6">
              
              {/* Reading Card */}
              <div 
                onClick={() => navigateTo('reading')}
                className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl p-6 text-white relative overflow-hidden cursor-pointer hover:shadow-lg transition-all group"
              >
                  <div className="absolute -right-6 -top-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                  <div className="relative z-10">
                      <div className="flex items-center gap-2 mb-4 opacity-80 text-xs font-bold uppercase tracking-wider">
                          <Book className="w-4 h-4" /> Reading Now
                      </div>
                      {reading ? (
                          <>
                              <h3 className="text-lg font-bold leading-snug mb-1 line-clamp-2">{reading.title}</h3>
                              <p className="text-sm opacity-75 mb-4">{reading.author}</p>
                              <div className="flex items-center gap-2 text-xs">
                                  <div className="flex-1 h-1 bg-black/20 rounded-full overflow-hidden">
                                      <div className="h-full bg-white" style={{width: `${((reading.currentPage||0)/(reading.totalPages||1))*100}%`}}></div>
                                  </div>
                                  <span>{Math.round(((reading.currentPage||0)/(reading.totalPages||1))*100)}%</span>
                              </div>
                          </>
                      ) : (
                          <div className="py-2">
                              <p className="opacity-90 text-sm mb-2">No active book.</p>
                              <span className="text-xs bg-white/20 px-3 py-1 rounded-lg font-bold">Browse Library</span>
                          </div>
                      )}
                  </div>
              </div>

              {/* Goals Mini Tracker */}
              <div className="bg-white dark:bg-[#202020] rounded-2xl p-6 border border-slate-200 dark:border-[#2f2f2f] shadow-sm">
                  <h3 className="font-bold text-slate-800 dark:text-white mb-4">Top Goals</h3>
                  <div className="space-y-4">
                      {goals.length > 0 ? goals.map(g => (
                          <div key={g.id}>
                              <div className="flex justify-between text-xs mb-1.5">
                                  <span className="font-medium text-slate-700 dark:text-slate-300">{g.title}</span>
                                  <span className="text-slate-400 font-mono">{g.progress}%</span>
                              </div>
                              <div className="h-2 bg-slate-100 dark:bg-[#333] rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full ${g.category === 'Financial' ? 'bg-emerald-500' : 'bg-indigo-500'}`} 
                                    style={{width: `${g.progress}%`}}
                                  ></div>
                              </div>
                          </div>
                      )) : (
                          <p className="text-sm text-slate-400">No active goals.</p>
                      )}
                  </div>
                  <button onClick={() => navigateTo('goals')} className="w-full mt-4 py-2 text-xs font-bold text-slate-500 hover:text-indigo-600 border border-slate-200 dark:border-[#333] rounded-lg transition-colors">
                      View All Goals
                  </button>
              </div>

          </div>
      </div>
    </div>
  );
};

export default DashboardView;
