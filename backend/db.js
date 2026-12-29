/**
 * Astrojit Database Adapter
 * Supports PostgreSQL via DATABASE_URL with seamless in-memory cache and write-through persistence.
 * Also provides automatic fallback to local persistent JSON file (astrojit_db.json) if DATABASE_URL is not set.
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = process.env.DATABASE_FILE || (process.env.DATABASE_URL && process.env.DATABASE_URL.endsWith('.json') ? path.resolve(process.env.DATABASE_URL) : path.join(DATA_DIR, 'astrojit_db.json'));

if (!fs.existsSync(DATA_DIR)) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch (e) {
    // ignore
  }
}

const defaultCompanyAdmin = {
  id: 'company-jit',
  username: 'jit_admin',
  name: 'Astrojit (JIT)',
  mobile: 'jit_admin',
  email: 'admin@astrojit.com',
  role: 'company',
  adminLevel: 'super_admin',
  isPrimaryRoot: true,
  status: 'active',
  passwordHash: bcrypt.hashSync('Jishnuinfotech@123', 8),
  createdBy: 'system',
};

// Initial DB Schema (Production - Strictly only jit_admin root super admin, no demo data)
const defaultDb = {
  clients: [],
  astrologers: [],
  vendors: [],
  company: { ...defaultCompanyAdmin },
  companyAdmins: [{ ...defaultCompanyAdmin }],
  products: [],
  consultations: [],
  matchmakingRequests: [],
  appointments: [],
  subscribers: [],
  familyMembers: [],
  matrimonyProfiles: [],
  matrimonyInterests: [],
  matrimonyShortlists: [],
};

const COLLECTIONS = [
  'company',
  'companyAdmins',
  'clients',
  'astrologers',
  'vendors',
  'products',
  'consultations',
  'matchmakingRequests',
  'appointments',
  'subscribers',
  'familyMembers',
  'matrimonyProfiles',
  'matrimonyInterests',
  'matrimonyShortlists',
];

// In-memory working cache
let memoryDb = null;
let pool = null;
let isPgConnected = false;
let pgConnectionError = null;

// Determine if PostgreSQL DATABASE_URL is provided
const rawDbUrl = process.env.DATABASE_URL || '';
const isPostgresUrl = rawDbUrl.startsWith('postgres://') || rawDbUrl.startsWith('postgresql://');

if (isPostgresUrl) {
  const isLocalhost = rawDbUrl.includes('localhost') || rawDbUrl.includes('127.0.0.1');
  pool = new Pool({
    connectionString: rawDbUrl,
    ssl: isLocalhost ? false : { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 8000,
  });

  pool.on('error', (err) => {
    console.error('[PostgreSQL] Unexpected pool client error:', err.message);
  });
}

/**
 * Reads local JSON file as backup or initial bootstrap
 */
function readLocalFileDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      for (const col of COLLECTIONS) {
        if (col === 'company') {
          if (!parsed.company) parsed.company = { ...defaultDb.company };
        } else if (!Array.isArray(parsed[col])) {
          parsed[col] = [];
        }
      }
      return parsed;
    }
  } catch (err) {
    console.warn('[DB] Error reading local JSON fallback:', err.message);
  }
  return JSON.parse(JSON.stringify(defaultDb));
}

/**
 * Writes local JSON file asynchronously (debounced, compact, atomic rename) so
 * large DB payloads never block Node's single-threaded event loop during searches.
 */
let localSaveTimeout = null;
let localWriteInFlight = false;
let localWriteDirty = false;
let lastSavedJsonByKey = new Map();

function snapshotSavedKeys(data) {
  if (!data || typeof data !== 'object') return;
  for (const col of Object.keys(data)) {
    if (data[col] !== undefined) {
      try {
        lastSavedJsonByKey.set(col, JSON.stringify(data[col]));
      } catch {
        // ignore unserializable keys
      }
    }
  }
}

