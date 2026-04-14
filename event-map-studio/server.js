const express = require('express');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const { Server } = require('socket.io');

const db = require('./db');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  maxHttpBufferSize: 2 * 1024 * 1024
});

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const newId = (prefix = 'id') =>
  prefix + '_' + crypto.randomBytes(8).toString('hex');

// ------- REST API -------

// Create workspace
app.post('/api/workspaces', (req, res) => {
  const name = String(req.body?.name || 'Untitled Event').slice(0, 120);
  const ws = {
    id: newId('ws'),
    name,
    inviteToken: crypto.randomBytes(12).toString('hex'),
    createdAt: Date.now(),
    objects2d: [],
    objects3d: [],
    comments: [],
    settings: {
      groundWidth: 80,
      groundDepth: 60,
      groundColor: '#1f2937'
    }
  };
  db.upsertWorkspace(ws);
  res.json({ id: ws.id, inviteToken: ws.inviteToken, name: ws.name });
});

// Read workspace (token-gated)
app.get('/api/workspaces/:id', (req, res) => {
  const ws = db.getWorkspace(req.params.id);
  if (!ws) return res.status(404).json({ error: 'not found' });
  if (req.query.token !== ws.inviteToken) {
    return res.status(403).json({ error: 'invalid token' });
  }
  res.json(ws);
});

app.get('/healthz', (_req, res) => res.json({ ok: true }));

// ------- Socket.IO -------

function presenceOf(roomId) {
  const room = io.sockets.adapter.rooms.get(roomId) || new Set();
  const users = [];
  for (const sid of room) {
    const s = io.sockets.sockets.get(sid);
    if (s && s.data && s.data.user) users.push(s.data.user);
  }
  return users;
}

io.on('connection', (socket) => {
  let ws = null;

  socket.on('join', ({ workspaceId, token, name, color }, cb) => {
    const w = db.getWorkspace(workspaceId);
    if (!w || w.inviteToken !== token) {
      cb && cb({ ok: false, error: 'invalid workspace or token' });
      return;
    }
    ws = w;
    const user = {
      id: socket.id,
      name: String(name || 'Guest').slice(0, 32),
      color: color || '#fbbf24'
    };
    socket.data.user = user;
    socket.join(ws.id);
    cb && cb({ ok: true, state: ws, you: user });
    io.to(ws.id).emit('presence', presenceOf(ws.id));
  });

  socket.on('cursor', (payload) => {
    if (!ws) return;
    socket.to(ws.id).emit('cursor', {
      userId: socket.id,
      name: socket.data.user?.name,
      color: socket.data.user?.color,
      ...payload
    });
  });

  socket.on('object:add', ({ view, object } = {}, cb) => {
    if (!ws || !object) return;
    object.id = object.id || newId('obj');
    object.createdAt = Date.now();
    object.createdBy = socket.data.user?.name;
    const list = view === '3d' ? ws.objects3d : ws.objects2d;
    list.push(object);
    db.upsertWorkspace(ws);
    io.to(ws.id).emit('object:add', { view, object });
    cb && cb({ ok: true, id: object.id });
  });

  socket.on('object:update', ({ view, object } = {}) => {
    if (!ws || !object || !object.id) return;
    const list = view === '3d' ? ws.objects3d : ws.objects2d;
    const idx = list.findIndex((o) => o.id === object.id);
    if (idx === -1) return;
    list[idx] = { ...list[idx], ...object };
    db.upsertWorkspace(ws);
    socket.to(ws.id).emit('object:update', { view, object: list[idx] });
  });

  socket.on('object:delete', ({ view, id } = {}) => {
    if (!ws || !id) return;
    const list = view === '3d' ? ws.objects3d : ws.objects2d;
    const idx = list.findIndex((o) => o.id === id);
    if (idx === -1) return;
    list.splice(idx, 1);
    db.upsertWorkspace(ws);
    io.to(ws.id).emit('object:delete', { view, id });
  });

  socket.on('comment:add', ({ comment } = {}, cb) => {
    if (!ws || !comment) return;
    comment.id = newId('cmt');
    comment.author = socket.data.user?.name || 'Guest';
    comment.color = socket.data.user?.color || '#fbbf24';
    comment.createdAt = Date.now();
    comment.resolved = false;
    comment.replies = [];
    comment.text = String(comment.text || '').slice(0, 2000);
    ws.comments.push(comment);
    db.upsertWorkspace(ws);
    io.to(ws.id).emit('comment:add', comment);
    cb && cb({ ok: true, id: comment.id });
  });

  socket.on('comment:reply', ({ commentId, text } = {}) => {
    if (!ws || !commentId) return;
    const c = ws.comments.find((x) => x.id === commentId);
    if (!c) return;
    const reply = {
      id: newId('rpl'),
      author: socket.data.user?.name || 'Guest',
      color: socket.data.user?.color || '#fbbf24',
      text: String(text || '').slice(0, 2000),
      createdAt: Date.now()
    };
    c.replies = c.replies || [];
    c.replies.push(reply);
    db.upsertWorkspace(ws);
    io.to(ws.id).emit('comment:reply', { commentId, reply });
  });

  socket.on('comment:resolve', ({ commentId, resolved } = {}) => {
    if (!ws || !commentId) return;
    const c = ws.comments.find((x) => x.id === commentId);
    if (!c) return;
    c.resolved = !!resolved;
    db.upsertWorkspace(ws);
    io.to(ws.id).emit('comment:update', c);
  });

  socket.on('comment:delete', ({ commentId } = {}) => {
    if (!ws || !commentId) return;
    const idx = ws.comments.findIndex((x) => x.id === commentId);
    if (idx === -1) return;
    ws.comments.splice(idx, 1);
    db.upsertWorkspace(ws);
    io.to(ws.id).emit('comment:delete', { commentId });
  });

  socket.on('settings:update', ({ settings } = {}) => {
    if (!ws || !settings) return;
    ws.settings = { ...ws.settings, ...settings };
    db.upsertWorkspace(ws);
    io.to(ws.id).emit('settings:update', { settings: ws.settings });
  });

  socket.on('disconnect', () => {
    if (!ws) return;
    io.to(ws.id).emit('presence', presenceOf(ws.id));
  });
});

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
server.listen(PORT, HOST, () => {
  console.log(`[event-map-studio] listening on http://${HOST}:${PORT}`);
});
