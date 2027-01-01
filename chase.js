// DARK HOLLOW CHASE — story mode: SOLO or ONLINE COOP (real multiplayer).
// Slip between chair rows. The monster hunts the nearest living player.
// Netcode: relay server (chase-server.cjs). Host simulates the monster,
// everyone simulates their own damage. Seeded halls so maps match.
'use strict';
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const W = cv.width, H = cv.height;
const TS = 40;
const WS_URL = 'ws://127.0.0.1:8090'; // on Render this becomes wss://your-service.onrender.com

const PAL = {
  wall: '#0a1216', wallTop: '#1c2c34', floor: '#101c22', floor2: '#0d171d'
};

// ---------- sprites ----------
const SPR = {};
['hero-idle-1.png',
  'hero-run-1.png', 'hero-run-2.png', 'hero-run-3.png', 'hero-run-4.png', 'hero-run-5.png', 'hero-run-6.png',
  'hero-jump-1.png', 'hero-jump-2.png', 'hero-jump-3.png', 'hero-jump-4.png',
  'skeleton-1.png', 'skeleton-4.png', 'ghost-1.png',
  'big_demon_run_anim_f0.png', 'big_demon_run_anim_f1.png', 'big_demon_run_anim_f2.png', 'big_demon_run_anim_f3.png']
  .forEach(n => { const i = new Image(); i.src = 'assets/' + n; SPR[n] = i; });

// ---------- seeded RNG (so coop players get identical halls) ----------
let rngState = 1;
function srand(seed) { rngState = seed >>> 0 || 1; }
function rnd() { rngState ^= rngState << 13; rngState ^= rngState >> 17; rngState ^= rngState << 5; return ((rngState >>> 0) / 4294967296); }

// ---------- map gen: hall with chair rows & gaps ----------
const MW = 64, MH = 46;
// tiles: 0 floor, 1 wall, 2 chair, 3 table, 5 exit
let map = [];
let exitDoor = null;

function genHall(level, seed) {
  srand(seed || (1000 + level * 77));
  map = Array.from({ length: MH }, (_, y) => Array.from({ length: MW }, (_, x) =>
    (x === 0 || y === 0 || x === MW - 1 || y === MH - 1) ? 1 : 0));
  for (let i = 4; i < MW - 4; i += 7) { map[2][i] = 1; map[MH - 3][i] = 1; }
  const rows = 4 + Math.min(level, 4);
  for (let r = 0; r < rows; r++) {
    const y = 5 + Math.floor(r * (MH - 10) / rows);
    if (y >= MH - 4) break;
    for (let x = 2; x < MW - 2; x++) {
      if (rnd() < 0.16) continue;
      map[y][x] = rnd() < 0.3 ? 3 : 2;
    }
  }
  for (let c = 0; c < 6 + level; c++) {
    const x = 3 + Math.floor(rnd() * (MW - 6));
    const y0 = 4 + Math.floor(rnd() * (MH - 8));
    for (let y = y0; y < y0 + 3 + Math.floor(rnd() * 3); y++) if (map[y]?.[x] === 0) map[y][x] = 2;
  }
  const dy = 2 + Math.floor(rnd() * (MH - 4));
  map[dy][MW - 1] = 5;
  map[dy][MW - 2] = 0;
  exitDoor = { x: (MW - 1.5) * TS, y: dy * TS + TS / 2 };
}
function tileAt(x, y) { return map[Math.floor(y / TS)]?.[Math.floor(x / TS)]; }
function solid(x, y) { const t = tileAt(x, y); return t === 1 || t === 2 || t === 3; }

// ---------- game state ----------
const mkPlayer = () => ({ x: 0, y: 0, z: 0, vz: 0, hp: 100, stam: 100, speed: 2.7, face: 1, frame: 0, ft: 0, alive: true });
let me = mkPlayer();                     // your local player
let peer = null;                         // remote player (coop): {x,y,hp,alive,...}
let monster = null;
let game = null;
const keys = {};
let camX = 0, camY = 0, shake = 0, msgT = 0;
const MSG = document.getElementById('msg'), HUD = document.getElementById('hud');
function say(t, ms = 2600) { MSG.textContent = t; MSG.style.opacity = 1; msgT = ms / 16.7; }

