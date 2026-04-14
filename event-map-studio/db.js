const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let cache = null;

function load() {
  if (cache) return cache;
  if (fs.existsSync(DB_FILE)) {
    try {
      cache = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    } catch (e) {
      console.error('[db] failed to parse db.json, starting fresh', e);
      cache = { workspaces: {} };
    }
  } else {
    cache = { workspaces: {} };
  }
  if (!cache.workspaces) cache.workspaces = {};
  return cache;
}

let writeTimer = null;
function persist() {
  if (writeTimer) return;
  writeTimer = setTimeout(() => {
    writeTimer = null;
    try {
      const tmp = DB_FILE + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(cache, null, 2));
      fs.renameSync(tmp, DB_FILE);
    } catch (e) {
      console.error('[db] write failed', e);
    }
  }, 200);
}

function upsertWorkspace(ws) {
  load();
  cache.workspaces[ws.id] = ws;
  persist();
}

function getWorkspace(id) {
  load();
  return cache.workspaces[id] || null;
}

function listWorkspaces() {
  load();
  return Object.values(cache.workspaces).map(w => ({
    id: w.id,
    name: w.name,
    createdAt: w.createdAt
  }));
}

module.exports = { upsertWorkspace, getWorkspace, listWorkspaces };
