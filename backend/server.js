/* ================================================================ */
/*  iFreeCloud Pro - PRODUCTION BACKEND                            */
/*  JWT Auth · Tariffs · AI · IMEI Check · History                */
/* ================================================================ */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const initSqlJs = require('sql.js');
require('dotenv').config();

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'ifreecloud_prod_secret_2024';
const UPLOAD_DIR = path.join(__dirname, '..', 'frontend', 'assets', 'avatars');
const OPENAI_KEY = process.env.OPENAI_API_KEY || '';

// ===================== TARIFFS (per month) =====================
const TARIFFS = {
    free:    { name: 'Free',      price: 0,   checks: 5,   color: '#888',  desc: '5 IMEI checks / month' },
    basic:   { name: 'Basic',     price: 15,  checks: 50,  color: '#aaa',  desc: '50 IMEI checks / month' },
    stand:   { name: 'Standart',  price: 35,  checks: 100, color: '#ccc',  desc: '100 IMEI checks / month' },
    premium: { name: 'Premium',   price: 65,  checks: 500, color: '#eee',  desc: '500 IMEI checks / month' },
    elite:   { name: 'Elite',     price: 110, checks: -1,  color: '#fff',  desc: 'Unlimited / month' }
};

const app = express();
let db;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/assets', express.static(path.join(__dirname, '..', 'frontend', 'assets')));
app.use(express.static(path.join(__dirname, '..', 'frontend')));

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname) || '.png';
        cb(null, `avatar_${Date.now()}${ext}`);
    }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

function auth(req, res, next) {
    const header = req.headers.authorization;
    if (!header) return res.status(401).json({ error: 'No token' });
    try {
        req.user = jwt.verify(header.split(' ')[1], JWT_SECRET);
        next();
    } catch {
        res.status(401).json({ error: 'Invalid token' });
    }
}

async function initDB() {
    const SQL = await initSqlJs();
    const dbPath = path.join(__dirname, 'ifreecloud.db');
    let buf;
    try { buf = fs.readFileSync(dbPath); } catch { buf = null; }
    db = buf ? new SQL.Database(buf) : new SQL.Database();

    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        login TEXT UNIQUE NOT NULL,
        nickname TEXT DEFAULT '',
        password TEXT NOT NULL,
        email TEXT DEFAULT '',
        avatar TEXT DEFAULT '',
        tariff TEXT DEFAULT 'free',
        checks_left INTEGER DEFAULT 5,
        total_checks INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT (datetime('now'))
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS checks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        imei TEXT NOT NULL,
        result TEXT,
        timestamp DATETIME DEFAULT (datetime('now'))
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`);
    
    db.run(`CREATE TABLE IF NOT EXISTS favorites (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        imei TEXT NOT NULL,
        device_name TEXT DEFAULT '',
        note TEXT DEFAULT '',
        created_at DATETIME DEFAULT (datetime('now'))
    )`);
    
    saveDB();
    console.log('[DB] Initialized');
}

function saveDB() {
    fs.writeFileSync(path.join(__dirname, 'ifreecloud.db'), Buffer.from(db.export()));
}

// ===================== AUTH =====================
app.post('/api/auth/register', async (req, res) => {
    const { login, password } = req.body;
    if (!login || !password || login.length < 3 || password.length < 4)
        return res.status(400).json({ error: 'Login (3+) and password (4+) required' });

    const exists = db.exec(`SELECT id FROM users WHERE login = '${login.replace(/'/g, "''")}'`);
    if (exists.length > 0 && exists[0].values.length > 0)
        return res.status(400).json({ error: 'Login already exists' });

    const hash = await bcrypt.hash(password, 10);
    db.run(`INSERT INTO users (login, nickname, password, tariff, checks_left) VALUES (?, ?, ?, 'free', 5)`,
        [login, login, hash]);
    saveDB();
    res.json({ success: true, message: 'Registered' });
});