const LEVELS = [
  { name: 'HALL 1 — THE GREAT HALL', monster: 'ghost', speed: 1.55, rage: 0.0009 },
  { name: 'HALL 2 — THE BANQUET', monster: 'skeleton', speed: 1.8, rage: 0.0011 },
  { name: 'HALL 3 — THE DEMON FEAST', monster: 'demon', speed: 2.05, rage: 0.0014 }
];

// ---------- netcode ----------
let net = { ws: null, id: 0, host: false, on: false, monsterState: null, peerLevel: 0 };
function netConnect(cb) {
  try {
    const ws = new WebSocket(WS_URL);
    net.ws = ws;
    ws.onopen = () => { net.on = true; cb && cb(true); };
    ws.onclose = () => { net.on = false; say('NET LOST — continue solo'); };
    ws.onerror = () => { net.on = false; };
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      switch (m.t) {
        case 'welcome': net.id = m.id; net.host = true; break; // first client = host
        case 'peer':
          if (!peer) peer = { x: m.x, y: m.y, hp: m.hp, alive: m.alive, frame: 0, ft: 0, face: m.face, moving: m.moving, z: 0, vz: 0, stam: 100, level: m.level || 0, name: 'Partner' };
          else Object.assign(peer, { x: m.x, y: m.y, hp: m.hp, alive: m.alive, face: m.face, moving: m.moving, level: m.level || 0 });
          net.peerLevel = m.level || 0;
          break;
        case 'leave': if (peer) { peer = null; say('Partner left the cove'); } break;
        case 'monster': if (!net.host) net.monsterState = m; break;
        case 'level':
          if (m.level !== game.level) { startLevel(m.level); say('PARTNER CLEARED THE HALL — moving on!', 2200); }
          break;
      }
    };
  } catch (e) { net.on = false; }
}
function netSend(obj) { if (net.on && net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(obj)); }

// ---------- mode menu ----------
function menu() {
  ctx.fillStyle = '#020405'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#c9b8a0'; ctx.font = 'bold 42px Consolas'; ctx.textAlign = 'center';
  ctx.fillText('THE UNDERGROUND COVE', W / 2, 150);
  ctx.font = '16px Consolas';
  ctx.fillText('DARK HOLLOW CHASE — escape the halls', W / 2, 190);
  ctx.fillStyle = '#ffd27a'; ctx.font = 'bold 22px Consolas';
  ctx.fillText('[1]  SOLO STORY', W / 2, 300);
  ctx.fillText('[2]  ONLINE COOP (2 players)', W / 2, 340);
  ctx.fillStyle = '#778'; ctx.font = '13px Consolas';
  ctx.fillText('WASD move · SHIFT sprint · SPACE jump', W / 2, 430);
  addEventListener('keydown', function pick(e) {
    if (e.code === 'Digit1') { removeEventListener('keydown', pick); startSolo(); }
    if (e.code === 'Digit2') { removeEventListener('keydown', pick); startCoop(); }
  });
}
function startSolo() { net.host = true; beginRun(0); say('SOLO STORY — 3 halls. Good luck.', 2500); }
function startCoop() {
  say('Connecting to the cove server...', 3000);
  netConnect(ok => {
    if (ok) { net.host = true; beginRun(0); say('ONLINE COOP — you are the HOST (monster sim).', 2600); }
    else { say('No server — playing solo instead.', 2500); beginRun(0); }
  });
  // fallback: if server never answers, go solo after 2.5s
  setTimeout(() => { if (!game) { say('Server offline — solo it is.', 2200); beginRun(0); } }, 2600);
}
function beginRun(level) { game = { level, t: 0, danger: 0, state: 'run' }; startLevel(level); }

