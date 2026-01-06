
export type PriorityLevel = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in-progress' | 'done';

export type UserRole = 'admin' | 'user'; 

export interface AppConfig {
  disabledModules: string[]; 
}

export interface UserProfile {
  id?: string; 
  name: string;
  email: string;
  bio: string;
  avatar?: string; 
  role: string; 
  accessLevel: UserRole; 
  telegramChatId?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  receiverId: string; 
  text: string;
  timestamp: number;
  isRead: boolean;
}

export interface ChatUser {
  id: string;
  name: string;
  status: 'online' | 'offline' | 'busy';
  avatarColor: string;
}

export interface Todo {
  id: string;
  text: string;
  completed: boolean; 
  status: TaskStatus;
  createdAt: number;
  priority: PriorityLevel; 
  startDate?: string; 
  dueDate?: string;
  tags: string[]; 
  description?: string; 
  isAiGenerated?: boolean;
}

export interface Milestone {
  id: string;
  text: string;
  isCompleted: boolean;
}

export interface Goal {
  id: string;
  title: string;
  category: 'Personal' | 'Career' | 'Financial' | 'Health';
  progress: number; 
  targetDate?: string;
  milestones?: Milestone[]; 
  description?: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  status: 'to-read' | 'reading' | 'finished';
  rating: number; 
  coverColor: string;
  totalPages?: number; 
  currentPage?: number; 
  genre?: string; 
}

export interface Habit {
  id: string;
  name: string;
  streak: number;
  completedToday: boolean;
  history?: boolean[];
}

// Savings Type (Targeted Goals)
export interface SavingsTransaction {
    id: string;
    amount: number;
    date: string;
    type: 'deposit' | 'withdraw';
    note: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  emoji: string;
  color: string;
  history: SavingsTransaction[];
}

// Finance Type (Daily Cashflow)
export interface FinanceTransaction {
  id: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  description: string;
  date: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: 'planning' | 'active' | 'completed' | 'paused';
  dueDate: string;
  progress: number;
  teamMembers?: string[]; 
  tags?: string[];
}

export interface MeetingNote {
  id: string;
  title: string;
  date: string;
  attendees: string[];
  content: string;
  type: 'Daily' | 'Weekly' | '1:1' | 'Adhoc';
}

export interface WikiDoc {
  id: string;
  title: string;
  content: string;
  lastUpdated: string;
  author: string;
  category: string;
}

export interface TravelTrip {
  id: string;
  destination: string;
  dates: string;
  status: 'upcoming' | 'completed' | 'wishlist';
  budget: number;
  itinerary: { day: number; activity: string }[];
}

export interface ArchivedItem {
  id: string;
  originalId: string;
  type: 'task' | 'project' | 'doc';
  title: string;
  archivedAt: string;
}

export type ViewMode = 'list' | 'board' | 'matrix';
export type SortOption = 'newest' | 'oldest' | 'priority' | 'alphabetical';

export type PageType = 
  | 'dashboard' 
  | 'tasks' 
  | 'calendar'
  | 'savings' 
  | 'finance'
  | 'goals' 
  | 'journal' 
  | 'habits' 
  | 'settings'
  | 'reading'
  | 'projects'
  | 'meeting-notes'
  | 'team-wiki'
  | 'travel'
  | 'archive'
  | 'profile';

export interface AppTheme {
  background: 'clean' | 'focus' | 'warm' | 'mesh' | 'nature' | 'ocean' | 'sunset' | 'cyber';
  sidebarStyle: 'solid' | 'glass' | 'minimal';
  accentColor: 'blue' | 'indigo' | 'rose' | 'orange' | 'emerald' | 'violet';
  radius: 'none' | 'sm' | 'md' | 'lg' | 'full';
}

export interface Stats {
  total: number;
  active: number;
  completed: number;
  percent: number;
}

export interface ToastNotification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}