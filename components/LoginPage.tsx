
import React, { useState, useEffect } from 'react';
import { Lock, User, Loader2, AlertCircle, ArrowRight, CheckCircle2, Server, Database } from 'lucide-react';
import { UserProfile } from '../types';
import * as dataService from '../services/dataService';

interface LoginPageProps {
  onLogin: (user: UserProfile) => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [serverStatus, setServerStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  useEffect(() => {
    checkServer();
  }, []);

  const checkServer = async () => {
      setServerStatus('checking');
      const isHealthy = await dataService.checkBackendHealth();
      setServerStatus(isHealthy ? 'online' : 'offline');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;
    
    setIsLoading(true);
    setError('');

    try {
        const user = await dataService.login({ username, password });
        
        if (!user || !user.id) {
            throw new Error("No user data received.");
        }
        
        onLogin(user);
        
    } catch (err: any) {
        if (!err.message.includes("Failed to fetch")) {
            console.error("Login Error:", err);
        }
        
        let msg = "Login failed.";
        if (err.message.includes("Cannot connect") || err.message.includes("Failed to fetch") || err.message.includes("Server not reachable")) {
             setServerStatus('offline');
             msg = "Cannot reach server. Please try again later.";
        } else if (err.message.includes("Unauthorized") || err.message.includes("credentials")) {
             msg = "Incorrect username or password.";
        } else {
             msg = err.message || "An unexpected error occurred.";
        }
        
        setError(msg);
        setIsLoading(false);
    }
  };

  const handleClearSession = () => {
      sessionStorage.clear();
      localStorage.clear();
      window.location.reload();
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#f8f9fa] dark:bg-[#111] p-4 font-sans selection:bg-indigo-100 selection:text-indigo-700">
      
      <div className="w-full max-w-md bg-white dark:bg-[#1a1a1a] rounded-2xl shadow-xl border border-slate-100 dark:border-[#333] p-8 md:p-10 animate-fade-in relative">
        
        {/* Server Status Indicator */}
        <div className="absolute top-4 right-4 flex items-center gap-1.5" title="Backend Connection Status">
            {serverStatus === 'checking' && (
                <span className="flex items-center gap-1 text-[10px] text-slate-400 bg-slate-100 dark:bg-[#333] px-2 py-1 rounded-full">
                    <Loader2 className="w-3 h-3 animate-spin" /> Checking...
                </span>
            )}
            {serverStatus === 'online' && (
                <span className="flex items-center gap-1 text-[10px] text-green-600 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-full">
                    <Server className="w-3 h-3" /> Online
                </span>
            )}
            {serverStatus === 'offline' && (
                <div className="flex items-center gap-1 text-[10px] text-red-600 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded-full border border-red-100 dark:border-red-900/30">
                    <Database className="w-3 h-3" /> Offline
                </div>
            )}
        </div>

        {/* Header */}
        <div className="text-center mb-8 mt-2">
           <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 rounded-xl mb-4 shadow-sm">
              <CheckCircle2 className="w-6 h-6" />
           </div>
           <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">TaskFlow</h1>
           <p className="text-slate-500 text-sm mt-2">Secure Workspace Login</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-3 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20 text-red-600 text-xs font-medium rounded-lg flex items-start gap-2 animate-slide-up">
             <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> 
             <span className="leading-tight">{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className={`space-y-5 transition-opacity ${serverStatus === 'offline' ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Username or Email</label>
            <div className="relative group">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
              <input 
                type="text" 
                value={username} onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl text-slate-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-400"
                placeholder="Enter username or email" 
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Password</label>
            <div className="relative group">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
              <input 
                type="password" 
                value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl text-slate-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-400"
                placeholder="••••••••" 
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="w-full py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold text-sm shadow-lg hover:shadow-xl hover:translate-y-[-1px] active:translate-y-[0px] transition-all flex items-center justify-center gap-2 mt-2"
            disabled={isLoading || serverStatus === 'offline'}
            title={serverStatus === 'offline' ? "Server unavailable." : "Sign In"}
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Sign In <ArrowRight className="w-4 h-4" /></>}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-6 pt-6 border-t border-slate-100 dark:border-[#2f2f2f]">
           <div className="flex justify-between items-center text-[10px] text-slate-400">
               <div>
                   TaskFlow v1.7
               </div>
               <button onClick={handleClearSession} className="hover:text-red-500 underline decoration-dashed">
                   Hard Reset
               </button>
           </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
