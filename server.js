import express from 'express';
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import zlib from 'zlib';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'main', 'main.html'));
});

const dbPath = path.join(__dirname, 'novels.db');
const db = new Database(dbPath);

db.exec(`
    CREATE TABLE IF NOT EXISTS novels (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        title TEXT NOT NULL,
        subtitle TEXT DEFAULT '',
        author TEXT DEFAULT '',
        genre TEXT,
        theme_color TEXT DEFAULT '#9D4EDD',
        color_config TEXT DEFAULT '{}',
        status TEXT,
        tags TEXT DEFAULT '',
        synopsis TEXT DEFAULT '',
        cover_image TEXT,
        script_data TEXT DEFAULT '{"chapters":[]}',
        sort_order INTEGER DEFAULT 0,
        is_deleted INTEGER DEFAULT 0,
        is_public INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

const existingColumns = db.prepare(`PRAGMA table_info(novels)`).all().map(col => col.name);
const requiredColumns = [
    { name: 'user_id', def: 'INTEGER' },
    { name: 'subtitle', def: "TEXT DEFAULT ''" },
    { name: 'author', def: "TEXT DEFAULT ''" },
    { name: 'theme_color', def: "TEXT DEFAULT '#9D4EDD'" },
    { name: 'color_config', def: "TEXT DEFAULT '{}'" },
    { name: 'tags', def: "TEXT DEFAULT ''" },
    { name: 'synopsis', def: "TEXT DEFAULT ''" },
    { name: 'script_data', def: `TEXT DEFAULT '{"chapters":[]}'` },
    { name: 'updated_at', def: 'TEXT' },
    { name: 'sort_order', def: 'INTEGER DEFAULT 0' },
    { name: 'is_deleted', def: 'INTEGER DEFAULT 0' },
    { name: 'is_public', def: 'INTEGER DEFAULT 0' }
];

for (const col of requiredColumns) {
    if (!existingColumns.includes(col.name)) {
        db.exec(`ALTER TABLE novels ADD COLUMN ${col.name} ${col.def}`);
    }
}

db.exec(`
    CREATE TABLE IF NOT EXISTS characters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        novel_id INTEGER NOT NULL,
        type TEXT NOT NULL DEFAULT 'person',
        name TEXT NOT NULL DEFAULT '',
        chat_name TEXT NOT NULL DEFAULT '',
        chat_side TEXT NOT NULL DEFAULT 'right',
        theme_color TEXT NOT NULL DEFAULT '#818CF8',
        avatar_image TEXT DEFAULT '',
        memo TEXT DEFAULT '',
        has_cutin INTEGER NOT NULL DEFAULT 1,
        title_tag TEXT DEFAULT '',
        alias TEXT DEFAULT '',
        age TEXT DEFAULT '',
        gender TEXT DEFAULT '',
        birthday TEXT DEFAULT '',
        blood TEXT DEFAULT '',
        height TEXT DEFAULT '',
        weight TEXT DEFAULT '',
        custom_sections TEXT DEFAULT '[]',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS playlists (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        name TEXT NOT NULL,
        tags TEXT DEFAULT '',
        novel_ids TEXT DEFAULT '[]',
        is_public INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

const playlistColumns = db.prepare(`PRAGMA table_info(playlists)`).all().map(col => col.name);
if (!playlistColumns.includes('tags')) {
    db.exec(`ALTER TABLE playlists ADD COLUMN tags TEXT DEFAULT ''`);
}
if (!playlistColumns.includes('user_id')) {
    db.exec(`ALTER TABLE playlists ADD COLUMN user_id INTEGER`);
}

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        expires_at DATETIME NOT NULL
    )
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS feedbacks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        username TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT '評価・感想',
        rating INTEGER,
        message TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

const SESSION_COOKIE = 'nc_session';
const FEEDBACK_ADMIN_USERNAME = 'ねねとと';

function setSessionCookie(res, token, maxAgeSec) {
    const secure = IS_PROD ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAgeSec}${secure}`);
}

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
    if (!storedHash || !storedHash.includes(':')) return false;
    const [salt, keyHex] = storedHash.split(':');
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function parseCookies(req) {
    const list = {};
    const header = req.headers.cookie;
    if (!header) return list;
    header.split(';').forEach(cookie => {
        const idx = cookie.indexOf('=');
        if (idx === -1) return;
        const name = cookie.slice(0, idx).trim();
        const value = decodeURIComponent(cookie.slice(idx + 1).trim());
        list[name] = value;
    });
    return list;
}

function getCurrentUser(req) {
    const token = parseCookies(req)[SESSION_COOKIE];
    if (!token) return null;
    const row = db.prepare(`
        SELECT u.id, u.username, s.expires_at
        FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token = ?
    `).get(token);
    if (!row) return null;
    if (new Date(row.expires_at) < new Date()) {
        db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
        return null;
    }
    return { id: row.id, username: row.username };
}

function requireAuth(req, res, next) {
    const user = getCurrentUser(req);
    if (!user) {
        return res.status(401).json({ error: 'ログインが必要です' });
    }
    req.user = user;
    next();
}

function getOwnedNovel(novelId, userId) {
    return db.prepare('SELECT * FROM novels WHERE id = ? AND user_id = ?').get(novelId, userId);
}

function formatPlaylistRow(row) {
    let ids = [];
    try {
        const parsed = JSON.parse(row.novel_ids || '[]');
        ids = Array.isArray(parsed) ? parsed.map(String) : [];
    } catch (_) {
        ids = [];
    }
    return {
        id: row.id,
        name: row.name,
        tags: typeof row.tags === 'string' ? row.tags : '',
        ids,
        is_public: Number(row.is_public) ? 1 : 0,
        created_at: row.created_at,
        updated_at: row.updated_at
    };
}

function generateRandomThemeHex() {
    const h = Math.floor(Math.random() * 360);
    const s = 0.75;
    const l = 0.58;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;

    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }

    const toHex = (val) => Math.round((val + m) * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function sanitizeFolderName(name) {
    return (name || 'untitled')
        .replace(/[\\/:*?"<>|]/g, '_')
        .replace(/\s+/g, '_')
        .slice(0, 50);
}

function parseBase64Image(dataUrl, baseFilename) {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
        return null;
    }
    const match = dataUrl.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!match) return null;

    const ext = match[1].replace('jpeg', 'jpg').replace('svg+xml', 'svg');
    const buffer = Buffer.from(match[2], 'base64');
    const filename = `${baseFilename}.${ext}`;
    return {
        filename,
        relativePath: `../image/${filename}`,
        buffer
    };
}

const crcTable = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) {
            c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[i] = c;
    }
    return table;
})();

function crc32(buf) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < buf.length; i++) {
        crc = crcTable[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

function buildZipBuffer(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    const now = new Date();
    const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF;
    const dosDate = (((Math.max(now.getFullYear(), 1980) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;

    for (const entry of entries) {
        const nameBuf = Buffer.from(entry.name, 'utf8');
        const rawBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, 'utf8');
        const compBuf = zlib.deflateRawSync(rawBuf);
        const checksum = crc32(rawBuf);

        const localHeader = Buffer.alloc(30);
        localHeader.writeUInt32LE(0x04034b50, 0);
        localHeader.writeUInt16LE(20, 4);
        localHeader.writeUInt16LE(0x0800, 6);
        localHeader.writeUInt16LE(8, 8);
        localHeader.writeUInt16LE(dosTime, 10);
        localHeader.writeUInt16LE(dosDate, 12);
        localHeader.writeUInt32LE(checksum, 14);
        localHeader.writeUInt32LE(compBuf.length, 18);
        localHeader.writeUInt32LE(rawBuf.length, 22);
        localHeader.writeUInt16LE(nameBuf.length, 26);
        localHeader.writeUInt16LE(0, 28);

        localParts.push(localHeader, nameBuf, compBuf);

        const centralHeader = Buffer.alloc(46);
        centralHeader.writeUInt32LE(0x02014b50, 0);
        centralHeader.writeUInt16LE(20, 4);
        centralHeader.writeUInt16LE(20, 6);
        centralHeader.writeUInt16LE(0x0800, 8);
        centralHeader.writeUInt16LE(8, 10);
        centralHeader.writeUInt16LE(dosTime, 12);
        centralHeader.writeUInt16LE(dosDate, 14);
        centralHeader.writeUInt32LE(checksum, 16);
        centralHeader.writeUInt32LE(compBuf.length, 20);
        centralHeader.writeUInt32LE(rawBuf.length, 24);
        centralHeader.writeUInt16LE(nameBuf.length, 28);
        centralHeader.writeUInt16LE(0, 30);
        centralHeader.writeUInt16LE(0, 32);
        centralHeader.writeUInt16LE(0, 34);
        centralHeader.writeUInt16LE(0, 36);
        centralHeader.writeUInt32LE(0, 38);
        centralHeader.writeUInt32LE(offset, 42);

        centralParts.push(centralHeader, nameBuf);
        offset += localHeader.length + nameBuf.length + compBuf.length;
    }

    const centralDirBuf = Buffer.concat(centralParts);

    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(entries.length, 8);
    eocd.writeUInt16LE(entries.length, 10);
    eocd.writeUInt32LE(centralDirBuf.length, 12);
    eocd.writeUInt32LE(offset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...localParts, centralDirBuf, eocd]);
}

app.post('/api/auth/register', (req, res) => {
    try {
        const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';

        if (username.length < 2 || username.length > 24) {
            return res.status(400).json({ error: 'ユーザー名は2〜24文字で入力してください' });
        }
        if (password.length < 4) {
            return res.status(400).json({ error: 'パスワードは4文字以上で入力してください' });
        }

        const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
        if (existing) {
            return res.status(409).json({ error: 'そのユーザー名はすでに使われています' });
        }

        const userCountRow = db.prepare('SELECT COUNT(*) AS count FROM users').get();
        const isFirstUser = (userCountRow ? userCountRow.count : 0) === 0;

        const passwordHash = hashPassword(password);
        const info = db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(username, passwordHash);
        const userId = Number(info.lastInsertRowid);

        if (isFirstUser) {
            db.prepare('UPDATE novels SET user_id = ? WHERE user_id IS NULL').run(userId);
            db.prepare('UPDATE playlists SET user_id = ? WHERE user_id IS NULL').run(userId);
        }

        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString();
        db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, expiresAt);

        setSessionCookie(res, token, 60 * 60 * 24 * 30);
        res.status(201).json({ id: userId, username });
    } catch (error) {
        console.error('登録エラー:', error);
        res.status(500).json({ error: 'アカウント作成に失敗しました' });
    }
});

app.post('/api/auth/login', (req, res) => {
    try {
        const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';

        const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
        if (!user || !verifyPassword(password, user.password_hash)) {
            return res.status(401).json({ error: 'ユーザー名またはパスワードが違います' });
        }

        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString();
        db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, user.id, expiresAt);

        setSessionCookie(res, token, 60 * 60 * 24 * 30);
        res.json({ id: user.id, username: user.username });
    } catch (error) {
        console.error('ログインエラー:', error);
        res.status(500).json({ error: 'ログインに失敗しました' });
    }
});

app.post('/api/auth/logout', (req, res) => {
    const token = parseCookies(req)[SESSION_COOKIE];
    if (token) {
        db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    }
    setSessionCookie(res, '', 0);
    res.json({ success: true });
});

app.get('/api/auth/me', (req, res) => {
    const user = getCurrentUser(req);
    if (!user) return res.json({ loggedIn: false, user: null });
    res.json({ loggedIn: true, user });
});

app.get('/api/novels', requireAuth, (req, res) => {
    try {
        const stmt = db.prepare('SELECT * FROM novels WHERE user_id = ? ORDER BY sort_order ASC, id ASC');
        const novels = stmt.all(req.user.id);
        res.json(novels);
    } catch (error) {
        console.error('小説一覧の取得エラー:', error);
        res.status(500).json({ error: 'データベースからの取得に失敗しました' });
    }
});

app.get('/api/public/novels', (req, res) => {
    try {
        const novels = db.prepare(`
            SELECT id, title, subtitle, author, genre, status, tags, synopsis,
                   cover_image, theme_color, color_config, created_at, updated_at
            FROM novels
            WHERE COALESCE(is_public, 0) = 1
              AND COALESCE(is_deleted, 0) = 0
            ORDER BY updated_at DESC, id DESC
        `).all();
        res.json(novels);
    } catch (error) {
        console.error('公開作品一覧の取得エラー:', error);
        res.status(500).json({ error: '公開作品一覧の取得に失敗しました' });
    }
});

app.get('/api/playlists', requireAuth, (req, res) => {
    try {
        const rows = db.prepare('SELECT * FROM playlists WHERE user_id = ? ORDER BY updated_at DESC, id DESC').all(req.user.id);
        res.json(rows.map(formatPlaylistRow));
    } catch (error) {
        console.error('リスト一覧の取得エラー:', error);
        res.status(500).json({ error: 'リスト一覧の取得に失敗しました' });
    }
});

app.get('/api/public/playlists', (req, res) => {
    try {
        const rows = db.prepare(`
            SELECT * FROM playlists
            WHERE COALESCE(is_public, 0) = 1
            ORDER BY updated_at DESC, id DESC
        `).all();
        res.json(rows.map(formatPlaylistRow));
    } catch (error) {
        console.error('公開リスト一覧の取得エラー:', error);
        res.status(500).json({ error: '公開リスト一覧の取得に失敗しました' });
    }
});

app.post('/api/playlists', requireAuth, (req, res) => {
    try {
        const name = typeof req.body.name === 'string' && req.body.name.trim()
            ? req.body.name.trim()
            : '新しいリスト';
        const tags = typeof req.body.tags === 'string' ? req.body.tags.trim() : '';
        const ids = Array.isArray(req.body.ids) ? req.body.ids.map(String) : [];
        const isPublic = req.body.is_public ? 1 : 0;

        const info = db.prepare(`
            INSERT INTO playlists (user_id, name, tags, novel_ids, is_public)
            VALUES (?, ?, ?, ?, ?)
        `).run(req.user.id, name, tags, JSON.stringify(ids), isPublic);

        const created = db.prepare('SELECT * FROM playlists WHERE id = ?').get(info.lastInsertRowid);
        res.status(201).json(formatPlaylistRow(created));
    } catch (error) {
        console.error('リストの作成エラー:', error);
        res.status(500).json({ error: 'リストの作成に失敗しました' });
    }
});

app.put('/api/playlists/:id', requireAuth, (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM playlists WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
        if (!existing) {
            return res.status(404).json({ error: 'リストが見つかりません' });
        }

        const name = typeof req.body.name === 'string' && req.body.name.trim()
            ? req.body.name.trim()
            : existing.name;
        const tags = typeof req.body.tags === 'string'
            ? req.body.tags.trim()
            : (existing.tags || '');
        const ids = Array.isArray(req.body.ids)
            ? JSON.stringify(Array.from(new Set(req.body.ids.map(String))))
            : existing.novel_ids;
        const isPublic = typeof req.body.is_public === 'undefined'
            ? Number(existing.is_public)
            : (req.body.is_public ? 1 : 0);

        db.prepare(`
            UPDATE playlists
            SET name = ?,
                tags = ?,
                novel_ids = ?,
                is_public = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
        `).run(name, tags, ids, isPublic, req.params.id, req.user.id);

        const updated = db.prepare('SELECT * FROM playlists WHERE id = ?').get(req.params.id);
        res.json(formatPlaylistRow(updated));
    } catch (error) {
        console.error('リストの更新エラー:', error);
        res.status(500).json({ error: 'リストの更新に失敗しました' });
    }
});

app.patch('/api/playlists/:id/public', requireAuth, (req, res) => {
    try {
        const isPublic = req.body.is_public ? 1 : 0;
        const info = db.prepare(`
            UPDATE playlists
            SET is_public = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
        `).run(isPublic, req.params.id, req.user.id);

        if (info.changes === 0) {
            return res.status(404).json({ error: '対象のリストが見つかりません' });
        }
        res.json({ success: true, is_public: isPublic });
    } catch (error) {
        console.error('リスト公開状態の更新エラー:', error);
        res.status(500).json({ error: 'リスト公開状態の更新に失敗しました' });
    }
});

app.delete('/api/playlists/:id', requireAuth, (req, res) => {
    try {
        const info = db.prepare('DELETE FROM playlists WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
        if (info.changes === 0) {
            return res.status(404).json({ error: '削除対象のリストが見つかりません' });
        }
        res.json({ success: true });
    } catch (error) {
        console.error('リストの削除エラー:', error);
        res.status(500).json({ error: 'リストの削除に失敗しました' });
    }
});

app.post('/api/novels', requireAuth, (req, res) => {
    try {
        const rawTitle = typeof req.body.title === 'string' ? req.body.title.trim() : '';
        const rawGenre = typeof req.body.genre === 'string' ? req.body.genre.trim() : '';
        const rawStatus = typeof req.body.status === 'string' ? req.body.status.trim() : '';
        const rawThemeColor = typeof req.body.theme_color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(req.body.theme_color)
            ? req.body.theme_color
            : generateRandomThemeHex();

        const title = rawTitle || '新しい小説';
        const genre = rawGenre || '未設定';
        const status = rawStatus || '未執筆';

        const maxRow = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS maxOrder FROM novels WHERE user_id = ?').get(req.user.id);
        const nextOrder = (maxRow ? maxRow.maxOrder : 0) + 1;

        const stmt = db.prepare(
            'INSERT INTO novels (user_id, title, genre, status, theme_color, sort_order, is_deleted, is_public) VALUES (?, ?, ?, ?, ?, ?, 0, 0)'
        );
        const info = stmt.run(req.user.id, title, genre, status, rawThemeColor, nextOrder);

        res.status(201).json({
            id: Number(info.lastInsertRowid),
            user_id: req.user.id,
            title,
            genre,
            status,
            theme_color: rawThemeColor,
            color_config: '{}',
            sort_order: nextOrder,
            is_deleted: 0,
            is_public: 0
        });
    } catch (error) {
        console.error('小説の作成エラー:', error);
        res.status(500).json({ error: '小説の保存に失敗しました' });
    }
});

app.put('/api/novels/reorder', requireAuth, (req, res) => {
    try {
        const orderIds = Array.isArray(req.body.orderIds) ? req.body.orderIds : [];
        const updateOrder = db.prepare('UPDATE novels SET sort_order = ? WHERE id = ? AND user_id = ?');
        const tx = db.transaction((ids) => {
            ids.forEach((id, index) => {
                updateOrder.run(index + 1, id, req.user.id);
            });
        });
        tx(orderIds);
        res.json({ success: true });
    } catch (error) {
        console.error('並び順の保存エラー:', error);
        res.status(500).json({ error: '並び順の保存に失敗しました' });
    }
});

app.patch('/api/novels/:id/trash', requireAuth, (req, res) => {
    try {
        const isDeleted = req.body.is_deleted ? 1 : 0;
        const info = db.prepare(`
            UPDATE novels
            SET is_deleted = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
        `).run(isDeleted, req.params.id, req.user.id);

        if (info.changes === 0) {
            return res.status(404).json({ error: '対象の小説が見つかりません' });
        }
        res.json({ success: true, is_deleted: isDeleted });
    } catch (error) {
        console.error('ゴミ箱状態の更新エラー:', error);
        res.status(500).json({ error: 'ゴミ箱状態の更新に失敗しました' });
    }
});

app.patch('/api/novels/:id/public', requireAuth, (req, res) => {
    try {
        const isPublic = req.body.is_public ? 1 : 0;
        const info = db.prepare(`
            UPDATE novels
            SET is_public = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
        `).run(isPublic, req.params.id, req.user.id);

        if (info.changes === 0) {
            return res.status(404).json({ error: '対象の小説が見つかりません' });
        }
        res.json({ success: true, is_public: isPublic });
    } catch (error) {
        console.error('公開状態の更新エラー:', error);
        res.status(500).json({ error: '公開状態の更新に失敗しました' });
    }
});

app.get('/api/novels/:id', requireAuth, (req, res) => {
    try {
        const novel = getOwnedNovel(req.params.id, req.user.id);
        if (!novel) {
            return res.status(404).json({ error: '小説が見つかりません' });
        }
        res.json(novel);
    } catch (error) {
        console.error('小説の個別取得エラー:', error);
        res.status(500).json({ error: '小説データの取得に失敗しました' });
    }
});

app.put('/api/novels/:id', requireAuth, (req, res) => {
    try {
        const title = typeof req.body.title === 'string' && req.body.title.trim()
            ? req.body.title.trim()
            : 'タイトル未定';
        const subtitle = typeof req.body.subtitle === 'string' ? req.body.subtitle.trim() : '';
        const author = typeof req.body.author === 'string' ? req.body.author.trim() : '';
        const genre = typeof req.body.genre === 'string' ? req.body.genre.trim() : '';
        const themeColor = typeof req.body.theme_color === 'string' ? req.body.theme_color : '#9D4EDD';
        const status = typeof req.body.status === 'string' ? req.body.status : '未執筆';
        const tags = typeof req.body.tags === 'string' ? req.body.tags.trim() : '';
        const synopsis = typeof req.body.synopsis === 'string' ? req.body.synopsis : '';
        const coverImage = typeof req.body.cover_image === 'string' ? req.body.cover_image : '';
        const colorConfig = typeof req.body.color_config === 'string'
            ? req.body.color_config
            : JSON.stringify(req.body.color_config || {});

        const stmt = db.prepare(`
            UPDATE novels
            SET title = ?,
                subtitle = ?,
                author = ?,
                genre = ?,
                theme_color = ?,
                status = ?,
                tags = ?,
                synopsis = ?,
                cover_image = ?,
                color_config = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
        `);

        const info = stmt.run(
            title,
            subtitle,
            author,
            genre,
            themeColor,
            status,
            tags,
            synopsis,
            coverImage,
            colorConfig,
            req.params.id,
            req.user.id
        );

        if (info.changes === 0) {
            return res.status(404).json({ error: '更新対象の小説が見つかりません' });
        }

        const updated = db.prepare('SELECT * FROM novels WHERE id = ?').get(req.params.id);
        res.json(updated);
    } catch (error) {
        console.error('小説の更新エラー:', error);
        res.status(500).json({ error: '小説データの更新に失敗しました' });
    }
});

app.delete('/api/novels/:id', requireAuth, (req, res) => {
    try {
        const deleteTransaction = db.transaction((novelId, userId) => {
            const owned = getOwnedNovel(novelId, userId);
            if (!owned) return { changes: 0 };
            db.prepare('DELETE FROM characters WHERE novel_id = ?').run(novelId);
            return db.prepare('DELETE FROM novels WHERE id = ? AND user_id = ?').run(novelId, userId);
        });

        const info = deleteTransaction(req.params.id, req.user.id);
        if (info.changes === 0) {
            return res.status(404).json({ error: '削除対象の小説が見つかりません' });
        }

        res.json({ success: true });
    } catch (error) {
        console.error('小説の削除エラー:', error);
        res.status(500).json({ error: '小説の削除に失敗しました' });
    }
});

app.get('/api/novels/:novelId/script', requireAuth, (req, res) => {
    try {
        const row = db.prepare('SELECT script_data FROM novels WHERE id = ? AND user_id = ?').get(req.params.novelId, req.user.id);
        if (!row) {
            return res.status(404).json({ error: '小説が見つかりません' });
        }
        const parsed = JSON.parse(row.script_data || '{"chapters":[]}');
        res.json({ chapters: Array.isArray(parsed.chapters) ? parsed.chapters : [] });
    } catch (error) {
        console.error('スクリプト取得エラー:', error);
        res.status(500).json({ error: 'スクリプトの取得に失敗しました' });
    }
});

app.put('/api/novels/:novelId/script', requireAuth, (req, res) => {
    try {
        const chapters = Array.isArray(req.body.chapters) ? req.body.chapters : [];
        const serialized = JSON.stringify({ chapters });

        const info = db.prepare(`
            UPDATE novels
            SET script_data = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
        `).run(serialized, req.params.novelId, req.user.id);

        if (info.changes === 0) {
            return res.status(404).json({ error: '小説が見つかりません' });
        }

        res.json({ success: true, chapters });
    } catch (error) {
        console.error('スクリプト保存エラー:', error);
        res.status(500).json({ error: 'スクリプトの保存に失敗しました' });
    }
});

app.get('/api/novels/:novelId/characters', requireAuth, (req, res) => {
    try {
        const owned = getOwnedNovel(req.params.novelId, req.user.id);
        if (!owned) {
            return res.status(404).json({ error: '小説が見つかりません' });
        }
        const rows = db.prepare('SELECT * FROM characters WHERE novel_id = ? ORDER BY id ASC').all(req.params.novelId);
        const formatted = rows.map(row => ({
            ...row,
            has_cutin: Boolean(row.has_cutin),
            custom_sections: JSON.parse(row.custom_sections || '[]')
        }));
        res.json(formatted);
    } catch (error) {
        console.error('キャラクター一覧の取得エラー:', error);
        res.status(500).json({ error: 'キャラクターの取得に失敗しました' });
    }
});

app.post('/api/novels/:novelId/characters', requireAuth, (req, res) => {
    try {
        const owned = getOwnedNovel(req.params.novelId, req.user.id);
        if (!owned) {
            return res.status(404).json({ error: '小説が見つかりません' });
        }

        const type = req.body.type === 'prefab' ? 'prefab' : 'person';
        const isPrefab = type === 'prefab';

        const name = typeof req.body.name === 'string' && req.body.name.trim()
            ? req.body.name.trim()
            : (isPrefab ? 'モブ' : '主人公');
        const chatName = typeof req.body.chat_name === 'string' && req.body.chat_name.trim()
            ? req.body.chat_name.trim()
            : name;
        const chatSide = req.body.chat_side === 'right' ? 'right' : 'left';
        const themeColor = typeof req.body.theme_color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(req.body.theme_color)
            ? req.body.theme_color
            : generateRandomThemeHex();
        const hasCutin = isPrefab ? 0 : (req.body.has_cutin === false ? 0 : 1);
        const titleTag = isPrefab ? '' : (req.body.title_tag || '物語の主役');
        const alias = isPrefab ? '' : (req.body.alias || '主人公');
        const customSections = JSON.stringify(Array.isArray(req.body.custom_sections) ? req.body.custom_sections : []);

        const stmt = db.prepare(`
            INSERT INTO characters (
                novel_id, type, name, chat_name, chat_side, theme_color,
                avatar_image, memo, has_cutin, title_tag, alias,
                age, gender, birthday, blood, height, weight, custom_sections
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const info = stmt.run(
            req.params.novelId,
            type,
            name,
            chatName,
            chatSide,
            themeColor,
            req.body.avatar_image || '',
            req.body.memo || '',
            hasCutin,
            titleTag,
            alias,
            req.body.age || '',
            req.body.gender || '',
            req.body.birthday || '',
            req.body.blood || '',
            req.body.height || '',
            req.body.weight || '',
            customSections
        );

        const created = db.prepare('SELECT * FROM characters WHERE id = ?').get(info.lastInsertRowid);
        res.status(201).json({
            ...created,
            has_cutin: Boolean(created.has_cutin),
            custom_sections: JSON.parse(created.custom_sections || '[]')
        });
    } catch (error) {
        console.error('キャラクター作成エラー:', error);
        res.status(500).json({ error: 'キャラクターの作成に失敗しました' });
    }
});

