// chase-server.cjs — Underground Cove COOP server: room relay + MATCHMAKING QUEUE.
// Viewers/streamers join a global queue (2 or 4 party size); when a lobby fills,
// everyone gets the same seed and descends together. Cancel anytime; the same
// browser (pid) can never hold two queue slots at once.
// No dependencies. Run: node chase-server.cjs  (PORT env, default 8090)
const http = require('http');
const crypto = require('crypto');
const PORT = process.env.PORT || 8090;

let nextId = 1;
const clients = new Map(); // id -> {id, ws, room, x, y, hp, alive, ...}
const queue = [];          // ids waiting for a match
const lobbies = new Map(); // matchId -> { ids:Set, startedAt, seed, level }

// queue tick: group waiters by (size), start a lobby when full or after 20s (min 2)
setInterval(() => {
  const now = Date.now();
  // prune stale waiters (no heartbeat for 15s)
  for (let i = queue.length - 1; i >= 0; i--) {
    const q = clients.get(queue[i]);
    if (!q || q.ws.destroyed || now - (q.lastSeen || 0) > 15000) queue.splice(i, 1);
  }
  // ghost shield: one slot per browser pid (newest wins)
  const newestByPid = new Map();
  for (const id of queue) {
    const q = clients.get(id); if (!q) continue;
    const prev = newestByPid.get(q.pid);
    if (!prev || (clients.get(prev)?.joinT || 0) < (q.joinT || 0)) newestByPid.set(q.pid, id);
  }
  const active = queue.filter(id => newestByPid.get(clients.get(id)?.pid) === id);
  // group by wanted size AND private code; MULTIPLE lobbies can start in the
  // same tick — different groups fill independently (industry standard)
  const groups = new Map();
  for (const id of active) {
    const q = clients.get(id); if (!q) continue;
    const key = (q.wantSize || 4) + ':' + (q.code || '');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(id);
  }
  const started = [];
  for (const [size, ids] of groups) {
    const oldest = Math.min(...ids.map(id => clients.get(id)?.joinT || now));
    if (ids.length >= size || (ids.length >= 2 && now - oldest > 20000)) {
      const roster = ids.slice(0, Math.min(size, ids.length));
      for (const id of roster) { const qi = queue.indexOf(id); if (qi >= 0) queue.splice(qi, 1); }
      started.push([roster, size]);
    }
  }
  for (const [roster, size, key] of started) {
    const matchId = 'm' + Date.now() + Math.floor(Math.random() * 999);
    const seed = 1337 + Math.floor(Math.random() * 900000);
    const ids = new Set(roster);
    lobbies.set(matchId, { ids, startedAt: now, seed, level: 0 });
    let i = 0;
    for (const id of roster) {
      const c = clients.get(id); if (!c) continue;
      c.matchId = matchId;
      send(c.ws, { t: 'start', level: 0, seed, youAre: c.id, matchId, size });
      i++;
    }
    console.log('lobby started', matchId, 'size', size);
  }
  // queue position updates — position within YOUR group only
  for (const [key, ids] of groups) {
    const size = parseInt(key, 10);
    ids.forEach((id, idx) => {
      const c = clients.get(id); if (!c) return;
      if (started.some(([r]) => r.includes(id))) return;
      send(c.ws, { t: 'queued', pos: idx + 1, size, need: Math.max(0, size - ids.length), inQueue: queue.length });
    });
  }
}, 1000);

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.url === '/health') {
    const now = Date.now();
    const live = [];
    for (const [matchId, m] of lobbies) {
      const roster = [...m.ids].map(id => clients.get(id)).filter(Boolean);
      if (!roster.length || now - m.startedAt > 30 * 60000) { lobbies.delete(matchId); continue; }
      live.push({ id: matchId.slice(-4), players: roster.length, age: Math.round((now - m.startedAt) / 1000), names: roster.slice(0, 6).map(p => p.name) });
    }
    const waiting = {};
    for (const id of queue) { const q = clients.get(id); if (q) waiting[q.wantSize || 4] = (waiting[q.wantSize || 4] || 0) + 1; }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, players: clients.size, queue: queue.length, waiting, lobbies: live }));
  }
  // serve the game files from this same origin (Render: one URL for everything)
  const fs = require('fs');
  const path = require('path');
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/chase.html';
  const file = path.join(__dirname, p);
  if (file.startsWith(__dirname)) {
    const mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' };
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
    return;
  }
  res.writeHead(403); res.end();
});

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  socket.setNoDelay(true);
  const c = { id: nextId++, ws: socket, room: 'cove', x: 0, y: 0, hp: 100, alive: true, frame: 0, face: 1, moving: false, level: 0, buf: Buffer.alloc(0), pid: null, lastSeen: Date.now() };
  clients.set(c.id, c);
  send(c.ws, { t: 'welcome', id: c.id });

  socket.on('data', chunk => {
    c.buf = Buffer.concat([c.buf, chunk]);
    let frame;
    while ((frame = readFrame(c.buf))) {
      if (frame.op === 0x8) { socket.destroy(); return; }
      if (frame.op === 0x9) sendFrame(socket, 0xA, frame.payload);
      if (frame.op === 0x1) {
        try { handle(c, JSON.parse(frame.payload.toString())); } catch (e) { }
      }
      c.buf = c.buf.slice(frame.total);
    }
  });
  socket.on('close', () => { clients.delete(c.id); broadcastRoom(c.room, { t: 'leave', id: c.id }); });
});

