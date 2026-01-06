
import express from 'express';
import cors from 'cors';
import pg from 'pg';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const { Pool } = pg;
const app = express();
const port = process.env.PORT || 5000;

// Initialize Gemini AI Safely
// This prevents server crash if API_KEY is missing in env
const ai = process.env.API_KEY ? new GoogleGenAI({ apiKey: process.env.API_KEY }) : null;

// ==========================================
// 1. CONFIGURATION & MIDDLEWARE
// ==========================================

app.use(cors({
    origin: '*', 
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id']
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

app.use((req, res, next) => {
    if (!req.url.includes('/health')) {
        console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    }
    next();
});

// ==========================================
// 2. DATABASE CONNECTION
// ==========================================

const isProduction = process.env.NODE_ENV === 'production';
const connectionString = process.env.DATABASE_URL;

let pool = null;
let isDbReady = false;

if (!connectionString) {
    console.log('\n⚠️  DATABASE_URL not found in .env');
    console.log('   Skipping PostgreSQL connection. Server running in OFFLINE MODE.');
    console.log('   To enable DB, create .env with: DATABASE_URL=postgresql://user:pass@localhost:5432/db\n');
} else {
    pool = new Pool({
      connectionString: connectionString,
      ssl: isProduction ? { rejectUnauthorized: false } : false,
    });
}

const TABLES = {
    goals: 'goals_v28',
    habits: 'habits_v28',
    books: 'books_v28',
    todos: 'todos_v28',
    projects: 'projects_v28',
    finance: 'finance_v28',
    savings: 'savings_v28',
    journal: 'journal_v28',
    users: 'users_v28',
    meetings: 'meetings_v28',
    wiki: 'wiki_v28',
    travel: 'travel_v28',
    archive: 'archive_v28',
    chat: 'chat_messages_v28',
    config: 'app_config_v28',
    pages: 'pages_v28'
};

const initDB = async () => {
    if (!pool) return; // Skip if no DB config

    let client;
    try {
        client = await pool.connect();
        console.log('📦 Connected to PostgreSQL. Initializing Tables...');
        
        const genericTables = [
            TABLES.goals, TABLES.habits, TABLES.books, TABLES.todos, 
            TABLES.projects, TABLES.finance, TABLES.savings, 
            TABLES.meetings, TABLES.wiki, TABLES.travel, TABLES.archive
        ];

        for (const table of genericTables) {
            await client.query(`CREATE TABLE IF NOT EXISTS ${table} (id VARCHAR(255) PRIMARY KEY, user_id VARCHAR(255), data JSONB, created_at BIGINT DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000)`);
            // OPTIMIZATION: Index user_id for faster lookups
            await client.query(`CREATE INDEX IF NOT EXISTS idx_${table}_user_id ON ${table} (user_id)`);
        }
        await client.query(`CREATE TABLE IF NOT EXISTS ${TABLES.journal} (id VARCHAR(255) PRIMARY KEY, user_id VARCHAR(255), date VARCHAR(255), content TEXT, mood VARCHAR(50), created_at BIGINT)`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_journal_user_id ON ${TABLES.journal} (user_id)`);

        await client.query(`CREATE TABLE IF NOT EXISTS ${TABLES.users} (id VARCHAR(255) PRIMARY KEY, name TEXT, email TEXT, password TEXT, role TEXT, "accessLevel" TEXT DEFAULT 'user', avatar TEXT, bio TEXT, telegram_chat_id TEXT, created_at BIGINT)`);
        
        await client.query(`CREATE TABLE IF NOT EXISTS ${TABLES.chat} (id VARCHAR(255) PRIMARY KEY, sender_id VARCHAR(255), receiver_id VARCHAR(255), text TEXT, timestamp BIGINT, is_read BOOLEAN)`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_chat_participants ON ${TABLES.chat} (sender_id, receiver_id)`);

        await client.query(`CREATE TABLE IF NOT EXISTS ${TABLES.config} (user_id VARCHAR(255) PRIMARY KEY, data JSONB)`);
        await client.query(`CREATE TABLE IF NOT EXISTS ${TABLES.pages} (id VARCHAR(255) PRIMARY KEY, user_id VARCHAR(255), content TEXT, updated_at BIGINT)`);
        
        // 3. SEED DEFAULT USERS (Admin & Regular User)
        const userCheck = await client.query(`SELECT count(*) FROM ${TABLES.users}`);
        if (parseInt(userCheck.rows[0].count) === 0) {
            console.log('🛡️  Seeding Database with Default Accounts...');
            
            // Create Admin User
            const adminId = crypto.randomUUID();
            await client.query(
                `INSERT INTO ${TABLES.users} (id, name, email, password, role, "accessLevel", bio, created_at) 
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                [adminId, 'admin', 'admin@taskflow.app', 'admin123', 'Owner', 'admin', 'System Administrator', Date.now()]
            );

            // Create Regular User
            const userId = crypto.randomUUID();
            await client.query(
                `INSERT INTO ${TABLES.users} (id, name, email, password, role, "accessLevel", bio, created_at) 
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                [userId, 'user', 'user@taskflow.app', 'user123', 'Member', 'user', 'Regular Team Member', Date.now()]
            );

            console.log('✅ Default Admin Created: admin@taskflow.app / admin123');
            console.log('✅ Default User Created: user@taskflow.app / user123');
        }

        console.log('✅ Database Ready');
        isDbReady = true;
    } catch (e) {
        console.error('❌ DB Init Error:', e.message);
        console.log('   Server continuing in Offline Mode (API will return 503 for data routes).');
    } finally {
        if (client) client.release();
    }
};

initDB();

// ==========================================
// 3. AUTH MIDDLEWARE & DB CHECK
// ==========================================

// Global DB Check Middleware
// If DB is not ready, we return 503 so the frontend falls back to local storage immediately
app.use('/api', (req, res, next) => {
    // Exempt health check and auth to allow UI to load
    if (req.path === '/health' || req.path === '/auth/login') return next();
    
    if (!isDbReady) {
        return res.status(503).json({ error: "Database offline. Using local mode." });
    }
    next();
});

const requireAuth = (req, res, next) => {
    const userId = req.headers['x-user-id'];
    if (!userId || userId === 'null' || userId === 'undefined') {
        if (req.method === 'OPTIONS') return next();
        return res.status(403).json({ error: "Access Denied: Please log in." });
    }
    req.currentUser = userId;
    next();
};

// ==========================================
// 4. PUBLIC ROUTES
// ==========================================

app.get('/', (req, res) => res.json({ message: "TaskFlow API is running", version: "v28" }));
app.get('/api/health', (req, res) => res.json({ status: isDbReady ? 'ok' : 'offline', version: 'v28' }));

app.post('/api/auth/login', async (req, res) => {
    // If DB is offline, allow a demo login for "Offline Mode" testing
    if (!isDbReady) {
        return res.status(200).json({
            id: 'offline-user', name: 'Offline User', email: 'offline@taskflow.app', 
            role: 'Guest', accessLevel: 'user', bio: 'Database disconnected', telegramChatId: ''
        });
    }

    const { username, password } = req.body;
    try {
        // Support login by email OR username
        const result = await pool.query(`SELECT * FROM ${TABLES.users} WHERE email = $1 OR name = $1`, [username]);
        if (result.rows.length === 0) return res.status(401).json({ error: "User not found" });
        const user = result.rows[0];
        if (user.password !== password) return res.status(401).json({ error: "Incorrect password" });
        
        res.json({ 
            id: user.id, name: user.name, email: user.email, 
            role: user.role, accessLevel: user.accessLevel || 'user', // Ensure accessLevel maps correctly
            avatar: user.avatar, bio: user.bio, telegramChatId: user.telegram_chat_id
        });
    } catch (e) { res.status(500).json({error: e.message}); }
});

// ==========================================
// 5. GENERIC CRUD RESOURCE ROUTES
// ==========================================

const registerCrudRoutes = (basePath, tableName) => {
    // GET ALL
    app.get(basePath, requireAuth, async (req, res) => {
        try {
            const result = await pool.query(`SELECT id, data, created_at FROM ${tableName} WHERE user_id = $1 ORDER BY created_at DESC`, [req.currentUser]);
            const rows = result.rows.map(row => ({ id: row.id, ...row.data, created_at: parseInt(row.created_at) }));
            res.json(rows);
        } catch (e) { res.status(500).json({ error: e.message }); }
    });

    // CREATE
    app.post(basePath, requireAuth, async (req, res) => {
        const { id, ...payload } = req.body;
        const newId = id || crypto.randomUUID();
        try {
            const result = await pool.query(`
                INSERT INTO ${tableName} (id, user_id, data) VALUES ($1, $2, $3)
                ON CONFLICT (id) DO UPDATE SET data = $3
                RETURNING created_at
            `, [newId, req.currentUser, JSON.stringify(payload)]);
            
            const row = result.rows[0];
            res.json({ id: newId, ...payload, created_at: parseInt(row.created_at) });
        } catch (e) { res.status(500).json({ error: e.message }); }
    });

    // UPDATE
    app.put(`${basePath}/:id`, requireAuth, async (req, res) => {
        const { id, ...payload } = req.body; 
        try {
            await pool.query(`UPDATE ${tableName} SET data = $1 WHERE id = $2 AND user_id = $3`, [JSON.stringify(payload), req.params.id, req.currentUser]);
            res.json({ id: req.params.id, ...payload });
        } catch (e) { res.status(500).json({ error: e.message }); }
    });

    // DELETE
    app.delete(`${basePath}/:id`, requireAuth, async (req, res) => {
        try {
            await pool.query(`DELETE FROM ${tableName} WHERE id = $1 AND user_id = $2`, [req.params.id, req.currentUser]);
            res.json({ success: true, id: req.params.id });
        } catch (e) { res.status(500).json({ error: e.message }); }
    });
};

registerCrudRoutes('/api/goals', TABLES.goals);
registerCrudRoutes('/api/habits', TABLES.habits);
registerCrudRoutes('/api/books', TABLES.books);
registerCrudRoutes('/api/todos', TABLES.todos);
registerCrudRoutes('/api/projects', TABLES.projects);
registerCrudRoutes('/api/meetings', TABLES.meetings);
registerCrudRoutes('/api/wiki', TABLES.wiki);
registerCrudRoutes('/api/travel', TABLES.travel);
registerCrudRoutes('/api/archive', TABLES.archive);
registerCrudRoutes('/api/finance', TABLES.finance);
registerCrudRoutes('/api/savings', TABLES.savings);

// ==========================================
// 6. CUSTOM ROUTES & AI SCANNER
// ==========================================

// Chat Routes
app.get('/api/chat/:partnerId', requireAuth, async (req, res) => {
    try {
        const { partnerId } = req.params;
        const result = await pool.query(
            `SELECT * FROM ${TABLES.chat} 
             WHERE (sender_id = $1 AND receiver_id = $2) 
             OR (sender_id = $2 AND receiver_id = $1) 
             ORDER BY timestamp ASC`,
            [req.currentUser, partnerId]
        );
        const messages = result.rows.map(r => ({
            id: r.id,
            senderId: r.sender_id,
            receiverId: r.receiver_id,
            text: r.text,
            timestamp: parseInt(r.timestamp),
            isRead: r.is_read
        }));
        res.json(messages);
    } catch(e) { res.status(500).json({error: e.message}); }
});

app.post('/api/chat', requireAuth, async (req, res) => {
    const { id, receiverId, text, timestamp } = req.body;
    try {
        await pool.query(
            `INSERT INTO ${TABLES.chat} (id, sender_id, receiver_id, text, timestamp, is_read) 
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [id || crypto.randomUUID(), req.currentUser, receiverId, text, timestamp || Date.now(), false]
        );
        res.json({ success: true });
    } catch(e) { res.status(500).json({error: e.message}); }
});

// REAL RECEIPT SCANNER IMPLEMENTATION
app.post('/api/scanner/analyze', requireAuth, async (req, res) => {
    try {
        if (!ai) {
             // Return 503 if API key is missing to trigger frontend offline check
             return res.status(503).json({ error: "AI Service Not Configured (Missing API Key)" });
        }

        const { image } = req.body; 
        
        if (!image) {
            return res.status(400).json({ error: "No image provided" });
        }

        const base64Data = image.replace(/^data:image\/\w+;base64,/, "");

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image', 
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/jpeg', data: base64Data } },
                    { text: `Analyze this receipt image. Extract the data into a JSON object with this exact schema:
                      {
                        "merchant_name": "string",
                        "date": "YYYY-MM-DD",
                        "total_price": number (in IDR/Rupiah, plain number only),
                        "category": "string (e.g. Food, Transport, Shopping, Bills)",
                        "items": [{ "name": "string", "qty": number, "price": number }]
                      }
                      If date is missing, use today's date. If merchant is unclear, use "Unknown Vendor".
                      Ensure the response is ONLY valid JSON, no markdown.` 
                    }
                ]
            }
        });

        let jsonText = response.text;
        jsonText = jsonText.replace(/```json/g, '').replace(/```/g, '').trim();
        
        const receiptData = JSON.parse(jsonText);

        const transactionId = crypto.randomUUID();
        const transaction = {
            id: transactionId,
            amount: receiptData.total_price,
            description: `${receiptData.merchant_name} (Scan)`,
            category: receiptData.category,
            type: 'expense',
            date: receiptData.date
        };

        if (pool) {
            await pool.query(
                `INSERT INTO ${TABLES.finance} (id, user_id, data) VALUES ($1, $2, $3)`,
                [transactionId, req.currentUser, JSON.stringify(transaction)]
            );
        }

        res.json({
            success: true,
            receipt: receiptData,
            matchedTasks: [], 
            expenseSaved: true
        });

    } catch (e) {
        console.error("Scanner Error:", e);
        res.status(500).json({ error: "AI Processing Failed: " + e.message });
    }
});

app.get('/api/journal/today', requireAuth, async (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    try {
        const result = await pool.query(`SELECT content, mood FROM ${TABLES.journal} WHERE user_id = $1 AND date = $2`, [req.currentUser, today]);
        res.json(result.rows[0] || null);
    } catch(e) { res.status(500).json({error: e.message}); }
});

app.post('/api/journal/today', requireAuth, async (req, res) => {
    const { content, mood } = req.body;
    const today = new Date().toISOString().split('T')[0];
    const id = `${req.currentUser}_${today}`;
    try {
        await pool.query(
            `INSERT INTO ${TABLES.journal} (id, user_id, date, content, mood, created_at) VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (id) DO UPDATE SET content = $4, mood = $5, created_at = $6`,
            [id, req.currentUser, today, content, mood, Date.now()]
        );
        res.json({ success: true, date: today, content, mood });
    } catch(e) { res.status(500).json({error: e.message}); }
});

app.get('/api/config', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(`SELECT data FROM ${TABLES.config} WHERE user_id = $1`, [req.currentUser]);
        res.json(result.rows[0]?.data || { disabledModules: [] });
    } catch(e) { res.status(500).json({error: e.message}); }
});

app.post('/api/config', requireAuth, async (req, res) => {
    try {
        await pool.query(
            `INSERT INTO ${TABLES.config} (user_id, data) VALUES ($1, $2) ON CONFLICT (user_id) DO UPDATE SET data = $2`,
            [req.currentUser, JSON.stringify(req.body)]
        );
        res.json(req.body);
    } catch(e) { res.status(500).json({error: e.message}); }
});

app.get('/api/users', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(`SELECT id, name, email, role, "accessLevel", created_at FROM ${TABLES.users}`);
        res.json(result.rows);
    } catch(e) { res.status(500).json({error: e.message}); }
});

app.post('/api/users', requireAuth, async (req, res) => {
    const { id, ...data } = req.body;
    try {
        await pool.query(
            `INSERT INTO ${TABLES.users} (id, name, email, password, role, bio, telegram_chat_id, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [id || crypto.randomUUID(), data.name, data.email, data.password, data.role, data.bio || '', data.telegramChatId || '', Date.now()]
        );
        res.json({ success: true, id });
    } catch(e) { res.status(500).json({error: e.message}); }
});

app.use('*', (req, res) => {
    res.status(404).json({ error: `API Endpoint Not Found` });
});

app.listen(port, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${port}`);
});