function writeLocalFileDbSync(data) {
  try {
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data), 'utf-8');
    } catch (e2) {
      console.error('[DB] Error writing local JSON backup:', e2.message);
    }
  }
}

async function flushLocalFileAsync() {
  if (localWriteInFlight || !memoryDb) return;
  localWriteInFlight = true;
  localWriteDirty = false;
  try {
    const payload = JSON.stringify(memoryDb);
    const tmpFile = `${DB_FILE}.tmp`;
    await fs.promises.writeFile(tmpFile, payload, 'utf-8');
    await fs.promises.rename(tmpFile, DB_FILE);
  } catch (err) {
    try {
      await fs.promises.writeFile(DB_FILE, JSON.stringify(memoryDb), 'utf-8');
    } catch (e2) {
      console.error('[DB] Async local JSON write error:', e2.message);
    }
  } finally {
    localWriteInFlight = false;
    if (localWriteDirty) {
      scheduleLocalFileWrite();
    }
  }
}

function scheduleLocalFileWrite() {
  localWriteDirty = true;
  if (localSaveTimeout) return;
  localSaveTimeout = setTimeout(() => {
    localSaveTimeout = null;
    flushLocalFileAsync();
  }, 250);
}

/**
 * Initializes database connection, creates tables if missing, and hydrates memory cache.
 */
