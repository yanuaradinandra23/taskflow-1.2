
import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, ChevronDown, User, Loader2, RefreshCw, Check } from 'lucide-react';
import { ChatMessage, ChatUser } from '../types';
import * as dataService from '../services/dataService';

interface ChatWidgetProps {
  currentUser: { id?: string; name: string; email: string };
}

const ChatWidget: React.FC<ChatWidgetProps> = ({ currentUser }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeChatUser, setActiveChatUser] = useState<ChatUser | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollingInterval = useRef<number | null>(null);

  // Load User List on Open
  useEffect(() => {
    if (isOpen) {
      loadUsers();
    }
  }, [isOpen]);

  // Load Messages & Poll when Active Chat User changes
  useEffect(() => {
    if (activeChatUser) {
      loadMessages(); // Initial load
      // Poll every 2 seconds for real-time feel
      pollingInterval.current = window.setInterval(loadMessages, 2000);
    } else {
      setMessages([]);
      if (pollingInterval.current) clearInterval(pollingInterval.current);
    }
    return () => {
        if (pollingInterval.current) clearInterval(pollingInterval.current);
    };
  }, [activeChatUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, activeChatUser, isOpen]);

  const loadUsers = async () => {
    setIsLoadingUsers(true);
    try {
      const allUsers = await dataService.getAllUsers();
      // Filter out self
      const chatUsers: ChatUser[] = allUsers
        .filter(u => u.id !== currentUser.id)
        .map(u => ({
            id: u.id || 'unknown',
            name: u.name,
            status: 'online', 
            avatarColor: 'bg-indigo-500'
        }));
      setUsers(chatUsers);
    } catch (e) {
      console.error("Failed to load chat users", e);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const loadMessages = async () => {
    if (!activeChatUser) return;
    try {
      const data = await dataService.getChatHistory(activeChatUser.id);
      // Update state only if messages have changed to avoid flickering
      setMessages(prev => {
          if (JSON.stringify(prev) !== JSON.stringify(data)) return data;
          return prev; 
      });
    } catch (e) {
      console.error("Failed to load history", e);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || !activeChatUser) return;

    const tempId = crypto.randomUUID();
    const newMessage: ChatMessage = {
      id: tempId,
      senderId: currentUser.id || '',
      receiverId: activeChatUser.id,
      text: inputText,
      timestamp: Date.now(),
      isRead: false
    };

    // Optimistic Update
    setMessages(prev => [...prev, newMessage]);
    setInputText('');
    
    setTimeout(scrollToBottom, 100);

    try {
        await dataService.sendChatMessage(newMessage);
        // Refresh immediately to confirm server save
        loadMessages();
    } catch (e) {
        console.error("Failed to send", e);
    }
  };

  const getInitials = (name: string) => name.charAt(0).toUpperCase();

  const formatTime = (timestamp: number) => {
      return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 p-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-lg hover:shadow-xl transition-all animate-slide-up flex items-center justify-center"
      >
        <MessageCircle className="w-7 h-7" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-80 md:w-96 bg-slate-100 dark:bg-[#1a1a1a] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#333] flex flex-col overflow-hidden animate-slide-up h-[600px] font-sans">
      
      {/* Header */}
      <div className="p-3 bg-indigo-600 text-white flex justify-between items-center shrink-0 shadow-sm z-10">
        {activeChatUser ? (
            <div className="flex items-center gap-3">
                <button onClick={() => setActiveChatUser(null)} className="hover:bg-indigo-700 p-1 rounded transition-colors"><ChevronDown className="w-5 h-5 rotate-90" /></button>
                <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold bg-white text-indigo-600 border border-indigo-400`}>
                        {getInitials(activeChatUser.name)}
                    </div>
                    <div>
                        <h3 className="font-bold text-sm leading-tight">{activeChatUser.name}</h3>
                        <p className="text-[10px] opacity-90 flex items-center gap-1"><span className="w-1.5 h-1.5 bg-green-400 rounded-full"></span> Real-time</p>
                    </div>
                </div>
            </div>
        ) : (
            <div className="flex items-center gap-3 px-2">
                <h3 className="font-bold text-lg">Team Chat</h3>
            </div>
        )}
        <div className="flex gap-1">
            <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-indigo-700 rounded-full transition-colors"><X className="w-5 h-5" /></button>
        </div>
      </div>

      {/* Body */}
      <div className={`flex-1 overflow-y-auto custom-scrollbar ${activeChatUser ? 'bg-[#f0f2f5] dark:bg-[#0b141a]' : 'bg-white dark:bg-[#1a1a1a]'} relative`}>
        
        {!activeChatUser ? (
            // User List
            <div className="divide-y divide-slate-100 dark:divide-[#2f2f2f]">
                {isLoadingUsers && <div className="p-8 text-center text-slate-400 text-xs flex flex-col items-center"><Loader2 className="animate-spin mb-2 w-5 h-5"/> Loading team...</div>}
                {!isLoadingUsers && users.map(u => (
                    <div 
                      key={u.id} 
                      onClick={() => setActiveChatUser(u)}
                      className="p-4 flex items-center gap-4 hover:bg-slate-50 dark:hover:bg-[#252525] cursor-pointer transition-colors"
                    >
                        <div className={`relative w-12 h-12 rounded-full flex items-center justify-center text-white text-lg font-bold bg-indigo-400 dark:bg-slate-600`}>
                            {getInitials(u.name)}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-baseline mb-1">
                                <h4 className="font-bold text-slate-800 dark:text-white text-base truncate">{u.name}</h4>
                            </div>
                            <p className="text-sm text-slate-500 dark:text-slate-400 truncate">Click to start chatting</p>
                        </div>
                    </div>
                ))}
            </div>
        ) : (
            // Chat Messages
            <div className="p-4 space-y-2 relative z-10 flex flex-col">
                {messages.length === 0 && (
                    <div className="text-center my-8">
                        <span className="bg-white dark:bg-[#1f2c33] text-slate-500 dark:text-slate-300 text-xs px-3 py-1.5 rounded-lg shadow-sm">
                            Start of conversation
                        </span>
                    </div>
                )}
                {messages.map((msg, idx) => {
                    const isMe = msg.senderId === currentUser.id;
                    const showTail = idx === messages.length - 1 || messages[idx + 1]?.senderId !== msg.senderId;
                    
                    return (
                        <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} mb-1`}>
                            <div 
                                className={`
                                    relative max-w-[80%] px-3 py-2 rounded-lg text-sm shadow-sm
                                    ${isMe 
                                        ? 'bg-indigo-500 text-white rounded-tr-none' 
                                        : 'bg-white dark:bg-[#202c33] text-slate-800 dark:text-white rounded-tl-none'
                                    }
                                `}
                            >
                                <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                                <div className={`flex justify-end items-center gap-1 mt-1 text-[10px] ${isMe ? 'text-indigo-100' : 'text-slate-400'}`}>
                                    <span>{formatTime(msg.timestamp)}</span>
                                    {isMe && <Check className="w-3 h-3" />}
                                </div>
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>
        )}
      </div>

      {/* Input Area */}
      {activeChatUser && (
        <form onSubmit={handleSend} className="p-2 bg-slate-100 dark:bg-[#202c33] flex gap-2 shrink-0 items-end">
            <div className="flex-1 bg-white dark:bg-[#2a3942] rounded-2xl px-4 py-2 flex items-center shadow-sm border border-transparent focus-within:border-indigo-500/50 transition-colors">
                <input 
                  type="text" 
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-transparent border-none text-sm focus:outline-none text-slate-800 dark:text-white max-h-24 py-1"
                  autoFocus
                />
            </div>
            <button 
              type="submit" 
              disabled={!inputText.trim()} 
              className={`
                p-3 rounded-full shadow-md transition-all flex items-center justify-center
                ${!inputText.trim() 
                    ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-default' 
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }
              `}
            >
                <Send className="w-5 h-5 ml-0.5" />
            </button>
        </form>
      )}
    </div>
  );
};

export default ChatWidget;