function startLevel(i) {
  game.level = i; game.t = 0; game.danger = 0;
  genHall(i);
  me = mkPlayer();
  do { me.x = (2 + Math.random() * 4) * TS; me.y = (3 + Math.random() * (MH - 6)) * TS; } while (solid(me.x, me.y));
  if (peer) { peer.alive = true; peer.hp = 100; }
  monster = { x: (MW - 6) * TS, y: (MH / 2) * TS, speed: LEVELS[i].speed, frame: 0, ft: 0, visible: false, rage: 0, target: null };
  say(LEVELS[i].name + ' — HIDE! The ' + LEVELS[i].monster + ' wakes in 8s...', 4000);
}
function jump() { if (me.alive && me.z === 0) { me.vz = 5.4; } }

addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space' && !e.repeat) jump(); });
addEventListener('keyup', e => keys[e.code] = false);

// audio
let AC = null;
function sfx(f, d, type = 'square', v = 0.1) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = f * (0.92 + Math.random() * 0.16);
    g.gain.setValueAtTime(v, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + d);
    o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
  } catch (e) { }
}
function heartbeat() {
  const d = game ? game.danger : 0;
  if (d > 0.25 && Math.random() < d * 0.08) sfx(55, 0.1, 'sine', Math.min(0.2, d));
}

// ---------- update ----------
function update() {
  if (!game) return;
  game.t++;
  if (msgT > 0 && --msgT === 0) MSG.style.opacity = 0;

  if (!monster.visible && game.t > 8 * 60) { monster.visible = true; say('IT IS AWAKE. RUN.', 2000); }

  // local movement
  if (me.alive) {
    let dx = 0, dy = 0;
    if (keys.KeyW) dy -= 1; if (keys.KeyS) dy += 1;
    if (keys.KeyA) dx -= 1; if (keys.KeyD) dx += 1;
    me.moving = !!(dx || dy);
    const sprint = keys.ShiftLeft && me.stam > 0 && me.moving;
    if (sprint) me.stam = Math.max(0, me.stam - 0.9); else me.stam = Math.min(100, me.stam + 0.35);
    const spd = me.speed * (sprint ? 1.7 : 1) * (me.z > 0 ? 1.15 : 1);
    if (me.moving) {
      const l = Math.hypot(dx, dy);
      const nx = me.x + dx / l * spd, ny = me.y + dy / l * spd;
      if (!solid(nx, me.y)) me.x = nx;
      if (!solid(me.x, ny)) me.y = ny;
    }
    if (me.vz !== 0 || me.z > 0) { me.z += me.vz; me.vz -= 0.5; if (me.z <= 0) { me.z = 0; me.vz = 0; } }
    me.ft++; if (me.moving && me.ft % 6 === 0) me.frame = (me.frame + 1) % 6;
  }

  // monster sim: HOST runs it, clients receive it
  if (net.host) {
    if (monster.visible) {
      // nearest living target: me or the coop peer
      const cands = [];
      if (me.alive) cands.push(me);
      if (peer && peer.alive) cands.push(peer);
      if (!cands.length) cands.push(me);
      let bt = cands[0], bd = 1e9;
      for (const c of cands) { const d = Math.hypot(c.x - monster.x, c.y - monster.y); if (d < bd) { bd = d; bt = c; } }
      monster.target = bt.ref;
      const tx = bt.x - monster.x, ty = bt.y - monster.y, d = Math.hypot(tx, ty) || 1;
      const sp = monster.speed * (1 + monster.rage);
      monster.rage += LEVELS[game.level].rage;
      monster.x += tx / d * sp; monster.y += ty / d * sp;
      if (solid(monster.x, monster.y)) { monster.x -= tx / d * sp * 0.7; monster.y -= ty / d * sp * 0.7; }
      monster.ft++; if (monster.ft % 8 === 0) monster.frame = (monster.frame + 1) % 4;
      net.monsterState = { t: 'monster', x: monster.x, y: monster.y, visible: true, frame: monster.frame, rage: monster.rage, targetId: 0 };
      netSend(net.monsterState);
    }
    game.danger = monster.visible ? Math.max(0, Math.min(1, 1 - Math.hypot(me.x - monster.x, me.y - monster.y) / 420)) : 0;
  } else if (net.monsterState) {
    Object.assign(monster, { x: net.monsterState.x, y: net.monsterState.y, alive_visible: net.monsterState.visible });
    monster.visible = net.monsterState.visible;
    monster.frame = net.monsterState.frame;
    game.danger = monster.visible ? Math.max(0, Math.min(1, 1 - Math.hypot(me.x - monster.x, me.y - monster.y) / 420)) : 0;
  }

  // YOUR OWN damage (authoritative per client — coop-friendly)
  const mdist = Math.hypot(me.x - monster.x, me.y - monster.y);
  if (monster.visible && me.alive && mdist < 26) {
    me.hp -= 3; shake = Math.min(shake + 3, 12);
    if (me.hp <= 0) { me.alive = false; say('CAUGHT. The hall claims you.', 3000); sfx(60, 0.6, 'sawtooth', 0.25); }
  }

  // exit: anyone (you or your coop partner) reaching it advances the run
  const exMe = me.alive && Math.hypot(me.x - exitDoor.x, me.y - exitDoor.y) < TS * 0.9;
  const exPeer = peer && peer.alive && Math.hypot(peer.x - exitDoor.x, peer.y - exitDoor.y) < TS * 0.9;
  if (exMe || exPeer) {
    sfx(1100, 0.4, 'triangle', 0.2);
    const nl = game.level < LEVELS.length - 1 ? game.level + 1 : 0;
    netSend({ t: 'level', level: nl });
    startLevel(nl);
    say(nl === 0 ? 'YOU ESCAPED THE COVE — looping harder.' : 'NEXT HALL...', 2200);
    return;
  }

  // send my state to the server (relay fans it out)
  netSend({ t: 'state', x: me.x, y: me.y, alive: me.alive, hp: me.hp, frame: me.frame, face: me.face, moving: me.moving, level: game.level });

  // camera
  let fx = me.x, fy = me.y;
  if (peer && peer.alive) { fx = (me.x + peer.x) / 2; fy = (me.y + peer.y) / 2; }
  camX += (fx - W / 2 - camX) * 0.1;
  camY += (fy - H / 2 - camY) * 0.1;
  shake *= 0.88;
  heartbeat();
}