function handle(c, m) {
  switch (m.t) {
    case 'ping':
      c.lastSeen = Date.now();
      break;
    case 'queue': { // join the matchmaking queue (deduped per browser pid)
      c.lastSeen = Date.now();
      c.pid = String(m.pid || c.id);
      c.wantSize = (m.size === 2 || m.size === 4) ? m.size : 4;
      c.code = (m.code || 'COVE').toUpperCase().slice(0, 6);
      c.joinT = Date.now();
      // ONE SLOT PER PID: remove every older ghost of the same browser
      for (const o of [...clients.values()]) {
        if (o !== c && o.pid === c.pid) {
          const qi = queue.indexOf(o.id); if (qi >= 0) queue.splice(qi, 1);
          if (o.matchId) { const l = lobbies.get(o.matchId); if (l) l.ids.delete(o.id); }
          try { o.ws.destroy(); } catch (e) { }
          clients.delete(o.id);
        }
      }
      if (!queue.includes(c.id)) queue.push(c.id);
      send(c.ws, { t: 'queued', pos: queue.length, size: c.wantSize, need: Math.max(1, c.wantSize - queue.length) });
      break;
    }
    case 'cancel': { // leave the queue
      c.lastSeen = Date.now();
      const qi = queue.indexOf(c.id); if (qi >= 0) queue.splice(qi, 1);
      send(c.ws, { t: 'cancelled' });
      break;
    }
    case 'state':
      Object.assign(c, { x: +m.x || c.x, y: +m.y || c.y, z: +m.z || 0, hp: +m.hp, alive: !!m.alive, frame: +m.frame || 0, face: m.face || 1, moving: !!m.moving, level: +m.level || 0, aim: m.aim || 0, atkT: +m.atkT || 0 });
      for (const o of clients.values())
        if (o !== c && o.room === c.room) send(o.ws, { t: 'state', id: c.id, x: c.x, y: c.y, hp: c.hp, alive: c.alive, face: c.face, moving: c.moving, aim: c.aim, atkT: c.atkT });
      break;
    case 'boss': // relay boss state (host simulates, others render)
      for (const o of clients.values())
        if (o !== c && o.room === c.room) send(o.ws, { t: 'boss', x: m.x, y: m.y, hp: m.hp, aggro: m.aggro, awake: m.awake, frame: m.frame });
      break;
    case 'ping': // heartbeat — keep the Render connection warm
      break;
    case 'hit': // relay a melee/lightning hit: target client decides its own damage
      for (const o of clients.values())
        if (o !== c && o.room === c.room && o.id === m.targetId) send(o.ws, { t: 'hit', by: c.id, dmg: m.dmg || 20 });
      break;
    case 'level':
      for (const o of clients.values())
        if (o !== c && o.room === c.room) send(o.ws, { t: 'level', level: m.level, seed: m.seed });
      break;
    case 'room': {
      c.room = (m.room || 'COVE').toUpperCase().slice(0, 6);
      c.name = (m.name || 'knight').slice(0, 12);
      // lobby size: 2 or 4 (streamer sets it; viewers join the same code)
      if (m.size === 2 || m.size === 4) c.wantSize = m.size;
      const room = [...clients.values()].filter(o => o.room === c.room);
      // first joiner = host
      const hostId = room[0].id;
      broadcastRoom(c.room, { t: 'joined', id: c.id });
      for (const o of room) {
        send(o.ws, { t: 'room', room: c.room, host: o.id === hostId, count: room.length, size: room[0].wantSize || 4,
          peers: room.filter(q => q !== o).map(q => ({ id: q.id, name: q.name, x: q.x, y: q.y, alive: q.alive })) });
      }
      break;
    }
    case 'start': { // host only: everyone gets same seed + level + same character
      const room = [...clients.values()].filter(o => o.room === c.room);
      if (c.id !== room[0].id) break;
      const seed = 1000 + Math.floor(Math.random() * 90000);
      for (const o of room) send(o.ws, { t: 'start', level: 0, seed, youAre: o.id });
      break;
    }
  }
}
function broadcastRoom(room, obj) {
  const s = JSON.stringify(obj);
  for (const c of clients.values()) if (c.room === room) sendFrame(c.ws, 0x1, Buffer.from(s));
}
function send(ws, obj) { sendFrame(ws, 0x1, Buffer.from(JSON.stringify(obj))); }

function readFrame(buf) {
  if (buf.length < 2) return null;
  const op = buf[0] & 0x0f;
  const masked = (buf[1] & 0x80) !== 0;
  let len = buf[1] & 0x7f, off = 2;
  if (len === 126) { if (buf.length < 4) return null; len = buf.readUInt16BE(2); off = 4; }
  else if (len === 127) { if (buf.length < 10) return null; return null; }
  if (buf.length < off + len + (masked ? 4 : 0)) return null;
  let payload;
  if (masked) {
    const mask = buf.slice(off, off + 4);
    payload = buf.slice(off + 4, off + 4 + len);
    for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
  } else payload = buf.slice(off, off + len);
  return { op, payload, total: off + (masked ? 4 : 0) + len };
}
function sendFrame(socket, op, payload) {
  if (socket.destroyed) return;
  const len = payload.length;
  let header;
  if (len < 126) header = Buffer.from([0x80 | op, len]);
  else { header = Buffer.alloc(4); header[0] = 0x80 | op; header[1] = 126; header.writeUInt16BE(len, 2); }
  try { socket.write(Buffer.concat([header, payload])); } catch (e) { }
}

server.listen(PORT, () => console.log('chase coop server on :' + PORT));
