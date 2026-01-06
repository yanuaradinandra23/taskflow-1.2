
import React, { useState, useEffect } from 'react';
import { BookOpen, Save, Smile, Frown, Meh, Sun, Calendar, Clock, LayoutTemplate, PenLine, Check, Loader2 } from 'lucide-react';
import * as dataService from '../services/dataService';

const JournalView: React.FC = () => {
  const [entry, setEntry] = useState('');
  const [mood, setMood] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');

  useEffect(() => { loadJournal(); }, []);

  const loadJournal = async () => {
    try {
        const data = await dataService.getJournalEntry();
        if (data) {
        setEntry(data.content || '');
        setMood(data.mood || null);
        }
    } catch(e) { console.error(e); }
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveStatus('idle');
    
    try {
        await dataService.saveJournalEntry(entry, mood);
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setLastSaved(time);
        setSaveStatus('success');
        setTimeout(() => setSaveStatus('idle'), 3000);
    } catch(e) { 
        console.error(e);
        setSaveStatus('error');
    } finally { 
        setIsSaving(false); 
    }
  };

  // Auto-save debounce
  useEffect(() => {
      const timer = setTimeout(() => {
          if (entry) handleSave();
      }, 5000); // Increased debounce to 5s to reduce API spam
      return () => clearTimeout(timer);
  }, [entry, mood]);

  const insertTemplate = (template: string) => {
    const prompts = {
      morning: "☀️ **Morning Intention**\n\n- Today I want to focus on: \n- I am grateful for: \n- One thing I will do for myself: \n",
      evening: "🌙 **Evening Reflection**\n\n- Wins of the day: \n- What I learned: \n- How I can improve tomorrow: \n",
      clarity: "💡 **Clarity Session**\n\n- Current challenge: \n- Possible solutions: \n- First step: \n"
    };
    setEntry(prev => prev + (prev ? "\n\n" : "") + (prompts as any)[template]);
  };

  const moods = [
    { id: 'great', icon: <Sun className="w-5 h-5" />, label: 'Great', color: 'bg-yellow-100 text-yellow-600 border-yellow-200' },
    { id: 'good', icon: <Smile className="w-5 h-5" />, label: 'Good', color: 'bg-green-100 text-green-600 border-green-200' },
    { id: 'neutral', icon: <Meh className="w-5 h-5" />, label: 'Okay', color: 'bg-blue-100 text-blue-600 border-blue-200' },
    { id: 'bad', icon: <Frown className="w-5 h-5" />, label: 'Bad', color: 'bg-slate-100 text-slate-600 border-slate-200' },
  ];

  const todayDate = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div className="flex h-[calc(100vh-100px)] animate-fade-in gap-6 pb-6">
      
      {/* Sidebar (Templates & History Placeholder) */}
      <div className="hidden lg:flex w-64 flex-col gap-4">
         <div className="bg-white dark:bg-[#202020] rounded-2xl border border-slate-200 dark:border-[#2f2f2f] p-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <LayoutTemplate className="w-3 h-3" /> Quick Prompts
            </h3>
            <div className="space-y-2">
                <button onClick={() => insertTemplate('morning')} className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#252525] transition-colors">☀️ Morning Intention</button>
                <button onClick={() => insertTemplate('evening')} className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#252525] transition-colors">🌙 Evening Reflection</button>
                <button onClick={() => insertTemplate('clarity')} className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#252525] transition-colors">💡 Clarity Session</button>
            </div>
         </div>

         <div className="flex-1 bg-white dark:bg-[#202020] rounded-2xl border border-slate-200 dark:border-[#2f2f2f] p-4 flex flex-col">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Calendar className="w-3 h-3" /> Recent Entries
            </h3>
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2">
               {/* Mock History for Visual */}
               {[0,1,2].map(i => {
                 const d = new Date(); d.setDate(d.getDate() - i);
                 return (
                   <div key={i} className={`p-3 rounded-lg border transition-all cursor-pointer ${i===0 ? 'bg-teal-50 border-teal-100 dark:bg-teal-900/20 dark:border-teal-800' : 'bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-[#252525]'}`}>
                      <div className="flex justify-between items-center mb-1">
                        <span className={`text-xs font-bold ${i===0 ? 'text-teal-700 dark:text-teal-300' : 'text-slate-600'}`}>{d.toLocaleDateString(undefined, {month:'short', day:'numeric'})}</span>
                        {i === 0 && <span className="w-1.5 h-1.5 bg-teal-500 rounded-full"></span>}
                      </div>
                      <p className="text-[10px] text-slate-400 line-clamp-1">{i===0 ? "Writing now..." : "Previous entry content..."}</p>
                   </div>
                 )
               })}
            </div>
         </div>
      </div>

      {/* Main Editor */}
      <div className="flex-1 flex flex-col bg-white dark:bg-[#202020] rounded-3xl border border-slate-200 dark:border-[#2f2f2f] shadow-sm relative overflow-hidden">
         
         {/* Editor Toolbar */}
         <div className="px-8 py-5 border-b border-slate-100 dark:border-[#2f2f2f] flex justify-between items-center">
            <div>
               <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <PenLine className="w-6 h-6 text-teal-500" /> Today's Journal
               </h2>
               <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{todayDate}</p>
            </div>
            
            <div className="flex items-center gap-4">
               {/* Mood Selector */}
               <div className="flex bg-slate-100 dark:bg-[#1a1a1a] p-1 rounded-xl">
                  {moods.map(m => (
                    <button 
                        key={m.id} 
                        onClick={() => setMood(m.id)}
                        className={`p-2 rounded-lg transition-all ${mood === m.id ? 'bg-white shadow-sm scale-105 ' + m.color.replace('bg-', 'text-') : 'text-slate-400 hover:text-slate-600'}`}
                        title={m.label}
                    >
                        {m.icon}
                    </button>
                  ))}
               </div>
               
               <button 
                 onClick={handleSave}
                 disabled={isSaving}
                 className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all min-w-[100px] justify-center
                    ${saveStatus === 'success' ? 'bg-green-100 text-green-700' : 
                      saveStatus === 'error' ? 'bg-red-100 text-red-700' : 
                      'bg-slate-900 text-white hover:bg-slate-800'}`}
               >
                 {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 
                  saveStatus === 'success' ? <><Check className="w-4 h-4" /> Saved</> : 
                  saveStatus === 'error' ? 'Retry' :
                  <><Save className="w-4 h-4" /> Save</>}
               </button>
            </div>
         </div>

         {/* Text Area */}
         <textarea 
            value={entry}
            onChange={(e) => setEntry(e.target.value)}
            placeholder="Write your thoughts, ideas, and reflections here..."
            className="flex-1 w-full p-8 bg-transparent border-none resize-none focus:outline-none text-lg text-slate-700 dark:text-slate-200 leading-8 font-serif placeholder:text-slate-300 dark:placeholder:text-slate-600"
            spellCheck={false}
         />
         
         <div className="absolute bottom-4 right-6 flex items-center gap-3">
            {lastSaved && <span className="text-[10px] text-slate-400">Autosaved at {lastSaved}</span>}
            <div className="text-xs text-slate-300 pointer-events-none">
                {entry.length} chars
            </div>
         </div>
      </div>
    </div>
  );
};

export default JournalView;
