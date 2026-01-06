
import React, { useState, useEffect } from 'react';
import { Trash2, Plus, BookOpen, Loader2 } from 'lucide-react';
import { Book as BookType } from '../types';
import * as dataService from '../services/dataService';

const ReadingList: React.FC = () => {
  const [books, setBooks] = useState<BookType[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newPages, setNewPages] = useState('');
  const [newCategory, setNewCategory] = useState('Non-Fiction');

  useEffect(() => { loadBooks(); }, []);

  const loadBooks = async () => {
    try {
        const data = await dataService.getBooks();
        setBooks(Array.isArray(data) ? data : []);
    } catch(e) { setBooks([]); }
    finally { setLoading(false); }
  };

  const addBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle) return;
    
    const colors = ['bg-amber-200', 'bg-blue-200', 'bg-emerald-200', 'bg-rose-200', 'bg-violet-200', 'bg-indigo-200', 'bg-cyan-200'];
    const tempId = crypto.randomUUID();
    
    const newBook: BookType = {
      id: tempId,
      title: newTitle, 
      author: newAuthor, 
      status: 'to-read', 
      rating: 0,
      coverColor: colors[Math.floor(Math.random() * colors.length)],
      totalPages: parseInt(newPages) || 300,
      currentPage: 0,
      genre: newCategory
    };
    
    setBooks(prev => [...prev, newBook]);
    setIsAdding(false); 
    setNewTitle(''); setNewAuthor(''); setNewPages('');

    try {
        const saved = await dataService.addBook(newBook);
        if (saved && saved.id) {
            setBooks(prev => prev.map(b => b.id === tempId ? saved : b));
        }
    } catch(e) { 
        console.error("Save book failed, keeping local copy.", e);
    }
  };

  const updateProgress = async (book: BookType, page: number) => {
    const newPage = Math.max(0, Math.min(page, book.totalPages || 100));
    let newStatus: BookType['status'] = book.status;
    
    if (newPage === 0) newStatus = 'to-read';
    else if (newPage >= (book.totalPages || 0)) newStatus = 'finished';
    else newStatus = 'reading';

    const updated = { ...book, currentPage: newPage, status: newStatus };
    setBooks(prev => prev.map(b => b.id === book.id ? updated : b));
    await dataService.updateBook(updated);
  };

  const deleteBook = async (id: string) => {
     if(!confirm("Remove this book?")) return;
     setBooks(prev => prev.filter(b => b.id !== id));
     try {
         await dataService.deleteBook(id);
     } catch(e) { console.error(e); }
  };

  return (
    <div className="animate-fade-in max-w-6xl mx-auto pb-20">
       <div className="flex items-center justify-between mb-8">
          <div>
             <div className="flex items-center gap-2 text-slate-400 mb-1">
                <BookOpen className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Knowledge Base</span>
             </div>
             <h2 className="text-3xl font-bold text-slate-800 dark:text-white">Reading List</h2>
          </div>
          <button 
            onClick={() => setIsAdding(true)} 
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold shadow-lg hover:shadow-xl transition-all"
          >
             <Plus className="w-4 h-4" /> Add Book
          </button>
       </div>

       {loading && <div className="text-center py-10"><Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-400"/></div>}

       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {books.map(book => {
             const progress = Math.round(((book.currentPage || 0) / (book.totalPages || 1)) * 100);
             const current = book.currentPage || 0;

             return (
               <div key={book.id} className="bg-white dark:bg-[#202020] rounded-2xl border border-slate-200 dark:border-[#2f2f2f] shadow-sm overflow-hidden group hover:shadow-lg transition-all flex flex-col h-full relative">
                  <div className={`h-4 ${book.coverColor} w-full opacity-80`}></div>
                  <div className="p-5 flex-1 flex flex-col">
                     <div className="flex justify-between items-start mb-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 border border-slate-200 dark:border-[#333] px-2 py-0.5 rounded-md bg-slate-50 dark:bg-[#252525]">
                            {book.genre || 'Book'}
                        </span>
                        {book.status === 'reading' && <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 px-2 py-0.5 rounded-full">Active</span>}
                        {book.status === 'finished' && <span className="text-[10px] font-bold text-green-500 bg-green-50 dark:bg-green-900/20 px-2 py-0.5 rounded-full">Finished</span>}
                     </div>
                     <h3 className="text-lg font-bold text-slate-800 dark:text-white leading-tight mb-1 line-clamp-2" title={book.title}>{book.title}</h3>
                     <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 truncate">by {book.author}</p>
                     <div className="mt-auto space-y-3">
                        <div className="flex justify-between items-end text-xs font-medium text-slate-500">
                           <span>{current} / {book.totalPages} pgs</span>
                           <span className="font-bold text-indigo-600">{progress}%</span>
                        </div>
                        <div className="h-3 bg-slate-100 dark:bg-[#2a2a2a] rounded-full overflow-hidden relative group/bar cursor-pointer">
                           <div className={`h-full transition-all duration-500 ${progress === 100 ? 'bg-green-500' : 'bg-indigo-500'}`} style={{width: `${progress}%`}}></div>
                           <input 
                              type="range" min="0" max={book.totalPages} value={book.currentPage || 0}
                              onChange={(e) => updateProgress(book, parseInt(e.target.value))}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                           />
                        </div>
                     </div>
                  </div>
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => deleteBook(book.id)} className="p-1.5 bg-white/80 dark:bg-black/50 text-slate-400 hover:text-red-500 rounded-lg shadow-sm backdrop-blur-sm">
                          <Trash2 className="w-4 h-4" />
                      </button>
                  </div>
               </div>
             )
          })}
       </div>

       {isAdding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setIsAdding(false)}>
            <div className="bg-white dark:bg-[#1a1a1a] w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 dark:border-[#333] p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-6">Add Book</h3>
                <form onSubmit={addBook} className="space-y-4">
                    <input value={newTitle} onChange={e=>setNewTitle(e.target.value)} className="w-full p-3 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl outline-none" placeholder="Title" autoFocus required />
                    <input value={newAuthor} onChange={e=>setNewAuthor(e.target.value)} className="w-full p-3 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl outline-none" placeholder="Author" />
                    <div className="grid grid-cols-2 gap-4">
                        <input value={newPages} onChange={e=>setNewPages(e.target.value)} type="number" className="w-full p-3 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl outline-none" placeholder="Pages" />
                        <select value={newCategory} onChange={e=>setNewCategory(e.target.value)} className="w-full p-3 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl outline-none text-sm">
                            <option>Non-Fiction</option><option>Fiction</option><option>Tech</option>
                        </select>
                    </div>
                    <button type="submit" className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg mt-2">Save</button>
                </form>
            </div>
        </div>
       )}
    </div>
  );
};

export default ReadingList;
