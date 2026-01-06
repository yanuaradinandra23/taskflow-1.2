
import React from 'react';
import { PiggyBank } from 'lucide-react';

/**
 * DEPRECATED: This component has been replaced by TabunganView.tsx
 * The FinanceItem type and associated services have been removed from the codebase.
 */
const FinanceTracker: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center h-[60vh] animate-fade-in p-8">
       <div className="p-6 bg-slate-100 dark:bg-slate-800 rounded-full mb-6">
          <PiggyBank className="w-12 h-12 text-slate-400" />
       </div>
       <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Finance Module Replaced</h2>
       <p className="text-slate-500 dark:text-slate-400 text-center max-w-md leading-relaxed">
         The legacy Finance Tracker has been replaced by the new <strong>Tabungan (Savings)</strong> module.
         <br/><br/>
         Please use the Tabungan menu to manage your savings and transactions securely.
       </p>
    </div>
  );
};

export default FinanceTracker;