app.post('/api/auth/login', async (req, res) => {
    const { login, password } = req.body;
    if (!login || !password) return res.status(400).json({ error: 'Login and password required' });

    const rows = db.exec(`SELECT * FROM users WHERE login = '${login.replace(/'/g, "''")}'`);
    if (rows.length === 0 || rows[0].values.length === 0)
        return res.status(400).json({ error: 'User not found' });

    const cols = rows[0].columns;
    const vals = rows[0].values[0];
    const user = {};
    cols.forEach((c, i) => user[c] = vals[i]);

    if (!(await bcrypt.compare(password, user.password)))
        return res.status(400).json({ error: 'Wrong password' });

    const token = jwt.sign({ id: user.id, login: user.login }, JWT_SECRET, { expiresIn: '30d' });
    delete user.password;
    res.json({ success: true, token, user });
});

// ===================== USER =====================
app.get('/api/user/profile', auth, (req, res) => {
    const rows = db.exec(`SELECT * FROM users WHERE id = ${req.user.id}`);
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    const cols = rows[0].columns, vals = rows[0].values[0];
    const user = {};
    cols.forEach((c, i) => user[c] = vals[i]);
    delete user.password;
    res.json({ success: true, user });
});

app.post('/api/user/update', auth, (req, res) => {
    const { email, nickname } = req.body;
    if (email !== undefined) db.run(`UPDATE users SET email = ? WHERE id = ?`, [email, req.user.id]);
    if (nickname !== undefined) db.run(`UPDATE users SET nickname = ? WHERE id = ?`, [nickname, req.user.id]);
    saveDB();
    res.json({ success: true });
});

app.post('/api/user/avatar', auth, upload.single('avatar'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file' });
    const avatarPath = '/assets/avatars/' + req.file.filename;
    db.run(`UPDATE users SET avatar = ? WHERE id = ?`, [avatarPath, req.user.id]);
    saveDB();
    res.json({ success: true, avatar: avatarPath });
});

// ===================== TARIFFS =====================
app.get('/api/tariffs', (req, res) => res.json({ success: true, tariffs: TARIFFS }));

app.post('/api/tariffs/buy', auth, (req, res) => {
    const { tariff_key } = req.body;
    const tariff = TARIFFS[tariff_key];
    if (!tariff) return res.status(400).json({ error: 'Invalid tariff' });
    const checks = tariff.checks === -1 ? 999999 : tariff.checks;
    db.run(`UPDATE users SET tariff = ?, checks_left = checks_left + ? WHERE id = ?`,
        [tariff_key, checks, req.user.id]);
    saveDB();
    res.json({ success: true, message: `${tariff.name} activated!`, checks_added: checks });
});

// ===================== IMEI CHECK =====================
app.post('/api/check', auth, (req, res) => {
    const { imei } = req.body;
    if (!imei || imei.length < 8) return res.status(400).json({ error: 'Invalid IMEI' });

    const userRow = db.exec(`SELECT checks_left, tariff FROM users WHERE id = ${req.user.id}`);
    if (userRow.length === 0) return res.status(404).json({ error: 'User not found' });

    const checks_left = userRow[0].values[0][0];
    const tariff = userRow[0].values[0][1];

    if (checks_left <= 0 && tariff !== 'elite')
        return res.status(403).json({ error: 'No checks left. Buy a tariff!' });

    const result = generateResult(imei);

    if (tariff !== 'elite')
        db.run(`UPDATE users SET checks_left = checks_left - 1, total_checks = total_checks + 1 WHERE id = ?`, [req.user.id]);
    else
        db.run(`UPDATE users SET total_checks = total_checks + 1 WHERE id = ?`, [req.user.id]);

    db.run(`INSERT INTO checks (user_id, imei, result) VALUES (?, ?, ?)`,
        [req.user.id, imei, JSON.stringify(result)]);
    saveDB();

    const updated = db.exec(`SELECT checks_left FROM users WHERE id = ${req.user.id}`);
    res.json({ success: true, data: result, checks_left: updated[0].values[0][0] });
});