async function initDb() {
  // Always initialize memoryDb with local file first for immediate availability
  if (!memoryDb) {
    memoryDb = readLocalFileDb();
  }

  if (!pool) {
    snapshotSavedKeys(memoryDb);
    console.log('[DB] No PostgreSQL DATABASE_URL detected. Running on persistent local storage:', DB_FILE);
    seedInitialData();
    return true;
  }

  console.log('[PostgreSQL] Connecting to database specified in DATABASE_URL...');
  try {
    const client = await pool.connect();
    try {
      // 1. Create storage table if it does not exist
      await client.query(`
        CREATE TABLE IF NOT EXISTS astrojit_store (
          key VARCHAR(100) PRIMARY KEY,
          data JSONB NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // 2. Fetch existing records
      const res = await client.query('SELECT key, data FROM astrojit_store;');
      if (res.rows && res.rows.length > 0) {
        // Hydrate ALL collections from PostgreSQL (including activityLogs, subscriptionPlans, coupons, festivalGreetingsConfig, etc.)
        const pgData = {};
        for (const row of res.rows) {
          pgData[row.key] = row.data;
          memoryDb[row.key] = row.data;
        }

        for (const col of COLLECTIONS) {
          if (pgData[col] !== undefined) {
            memoryDb[col] = pgData[col];
          } else if (memoryDb[col] === undefined) {
            memoryDb[col] = col === 'company' ? { ...defaultDb.company } : [];
          }
        }
        console.log(`[PostgreSQL] Successfully loaded ${res.rows.length} collections from PostgreSQL store.`);
        snapshotSavedKeys(memoryDb);
      } else {
        // First run on new PostgreSQL database: seed ALL existing local collections to PostgreSQL
        console.log('[PostgreSQL] astrojit_store is empty. Migrating local data to PostgreSQL...');
        const allKeys = Array.from(new Set([...COLLECTIONS, ...Object.keys(memoryDb || {})]));
        for (const col of allKeys) {
          const val = memoryDb[col] !== undefined ? memoryDb[col] : (col === 'company' ? defaultDb.company : []);
          await client.query(`
            INSERT INTO astrojit_store (key, data, updated_at)
            VALUES ($1, $2, CURRENT_TIMESTAMP)
            ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP;
          `, [col, JSON.stringify(val)]);
        }
        snapshotSavedKeys(memoryDb);
        console.log('[PostgreSQL] Migration of local data to PostgreSQL complete.');
      }

      isPgConnected = true;
      pgConnectionError = null;
      console.log('[PostgreSQL] Connected and synchronized successfully via DATABASE_URL.');
    } finally {
      client.release();
    }
  } catch (err) {
    isPgConnected = false;
    pgConnectionError = err.message;
    console.error('[PostgreSQL] Connection failed:', err.message);
    console.log('[PostgreSQL] Falling back to local file storage for continuity.');
  }

  seedInitialData();
  return isPgConnected;
}

/**
 * Synchronous readDb for zero-refactor compatibility with server.js endpoints
 */
function readDb() {
  if (!memoryDb) {
    memoryDb = readLocalFileDb();
  }
  for (const col of COLLECTIONS) {
    if (col === 'company') {
      if (!memoryDb.company) memoryDb.company = { ...defaultDb.company };
    } else if (!Array.isArray(memoryDb[col])) {
      memoryDb[col] = [];
    }
  }
  return memoryDb;
}

// Write debounce queue with dirty-collection diffing (only changed collections hit PostgreSQL!)
let saveTimeout = null;
let pgFlushInFlight = false;
let pendingCollectionPayloads = new Map(); // col -> serialized JSON string

/**
 * Synchronous writeDb with instant memory update, non-blocking local write,
 * and dirty-only PostgreSQL persistence (never re-uploads unchanged collections).
 */
function writeDb(data) {
  memoryDb = data;
  const allKeys = Array.from(new Set([...COLLECTIONS, ...Object.keys(data || {})]));
  let anyChanged = false;

  for (const col of allKeys) {
    if (data[col] === undefined) continue;
    let serialized;
    try {
      serialized = JSON.stringify(data[col]);
    } catch {
      continue;
    }
    if (lastSavedJsonByKey.get(col) !== serialized) {
      anyChanged = true;
      lastSavedJsonByKey.set(col, serialized);
      if (pool && isPgConnected) {
        pendingCollectionPayloads.set(col, serialized);
      }
    }
  }

  if (anyChanged || !fs.existsSync(DB_FILE)) {
    scheduleLocalFileWrite();
  }

  if (pool && isPgConnected && pendingCollectionPayloads.size > 0) {
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(flushPendingToPostgres, 150);
  }
}

async function flushPendingToPostgres() {
  if (!pool || !isPgConnected || pgFlushInFlight || pendingCollectionPayloads.size === 0) return;
  pgFlushInFlight = true;
  const batch = Array.from(pendingCollectionPayloads.entries());
  pendingCollectionPayloads.clear();

  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const [col, serialized] of batch) {
        await client.query(`
          INSERT INTO astrojit_store (key, data, updated_at)
          VALUES ($1, $2, CURRENT_TIMESTAMP)
          ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP;
        `, [col, serialized]);
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      // Re-queue failed items unless newer values already arrived
      for (const [col, serialized] of batch) {
        if (!pendingCollectionPayloads.has(col)) pendingCollectionPayloads.set(col, serialized);
      }
      console.error('[PostgreSQL] Error writing collections to PostgreSQL:', err.message);
    } finally {
      client.release();
    }
  } catch (err) {
    for (const [col, serialized] of batch) {
      if (!pendingCollectionPayloads.has(col)) pendingCollectionPayloads.set(col, serialized);
    }
    console.error('[PostgreSQL] Failed to acquire client for saving:', err.message);
  } finally {
    pgFlushInFlight = false;
    if (pendingCollectionPayloads.size > 0) {
      saveTimeout = setTimeout(flushPendingToPostgres, 300);
    }
  }
}

// Guarantee pending in-memory edits are flushed safely on graceful shutdown / deploy restart
function flushBeforeExit() {
  try {
    if (localSaveTimeout) {
      clearTimeout(localSaveTimeout);
      localSaveTimeout = null;
    }
    if (memoryDb && localWriteDirty) {
      localWriteDirty = false;
      writeLocalFileDbSync(memoryDb);
    }
  } catch {
    // ignore shutdown write errors
  }
}
process.once('beforeExit', flushBeforeExit);
process.once('SIGINT', () => { flushBeforeExit(); process.exit(0); });
process.once('SIGTERM', () => { flushBeforeExit(); process.exit(0); });

/**
 * Ensures company admin and required arrays are initialized
 */
function seedInitialData() {
  const db = readDb();
  let modified = false;

  // 1. Enforce root Company Super Admin credentials: jit_admin / Jishnuinfotech@123
  if (!db.company) {
    db.company = { ...defaultCompanyAdmin };
    modified = true;
  } else {
    if (db.company.username !== 'jit_admin') {
      db.company.username = 'jit_admin';
      db.company.mobile = 'jit_admin';
      modified = true;
    }
    if (!bcrypt.compareSync('Jishnuinfotech@123', db.company.passwordHash)) {
      db.company.passwordHash = bcrypt.hashSync('Jishnuinfotech@123', 8);
      modified = true;
    }
    if (db.company.adminLevel !== 'super_admin' || !db.company.id || !db.company.isPrimaryRoot) {
      db.company.id = 'company-jit';
      db.company.adminLevel = 'super_admin';
      db.company.isPrimaryRoot = true;
      db.company.status = 'active';
      modified = true;
    }
  }

  // 2. Ensure companyAdmins collection exists and contains primary root super admin
  if (!Array.isArray(db.companyAdmins)) {
    db.companyAdmins = [];
    modified = true;
  }

  const rootIdx = db.companyAdmins.findIndex(
    (a) => a && (a.id === 'company-jit' || a.isPrimaryRoot || String(a.username || '').toLowerCase() === 'jit_admin')
  );
  if (rootIdx === -1) {
    db.companyAdmins.unshift({
      ...db.company,
      id: 'company-jit',
      role: 'company',
      adminLevel: 'super_admin',
      isPrimaryRoot: true,
      status: 'active',
      createdAt: db.company.createdAt || new Date().toISOString(),
    });
    modified = true;
  } else {
    const existingRoot = db.companyAdmins[rootIdx];
    const mergedRoot = {
      ...db.company,
      ...existingRoot,
      id: 'company-jit',
      username: 'jit_admin',
      mobile: 'jit_admin',
      role: 'company',
      adminLevel: 'super_admin',
      isPrimaryRoot: true,
      status: 'active',
      passwordHash: db.company.passwordHash,
    };
    if (JSON.stringify(existingRoot) !== JSON.stringify(mergedRoot)) {
      db.companyAdmins[rootIdx] = mergedRoot;
      modified = true;
    }
  }

  // Normalize any other admin entries missing defaults
  db.companyAdmins = db.companyAdmins.map((a, idx) => {
    const level = a.adminLevel === 'super_admin' ? 'super_admin' : 'admin';
    const normStatus = a.status === 'disabled' ? 'disabled' : 'active';
    const nextId = a.id || `company-admin-${idx + 1}`;
    if (a.role !== 'company' || a.adminLevel !== level || a.status !== normStatus || a.id !== nextId) {
      modified = true;
      return { ...a, id: nextId, role: 'company', adminLevel: level, status: normStatus };
    }
    return a;
  });

  // 3. Ensure all collections exist as arrays
  for (const col of COLLECTIONS) {
    if (col !== 'company' && !Array.isArray(db[col])) {
      db[col] = [];
      modified = true;
    }
  }

  if (modified) {
    writeDb(db);
  }
}

// Initial bootstrap (export readiness promise so API routes wait for PostgreSQL hydration on cold boot)
readDb();
const dbReadyPromise = initDb().catch((e) => {
  console.error('[DB] Initial bootstrap error:', e);
  return false;
});

module.exports = {
  readDb,
  writeDb,
  initDb,
  dbReadyPromise,
  seedInitialData,
  pool,
  isPgConnected: () => isPgConnected,
  getPgStatus: () => ({
    configured: isPostgresUrl,
    connected: isPgConnected,
    error: pgConnectionError,
    activeCollections: COLLECTIONS.length,
    dbFile: DB_FILE
  })
};