app.put('/api/characters/:id', requireAuth, (req, res) => {
    try {
        const ownedChar = db.prepare(`
            SELECT c.id
            FROM characters c
            JOIN novels n ON n.id = c.novel_id
            WHERE c.id = ? AND n.user_id = ?
        `).get(req.params.id, req.user.id);
        if (!ownedChar) {
            return res.status(404).json({ error: 'キャラクターが見つかりません' });
        }

        const type = req.body.type === 'prefab' ? 'prefab' : 'person';
        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        const chatName = typeof req.body.chat_name === 'string' ? req.body.chat_name.trim() : '';
        const chatSide = req.body.chat_side === 'left' ? 'left' : 'right';
        const themeColor = typeof req.body.theme_color === 'string' ? req.body.theme_color : '#818CF8';
        const avatarImage = typeof req.body.avatar_image === 'string' ? req.body.avatar_image : '';
        const memo = typeof req.body.memo === 'string' ? req.body.memo : '';
        const hasCutin = type === 'prefab' ? 0 : (req.body.has_cutin ? 1 : 0);
        const titleTag = typeof req.body.title_tag === 'string' ? req.body.title_tag : '';
        const alias = typeof req.body.alias === 'string' ? req.body.alias : '';
        const age = typeof req.body.age === 'string' ? req.body.age : '';
        const gender = typeof req.body.gender === 'string' ? req.body.gender : '';
        const birthday = typeof req.body.birthday === 'string' ? req.body.birthday : '';
        const blood = typeof req.body.blood === 'string' ? req.body.blood : '';
        const height = typeof req.body.height === 'string' ? req.body.height : '';
        const weight = typeof req.body.weight === 'string' ? req.body.weight : '';
        const customSections = JSON.stringify(Array.isArray(req.body.custom_sections) ? req.body.custom_sections : []);

        const stmt = db.prepare(`
            UPDATE characters
            SET type = ?,
                name = ?,
                chat_name = ?,
                chat_side = ?,
                theme_color = ?,
                avatar_image = ?,
                memo = ?,
                has_cutin = ?,
                title_tag = ?,
                alias = ?,
                age = ?,
                gender = ?,
                birthday = ?,
                blood = ?,
                height = ?,
                weight = ?,
                custom_sections = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `);

        stmt.run(
            type, name, chatName, chatSide, themeColor,
            avatarImage, memo, hasCutin, titleTag, alias,
            age, gender, birthday, blood, height, weight, customSections,
            req.params.id
        );

        const updated = db.prepare('SELECT * FROM characters WHERE id = ?').get(req.params.id);
        res.json({
            ...updated,
            has_cutin: Boolean(updated.has_cutin),
            custom_sections: JSON.parse(updated.custom_sections || '[]')
        });
    } catch (error) {
        console.error('キャラクター更新エラー:', error);
        res.status(500).json({ error: 'キャラクターの更新に失敗しました' });
    }
});

