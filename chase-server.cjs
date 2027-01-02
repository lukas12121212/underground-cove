// chase-server.cjs — tiny WebSocket relay for Underground Cove CHASE coop.
// No dependencies. Relay only: clients send their state, we fan it out.
// Run: node chase-server.cjs  (PORT env, default 8090)
const http = require('http');
const crypto = require('crypto');
const PORT = process.env.PORT || 8090;

let nextId = 1;
const clients = new Map(); // id -> {id, ws, room, x, y, z, hp, alive, frame, face, moving}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.url === '/health') {
    const rooms = {};
    for (const c of clients.values()) rooms[c.room] = (rooms[c.room] || 0) + 1;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, players: clients.size, rooms }));
  }
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Underground Cove chase coop server');
});

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  socket.setNoDelay(true);
  const c = { id: nextId++, ws: socket, room: 'cove', x: 0, y: 0, z: 0, hp: 100, alive: true, frame: 0, face: 1, moving: false, level: 0, buf: Buffer.alloc(0) };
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
