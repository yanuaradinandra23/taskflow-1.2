
import React, { useState, useEffect, useMemo, useRef, Suspense, lazy } from 'react';
import { Todo, TaskStatus, ToastNotification, PriorityLevel, ViewMode, SortOption, PageType, AppTheme, UserProfile, AppConfig } from './types';
import * as todoService from './services/todoService';
import * as dataService from './services/dataService'; 
import * as geminiService from './services/geminiService';
import Header from './components/Header';
import AddTodo from './components/AddTodo';
import FocusTimer from './components/FocusTimer';
import Scratchpad from './components/Scratchpad';
import Toast from './components/Toast';
import Sidebar from './components/Sidebar';
import LoginPage from './components/LoginPage';
import ChatWidget from './components/ChatWidget';
import { Loader2 } from 'lucide-react';

// --- LAZY LOAD COMPONENTS ---
// This splits the code into separate chunks. The browser only downloads the code
// for the "Travel Planner" when the user actually clicks the Travel button.
const DashboardView = lazy(() => import('./components/DashboardView'));
const TasksView = lazy(() => import('./components/TasksView'));
const CalendarView = lazy(() => import('./components/CalendarView'));
const FinanceView = lazy(() => import('./components/FinanceView'));
const TabunganView = lazy(() => import('./components/TabunganView'));
const GoalsView = lazy(() => import('./components/GoalsView'));
const JournalView = lazy(() => import('./components/JournalView'));
const HabitTracker = lazy(() => import('./components/HabitTracker'));
const SettingsView = lazy(() => import('./components/SettingsView'));
const ReadingList = lazy(() => import('./components/ReadingList'));
const ProjectsView = lazy(() => import('./components/ProjectsView'));
const MeetingNotesView = lazy(() => import('./components/MeetingNotesView'));
const TeamWikiView = lazy(() => import('./components/TeamWikiView'));
const TravelPlannerView = lazy(() => import('./components/TravelPlannerView'));
const ArchiveView = lazy(() => import('./components/ArchiveView'));
const ProfileView = lazy(() => import('./components/ProfileView'));

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSessionLoading, setIsSessionLoading] = useState(true); 
  const [user, setUser] = useState<UserProfile>({
    name: 'User',
    email: 'user@taskflow.app',
    bio: '',
    role: 'Member',
    accessLevel: 'user',
    telegramChatId: ''
  });

  const [appConfig, setAppConfig] = useState<AppConfig>({ disabledModules: [] });
  const [activePage, setActivePage] = useState<PageType>('dashboard');
  const [todos, setTodos] = useState<Todo[]>([]);
  const [breakingDownId, setBreakingDownId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [isTimerOpen, setIsTimerOpen] = useState(false);
  const [isScratchpadOpen, setIsScratchpadOpen] = useState(false);
  const [isZenMode, setIsZenMode] = useState(false);
  const [isPlayingSound, setIsPlayingSound] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [theme, setTheme] = useState<AppTheme>({
    background: 'clean',
    sidebarStyle: 'solid',
    accentColor: 'indigo',
    radius: 'md'
  });

  // Must match api.ts
  const SESSION_KEY = 'tf_session_v25_savings';

  // Initialization Effect
  useEffect(() => {
    const restoreSession = async () => {
        try {
            const sessionProfile = sessionStorage.getItem(SESSION_KEY);
            if (sessionProfile) {
                const parsedUser = JSON.parse(sessionProfile);
                if (parsedUser && parsedUser.id) {
                    setUser(parsedUser);
                    setIsAuthenticated(true);
                    // Load config after user is set to ensure ID is available
                    await loadAppConfig();
                } else {
                    sessionStorage.removeItem(SESSION_KEY);
                }
            }
        } catch (e) {
            console.error("Session restore error", e);
            sessionStorage.removeItem(SESSION_KEY);
        } finally {
            setIsSessionLoading(false);
        }
    };
    restoreSession();
  }, []);

  const loadAppConfig = async () => {
      try {
          const config = await dataService.getAppConfig();
          if (config && typeof config === 'object' && Array.isArray(config.disabledModules)) {
              setAppConfig(config);
          } else {
              setAppConfig({ disabledModules: [] });
          }
      } catch (e) {
          setAppConfig({ disabledModules: [] });
      }
  }

  const handleUpdateConfig = async (newConfig: AppConfig) => {
      setAppConfig(newConfig);
      try { await dataService.saveAppConfig(newConfig); showToast("Settings updated", "success"); } 
      catch (e) { showToast("Failed to save", "error"); }
  };

  const handleLogin = (userData: UserProfile) => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(userData));
    setUser(userData);
    setIsAuthenticated(true);
    setActivePage('dashboard');
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(`taskflow_scratchpad_v25_${user.id}`); 
    setIsAuthenticated(false);
    setActivePage('dashboard');
    setUser({ name: 'User', email: '', bio: '', role: '', accessLevel: 'user' });
  };

  const handleUpdateUser = (updates: Partial<UserProfile>) => {
      const newUser = { ...user, ...updates };
      setUser(newUser);
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(newUser));
  };

  // Sound & Theme Effects
  useEffect(() => {
    const audio = new Audio('https://actions.google.com/sounds/v1/weather/rain_heavy_loud.ogg'); 
    audio.loop = true; audio.volume = 0.5; audioRef.current = audio;
    return () => { audio.pause(); audioRef.current = null; };
  }, []);

  const toggleSounds = async () => {
    if (!audioRef.current) return;
    if (isPlayingSound) { audioRef.current.pause(); setIsPlayingSound(false); showToast("Sound paused", "info"); } 
    else { try { await audioRef.current.play(); setIsPlayingSound(true); showToast("Playing Focus Sound", "success"); } catch (error) { showToast("Audio permission denied", "error"); } }
  };

  useEffect(() => {
    if (isDarkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDarkMode]);

  useEffect(() => {
    const savedTheme = localStorage.getItem('taskflow_theme');
    if (savedTheme) setTheme(JSON.parse(savedTheme));
  }, []);

  const updateTheme = (key: keyof AppTheme, value: string) => {
    const newTheme = { ...theme, [key]: value };
    setTheme(newTheme);
    localStorage.setItem('taskflow_theme', JSON.stringify(newTheme));
  };

  // CSS Var Updates
  useEffect(() => {
      const colors: any = { indigo: ['238 242 255', '224 231 255', '199 210 254', '165 180 252', '129 140 248', '99 102 241', '79 70 229', '67 56 202', '55 48 163', '49 46 129'] };
      const selected = colors[theme.accentColor] || colors.indigo;
      const root = document.documentElement;
      selected.forEach((c: string, i: number) => root.style.setProperty(`--color-primary-${i===0?50:i===9?900:i*100}`, c));
  }, [theme.accentColor]);

  useEffect(() => {
    const bgColors: any = { clean: isDarkMode ? '#191919' : '#fbfbfa' };
    const color = isZenMode ? (isDarkMode ? '#000' : '#fff') : (bgColors[theme.background] || (isDarkMode ? '#191919' : '#fbfbfa'));
    document.body.style.backgroundColor = color;
  }, [theme.background, isDarkMode, isZenMode]);

  // Data Loading
  useEffect(() => {
    const loadTodos = async () => {
      try {
        const data = await todoService.getTodos();
        const migrated = data.map(t => ({ ...t, status: t.status || (t.completed ? 'done' : 'todo'), tags: t.tags || [], priority: t.priority || 'medium' }));
        setTodos(migrated);
      } catch (error) { 
          // Silent fallback
      } 
    };
    if (isAuthenticated) loadTodos();
  }, [isAuthenticated, user.id]); // Reload if user changes

  const showToast = (message: string, type: ToastNotification['type'] = 'info') => {
    const id = crypto.randomUUID();
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const closeToast = (id: string) => setToasts(prev => prev.filter(t => t.id !== id));

  const stats = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter(t => t.status === 'done').length;
    return { total, active: total - completed, completed, percent: total === 0 ? 0 : (completed / total) * 100, highPriority: todos.filter(t => t.priority === 'high' && t.status !== 'done').length };
  }, [todos]);

  // Handlers
  const handleAddTodo = async (text: string, priority: PriorityLevel, dueDate: string | undefined, tags: string[], description: string, startDate?: string) => {
    const newTodo: Todo = { id: crypto.randomUUID(), text, completed: false, status: 'todo', createdAt: Date.now(), priority, dueDate, tags, description, startDate, isAiGenerated: false };
    setTodos(prev => [newTodo, ...prev]);
    try { const saved = await todoService.saveTodo(newTodo); setTodos(prev => prev.map(t => t.id === newTodo.id ? saved : t)); showToast("Task scheduled", "success"); } 
    catch (e) { showToast("Saved locally", "info"); }
  };

  const handleUpdateStatus = async (todo: Todo, newStatus: TaskStatus) => {
    const updated = { ...todo, status: newStatus, completed: newStatus === 'done' };
    setTodos(prev => prev.map(t => t.id === updated.id ? updated : t));
    try { await todoService.updateTodo(updated); } catch (e) { console.error(e); }
  };

  const handleFullUpdate = async (updatedTodo: Todo) => {
      setTodos(prev => prev.map(t => t.id === updatedTodo.id ? updatedTodo : t));
      try { await todoService.updateTodo(updatedTodo); } catch (e) { showToast("Update failed", "error"); }
  };

  const handleDeleteTodo = async (id: string) => {
    if (!window.confirm('Delete task?')) return;
    const old = todos.find(t => t.id === id);
    setTodos(prev => prev.filter(t => t.id !== id));
    try { await todoService.deleteTodo(id); showToast("Deleted", "info"); } 
    catch (e) { if(old) setTodos(prev => [...prev, old]); showToast("Failed", "error"); }
  };

  const handleClearAllData = () => {
    if (window.confirm("Delete ALL data?")) {
      localStorage.clear(); setTodos([]); showToast("Cleared", "success"); setIsAuthenticated(false);
    }
  };

  const handleAiBreakdown = async (todo: Todo) => {
    setBreakingDownId(todo.id);
    try {
      const subtasks = await geminiService.generateSubtasks(todo.text);
      if (subtasks.length === 0) { showToast("AI empty response", "info"); return; }
      const newSubtasks: Todo[] = subtasks.map(text => ({ id: crypto.randomUUID(), text, completed: false, status: 'todo', createdAt: Date.now(), priority: 'medium', tags: ['subtask'], isAiGenerated: true }));
      setTodos(prev => [...newSubtasks, ...prev]);
      await todoService.addMultipleTodos(newSubtasks);
    } catch (error) { showToast("AI Error", "error"); } 
    finally { setBreakingDownId(null); }
  };

  if (isSessionLoading) {
      return (
          <div className="min-h-screen flex items-center justify-center bg-[#fbfbfa] dark:bg-[#111]">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
      );
  }

  if (!isAuthenticated) return <LoginPage onLogin={handleLogin} />;

  // Using user.id as key ensures that if user switches, all components remount clean
  const commonProps = { user, key: user.id };

  const renderView = () => {
    switch(activePage) {
      case 'dashboard': return <DashboardView {...commonProps} todos={todos} navigateTo={setActivePage} onAddTodo={handleAddTodo} onToggleTodo={(t: Todo) => handleUpdateStatus(t, t.status === 'done' ? 'todo' : 'done')} />;
      case 'tasks': return <TasksView {...commonProps} todos={todos} onAdd={handleAddTodo} onToggle={(t: Todo) => handleUpdateStatus(t, t.status === 'done' ? 'todo' : 'done')} onDelete={handleDeleteTodo} onAiBreakdown={handleAiBreakdown} breakingDownId={breakingDownId} onUpdateStatus={handleUpdateStatus} />;
      case 'calendar': return <CalendarView {...commonProps} todos={todos} onAddEvent={handleAddTodo} onDeleteEvent={handleDeleteTodo} onUpdateTodo={handleFullUpdate} onAiBreakdown={handleAiBreakdown} />;
      case 'finance': return <FinanceView {...commonProps} />; 
      case 'savings': return <TabunganView {...commonProps} />; 
      case 'goals': return <GoalsView {...commonProps} />;
      case 'journal': return <JournalView {...commonProps} />;
      case 'habits': return <HabitTracker {...commonProps} />;
      case 'settings': return <SettingsView {...commonProps} todos={todos} isDarkMode={isDarkMode} toggleDarkMode={() => setIsDarkMode(!isDarkMode)} onClearData={handleClearAllData} theme={theme} updateTheme={updateTheme} config={appConfig} updateConfig={handleUpdateConfig} />;
      case 'reading': return <ReadingList {...commonProps} />;
      case 'projects': return <ProjectsView {...commonProps} />;
      case 'meeting-notes': return <MeetingNotesView {...commonProps} />;
      case 'team-wiki': return <TeamWikiView {...commonProps} />;
      case 'travel': return <TravelPlannerView {...commonProps} />;
      case 'archive': return <ArchiveView {...commonProps} />;
      case 'profile': return <ProfileView {...commonProps} onUpdateUser={handleUpdateUser} onLogout={handleLogout} showToast={showToast} />;
      default: return <DashboardView {...commonProps} todos={todos} navigateTo={setActivePage} onAddTodo={handleAddTodo} onToggleTodo={(t: Todo) => handleUpdateStatus(t, t.status === 'done' ? 'todo' : 'done')} />;
    }
  };

  return (
    <div className={`flex min-h-screen transition-colors duration-300 ${theme.background === 'clean' ? (isDarkMode ? 'bg-[#191919]' : 'bg-[#fbfbfa]') : ''} ${theme.radius === 'none' ? 'rounded-none' : ''}`}>
      <Sidebar activePage={activePage} setPage={setActivePage} theme={theme} onLogout={handleLogout} user={user} config={appConfig} />
      <main className={`flex-1 transition-all duration-300 md:ml-64 pb-24 md:pb-0`}>
        <div className={`p-4 md:p-8 max-w-7xl mx-auto min-h-screen`}>
          {activePage !== 'dashboard' && activePage !== 'settings' && activePage !== 'profile' && (
             <Header stats={stats} viewMode={viewMode} setViewMode={setViewMode} isDarkMode={isDarkMode} toggleDarkMode={() => setIsDarkMode(!isDarkMode)} searchQuery={searchQuery} setSearchQuery={setSearchQuery} sortOption={sortOption} setSortOption={setSortOption} toggleTimer={() => setIsTimerOpen(!isTimerOpen)} toggleZenMode={() => setIsZenMode(!isZenMode)} toggleScratchpad={() => setIsScratchpadOpen(!isScratchpadOpen)} toggleSounds={toggleSounds} isZenMode={isZenMode} />
          )}
          
          <Suspense fallback={
             <div className="flex h-[50vh] items-center justify-center">
               <div className="flex flex-col items-center gap-2">
                 <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                 <span className="text-xs text-slate-400 font-medium">Loading Module...</span>
               </div>
             </div>
          }>
            {renderView()}
          </Suspense>

        </div>
      </main>
      <FocusTimer isOpen={isTimerOpen} onClose={() => setIsTimerOpen(false)} />
      <Scratchpad isOpen={isScratchpadOpen} onClose={() => setIsScratchpadOpen(false)} />
      {/* ChatWidget removed per request */}
      <div className="fixed bottom-6 left-6 z-50 flex flex-col gap-2">{toasts.map(toast => <Toast key={toast.id} notification={toast} onClose={closeToast} />)}</div>
    </div>
  );
};

export default App;