// ===================== HISTORY =====================
app.get('/api/history', auth, (req, res) => {
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const rows = db.exec(`SELECT * FROM checks WHERE user_id = ${req.user.id} ORDER BY timestamp DESC LIMIT ${limit}`);
    const data = rows.length > 0 ? rows[0].values.map(vals => {
        const obj = {};
        rows[0].columns.forEach((col, i) => obj[col] = vals[i]);
        if (obj.result) { try { obj.result = JSON.parse(obj.result); } catch {} }
        return obj;
    }) : [];
    res.json({ success: true, data });
});

app.delete('/api/history', auth, (req, res) => {
    db.run(`DELETE FROM checks WHERE user_id = ${req.user.id}`);
    saveDB();
    res.json({ success: true });
});

// ===================== FAVORITES =====================
app.get('/api/favorites', auth, (req, res) => {
    const rows = db.exec(`SELECT * FROM favorites WHERE user_id = ${req.user.id} ORDER BY created_at DESC`);
    const data = rows.length > 0 ? rows[0].values.map(vals => {
        const obj = {};
        rows[0].columns.forEach((col, i) => obj[col] = vals[i]);
        return obj;
    }) : [];
    res.json({ success: true, data });
});

app.post('/api/favorites', auth, (req, res) => {
    const { imei, device_name, note } = req.body;
    if (!imei) return res.status(400).json({ error: 'IMEI required' });
    
    const exists = db.exec(`SELECT id FROM favorites WHERE user_id = ${req.user.id} AND imei = '${imei.replace(/'/g, "''")}'`);
    if (exists.length > 0 && exists[0].values.length > 0)
        return res.status(400).json({ error: 'Already in favorites' });
    
    db.run(`INSERT INTO favorites (user_id, imei, device_name, note) VALUES (?, ?, ?, ?)`,
        [req.user.id, imei, device_name || '', note || '']);
    saveDB();
    res.json({ success: true, message: 'Added to favorites' });
});

app.delete('/api/favorites/:id', auth, (req, res) => {
    const id = req.params.id;
    db.run(`DELETE FROM favorites WHERE id = ${id} AND user_id = ${req.user.id}`);
    saveDB();
    res.json({ success: true });
});

// ===================== AI ASSISTANT =====================
app.post('/api/ai/analyze', auth, async (req, res) => {
    const { imei, device_data } = req.body;
    if (!OPENAI_KEY) return res.status(400).json({ error: 'OpenAI key not configured on server' });

    try {
        const prompt = `Analyze this iPhone IMEI check and provide insights in Russian:
Device: ${device_data?.name || 'Unknown'}
IMEI: ${imei}
iCloud Lock: ${device_data?.icloud || 'Unknown'}
SIM Lock: ${device_data?.simlock || 'Unknown'}
Find My: ${device_data?.findmy || 'Unknown'}
Blacklist: ${device_data?.blacklist || 'Unknown'}
Carrier: ${device_data?.carrier || 'Unknown'}
Warranty: ${device_data?.warranty || 'Unknown'}
Provide: 1. Brief summary 2. If iCloud locked - recommendations 3. If SIM locked - unlock options 4. Safety assessment 5. Buy recommendation (yes/no/caution)`;

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${OPENAI_KEY}` },
            body: JSON.stringify({ model: 'gpt-3.5-turbo', messages: [{ role: 'user', content: prompt }], max_tokens: 600, temperature: 0.7 })
        });
        if (!response.ok) throw new Error(`OpenAI API error: ${response.status}`);
        const data = await response.json();
        res.json({ success: true, analysis: data.choices[0].message.content });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ===================== AI CHATBOT =====================
const chatHistories = {};

app.post('/api/ai/chat', auth, async (req, res) => {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Message required' });
    if (!OPENAI_KEY) return res.status(400).json({ error: 'AI not configured' });

    const userId = req.user.id;
    if (!chatHistories[userId]) {
        chatHistories[userId] = [
            { role: 'system', content: 'You are a helpful assistant for iFreeCloud Pro. You help users with IMEI checking, device information, iPhone unlocking tips, and general tech support. Respond in the same language the user writes to you (Russian or English). Be concise and practical. Maximum 200 words per response.' }
        ];
    }

    chatHistories[userId].push({ role: 'user', content: message });

    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${OPENAI_KEY}` },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: chatHistories[userId].slice(-10),
                max_tokens: 300,
                temperature: 0.7
            })
        });
        if (!response.ok) throw new Error(`API error: ${response.status}`);
        const data = await response.json();
        const reply = data.choices[0].message.content;
        chatHistories[userId].push({ role: 'assistant', content: reply });
        if (chatHistories[userId].length > 20) {
            chatHistories[userId] = [chatHistories[userId][0], ...chatHistories[userId].slice(-10)];
        }
        res.json({ success: true, reply });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ===================== DEMO DATA =====================