app.delete('/api/characters/:id', requireAuth, (req, res) => {
    try {
        const ownedChar = db.prepare(`
            SELECT c.id
            FROM characters c
            JOIN novels n ON n.id = c.novel_id
            WHERE c.id = ? AND n.user_id = ?
        `).get(req.params.id, req.user.id);
        if (!ownedChar) {
            return res.status(404).json({ error: '削除対象のキャラクターが見つかりません' });
        }

        db.prepare('DELETE FROM characters WHERE id = ?').run(req.params.id);
        res.json({ success: true });
    } catch (error) {
        console.error('キャラクター削除エラー:', error);
        res.status(500).json({ error: 'キャラクターの削除に失敗しました' });
    }
});

function exportNovelPackage(req, res, requirePublic = false) {
    try {
        const novel = requirePublic
            ? db.prepare('SELECT * FROM novels WHERE id = ?').get(req.params.id)
            : getOwnedNovel(req.params.id, req.user.id);

        if (!novel || (requirePublic && (!Number(novel.is_public) || Number(novel.is_deleted)))) {
            return res.status(404).json({ error: '小説が見つかりません' });
        }

        const charRows = db.prepare('SELECT * FROM characters WHERE novel_id = ? ORDER BY id ASC').all(req.params.id);
        const parsedScript = JSON.parse(novel.script_data || '{"chapters":[]}');
        const rawChapters = Array.isArray(parsedScript.chapters) ? parsedScript.chapters : [];

        const folderName = `novel-${sanitizeFolderName(novel.title)}`;
        const imageBuffers = [];

        const coverParsed = parseBase64Image(novel.cover_image, 'cover');
        if (coverParsed) {
            imageBuffers.push({ filename: coverParsed.filename, buffer: coverParsed.buffer });
        }

        const exportedCharacters = charRows.map(row => {
            const avatarParsed = parseBase64Image(row.avatar_image, `char_${row.id}`);
            if (avatarParsed) {
                imageBuffers.push({ filename: avatarParsed.filename, buffer: avatarParsed.buffer });
            }
            return {
                ...row,
                avatar_image: avatarParsed ? avatarParsed.relativePath : '',
                has_cutin: Boolean(row.has_cutin),
                custom_sections: JSON.parse(row.custom_sections || '[]')
            };
        });

        const exportedChapters = rawChapters.map((ch, chIdx) => {
            const mapBlock = (block, blkIdx) => {
                if (block.type === 'branch') {
                    const mapRoutes = routes => routes.map((route, routeIdx) => {
                        const nextRoute = { ...route };
                        if (Array.isArray(route.items)) {
                            nextRoute.items = route.items.map((item, itemIdx) =>
                                mapBlock(item, `${blkIdx}_${routeIdx}_${itemIdx}`)
                            );
                        }
                        if (Array.isArray(route.blocks)) {
                            nextRoute.blocks = route.blocks.map((item, itemIdx) =>
                                mapBlock(item, `${blkIdx}_${routeIdx}_${itemIdx}`)
                            );
                        }
                        return nextRoute;
                    });
                    return {
                        ...block,
                        ...(Array.isArray(block.routes) ? { routes: mapRoutes(block.routes) } : {}),
                        ...(Array.isArray(block.choices) ? { choices: mapRoutes(block.choices) } : {})
                    };
                }
                if (block.type === 'background') {
                    const rawBg = block.image || block.bg_image || '';
                    const bgParsed = parseBase64Image(rawBg, `bg_${chIdx}_${blkIdx}`);
                    if (bgParsed) {
                        imageBuffers.push({ filename: bgParsed.filename, buffer: bgParsed.buffer });
                        return { ...block, image: bgParsed.relativePath };
                    }
                }
                if (block.type === 'illustration') {
                    const rawIllust = block.image || block.illust_image || '';
                    const illustParsed = parseBase64Image(rawIllust, `illust_${chIdx}_${blkIdx}`);
                    if (illustParsed) {
                        imageBuffers.push({ filename: illustParsed.filename, buffer: illustParsed.buffer });
                        return {
                            ...block,
                            image: illustParsed.relativePath,
                            illust_image: illustParsed.relativePath
                        };
                    }
                }
                return block;
            };

            const nextCh = { ...ch };
            if (Array.isArray(ch.blocks)) {
                nextCh.blocks = ch.blocks.map(mapBlock);
            }
            if (Array.isArray(ch.items)) {
                nextCh.items = ch.items.map(mapBlock);
            }
            return nextCh;
        });

        const standaloneData = {
            novel: {
                id: novel.id,
                title: novel.title,
                subtitle: novel.subtitle,
                author: novel.author,
                genre: novel.genre,
                theme_color: novel.theme_color,
                color_config: novel.color_config || '{}',
                cover_image: coverParsed ? coverParsed.relativePath : ''
            },
            characters: exportedCharacters,
            chapters: exportedChapters
        };

        const viewerHtmlPath = path.join(__dirname, 'public', 'viewer', 'viewer.html');
        const viewerCssPath = path.join(__dirname, 'public', 'viewer', 'viewer.css');
        const viewerJsPath = path.join(__dirname, 'public', 'viewer', 'viewer.js');

        let htmlContent = fs.existsSync(viewerHtmlPath)
            ? fs.readFileSync(viewerHtmlPath, 'utf-8')
            : '<!DOCTYPE html><html lang="ja"><head><meta charset="UTF-8"><title>Novel</title><link rel="stylesheet" href="style.css"></head><body><script src="data.js"></script><script src="script.js"></script></body></html>';

        htmlContent = htmlContent
            .replace(/<link rel="stylesheet" href="\/components\/components\.css">\s*/g, '')
            .replace(/<script src="\/components\/load-components\.js"><\/script>\s*/g, '')
            .replace(/href="viewer\.css"/g, 'href="style.css"')
            .replace(/src="viewer\.js"/g, 'src="data.js"></script>\n    <script src="script.js"');

        const cssContent = fs.existsSync(viewerCssPath)
            ? fs.readFileSync(viewerCssPath, 'utf-8')
            : '';

        const jsContent = fs.existsSync(viewerJsPath)
            ? fs.readFileSync(viewerJsPath, 'utf-8')
            : '';

        const zipEntries = [
            { name: `${folderName}/program/index.html`, data: htmlContent },
            { name: `${folderName}/program/style.css`, data: cssContent },
            { name: `${folderName}/program/data.js`, data: `window.__STANDALONE_NOVEL_DATA__ = ${JSON.stringify(standaloneData, null, 2)};\n` },
            { name: `${folderName}/program/script.js`, data: jsContent },
            ...imageBuffers.map(img => ({
                name: `${folderName}/image/${img.filename}`,
                data: img.buffer
            }))
        ];

        const zipBuffer = buildZipBuffer(zipEntries);
        const fileName = `${folderName}.zip`;

        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`);
        res.send(zipBuffer);
    } catch (error) {
        console.error('パッケージ書き出しエラー:', error);
        if (!res.headersSent) {
            res.status(500).json({ error: 'パッケージの書き出しに失敗しました' });
        }
    }
}

app.get('/api/novels/:id/export', requireAuth, (req, res) => exportNovelPackage(req, res, false));
app.get('/api/public/novels/:id/export', (req, res) => exportNovelPackage(req, res, true));

app.get('/api/tags', requireAuth, (req, res) => {
    try {
        const rows = db.prepare('SELECT tags FROM novels WHERE user_id = ? AND COALESCE(is_deleted, 0) = 0').all(req.user.id);
        const tagCountMap = new Map();

        rows.forEach(row => {
            const raw = row.tags || '';
            raw.split(/[,、\s #＃]+/)
                .map(t => t.trim())
                .filter(Boolean)
                .forEach(tag => {
                    tagCountMap.set(tag, (tagCountMap.get(tag) || 0) + 1);
                });
        });

        const tags = Array.from(tagCountMap.entries())
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ja'));

        res.json(tags);
    } catch (error) {
        console.error('タグ一覧の取得エラー:', error);
        res.status(500).json({ error: 'タグ一覧の取得に失敗しました' });
    }
});

app.put('/api/tags/rename', requireAuth, (req, res) => {
    try {
        const fromTag = typeof req.body.from === 'string' ? req.body.from.replace(/^[#＃]+/, '').trim() : '';
        const toTag = typeof req.body.to === 'string' ? req.body.to.replace(/^[#＃]+/, '').trim() : '';

        if (!fromTag || !toTag) {
            return res.status(400).json({ error: '変更前と変更後のタグ名を指定してください' });
        }

        const rows = db.prepare('SELECT id, tags FROM novels WHERE user_id = ?').all(req.user.id);
        const updateStmt = db.prepare('UPDATE novels SET tags = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?');
        let updatedCount = 0;

        const tx = db.transaction(() => {
            rows.forEach(row => {
                const raw = row.tags || '';
                const parts = raw.split(/[,、\s #＃]+/).map(t => t.trim()).filter(Boolean);
                if (!parts.includes(fromTag)) return;

                const nextParts = [];
                parts.forEach(t => {
                    const mapped = t === fromTag ? toTag : t;
                    if (!nextParts.includes(mapped)) nextParts.push(mapped);
                });

                updateStmt.run(nextParts.join(','), row.id, req.user.id);
                updatedCount += 1;
            });
        });

        tx();
        res.json({ success: true, updatedCount, from: fromTag, to: toTag });
    } catch (error) {
        console.error('タグ一括リネームエラー:', error);
        res.status(500).json({ error: 'タグの一括リネームに失敗しました' });
    }
});

app.get('/api/backup', requireAuth, (req, res) => {
    try {
        const novels = db.prepare('SELECT * FROM novels WHERE user_id = ? ORDER BY sort_order ASC, id ASC').all(req.user.id);
        const characters = db.prepare(`
            SELECT c.*
            FROM characters c
            JOIN novels n ON n.id = c.novel_id
            WHERE n.user_id = ?
            ORDER BY c.id ASC
        `).all(req.user.id);

        const payload = {
            version: 1,
            exported_at: new Date().toISOString(),
            novels,
            characters
        };

        const dateStr = new Date().toISOString().slice(0, 10);
        const fileName = `novel-creator-backup-${dateStr}.json`;

        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`);
        res.send(JSON.stringify(payload, null, 2));
    } catch (error) {
        console.error('バックアップ書き出しエラー:', error);
        res.status(500).json({ error: 'バックアップの作成に失敗しました' });
    }
});

