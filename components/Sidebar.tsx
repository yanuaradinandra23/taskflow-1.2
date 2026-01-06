
import React from 'react';
import { 
  LayoutDashboard, CheckSquare, Calendar, Settings, BookOpen, Activity, 
  Target, Archive, PiggyBank, Book, Briefcase, FileText, Globe, Map,
  User, LogOut, Wallet, UserCircle, Grid
} from 'lucide-react';
import { PageType, AppTheme, UserProfile, AppConfig } from '../types';

interface SidebarProps {
  activePage: PageType;
  setPage: (page: PageType) => void;
  theme: AppTheme;
  onLogout?: () => void;
  user: UserProfile;
  config: AppConfig; 
}

const Sidebar: React.FC<SidebarProps> = ({ activePage, setPage, theme, onLogout, user, config }) => {
  
  // CATEGORY 1: PERSONAL
  const personalGroup = [
    { id: 'dashboard', icon: <LayoutDashboard className="w-4 h-4" />, label: 'Dashboard' },
    { id: 'tasks', icon: <CheckSquare className="w-4 h-4" />, label: 'My Tasks' },
    { id: 'calendar', icon: <Calendar className="w-4 h-4" />, label: 'Calendar' },
    { id: 'finance', icon: <Wallet className="w-4 h-4" />, label: 'Finance' },
    { id: 'savings', icon: <PiggyBank className="w-4 h-4" />, label: 'Savings' },
    { id: 'goals', icon: <Target className="w-4 h-4" />, label: 'Life Goals' },
    { id: 'habits', icon: <Activity className="w-4 h-4" />, label: 'Habit Tracker' },
    { id: 'journal', icon: <BookOpen className="w-4 h-4" />, label: 'Journal' },
    { id: 'reading', icon: <Book className="w-4 h-4" />, label: 'Reading List' },
  ];

  // CATEGORY 2: WORKSPACE
  const workspaceGroup = [
    { id: 'projects', icon: <Briefcase className="w-4 h-4" />, label: 'Projects' },
    { id: 'meeting-notes', icon: <FileText className="w-4 h-4" />, label: 'Meeting Notes' },
    { id: 'team-wiki', icon: <Globe className="w-4 h-4" />, label: 'Team Wiki' },
    { id: 'travel', icon: <Map className="w-4 h-4" />, label: 'Travel Plans' },
    { id: 'archive', icon: <Archive className="w-4 h-4" />, label: 'Archive' },
  ];

  const filterItems = (items: typeof personalGroup) => {
      if (user.accessLevel === 'admin') return items;
      // Guard against undefined config or non-array disabledModules
      const disabled = (config && Array.isArray(config.disabledModules)) ? config.disabledModules : [];
      return items.filter(item => !disabled.includes(item.id));
  };

  const visiblePersonal = filterItems(personalGroup);
  const visibleWorkspace = filterItems(workspaceGroup);

  const sidebarClasses = theme.sidebarStyle === 'glass' 
    ? 'bg-white/80 dark:bg-[#1f1f1f]/80 backdrop-blur-xl border-r border-slate-200/50 dark:border-[#2f2f2f]/50'
    : theme.sidebarStyle === 'minimal'
    ? 'bg-transparent border-r border-transparent'
    : 'bg-[#fbfbfa] dark:bg-[#1f1f1f] border-r border-slate-200 dark:border-[#2f2f2f]';

  const renderMenuItem = (item: any) => (
    <button
      key={item.id}
      onClick={() => setPage(item.id as PageType)}
      className={`
        w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-200 group mb-0.5
        ${activePage === item.id 
          ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 font-semibold' 
          : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#2a2a2a] hover:text-slate-900 dark:hover:text-slate-200'
        }
      `}
    >
      <span className={`${activePage === item.id ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500'}`}>
        {item.icon}
      </span>
      {item.label}
    </button>
  );

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <>
      <div className={`hidden md:flex flex-col w-64 h-screen fixed left-0 top-0 z-30 transition-all duration-300 ${sidebarClasses}`}>
        {/* Header */}
        <div className="px-6 py-6 pb-2">
           <h1 className="font-serif text-xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
             TaskFlow
             {user.accessLevel === 'admin' && <span className="text-[9px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded uppercase tracking-wide border border-red-200">Admin</span>}
           </h1>
        </div>

        {/* Scrollable Nav */}
        <nav className="flex-1 px-4 space-y-6 overflow-y-auto py-4 custom-scrollbar">
          
          <div className="animate-slide-up" style={{ animationDelay: '0ms' }}>
            <h3 className="px-3 mb-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
               <UserCircle className="w-3 h-3" /> Personal
            </h3>
            <div className="space-y-0.5">
              {visiblePersonal.map(renderMenuItem)}
            </div>
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <h3 className="px-3 mb-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
               <Grid className="w-3 h-3" /> Workspace
            </h3>
            <div className="space-y-0.5">
              {visibleWorkspace.map(renderMenuItem)}
            </div>
          </div>

        </nav>

        {/* User Footer */}
        <div className="p-4 border-t border-slate-200/50 dark:border-[#2f2f2f] bg-slate-50/50 dark:bg-[#1a1a1a]">
           <div className="flex items-center gap-3 w-full p-2 rounded-lg hover:bg-white dark:hover:bg-[#252525] transition-colors cursor-pointer group" onClick={() => setPage('profile')}>
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-sm ${user.accessLevel === 'admin' ? 'bg-indigo-600' : 'bg-slate-500'}`}>
                 {getInitials(user.name)}
              </div>
              <div className="flex-1 min-w-0">
                 <p className="text-sm font-bold text-slate-800 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400">{user.name}</p>
                 <p className="text-[10px] text-slate-500 truncate capitalize">{user.role}</p>
              </div>
           </div>
           
           <div className="flex gap-1 mt-2">
               <button onClick={() => setPage('settings')} className="flex-1 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-white dark:hover:bg-[#252525] rounded-md transition-colors border border-transparent hover:border-slate-200 dark:hover:border-[#333] flex items-center justify-center gap-1">
                 <Settings className="w-3 h-3" /> Settings
               </button>
               <button onClick={onLogout} className="flex-1 py-1.5 text-xs font-medium text-slate-500 hover:text-red-600 hover:bg-white dark:hover:bg-[#252525] rounded-md transition-colors border border-transparent hover:border-slate-200 dark:hover:border-[#333] flex items-center justify-center gap-1">
                 <LogOut className="w-3 h-3" /> Logout
               </button>
           </div>
        </div>
      </div>

      {/* Mobile Bottom Bar */}
      <div className="md:hidden fixed bottom-0 left-0 w-full bg-white/95 dark:bg-[#202020]/95 backdrop-blur-md border-t border-slate-200 dark:border-[#2f2f2f] z-50 px-2 py-3 flex justify-between items-center safe-area-bottom">
        {['dashboard', 'tasks', 'finance', 'savings'].map((id) => {
           const item = personalGroup.find(i => i.id === id);
           if (!item) return null;
           return (
            <button key={item.id} onClick={() => setPage(item.id as PageType)} className={`flex flex-col items-center gap-1 p-2 rounded-lg ${activePage === item.id ? 'text-indigo-600 dark:text-white' : 'text-slate-400'}`}>
              {item.icon}
            </button>
           )
        })}
         <button onClick={() => setPage('profile')} className={`flex flex-col items-center gap-1 p-2 rounded-lg ${activePage === 'profile' ? 'text-indigo-600 dark:text-white' : 'text-slate-400'}`}>
            <User className="w-4 h-4" />
          </button>
      </div>
    </>
  );
};

export default Sidebar;
