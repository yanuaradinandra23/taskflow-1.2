import { api } from "./api";
import { Goal, Book, SavingsGoal, Project, MeetingNote, WikiDoc, TravelTrip, ArchivedItem, AppConfig, UserProfile, FinanceTransaction, Habit, Todo, ChatMessage } from "../types";

// Auth & Health
export const login = (credentials: any) => api.post<UserProfile>('/auth/login', credentials);

export const checkBackendHealth = async (): Promise<boolean> => {
    try {
        await api.get<{status: string}>('/health');
        return true;
    } catch (e) {
        return false;
    }
};

// HELPER: Safe Get
// Returns empty array if 404 or error, allowing UI to show empty state
const safeGet = async <T>(endpoint: string, defaultValue: T): Promise<T> => {
    try {
        return await api.get<T>(endpoint);
    } catch (e) {
        console.warn(`Failed to fetch ${endpoint}, returning default.`, e);
        return defaultValue;
    }
};

// SMART SCANNER
export interface ScanResult {
    success: boolean;
    receipt: {
        merchant_name: string;
        date: string;
        total_price: number;
        category: string;
        items: { name: string; qty: number; price: number }[];
    };
    matchedTasks: string[];
    expenseSaved: boolean;
}

export const scanReceipt = async (base64Image: string): Promise<ScanResult> => {
    return api.post<ScanResult>('/scanner/analyze', { image: base64Image });
};

// Admin User Management
export const getAllUsers = async (): Promise<UserProfile[]> => safeGet<UserProfile[]>('/users', []);
export const createUser = (user: any) => api.post<UserProfile>('/users', user);
export const deleteUser = (id: string) => api.delete(`/users/${id}`);
export const updateUser = (id: string, updates: Partial<UserProfile>) => api.put<{message: string}>(`/users/${id}`, updates);
export const adminResetPassword = (id: string, password: string) => api.put<{message: string}>(`/users/${id}/password`, { password });

// Profile
export const uploadAvatar = (base64Image: string) => api.put<{avatar: string}>('/users/me/avatar', { avatar: base64Image });
export const updateProfile = (profile: Partial<UserProfile>) => api.put<UserProfile>('/users/me', profile);

// App Configuration
export const getAppConfig = async (): Promise<AppConfig> => safeGet<AppConfig>('/config', { disabledModules: [] });
export const saveAppConfig = (config: AppConfig) => api.post<AppConfig>('/config', config);

// --- MODULES (Using safeGet) ---

// Todos
export const getTodos = () => safeGet<Todo[]>('/todos', []);
export const saveTodo = (todo: Todo) => api.post<Todo>('/todos', todo);
export const updateTodo = (todo: Todo) => api.put<Todo>(`/todos/${todo.id}`, todo);
export const deleteTodo = (id: string) => api.delete(`/todos/${id}`);

// Goals
export const getGoals = () => safeGet<Goal[]>('/goals', []);
export const addGoal = (goal: Goal) => api.post<Goal>('/goals', goal);
export const updateGoal = (goal: Goal) => api.put<Goal>(`/goals/${goal.id}`, goal);
export const deleteGoal = (id: string) => api.delete(`/goals/${id}`);

// Books
export const getBooks = () => safeGet<Book[]>('/books', []);
export const addBook = (book: Book) => api.post<Book>('/books', book);
export const updateBook = (book: Book) => api.put<Book>(`/books/${book.id}`, book);
export const deleteBook = (id: string) => api.delete(`/books/${id}`);

// Savings
export const getSavings = () => safeGet<SavingsGoal[]>('/savings', []);
export const addSavings = (goal: SavingsGoal) => api.post<SavingsGoal>('/savings', goal);
export const updateSavings = (goal: SavingsGoal) => api.put<SavingsGoal>(`/savings/${goal.id}`, goal);
export const deleteSavings = (id: string) => api.delete(`/savings/${id}`);

// Finance
export const getFinanceTransactions = () => safeGet<FinanceTransaction[]>('/finance', []);
export const addFinanceTransaction = (trx: FinanceTransaction) => api.post<FinanceTransaction>('/finance', trx);
export const deleteFinanceTransaction = (id: string) => api.delete(`/finance/${id}`);

// Projects
export const getProjects = () => safeGet<Project[]>('/projects', []);
export const addProject = (project: Project) => api.post<Project>('/projects', project);
export const updateProject = (project: Project) => api.put<Project>(`/projects/${project.id}`, project);
export const deleteProject = (id: string) => api.delete(`/projects/${id}`);

// Habits
export const getHabits = () => safeGet<Habit[]>('/habits', []);
export const addHabit = (habit: Habit) => api.post<Habit>('/habits', habit);
export const updateHabit = (habit: Habit) => api.put<Habit>(`/habits/${habit.id}`, habit);
export const deleteHabit = (id: string) => api.delete(`/habits/${id}`);

// Workspace
export const getMeetingNotes = () => safeGet<MeetingNote[]>('/meetings', []);
export const addMeetingNote = (note: MeetingNote) => api.post<MeetingNote>('/meetings', note);
export const updateMeetingNote = (note: MeetingNote) => api.put<MeetingNote>(`/meetings/${note.id}`, note);
export const deleteMeetingNote = (id: string) => api.delete(`/meetings/${id}`);

export const getWikiDocs = () => safeGet<WikiDoc[]>('/wiki', []);
export const addWikiDoc = (doc: WikiDoc) => api.post<WikiDoc>('/wiki', doc);
export const updateWikiDoc = (doc: WikiDoc) => api.put<WikiDoc>(`/wiki/${doc.id}`, doc);
export const deleteWikiDoc = (id: string) => api.delete(`/wiki/${id}`);

export const getTravelTrips = () => safeGet<TravelTrip[]>('/travel', []);
export const addTravelTrip = (trip: TravelTrip) => api.post<TravelTrip>('/travel', trip);
export const deleteTravelTrip = (id: string) => api.delete(`/travel/${id}`);

export const getArchivedItems = () => safeGet<ArchivedItem[]>('/archive', []);
export const addToArchive = (item: ArchivedItem) => api.post<ArchivedItem>('/archive', item);
export const restoreFromArchive = (id: string) => api.delete(`/archive/${id}`); 

// Pages/Journal
export const getPageContent = (pageId: string) => safeGet<{content: string}>(`/pages/${pageId}`, { content: '' });
export const savePageContent = (pageId: string, content: string) => api.post(`/pages/${pageId}`, { content });

export const getJournalEntry = () => safeGet<{content: string, mood: string}>('/journal/today', { content: '', mood: '' });
export const saveJournalEntry = (content: string, mood: string | null) => api.post('/journal/today', { content, mood });

// Chat
export const getChatHistory = (partnerId: string) => safeGet<ChatMessage[]>(`/chat/${partnerId}`, []);
export const sendChatMessage = (message: ChatMessage) => api.post<void>('/chat', message);

// Notifications
export const sendTelegramNotification = (chatId: string, message: string) => api.post('/notify/telegram', { chatId, message });