function generateResult(imei) {
    const hash = imei.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const models = ['iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15', 'iPhone 15 Plus',
        'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14', 'iPhone 14 Plus',
        'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 13 Mini',
        'iPhone 12 Pro Max', 'iPhone 12 Pro', 'iPhone 12', 'iPhone 12 Mini',
        'iPhone 11 Pro Max', 'iPhone 11 Pro', 'iPhone 11', 'iPhone SE (3rd gen)'];
    const colors = ['Midnight', 'Starlight', 'Blue', 'Purple', 'Red', 'Green', 'Pink', 'Yellow',
        'Graphite', 'Silver', 'Gold', 'Sierra Blue', 'Alpine Green', 'Deep Purple', 'Space Black', 'Natural Titanium', 'White'];
    const storages = ['64GB', '128GB', '256GB', '512GB', '1TB'];
    const carriers = ['AT&T / US', 'Verizon / US', 'T-Mobile / US', 'Sprint / US',
        'Vodafone / UK', 'EE / UK', 'O2 / UK', 'Three / UK',
        'Deutsche Telekom / DE', 'Orange / FR', 'TIM / IT', 'Unlocked / Global', 'Unlocked / US', 'SoftBank / JP'];
    const r = hash % 100;
    return {
        imei, serial: generateSerial(imei),
        name: models[hash % models.length],
        color: colors[Math.floor(hash / 7) % colors.length],
        storage: storages[hash % storages.length],
        icloud: r < 55 ? 'locked' : 'unlocked',
        simlock: r < 40 ? 'locked' : 'unlocked',
        findmy: r < 60 ? 'on' : 'off',
        blacklist: r < 15 ? 'flagged' : 'clean',
        carrier: carriers[hash % carriers.length],
        warranty: r < 70 ? `Expired (202${r % 4 + 1})` : `Active until 202${r % 3 + 5}`,
        model: `A${3000 + hash % 300}`
    };
}
function generateSerial(imei) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let s = '';
    for (let i = 0; i < 12; i++) s += chars[(imei.charCodeAt(i % imei.length) + i) % chars.length];
    return s;
}

// ===================== CATCH-ALL =====================
app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// ===================== START =====================
async function start() {
    await initDB();
    if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    app.listen(PORT, () => {
        console.log(`
╔═══════════════════════════════════════════════════╗
║         iFreeCloud Pro - PRODUCTION              ║
║═══════════════════════════════════════════════════║
║  Port:     ${PORT}                                   ║
║  URL:      http://localhost:${PORT}                   ║
║  Auth:     JWT + bcrypt                          ║
║  AI:       ${OPENAI_KEY ? '✓ Connected' : '✗ No key'}  ║
║  Plans:    Free(5) Basic(50) Stand(100)          ║
║            Premium(500) Elite(∞) /month          ║
╚═══════════════════════════════════════════════════╝`);
    });
}
start().catch(console.error);