app.post('/api/backup/import', requireAuth, (req, res) => {
    try {
        const novels = Array.isArray(req.body.novels) ? req.body.novels : [];
        const characters = Array.isArray(req.body.characters) ? req.body.characters : [];

        if (novels.length === 0) {
            return res.status(400).json({ error: 'インポートできる作品データがありません' });
        }

        const insertNovel = db.prepare(`
            INSERT INTO novels (
                user_id, title, subtitle, author, genre, theme_color, color_config,
                status, tags, synopsis, cover_image, script_data,
                sort_order, is_deleted, is_public
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const insertChar = db.prepare(`
            INSERT INTO characters (
                novel_id, type, name, chat_name, chat_side, theme_color,
                avatar_image, memo, has_cutin, title_tag, alias,
                age, gender, birthday, blood, height, weight, custom_sections
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const maxRow = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS maxOrder FROM novels WHERE user_id = ?').get(req.user.id);
        let nextOrder = (maxRow ? maxRow.maxOrder : 0) + 1;
        let importedNovels = 0;
        let importedChars = 0;

        const tx = db.transaction(() => {
            const idMap = new Map();

            novels.forEach(n => {
                const info = insertNovel.run(
                    req.user.id,
                    n.title || '無題',
                    n.subtitle || '',
                    n.author || '',
                    n.genre || '未設定',
                    n.theme_color || '#9D4EDD',
                    typeof n.color_config === 'string' ? n.color_config : JSON.stringify(n.color_config || {}),
                    n.status || '未執筆',
                    n.tags || '',
                    n.synopsis || '',
                    n.cover_image || '',
                    typeof n.script_data === 'string' ? n.script_data : JSON.stringify(n.script_data || { chapters: [] }),
                    nextOrder++,
                    Number(n.is_deleted) ? 1 : 0,
                    Number(n.is_public) ? 1 : 0
                );
                const newNovelId = Number(info.lastInsertRowid);
                if (n.id !== undefined && n.id !== null) {
                    idMap.set(String(n.id), newNovelId);
                }
                importedNovels += 1;
            });

            characters.forEach(c => {
                const mappedNovelId = idMap.get(String(c.novel_id));
                if (!mappedNovelId) return;

                insertChar.run(
                    mappedNovelId,
                    c.type === 'prefab' ? 'prefab' : 'person',
                    c.name || '',
                    c.chat_name || '',
                    c.chat_side === 'left' ? 'left' : 'right',
                    c.theme_color || '#818CF8',
                    c.avatar_image || '',
                    c.memo || '',
                    c.has_cutin ? 1 : 0,
                    c.title_tag || '',
                    c.alias || '',
                    c.age || '',
                    c.gender || '',
                    c.birthday || '',
                    c.blood || '',
                    c.height || '',
                    c.weight || '',
                    typeof c.custom_sections === 'string' ? c.custom_sections : JSON.stringify(c.custom_sections || [])
                );
                importedChars += 1;
            });
        });

        tx();
        res.status(201).json({ success: true, importedNovels, importedChars });
    } catch (error) {
        console.error('バックアップ読み込みエラー:', error);
        res.status(500).json({ error: 'バックアップの読み込みに失敗しました' });
    }
});

app.post('/api/feedback', requireAuth, (req, res) => {
    try {
        const category = typeof req.body.category === 'string' && req.body.category.trim()
            ? req.body.category.trim().slice(0, 30)
            : '評価・感想';
        const rawRating = Number(req.body.rating);
        const rating = Number.isInteger(rawRating) && rawRating >= 1 && rawRating <= 5 ? rawRating : null;
        const message = typeof req.body.message === 'string' ? req.body.message.trim().slice(0, 1000) : '';

        if (!message) {
            return res.status(400).json({ error: 'メッセージを入力してください' });
        }

        const info = db.prepare(`
            INSERT INTO feedbacks (user_id, username, category, rating, message)
            VALUES (?, ?, ?, ?, ?)
        `).run(req.user.id, req.user.username, category, rating, message);

        res.status(201).json({ success: true, id: Number(info.lastInsertRowid) });
    } catch (error) {
        console.error('フィードバック送信エラー:', error);
        res.status(500).json({ error: '送信に失敗しました' });
    }
});

app.get('/api/feedback', requireAuth, (req, res) => {
    try {
        if (req.user.username !== FEEDBACK_ADMIN_USERNAME) {
            return res.status(403).json({ error: '閲覧する権限がありません' });
        }

        const rows = db.prepare(`
            SELECT id, username, category, rating, message, created_at
            FROM feedbacks
            ORDER BY id DESC
        `).all();

        res.json({ feedbacks: rows });
    } catch (error) {
        console.error('フィードバック取得エラー:', error);
        res.status(500).json({ error: '取得に失敗しました' });
    }
});

app.delete('/api/feedback/:id', requireAuth, (req, res) => {
    try {
        if (req.user.username !== FEEDBACK_ADMIN_USERNAME) {
            return res.status(403).json({ error: '削除する権限がありません' });
        }

        const info = db.prepare('DELETE FROM feedbacks WHERE id = ?').run(req.params.id);
        if (info.changes === 0) {
            return res.status(404).json({ error: '対象のフィードバックが見つかりません' });
        }

        res.json({ success: true });
    } catch (error) {
        console.error('フィードバック削除エラー:', error);
        res.status(500).json({ error: '削除に失敗しました' });
    }
});

app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ error: '不正なJSON形式です' });
    }
    next(err);
});

app.listen(PORT, () => {
    console.log(`サーバーが起動しました: http://localhost:${PORT}`);
});