// ---------- render ----------
function draw() {
  ctx.fillStyle = '#020405'; ctx.fillRect(0, 0, W, H);
  if (!game) { menu(); return; }
  const x0 = Math.floor(camX / TS), y0 = Math.floor(camY / TS);
  for (let y = y0; y <= y0 + H / TS + 1; y++) for (let x = x0; x <= x0 + W / TS + 1; x++) {
    const t = map[y]?.[x]; if (t === undefined) continue;
    const px = x * TS - camX, py = y * TS - camY;
    if (t === 1) { ctx.fillStyle = PAL.wall; ctx.fillRect(px, py, TS, TS); ctx.fillStyle = PAL.wallTop; ctx.fillRect(px, py, TS, 4); }
    else if (t === 2) {
      ctx.fillStyle = PAL.floor; ctx.fillRect(px, py, TS, TS);
      ctx.fillStyle = '#4a3520'; ctx.fillRect(px + 7, py + 8, 26, 24);
      ctx.fillStyle = '#6b4d2c'; ctx.fillRect(px + 7, py + 4, 26, 6);
    }
    else if (t === 3) {
      ctx.fillStyle = PAL.floor; ctx.fillRect(px, py, TS, TS);
      ctx.fillStyle = '#4a3520'; ctx.fillRect(px, py + 10, TS, 20);
      ctx.fillStyle = '#6b4d2c'; ctx.fillRect(px, py + 6, TS, 5);
    }
    else if (t === 5) {
      ctx.fillStyle = '#1a2a1a'; ctx.fillRect(px, py, TS, TS);
      const g = ctx.createRadialGradient(px + TS / 2, py + TS / 2, 2, px + TS / 2, py + TS / 2, TS);
      g.addColorStop(0, 'rgba(120,255,120,0.8)'); g.addColorStop(1, 'rgba(120,255,120,0)');
      ctx.fillStyle = g; ctx.fillRect(px - TS, py - TS, TS * 3, TS * 3);
    }
    else { ctx.fillStyle = ((x + y) & 1) ? PAL.floor : PAL.floor2; ctx.fillRect(px, py, TS, TS); }
  }
  // monster
  if (monster && monster.visible) {
    const px = monster.x - camX, py = monster.y - camY;
    const base = LEVELS[game.level].monster;
    const files = base === 'ghost' ? ['ghost-1.png', 'ghost-2.png']
      : base === 'skeleton' ? ['skeleton-1.png', 'skeleton-4.png']
        : ['big_demon_run_anim_f0.png', 'big_demon_run_anim_f1.png', 'big_demon_run_anim_f2.png', 'big_demon_run_anim_f3.png'];
    const im = SPR[files[monster.frame % files.length]];
    if (im && im.complete && im.naturalWidth) {
      const h = base === 'ghost' ? 64 : base === 'skeleton' ? 72 : 78;
      const sc = h / im.naturalHeight, w = im.naturalWidth * sc;
      if (base === 'ghost') ctx.globalAlpha = 0.85;
      ctx.drawImage(im, px - w / 2, py - h, w, h); ctx.globalAlpha = 1;
    }
    if (game.danger > 0.6) {
      const g = ctx.createRadialGradient(px, py - 10, 2, px, py - 10, 60);
      g.addColorStop(0, 'rgba(255,40,40,0.35)'); g.addColorStop(1, 'rgba(255,40,40,0)');
      ctx.fillStyle = g; ctx.fillRect(px - 60, py - 70, 120, 120);
    }
  }
  // coop partner (teal ring)
  if (peer) {
    const px = peer.x - camX, py = peer.y - camY;
    ctx.strokeStyle = '#7fd8c9'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(px, py, 13, 6, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = peer.alive ? '#9fd8cf' : '#445';
    ctx.fillRect(px - 7, py - 40, 14, 34);
    ctx.fillStyle = '#eafff9'; ctx.fillRect(px - 4, py - 46, 8, 8);
  }
  // me
  if (me.alive) {
    const px = me.x - camX, py = me.y - camY - me.z;
    const files = me.z > 0 ? ['hero-jump-1.png', 'hero-jump-2.png', 'hero-jump-3.png', 'hero-jump-4.png']
      : me.moving ? ['hero-run-1.png', 'hero-run-2.png', 'hero-run-3.png', 'hero-run-4.png', 'hero-run-5.png', 'hero-run-6.png']
        : ['hero-idle-1.png'];
    const im = SPR[files[me.moving || me.z > 0 ? me.frame % files.length : 0]];
    if (im && im.complete && im.naturalWidth) {
      const sc = 46 / im.naturalHeight, w = im.naturalWidth * sc;
      ctx.save();
      if (me.face < 0) { ctx.translate(px, 0); ctx.scale(-1, 1); ctx.translate(-px, 0); }
      ctx.drawImage(im, px - w / 2, py - 46, w, 46);
      ctx.restore();
    }
  }
  if (game.danger > 0.3) { ctx.fillStyle = `rgba(120,0,0,${game.danger * 0.22})`; ctx.fillRect(0, 0, W, H); }
  HUD.innerHTML = `<b>${LEVELS[game.level].name}</b> · HP <b>${me.alive ? me.hp | 0 : '☠'}</b> · SPRINT <b>${me.stam | 0}%</b> · ${net.on ? (net.host ? 'HOST' : 'COOP') : 'SOLO'}${peer ? ' · partner ' + (peer.alive ? peer.hp | 0 : '☠') : ''} · ${monster.visible ? '<b style="color:#f55">IT HUNTS</b>' : 'hide... (' + Math.max(0, (8 * 60 - game.t) / 60 | 0) + 's)'} · reach the <b style="color:#8f8">green glow</b> →`;
  if (shake > 4) { ctx.fillStyle = 'rgba(120,0,0,0.12)'; ctx.fillRect(0, 0, W, H); }
}
function say2() { }
function loop() { update(); draw(); requestAnimationFrame(loop); }
loop();
