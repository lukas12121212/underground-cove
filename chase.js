// ============================================================
// UNDERGROUND COVE — DARK HOLLOW  (Diablo-style action-RPG)
// Refactor: procedural dungeon, click-to-move & mouse aim,
// loot drops, damage floats, hordes, bosses, torch-light fog,
// online COOP up to 4 knights via WebSocket relay.
// Keys: WASD move · LMB attack · RMB dash · Q bolt · W nova
//       E hook · SPACE potion · TAB skill tree · M music
// ============================================================
'use strict';

// ---------- error trap: crashes show IN GAME ----------
window.onerror = function (msg, src, line, col) {
  // 'Script error.' at 0:0 = cross-origin widget noise (SoundCloud iframe) —
  // harmless, never ours. Show only real errors with a file+line.
  if (line === 0 && col === 0 && String(msg).includes('Script error')) return;
  const el = document.getElementById('errbox') || (() => {
    const d = document.createElement('div'); d.id = 'errbox';
    d.style.cssText = 'position:fixed;top:80px;left:50%;transform:translateX(-50%);background:#5a0a0a;color:#ffb0b0;border:2px solid #f88;border-radius:10px;padding:10px 16px;font-family:Consolas,monospace;font-size:13px;z-index:99;max-width:80%;white-space:pre-wrap';
    document.body.appendChild(d); return d;
  })();
  el.textContent = 'ERROR: ' + msg + ' (line ' + line + ':' + col + ')';
};

const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false; // crisp pixels when scaling sprites down
const W = cv.width, H = cv.height;
const TS = 40;

// ============================================================
// SERVER URL — works on GitHub Pages AND Render.
// Priority: window.COVE_SERVER_WS ? query param ? localStorage ? candidates.
// The relay accepts upgrades on any path, so we probe candidates and
// remember the first that connects (localStorage) for next time.
// ============================================================
const qs = new URLSearchParams(location.search);
const CANDIDATE_WS = [
  window.COVE_SERVER_WS,
  qs.get('ws'),
  localStorage.getItem('coveServerWs'),
  'wss://cove-server.onrender.com/ws',
  'wss://underground-cove-server.onrender.com/ws',
  'ws://127.0.0.1:8090',
  'ws://127.0.0.1:8091/ws',
  'ws://127.0.0.1:8091',
  'ws://127.0.0.1:8090/ws'
].filter(Boolean);
let SERVER_WS = CANDIDATE_WS[0], SERVER_HTTP = (window.COVE_SERVER_HTTP || SERVER_WS.replace(/\/ws\/?$/, '').replace(/^ws/, 'http'));

// ---------- sprites ----------
// ONE design only: the purple sword knight (hero-* set). No mixing.
const SPR = {};
const FILES = [
  // NEW hero sprite set (dark hooded knight, consistent generated look) —
  // replaces the old mismatched hero-* frames everywhere below
  'hero-new-run-1.png', 'hero-new-run-2.png', 'hero-new-run-3.png', 'hero-new-run-4.png',
  'hero-new-idle-1.png', 'hero-new-idle-2.png', 'hero-new-idle-3.png', 'hero-new-idle-4.png',
  'hero-new-attack-1.png', 'hero-new-attack-2.png', 'hero-new-attack-3.png', 'hero-new-attack-4.png', 'hero-new-attack-5.png',
  'hero-new-run-up-1.png', 'hero-new-run-up-2.png', 'hero-new-run-up-3.png', 'hero-new-run-up-4.png',
  'hero-new-run-down-1.png', 'hero-new-run-down-2.png', 'hero-new-run-down-3.png', 'hero-new-run-down-4.png',
  'hero-idle-1.png', 'hero-idle-2.png', 'hero-idle-3.png', 'hero-idle-4.png',
  'hero-run-1.png', 'hero-run-2.png', 'hero-run-3.png', 'hero-run-4.png', 'hero-run-5.png', 'hero-run-6.png',
  'hero-attack-1.png', 'hero-attack-2.png', 'hero-attack-3.png', 'hero-attack-4.png', 'hero-attack-5.png',
  'hero-jump-1.png', 'hero-jump-2.png', 'hero-jump-3.png', 'hero-jump-4.png',
  'hero-walk-down-1.png', 'hero-walk-down-2.png', 'hero-walk-down-3.png', 'hero-walk-down-4.png',
  'hero-walk-up-1.png', 'hero-walk-up-2.png', 'hero-walk-up-3.png', 'hero-walk-up-4.png',
  'hero-run-down-1.png', 'hero-run-down-2.png', 'hero-run-down-3.png', 'hero-run-down-4.png', 'hero-run-down-5.png', 'hero-run-down-6.png',
  'hero-run-up-1.png', 'hero-run-up-2.png', 'hero-run-up-3.png', 'hero-run-up-4.png', 'hero-run-up-5.png', 'hero-run-up-6.png',
  'hero-hurt.png', 'hero-crouch.png',
  'skeleton-1.png', 'skeleton-4.png',
  'goblin_idle_anim_f0.png', 'goblin_run_anim_f0.png', 'goblin_run_anim_f1.png', 'goblin_run_anim_f2.png', 'goblin_run_anim_f3.png',
  'wizzard_m_idle_anim_f0.png', 'wizzard_m_idle_anim_f1.png', 'wizzard_m_idle_anim_f2.png', 'wizzard_m_idle_anim_f3.png',
  'wizzard_m_run_anim_f0.png', 'wizzard_m_run_anim_f1.png', 'wizzard_m_run_anim_f2.png', 'wizzard_m_run_anim_f3.png',
  'wizzard_m_hit_anim_f0.png',
  'chort_idle_anim_f0.png', 'chort_idle_anim_f1.png', 'chort_idle_anim_f2.png', 'chort_idle_anim_f3.png',
  'chort_run_anim_f0.png', 'chort_run_anim_f1.png', 'chort_run_anim_f2.png', 'chort_run_anim_f3.png',
  'big_zombie_idle_anim_f0.png', 'big_zombie_idle_anim_f1.png', 'big_zombie_idle_anim_f2.png', 'big_zombie_idle_anim_f3.png',
  'big_zombie_run_anim_f0.png', 'big_zombie_run_anim_f1.png', 'big_zombie_run_anim_f2.png', 'big_zombie_run_anim_f3.png',
  'big_demon_idle_anim_f0.png', 'big_demon_idle_anim_f1.png', 'big_demon_idle_anim_f2.png', 'big_demon_idle_anim_f3.png',
  'big_demon_run_anim_f0.png', 'big_demon_run_anim_f1.png', 'big_demon_run_anim_f2.png', 'big_demon_run_anim_f3.png',
  'doc.png', 'pumpkin_dude.png', 'ghost-1.png', 'ghost-2.png', 'ghost-3.png', 'ghost-4.png',
  'necromancer_anim_f0.png', 'necromancer_anim_f1.png', 'necromancer_anim_f2.png', 'necromancer_anim_f3.png',
  'imp_idle_anim_f0.png', 'imp_idle_anim_f1.png', 'imp_idle_anim_f2.png', 'imp_idle_anim_f3.png',
  'imp_run_anim_f0.png', 'imp_run_anim_f1.png', 'imp_run_anim_f2.png', 'imp_run_anim_f3.png',
  'enemy-death-1.png', 'enemy-death-2.png', 'enemy-death-3.png', 'enemy-death-4.png', 'enemy-death-5.png',
  'floor_1.png', 'floor_2.png', 'floor_3.png', 'floor_4.png', 'floor_5.png', 'floor_6.png', 'floor_7.png', 'floor_8.png',
  'wall_mid.png', 'wall_top_mid.png', 'wall_left.png', 'wall_right.png', 'wall_top_left.png', 'wall_top_right.png',
  'wall_edge_left.png', 'wall_edge_right.png', 'wall_edge_mid_left.png', 'wall_edge_mid_right.png',
  'column.png', 'column_wall.png', 'crate.png', 'skull.png',
  'wall_banner_red.png', 'wall_banner_blue.png', 'wall_banner_green.png',
  'wall_fountain_mid_red_anim_f0.png', 'wall_fountain_mid_red_anim_f1.png', 'wall_fountain_mid_red_anim_f2.png',
  'wall_fountain_basin_red_anim_f0.png', 'wall_fountain_basin_red_anim_f1.png', 'wall_fountain_basin_red_anim_f2.png',
  'chest_empty_open_anim_f0.png', 'chest_empty_open_anim_f1.png', 'chest_empty_open_anim_f2.png',
  'floor_spikes_anim_f0.png', 'floor_spikes_anim_f1.png', 'floor_spikes_anim_f2.png', 'floor_spikes_anim_f3.png',
  'floor_stairs.png'
];
FILES.forEach(n => { const i = new Image(); i.src = 'assets/' + n; SPR[n] = i; });
// gear icons — pixel-art PNGs instead of emoji, drawn in bag + character sheet
const ICONS = {};
['icon-sword.png', 'icon-shield.png', 'icon-helm.png', 'icon-amulet.png', 'icon-shoulders.png', 'icon-armor.png', 'icon-cloak.png', 'icon-bracers.png', 'icon-gloves.png', 'icon-belt.png', 'icon-legs.png', 'icon-boots.png', 'icon-ring.png', 'icon-trinket.png', 'icon-relic.png']
  .forEach(n => { const i = new Image(); i.src = 'assets/' + n; ICONS[n] = i; });

// ---------- ambience: torches on walls, floor decals, dust motes ----------
let torches = [], decals = [], motes = [], props = [];
function genAmbience() {
  torches = []; decals = []; motes = [];
  for (const r of rooms) {
    // torches on wall tiles bordering floor, sparse rhythm
    for (let y = r.y - 1; y <= r.y + r.h; y += 3 + Math.floor(R() * 3)) for (let x = r.x - 1; x <= r.x + r.w; x += 4 + Math.floor(R() * 4)) {
      if (map[y]?.[x] === 1 && (map[y + 1]?.[x] === 0 || map[y + 1]?.[x] === 2)) torches.push({ x: x * TS + TS / 2, y: y * TS + TS - 6, flick: R() * 6.28 });
    }
    // decals: cracks & old blood on random floor tiles
    for (let k = 0; k < r.w * r.h * 0.06; k++) {
      const xx = (r.x + 1 + R() * (r.w - 2)) * TS, yy = (r.y + 1 + R() * (r.h - 2)) * TS;
      if (tileAt(xx, yy) === 0) decals.push({ x: xx + R() * TS, y: yy + R() * TS, kind: R() < 0.4 ? 'blood' : 'crack', a: R() * 6.28, s: 0.5 + R() });
    }
  }
  for (let k = 0; k < 40; k++) motes.push({ x: R() * MW * TS, y: R() * MH * TS, vx: (R() - .5) * 0.15, vy: -0.05 - R() * 0.12, ph: R() * 6.28 });
  // PROPS: fountains (animated), banners on walls, crates & columns in rooms
  props = [];
  for (const r of rooms) {
    if (r.w >= 7 && R() < 0.6) {
      const fx = Math.floor(r.x + r.w / 2), fy = r.y;
      if (map[fy - 1]?.[fx] === 1 && map[fy][fx] === 0) props.push({ kind: 'fountain', x: fx, y: fy, c: ['red', 'red', 'blue', 'green'][Math.floor(R() * 4)] });
    }
    for (let x = r.x - 1; x <= r.x + r.w; x++) {
      if (map[r.y - 1]?.[x] === 1 && map[r.y]?.[x] === 0 && R() < 0.25)
        props.push({ kind: 'banner', x, y: r.y - 1, c: ['red', 'blue', 'green'][Math.floor(R() * 3)] });
    }
    for (let k = 0; k < Math.floor(r.w * r.h * 0.04); k++) {
      const xx = r.x + 1 + Math.floor(R() * (r.w - 2)), yy = r.y + 1 + Math.floor(R() * (r.h - 2));
      if (map[yy]?.[xx] === 0) props.push({ kind: R() < 0.5 ? 'crate' : 'column', x: xx, y: yy });
    }
  }
  // TREASURE CHESTS — 2-3 per level, seeded (coop sees the same chests).
  // E to crack: success = loot burst, fail = trap bites (dmg) or the lock
  // resists; broken chests stay open and looted.
  chests = [];
  const chestRooms = rooms.filter(r => r.w >= 5 && r.h >= 5);
  const nChests = Math.min(chestRooms.length, 2 + Math.floor(R() * 2));
  for (let k = 0; k < nChests; k++) {
    const r = chestRooms[k + Math.floor(R() * chestRooms.length)];
    const xx = r.x + 1 + Math.floor(R() * (r.w - 2)), yy = r.y + 1 + Math.floor(R() * (r.h - 2));
    if (map[yy]?.[xx] !== 0) continue;
    chests.push({ x: xx * TS + TS / 2, y: yy * TS + TS / 2, ti: xx, tj: yy,
      locked: true, broken: false, trap: R() < 0.4, tries: 0,
      quality: R() < 0.2 ? 2 : R() < 0.5 ? 1 : 0 }); // quality boosts loot rolls
  }
}

// ---------- seeded rng (same seed = same dungeon for all coop players) ----------
let rngState = 1;
function srand(s) { rngState = (s >>> 0) || 1; }
function rnd() { rngState ^= rngState << 13; rngState ^= rngState >>> 17; rngState ^= rngState << 5; return ((rngState >>> 0) / 4294967296); }
const R = Math.random;

// ============================================================
// DUNGEON GENERATION — rooms + corridors (Diablo style)
// tiles: 0 floor · 1 wall · 2 rubble (walkable) · 5 stairs down
// ============================================================
const MW = 72, MH = 56;
let map = [], stairs = null, stairsUp = null;
const rooms = [];

function genDungeon(level, seed) {
  srand(seed || (1337 + level * 911));
  map = Array.from({ length: MH }, (_, y) => Array.from({ length: MW }, () => 1));
  rooms.length = 0;
  const nRooms = 7 + Math.min(level, 4);
  for (let k = 0; k < nRooms * 3 && rooms.length < nRooms; k++) {
    const rw = 6 + Math.floor(rnd() * 10), rh = 5 + Math.floor(rnd() * 8);
    const rx = 2 + Math.floor(rnd() * (MW - rw - 4)), ry = 2 + Math.floor(rnd() * (MH - rh - 4));
    const room = { x: rx, y: ry, w: rw, h: rh, cx: rx + rw / 2, cy: ry + rh / 2 };
    // overlap check — classic dungeon feel
    if (rooms.some(r => rx < r.x + r.w + 2 && rx + rw + 2 > r.x && ry < r.y + r.h + 2 && ry + rh + 2 > r.y)) continue;
    rooms.push(room);
    for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) map[y][x] = 0;
  }
  // corridors: connect each room to the previous one (L-shaped)
  for (let i = 1; i < rooms.length; i++) {
    const a = rooms[i - 1], b = rooms[i];
    let x = Math.floor(a.cx), y = Math.floor(a.cy);
    const tx = Math.floor(b.cx), ty = Math.floor(b.cy);
    while (x !== tx) { map[y][x] = 0; x += x < tx ? 1 : -1; }
    while (y !== ty) { map[y][x] = 0; y += y < ty ? 1 : -1; }
    map[y][x] = 0;
  }
  // scattered rubble + bones (cosmetic, walkable)
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++)
    if (map[y][x] === 0 && rnd() < 0.05) map[y][x] = 2;
  // stairs DOWN in the LAST room, OFF-CENTER (not where the boss sleeps)
  const last = rooms[rooms.length - 1];
  let sx = Math.floor(last.x + 1), sy = Math.floor(last.y + 1); // corner, not center
  if (map[sy][sx] === 1) { sx = Math.floor(last.cx); sy = Math.floor(last.cy); } // fallback center
  map[sy][sx] = 5;
  stairs = { x: sx * TS + TS / 2, y: sy * TS + TS / 2, ti: sx, tj: sy };
  // the boss must never spawn ON the stairs — park him at room center instead
  if (Math.floor(last.cx) === sx && Math.floor(last.cy) === sy) {
    map[sy][sx] = 0;
    sx = Math.floor(last.x + 1); sy = Math.floor(last.y + 1);
    if (map[sy]?.[sx] === 0) map[sy][sx] = 5;
    stairs = { x: sx * TS + TS / 2, y: sy * TS + TS / 2, ti: sx, tj: sy };
  }
}
const tileAt = (x, y) => map[Math.floor(y / TS)]?.[Math.floor(x / TS)];
const solidAt = (x, y) => { const t = tileAt(x, y); return t === 1 || t === undefined; };
const walkable = (x, y) => !solidAt(x, y);
// BODY collision: the hero is ~24px wide — checking only the center point lets
// the body overlap walls and wedges you in corridors. Check the bounding box.
const PR = 11; // player body radius
const bodyFree = (x, y) => walkable(x, y) && walkable(x - PR, y - PR * 0.5) && walkable(x + PR, y - PR * 0.5)
  && walkable(x - PR, y + PR * 0.5) && walkable(x + PR, y + PR * 0.5);
// global unstick: called every frame — if the hero center ended up inside a
// wall by ANY path (dash, hook, spawn), spiral out to the nearest open spot
function unstick() {
  if (bodyFree(me.x, me.y)) return;
  for (let r = 1; r <= 6; r++) {
    for (let a = 0; a < 12; a++) {
      const ang = a * Math.PI / 6;
      const ax = me.x + Math.cos(ang) * r * TS * 0.4, ay = me.y + Math.sin(ang) * r * TS * 0.4;
      if (bodyFree(ax, ay)) { me.x = ax; me.y = ay; return; }
    }
  }
}

// line of sight: Bresenham — walls block the sight & the fog of war
function hasLos(x0, y0, x1, y1) {
  const steps = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / (TS / 2)));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (solidAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false;
  }
  return true;
}

// ============================================================
// ENTITIES
// ============================================================
const mkPlayer = () => ({
  x: 0, y: 0, hp: 120, maxhp: 120, mana: 60, maxmana: 60, speed: 3.1,
  face: 1, frame: 0, ft: 0, moving: false, alive: true, vert: 'side',
  xp: 0, level: 1, xpNext: 60, gold: 0, skillPts: 0,
  atkCd: 0, atkT: 0, atkDir: 0, dashCd: 0, dashT: 0, dashDir: 0, novaCd: 0, hookCd: 0, iT: 0,
  bag: [], equip: { weapon: null, shield: null, helm: null, amulet: null, shoulders: null, armor: null, cloak: null, bracers: null, gloves: null, belt: null, legs: null, boots: null, ring: null, trinket: null, relic: null }, eqBonus: { atk: 0, hp: 0, mana: 0 },
  potions: 3, comboT: 0, comboStep: 0,
  sk: { might: 0, celerity: 0, sorcery: 0 },
  tree: { cleave: 0, bloodlust: 0, shadowstep: 0, tempest: 0, siphon: 0, ward: 0 },
  aim: 0
});
let me = mkPlayer(), game = null, enemies = [], loot = [], particles = [], floats = [], rings = [], granniesQ = [], corpses = [];
let vendor = null; // the SMITH — one per level, heals/repairs/buys
let chests = []; // treasure chests — lockpicking with trap risk
let monster = null, monsterKilled = 0;
const keys = {};
let camX = 0, camY = 0, shake = 0, msgT = 0, hitStop = 0, trauma = 0;
const MSG = document.getElementById('msg'), HUD = document.getElementById('hud');
function say(t, ms = 2600) { MSG.textContent = t; MSG.style.opacity = 1; msgT = ms / 16.7; }

const LEVELS = [
  { name: 'CATACOMBS I — THE DROWNED HALLS', boss: 'big_zombie', bossName: 'GRAVELORD', speed: 1.35, minions: 10, packs: 5 },
  { name: 'CATACOMBS II — OSSUARY', boss: 'chort', bossName: 'THE CHORT', speed: 1.5, minions: 13, packs: 6 },
  { name: 'CATACOMBS III — THE BURNING DEEP', boss: 'big_demon', bossName: 'DEMON PRIME', speed: 1.65, minions: 16, packs: 7 }
];

// ============================================================
// NETCODE — coop via the Render relay (rooms, max 4)
// ============================================================
let net = { ws: null, id: 0, on: false, peers: new Map(), room: null, host: false, bossState: null, wantCoop: false, connecting: false };
function netConnect(cb, tryIdx = 0) {
  if (tryIdx >= CANDIDATE_WS.length) { say('No coop server reachable — solo still works', 3000); return; }
  if (net.connecting) return;
  net.connecting = true;
  SERVER_WS = CANDIDATE_WS[tryIdx];
  try {
    const ws = new WebSocket(SERVER_WS);
    net.ws = ws;
    ws.onopen = () => { net.connecting = false; net.on = true; localStorage.setItem('coveServerWs', SERVER_WS); cb && cb(true); };
    ws.onclose = () => { net.on = false; if (uiMode === 'play' && net.wantCoop) say('NET LOST — game keeps running solo', 2500); };
    ws.onerror = () => { };
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      switch (m.t) {
        case 'welcome': net.id = m.id; if (net.wantCoop) netSend({ t: 'queue', size: net.size || 4, pid: net.pid, name: net.name, code: net.code || 'COVE' }); break;
        case 'room': net.room = m.room; net.host = m.host; renderLobby(m); break;
        case 'queued': renderQueue(m); break;
        case 'cancelled': { const el = document.getElementById('lobby'); if (el) { el.style.display = 'none'; el.innerHTML = ''; } break; }
        case 'start': if (uiMode !== 'play') beginRun(m.level || 0, m.seed, true); break;
        case 'peer':
          net.peers.set(m.id, { x: m.x, y: m.y, hp: m.hp, alive: m.alive, frame: 0, ft: 0, face: m.face || 1, moving: m.moving, name: m.name || 'knight', atkT: 0, atkDir: m.aim || 0 });
          break;
        case 'state': { const p = net.peers.get(m.id); if (p) Object.assign(p, { x: m.x, y: m.y, hp: m.hp, alive: m.alive, face: m.face, moving: m.moving, aim: m.aim, atkT: m.atkT || 0 }); break; }
        case 'leave': net.peers.delete(m.id); break;
        case 'boss':
          if (!net.host && monster && monster.boss) { monster.x = m.x; monster.y = m.y; monster.hp = m.hp; monster.aggro = m.aggro; monster.frame = m.frame || 0; monster.awake = m.awake; }
          break;
        case 'level': if (!game || m.level !== game.level) startLevel(m.level, m.seed); break;
      }
    };
    ws.addEventListener('error', () => { ws.close(); }, { once: true });
    // if this candidate never opens, fall through to the next one (the
    // browser fires 'error' + 'close' on a 404 handshake, which triggers the
    // onclose path first — then this timeout makes sure we still advance)
    setTimeout(() => { if (!net.on) { net.connecting = false; try { ws.close(); } catch (e) { } netConnect(cb, tryIdx + 1); } }, 1200);
  } catch (e) { net.connecting = false; netConnect(cb, tryIdx + 1); }
}
function netSend(o) { if (net.on && net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(o)); }
setInterval(() => netSend({ t: 'ping' }), 15000);

// ---------- online presence badge (menu) ----------
function pollOnline() {
  const el = document.getElementById('onlineBadge');
  if (!el) return;
  const httpUrl = SERVER_WS.replace(/^ws/, 'http').replace(/\/ws\/?$/, '') + '/health';
  fetch(httpUrl).then(r => r.json()).then(d => {
    const n = d.players || 0, q = d.queue || 0, lm = (d.lobbies || []).length;
    el.innerHTML = `<span style="color:#8f8">●</span> ${n} knight${n === 1 ? '' : 's'} online${q ? ` · ${q} in queue` : ''}${lm ? ` · ${lm} match${lm === 1 ? '' : 'es'} running` : ''}`;
  }).catch(() => { el.innerHTML = '<span style="color:#f66">●</span> server offline — solo still works'; });
}
setInterval(pollOnline, 5000);
window.addEventListener('load', pollOnline);
if (document.readyState !== 'loading') pollOnline();

// ---------- lobby UI ----------
let uiMode = 'menu';
function renderLobby(m) {
  const el = document.getElementById('lobby');
  if (!el) return;
  el.style.display = 'flex';
  el.innerHTML = `<div style="border:2px solid #8a5a2a;border-radius:14px;padding:14px 18px;max-width:420px;margin:0 auto;background:rgba(12,8,10,0.94);box-shadow:0 0 40px #000a">
    <div style="color:#e8a33d;font-weight:bold;letter-spacing:2px">DUNGEON <b style="font-size:20px">${m.room}</b></div>
    <div style="color:#9ab;margin-top:6px">${m.host ? 'You lead the party. Share the code!' : 'Joined ' + m.room}</div>
    <div style="color:#cba;margin-top:8px">Knights inside: <b>${m.count}/4</b></div>
    ${m.host ? '<button id="goBtn" style="margin-top:10px;font-family:inherit;background:#3a1a0a;color:#ffb060;border:2px solid #b87a2a;border-radius:10px;padding:10px 22px;cursor:pointer">⚔ DESCEND TOGETHER</button>' : '<div style="color:#778;margin-top:10px">waiting for the leader…</div>'}
    <div style="color:#665;margin-top:8px;font-size:12px">solo anytime — friends join the same code, max 4</div>
 </div>`;
  if (m.host) document.getElementById('goBtn').onclick = () => netSend({ t: 'start' });
}
function renderQueue(m) {
  // INLINE im Menu — kein Extra-Fenster. Menu-Elemente bleiben, die Queue-Karte
  // erscheint darunter mit Live-Server-Health.
  const el = document.getElementById('queueInfo');
  if (!el) return;
  el.style.display = 'block';
  const pct = Math.min(100, (m.size - m.need) / m.size * 100);
  el.innerHTML = `<div style="margin-top:18px;border:1px solid #6a4a2a;border-radius:12px;padding:12px 18px;background:rgba(8,5,4,0.85);max-width:420px;text-align:left">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <span style="color:#e8a33d;font-weight:bold;letter-spacing:1px">⚔ IN QUEUE</span>
      <button onclick="cancelQueue()" style="font-family:inherit;background:#2a0a0a;color:#ff7a6a;border:1px solid #7a2a2a;border-radius:8px;padding:5px 16px;cursor:pointer;font-size:12px">✖ Cancel</button>
    </div>
    <div style="color:#c9b8a0;font-size:12px;margin-top:8px">Party <b>${m.size}</b> · Position <b style="color:#ffd27a">${m.pos}</b>${m.need > 0 ? ` · waiting for <b>${m.need}</b>` : ' · <b style="color:#8f8">starting…</b>'}</div>
    <div style="margin:8px 0 2px;height:7px;background:#1a1208;border:1px solid #4a3520;border-radius:4px;overflow:hidden">
      <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#8a5a1a,#e8a33d);transition:width .4s"></div>
    </div>
    <div id="qHealth" style="color:#665;font-size:11px;margin-top:8px">server: checking…</div>
  </div>`;
  fetchHealth();
}
let healthTimer = null;
function fetchHealth() {
  clearTimeout(healthTimer);
  const el = document.getElementById('qHealth');
  if (!el) return;
  const httpUrl = SERVER_WS.replace(/^ws/, 'http').replace(/\/ws\/?$/, '') + '/health';
  fetch(httpUrl).then(r => r.json()).then(d => {
    if (!document.getElementById('qHealth')) return;
    const lobbies = d.lobbies || [];
    el.innerHTML = `server <span style="color:#8f8">● healthy</span> · ${d.players} online · ${d.queue || 0} in queue · ${lobbies.length} live match${lobbies.length === 1 ? '' : 'es'}${lobbies.length ? ' <span style="color:#665">(' + lobbies.map(l => l.id + ':' + l.players + 'p').join(', ') + ')</span>' : ''}`;
    healthTimer = setTimeout(fetchHealth, 3000); // live refresh
  }).catch(() => {
    if (document.getElementById('qHealth')) el.innerHTML = 'server <span style="color:#f66">● unreachable</span> — retrying…';
    healthTimer = setTimeout(fetchHealth, 3000);
  });
}
function cancelQueue() {
  netSend({ t: 'cancel' });
  net.wantCoop = false;
  clearTimeout(healthTimer);
  const el = document.getElementById('queueInfo');
  if (el) { el.style.display = 'none'; el.innerHTML = ''; }
  say('Left the queue', 2000);
}
function joinRoom(code) {
  net.name = 'knight' + ((R() * 90 + 10) | 0);
  net.wantCoop = true;
  net.size = window.PARTY_SIZE || 4;
  net.code = (code || 'COVE').toUpperCase().slice(0, 6); // optional private code
  // browser fingerprint for the server's one-slot-per-browser dedup
  net.pid = localStorage.getItem('covePid') || ('p' + R().toString(36).slice(2, 9) + Date.now().toString(36));
  localStorage.setItem('covePid', net.pid);
  net.connecting = false;
  netConnect(() => {
    netSend({ t: 'queue', size: net.size, pid: net.pid, name: net.name, code: net.code });
    say('Joining the queue (' + net.size + 'er party)...', 2500);
  });
}

// ---------- start ----------
function startSolo() { net.host = true; beginRun(0, null); }
function beginRun(level, seed, coop) {
  uiMode = 'play';
  const menuEl = document.getElementById('menu'); if (menuEl) menuEl.style.display = 'none';
  const lobbyEl = document.getElementById('lobby'); if (lobbyEl) { lobbyEl.style.display = 'none'; lobbyEl.innerHTML = ''; }
  const qEl = document.getElementById('queueInfo'); if (qEl) { qEl.style.display = 'none'; qEl.innerHTML = ''; }
  clearTimeout(healthTimer);
  game = { level, t: 0, danger: 0, kills: 0 };
  startLevel(level, seed);
  musicStart(); // music fades in quietly on run start (user gesture already happened)
}
function startLevel(i, seed) {
  const s = seed || (1337 + i * 911);
  if (game) { game.level = i; game.t = 0; game.danger = 0; } else game = { level: i, t: 0, danger: 0, kills: 0 };
  genDungeon(i, s);
  genAmbience();
  enemies = []; loot = []; floats = [];
  const r0 = rooms[0];
  me.x = (r0.cx - 0.5) * TS; me.y = (r0.cy - 0.5) * TS;
  // STAIRS UP (▲): on floors below the first, place INSIDE the arrival room
  // (top row was unreachable — against the wall), near your spawn, never on you
  if (i > 0) {
    const cand = [];
    for (let yy = r0.y; yy < r0.y + r0.h && cand.length < 6; yy++)
      for (let xx = r0.x; xx < r0.x + r0.w && cand.length < 6; xx++)
        if (map[yy][xx] === 0) cand.push([xx, yy]);
    // pick the free candidate FARTHEST from your spawn but inside the room
    let best = null, bd = -1;
    for (const [xx, yy] of cand) {
      const d = Math.hypot(xx - r0.cx, yy - r0.cy);
      if (d > bd) { bd = d; best = [xx, yy]; }
    }
    if (best) { map[best[1]][best[0]] = 6; stairsUp = { x: best[0] * TS + TS / 2, y: best[1] * TS + TS / 2 }; }
    else stairsUp = null;
  } else stairsUp = null;
  // never spawn ON the up-stairs (instant re-trigger loop)
  if (stairsUp && Math.hypot(me.x - stairsUp.x, me.y - stairsUp.y) < TS) { me.x += TS; if (!bodyFree(me.x, me.y)) me.x -= TS * 2; }
  const L = LEVELS[i];
  // BOSS — sleeps in the last room, but OFFSET from the stairs corner
  const last = rooms[rooms.length - 1];
  monster = {
    boss: true, kind: L.boss, name: L.bossName, x: (last.cx + 0.5) * TS, y: (last.cy + 0.5) * TS,
    hp: 300 + i * 260, maxhp: 300 + i * 260, speed: L.speed, frame: 0, ft: 0, awake: false, aggro: false, cool: 0, stun: 0, hitFlash: 0
  };
  spawnPacks(i);
  spawnGrannies(i);
  // THE SMITH — one per level, near your spawn: heals, repairs, buys gear
  const vp = findOpen();
  vendor = {
    x: vp.x, y: vp.y,
    name: ['Bram the Smith', 'Old Hackett', 'Iron Marla'][i % 3],
    greet: ['“Steel keeps you alive down here, knight.”', '“Everything breaks. I fix. For coin.”', '“Buy or sell — my forge, my rules.”'][i % 3]
  };
  if (net.on) netSend({ t: 'level', level: i, seed: s });
  say(L.name + ' — slay everything, find the stairs ▼', 4200);
}
function findOpen() {
  const r = rooms[Math.floor(R() * rooms.length)];
  for (let k = 0; k < 40; k++) {
    const x = (r.x + 1 + R() * (r.w - 2)) * TS, y = (r.y + 1 + R() * (r.h - 2)) * TS;
    if (walkable(x, y)) return { x, y };
  }
  return { x: (r.cx + 0.5) * TS, y: (r.cy + 0.5) * TS };
}
// ENEMY KINDS — every one is a real animated sprite sheet
const KINDS = {
  goblin: { hp: 22, dmg: 8, speed: 1.9, xp: 12, files: ['goblin_run_anim_f0.png', 'goblin_run_anim_f1.png', 'goblin_run_anim_f2.png', 'goblin_run_anim_f3.png'], h: 34 },
  wizzard: { hp: 30, dmg: 13, speed: 1.0, xp: 20, ranged: true, files: ['wizzard_m_run_anim_f0.png', 'wizzard_m_run_anim_f1.png', 'wizzard_m_run_anim_f2.png', 'wizzard_m_run_anim_f3.png'], h: 40 },
  chort: { hp: 45, dmg: 12, speed: 1.25, xp: 24, files: ['chort_run_anim_f0.png', 'chort_run_anim_f1.png', 'chort_run_anim_f2.png', 'chort_run_anim_f3.png'], h: 42 },
  imp: { hp: 16, dmg: 6, speed: 2.2, xp: 10, files: ['imp_run_anim_f0.png', 'imp_run_anim_f1.png', 'imp_run_anim_f2.png', 'imp_run_anim_f3.png'], h: 28, dropsFragment: true },
  necromancer: { hp: 60, dmg: 15, speed: 1.1, xp: 40, ranged: true, files: ['necromancer_anim_f0.png', 'necromancer_anim_f1.png', 'necromancer_anim_f2.png', 'necromancer_anim_f3.png'], h: 46, dropsFragment: true },
  skeleton: { hp: 26, dmg: 9, speed: 1.55, xp: 15, files: ['skeleton-1.png', 'skeleton-4.png'], h: 38 }
};
function spawnPacks(level) {
  const L = LEVELS[level];
  // enemies gather in PACKS of 3-5 inside rooms — Diablo-style packs you wade into
  for (let p = 0; p < L.packs; p++) {
    const anchor = findOpen();
    const n = 3 + Math.floor(R() * 3);
    const kinds = level === 0 ? ['goblin', 'skeleton', 'goblin', 'wizzard']
      : level === 1 ? ['skeleton', 'chort', 'goblin', 'wizzard', 'chort']
        : ['chort', 'wizzard', 'chort', 'skeleton', 'goblin'];
    for (let k = 0; k < n; k++) {
      const kind = kinds[Math.floor(R() * kinds.length)], K = KINDS[kind];
      enemies.push({
        kind, x: anchor.x + (R() - .5) * TS * 2, y: anchor.y + (R() - .5) * TS * 2,
        hp: K.hp * (1 + level * 0.35), maxhp: K.hp * (1 + level * 0.35), dmg: K.dmg * (0.7 + level * 0.3),
        speed: K.speed * (1 + level * 0.06), xp: K.xp, files: K.files, h: K.h, ranged: K.ranged,
        dropsFragment: K.dropsFragment, frame: 0, ft: 0, cool: 0, stun: 0, hitFlash: 0, alive: true
      });
    }
  }
  // ===== CULT PACKS (from Drovik Kings) =====
  // A necromancer leads a circle of imps — a cult procession. The necromancer
  // casts from range, imps swarm. Both drop CULT FRAGMENTS for quests.
  const nCult = 2 + Math.min(level, 2);
  for (let p = 0; p < nCult; p++) {
    const anchor = findOpen();
    const NK = KINDS.necromancer, IK = KINDS.imp;
    enemies.push({
      kind: 'necromancer', x: anchor.x, y: anchor.y,
      hp: NK.hp * (1 + level * 0.3), maxhp: NK.hp * (1 + level * 0.3),
      dmg: NK.dmg * (0.7 + level * 0.3), speed: NK.speed * (1 + level * 0.05),
      xp: NK.xp, files: NK.files, h: NK.h, ranged: true, dropsFragment: true, isCult: true,
      frame: 0, ft: 0, cool: 0, stun: 0, hitFlash: 0, alive: true, wx: anchor.x, wy: anchor.y
    });
    const nImps = 2 + Math.floor(R() * 3);
    for (let k = 0; k < nImps; k++) {
      const a = (k / nImps) * Math.PI * 2;
      enemies.push({
        kind: 'imp', x: anchor.x + Math.cos(a) * TS * 1.2, y: anchor.y + Math.sin(a) * TS * 1.2,
        hp: IK.hp * (1 + level * 0.3), maxhp: IK.hp * (1 + level * 0.3),
        dmg: IK.dmg * (0.7 + level * 0.3), speed: IK.speed * (1 + level * 0.05),
        xp: IK.xp, files: IK.files, h: IK.h, dropsFragment: true, isCult: true,
        frame: 0, ft: 0, cool: 0, stun: 0, hitFlash: 0, alive: true, wx: anchor.x, wy: anchor.y
      });
    }
  }
}

// ===== GRANNIES — quest NPCs from the old cove, now in the dark =====
const GRANNY_NAMES = ['Agnes', 'Mabel', 'Edith', 'Doris', 'Winnie'];
const GRANNY_QUESTS = [
  { text: 'These DEVILS took my knitting circle! Slay 5 of them, dear.', kind: 'kills', need: 5, reward: 80 },
  { text: 'Clean this room out, dear — 8 of the horrid things.', kind: 'kills', need: 8, reward: 120 }
];
function spawnGrannies(level) {
  granniesQ = [];
  const n = Math.min(1 + level, 3);
  for (let k = 0; k < n; k++) {
    const p = findOpen();
    granniesQ.push({
      x: p.x, y: p.y, name: GRANNY_NAMES[k % GRANNY_NAMES.length],
      c: ['#8a7f6e', '#9c6a5a', '#6e8aa0', '#8a9a6a'][k % 4], hair: ['#b8b0a0', '#d8d0c0', '#c0b8a8'][k % 3],
      quest: GRANNY_QUESTS[(k + level) % GRANNY_QUESTS.length], questDone: false, accepted: false
    });
  }
  if (!game.quests) game.quests = { kills: 0 };
}
function grannyInteract() {
  for (const g of granniesQ) {
    if (Math.hypot(g.x - me.x, g.y - me.y) < 70) {
      if (g.questDone) { say(g.name + ': “You already did my bidding, dear. Go on!”', 2200); return; }
      if (!g.accepted) { g.accepted = true; say(g.name + ': “' + g.quest.text + '”', 4200); sfx(600, 0.15, 'triangle', 0.08); }
      else if (game.quests.kills >= g.quest.need) {
        g.questDone = true; game.quests.kills -= g.quest.need; grantXp(g.quest.reward);
        me.gold += 25;
        say(g.name + ': “Bless your heart, dear!” — +' + g.quest.reward + ' XP', 3200);
        sfx(1100, 0.3, 'triangle', 0.14); burst(g.x, g.y, '#ffd27a', 12);
      } else say(g.name + ': “Come back when ' + g.quest.need + ' lie cold, dear.” (' + Math.min(game.quests.kills, g.quest.need) + '/' + g.quest.need + ')', 2600);
      return;
    }
  }
  say('Nobody to talk to here.', 1400);
}

// ============================================================
// LOOT — gold, potions, and rare gear that boosts your stats
// ============================================================
const RARITY = [
  { name: 'common', c: '#c8c8c8', mult: 1 },
  { name: 'magic', c: '#6a8cff', mult: 1.35 },
  { name: 'rare', c: '#ffd75a', mult: 1.8 },
  { name: 'legendary', c: '#ff8a3d', mult: 2.5 }
];
const ITEMS = [
  { icon: 'icon-sword.png', slot: 'weapon', text: 'SWORD', stat: 'atk' },
  { icon: 'icon-shield.png', slot: 'shield', text: 'SHIELD', stat: 'hp' },
  { icon: 'icon-helm.png', slot: 'helm', text: 'HELM', stat: 'hp' },
  { icon: 'icon-amulet.png', slot: 'amulet', text: 'AMULET', stat: 'mana' },
  { icon: 'icon-shoulders.png', slot: 'shoulders', text: 'PAULDRONS', stat: 'hp' },
  { icon: 'icon-armor.png', slot: 'armor', text: 'CUIRASS', stat: 'hp' },
  { icon: 'icon-cloak.png', slot: 'cloak', text: 'CLOAK', stat: 'mana' },
  { icon: 'icon-bracers.png', slot: 'bracers', text: 'BRACERS', stat: 'atk' },
  { icon: 'icon-gloves.png', slot: 'gloves', text: 'GAUNTLETS', stat: 'atk' },
  { icon: 'icon-belt.png', slot: 'belt', text: 'BELT', stat: 'hp' },
  { icon: 'icon-legs.png', slot: 'legs', text: 'LEGGUARDS', stat: 'hp' },
  { icon: 'icon-boots.png', slot: 'boots', text: 'GREAVES', stat: 'hp' },
  { icon: 'icon-ring.png', slot: 'ring', text: 'RING', stat: 'mana' },
  { icon: 'icon-trinket.png', slot: 'trinket', text: 'TRINKET', stat: 'atk' },
  { icon: 'icon-relic.png', slot: 'relic', text: 'RELIC', stat: 'mana' }
];
function rollLoot(x, y, level) {
  const r = R();
  if (r < 0.55) { loot.push({ kind: 'gold', x, y, dropT: performance.now(), amount: 5 + Math.floor(R() * 12) * (1 + level) }); return; }
  if (r < 0.7) { loot.push({ kind: 'potion', x, y, dropT: performance.now() }); return; }
  // gear!
  const rar = R() < 0.04 ? 3 : R() < 0.16 ? 2 : R() < 0.45 ? 1 : 0;
  const it = ITEMS[Math.floor(R() * ITEMS.length)];
  const stat = it.stat; // each slot has its natural stat (weapon/gloves=ATK, armor/helm/belt/boots/shoulders=HP, amulet/ring=MANA)
  const bonus = Math.ceil(rar * 4 + (1 + Math.floor(R() * (2 + level * 2))) * (stat === 'atk' ? 3 : stat === 'hp' ? 4 : 2));
  // DURABILITY: gear wears down as you fight; the SMITH repairs for gold
  const duraMax = 40 + rar * 20;
  loot.push({
    kind: 'gear', x, y, rar, slot: it.slot, icon: it.icon, stat, bonus, dropT: performance.now(),
    dura: duraMax, duraMax,
    name: RARITY[rar].name.toUpperCase() + ' ' + it.text
  });
}
// ============================================================
// ITEM SYSTEM — Diablo style: gear goes to the BAG (B),
// equip via the CHARACTER sheet (C). One item per slot;
// equipping swaps the old one back into the bag.
// ============================================================
function itemScore(it) { return it ? (it.dura <= 0 ? it.bonus * 0.25 : it.bonus) : -1; }
// LEGENDARY POWERS: each equipped LEGENDARY (rar 3) item carries hidden powers —
// +8% crit chance and +3 HP heal per crit, stacking per legendary piece.
function legendaryCritBonus() {
  let n = 0; for (const s in me.equip) { const it = me.equip[s]; if (it && it.rar === 3) n++; }
  return n * 0.08;
}
function legendaryHealOnCrit() {
  let n = 0; for (const s in me.equip) { const it = me.equip[s]; if (it && it.rar === 3) n++; }
  return n * 3;
}
function equipItem(bagIdx) {
  const it = me.bag[bagIdx];
  if (!it) return;
  const old = me.equip[it.slot];
  me.equip[it.slot] = it;
  me.bag.splice(bagIdx, 1);
  if (old) me.bag.push(old);
  applyEquip();
  float(me.x, me.y - 40, it.name + ' equipped', RARITY[it.rar || 0].c);
  sfx(1200, 0.15, 'triangle', 0.1);
  renderPanels(); // live-update open C/B panels
}
// ---------- THE SMITH — per-level vendor: heal / repair / sell / buy potion ----------
let vendorOpen = false;
function vendorRepairCost() {
  // 2 gold per missing dura point across equipped + bag gear
  let miss = 0;
  for (const s in me.equip) { const it = me.equip[s]; if (it && it.duraMax) miss += it.duraMax - it.dura; }
  for (const it of me.bag) if (it.duraMax) miss += it.duraMax - it.dura;
  return miss * 2;
}
function vendorSellPrice(it) { return Math.max(5, Math.round(it.bonus * (2 + it.rar * 3))); }
function vendorInteract() {
  if (!vendor || Math.hypot(vendor.x - me.x, vendor.y - me.y) > 80) { say('No smith here.', 1200); return; }
  vendorOpen = !vendorOpen; renderVendor(); sfx(600, 0.1, 'triangle', 0.07);
}
function renderVendor() {
  const el = document.getElementById('vendor');
  if (!el) return;
  if (!vendorOpen) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  const rc = vendorRepairCost();
  const sellable = me.bag.map((it, i) => `<div style="display:flex;justify-content:space-between;align-items:center;border:1px solid ${RARITY[it.rar || 0].c};border-radius:6px;padding:3px 6px;margin:2px 0;background:#0a0705">
      <span style="color:${RARITY[it.rar || 0].c};font-size:11px">${it.name} +${it.bonus}</span>
      <button onclick="vendorSell(${i})" style="font-family:inherit;background:#2a1e10;color:#ffd75a;border:1px solid #6a4a2a;border-radius:5px;font-size:10px;padding:2px 8px;cursor:pointer">sell ${vendorSellPrice(it)}🪙</button>
    </div>`).join('') || '<div style="color:#665;font-size:11px">bag empty — nothing to sell</div>';
  el.innerHTML = `<div style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);border:2px solid #6a4a2a;border-radius:14px;padding:16px;background:linear-gradient(160deg,rgba(20,12,6,0.97),rgba(8,5,3,0.97));width:380px;z-index:9;box-shadow:0 0 50px #000">
    <div style="color:#e8a33d;font-weight:bold;letter-spacing:2px;text-align:center">⚒ ${vendor.name.toUpperCase()} ⚒</div>
    <div style="color:#8a7a6a;font-size:11px;text-align:center;margin:3px 0 10px;font-style:italic">${vendor.greet} · your gold: <b style="color:#ffd75a">${me.gold}🪙</b></div>
    <div style="display:flex;gap:8px;margin-bottom:10px">
      <button onclick="vendorHeal()" style="flex:1;font-family:inherit;background:#1a0f0f;color:#ff8b8b;border:1px solid #5a2a2a;border-radius:8px;padding:8px;cursor:pointer;font-size:12px">HEAL<br><span style="font-size:10px;color:#c98">full HP · 30🪙</span></button>
      <button onclick="vendorRepair()" style="flex:1;font-family:inherit;background:#0f141a;color:#8ab8ff;border:1px solid #2a3a5a;border-radius:8px;padding:8px;cursor:pointer;font-size:12px">REPAIR ALL<br><span style="font-size:10px;color:#678">${rc === 0 ? 'nothing worn' : rc + '🪙'}</span></button>
      <button onclick="vendorBuyPotion()" style="flex:1;font-family:inherit;background:#14100f;color:#ff9ab8;border:1px solid #5a2a3a;border-radius:8px;padding:8px;cursor:pointer;font-size:12px">POTION<br><span style="font-size:10px;color:#c78">+1 · 40🪙</span></button>
    </div>
    <div style="border-top:1px solid #3a2a18;padding-top:8px;max-height:180px;overflow-y:auto">${sellable}</div>
    <div style="color:#665;font-size:10px;margin-top:8px;text-align:center">E closes · broken gear (dura 0) deals only 25% of its bonus</div>
  </div>`;
}
function vendorHeal() {
  if (me.gold < 30) { say('Not enough gold, knight.', 1600); return; }
  if (me.hp >= me.maxhp) { say('You are already whole.', 1400); return; }
  me.gold -= 30; me.hp = me.maxhp;
  float(me.x, me.y - 40, 'FULL HEAL', '#6aef8a'); sfx(900, 0.3, 'sine', 0.12); ring(me.x, me.y - 10, 4, 8, 50, '#6aef8a', 3);
  renderVendor();
}
function vendorRepair() {
  const rc = vendorRepairCost();
  if (rc === 0) { say('Nothing needs the forge.', 1400); return; }
  if (me.gold < rc) { say('The forge wants ' + rc + ' gold.', 1800); return; }
  me.gold -= rc;
  for (const s in me.equip) { const it = me.equip[s]; if (it && it.duraMax) it.dura = it.duraMax; }
  for (const it of me.bag) if (it.duraMax) it.dura = it.duraMax;
  applyEquip();
  float(me.x, me.y - 40, 'ALL REPAIRED', '#8ab8ff'); sfx(1100, 0.3, 'square', 0.1);
  renderVendor();
}
function vendorBuyPotion() {
  if (me.gold < 40) { say('A potion costs 40 gold.', 1600); return; }
  me.gold -= 40; me.potions++;
  float(me.x, me.y - 40, '+1 potion', '#ff6b8a'); sfx(700, 0.2, 'triangle', 0.1);
  renderVendor();
}
function vendorSell(i) {
  const it = me.bag[i];
  if (!it) return;
  const price = vendorSellPrice(it);
  me.bag.splice(i, 1); me.gold += price;
  float(me.x, me.y - 40, '+' + price + ' gold', '#ffd75a'); sfx(1300, 0.15, 'triangle', 0.1);
  renderVendor();
}

// ---------- TREASURE CHESTS — E to crack; traps bite, luck pays ----------
function chestInteract() {
  for (const c of chests) {
    if (c.broken || Math.hypot(c.x - me.x, c.y - me.y) > 60) continue;
    if (!c.locked) continue;
    c.tries++;
    // success odds rise per try: 45% + 15%/try
    if (R() < 0.45 + c.tries * 0.15) {
      c.locked = false; c.broken = true;
      say('The lock gives way!', 1600);
      sfx(1200, 0.3, 'triangle', 0.14); burst(c.x, c.y - 10, '#ffd75a', 16);
      // loot burst scaled by quality (0..2): gold + potions + gear rolls
      const g = 15 + c.quality * 25 + Math.floor(R() * 15) * (1 + game.level);
      loot.push({ kind: 'gold', x: c.x + (R() - .5) * 50, y: c.y + 25, dropT: performance.now(), amount: g });
      if (R() < 0.5 + c.quality * 0.2) loot.push({ kind: 'potion', x: c.x + (R() - .5) * 50, y: c.y + 30, dropT: performance.now() });
      const rolls = 1 + c.quality + (R() < 0.3 ? 1 : 0);
      for (let i = 0; i < rolls; i++) {
        // quality nudges rarity: temporary level boost
        const before = loot.length; rollLoot(c.x + (R() - .5) * 60, c.y + 20 + (R() - .5) * 30, game.level + c.quality * 2);
        if (loot.length > before && loot[loot.length - 1].kind === 'gear') loot[loot.length - 1].rar = Math.min(3, loot[loot.length - 1].rar + (c.quality > 1 && R() < 0.5 ? 1 : 0));
      }
      ring(c.x, c.y - 8, 4, 10, 60, '#ffd75a', 3);
    } else if (c.trap && R() < 0.5) {
      // TRAP — poisoned needle / fire glyph bites for trying
      say('A trap! The chest bites!', 1800);
      hurtPlayer(10 + game.level * 3, 'TRAP');
      burst(c.x, c.y - 10, '#b060ff', 12);
    } else {
      say('The lock resists... (' + c.tries + (c.tries === 1 ? ' try' : ' tries') + ')', 1400);
      sfx(300, 0.12, 'square', 0.06);
    }
    return;
  }
}

function chestDraw(c, camX, camY) {
  const px = c.x - camX, py = c.y - camY;
  // closed chest uses the anim sprite frame 0; open/broken shows frame 2
  const fr = c.broken ? 2 : 0;
  const im = SPR['chest_empty_open_anim_f' + fr + '.png'];
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(px, py + 2, 13, 4, 0, 0, 7); ctx.fill();
  if (im && im.complete) {
    ctx.drawImage(im, px - TS / 2, py - TS / 2, TS, TS);
    if (!c.broken) { // locked chests glow faintly, quality 2 glows gold
      const pul = 0.35 + Math.sin(performance.now() / 260 + c.x) * 0.2;
      ctx.fillStyle = c.quality === 2 ? `rgba(255,215,90,${pul})` : `rgba(180,140,60,${pul * 0.7})`;
      ctx.fillRect(px - TS / 2, py - TS / 2, TS, TS);
    }
  }
  if (!c.broken && Math.hypot(c.x - me.x, c.y - me.y) < 60) { ctx.fillStyle = '#8be26a'; ctx.font = 'bold 11px Consolas'; ctx.textAlign = 'center'; ctx.fillText('[E] crack', px, py - TS / 2 - 6); ctx.textAlign = 'left'; }
}

function dropBagItem(i) {
  const it = me.bag[i];
  if (!it) return;
  me.bag.splice(i, 1);
  // dropped on the ground as real loot — pick it back up by walking over it
  loot.push({ kind: 'gear', x: me.x + (R() - .5) * 40, y: me.y + 20 + (R() - .5) * 20, rar: it.rar || 0, slot: it.slot, icon: it.icon, stat: it.stat, bonus: it.bonus, dropT: performance.now(), name: it.name });
  float(me.x, me.y - 30, it.name + ' dropped', '#c9b8a0');
  sfx(500, 0.12, 'triangle', 0.06);
  if (bagOpen) renderPanels();
}
function unequipItem(slot) {
  const it = me.equip[slot];
  if (!it) return;
  me.equip[slot] = null;
  me.bag.push(it);
  applyEquip();
  sfx(500, 0.1, 'triangle', 0.07);
  renderPanels();
}
function applyEquip() {
  // recompute stat bonuses from equipped gear (base stats are untouched;
  // bonuses live in me.eqBonus so nothing double-applies)
  const old = me.eqBonus || { atk: 0, hp: 0, mana: 0 };
  const b = { atk: 0, hp: 0, mana: 0 };
  for (const s in me.equip) { const it = me.equip[s]; if (it) b[it.stat] += it.dura <= 0 ? Math.ceil(it.bonus * 0.25) : it.bonus; }
  me.eqBonus = b;
  me.bonusAtk = b.atk;
  me.maxhp += b.hp - old.hp; if (b.hp < old.hp) me.hp = Math.min(me.hp, me.maxhp); else me.hp += b.hp - old.hp;
  me.maxmana += b.mana - old.mana; me.mana = Math.min(me.mana, me.maxmana);
}
function pickupCheck() {
  for (const l of loot) {
    if (Math.hypot(l.x - me.x, l.y - me.y) < 26) {
      if (l.kind === 'gold') { me.gold += l.amount; float(l.x, l.y, '+' + l.amount + ' gold', '#ffd75a'); sfx(1300, 0.08, 'triangle', 0.07); l.dead = true; }
      else if (l.kind === 'potion') { me.potions++; float(l.x, l.y, '+1 potion', '#ff6b8a'); sfx(900, 0.1, 'triangle', 0.07); l.dead = true; }
      else if (l.kind === 'fragment') { me.fragments = (me.fragments || 0) + 1; float(l.x, l.y, '+1 cult fragment', '#c05aff'); sfx(1100, 0.1, 'sine', 0.08); l.dead = true; }
      else {
        // gear -> BAG (equip via C)
        if (me.bag.length >= 24) { float(l.x, l.y, 'BAG FULL!', '#ff5050'); continue; }
        me.bag.push({ slot: l.slot, icon: l.icon, stat: l.stat, bonus: l.bonus, rar: l.rar || 0, name: l.name, dura: l.dura, duraMax: l.duraMax });
        const rc = (RARITY[l.rar] || RARITY[0]).c;
        float(l.x, l.y, l.name + ' → bag (B)', rc);
        sfx(1400, 0.15, 'triangle', 0.09); ring(l.x, l.y - 10, 4, 4, 30, rc, 2);
        l.dead = true;
        if (bagOpen) renderPanels(); // open BAG refreshes immediately — no close/reopen needed
      }
    }
  }
  loot = loot.filter(l => !l.dead);
}

// ============================================================
// COMBAT — mouse-aimed, Diablo-style
// ============================================================
let mouseSX = W / 2, mouseSY = H / 2, aimAngle = 0;
let hoverAbility = -1; // ability-bar slot under the cursor (for tooltip)
cv.addEventListener('mousemove', e => {
  const r = cv.getBoundingClientRect();
  mouseSX = (e.clientX - r.left) * (cv.width / r.width);
  mouseSY = (e.clientY - r.top) * (cv.height / r.height);
  // hover detection over the ability bar slots
  hoverAbility = -1;
  if (uiMode === 'play') {
    const slot = 46, gap = 6, n = 4;
    const bx = W / 2 - (n * slot + (n - 1) * gap) / 2, by = H - slot - 10;
    for (let i = 0; i < n; i++) {
      const x = bx + i * (slot + gap);
      if (mouseSX >= x && mouseSX <= x + slot && mouseSY >= by && mouseSY <= by + slot) hoverAbility = i;
    }
  }
});
// click-to-move: hold LMB walk toward the cursor (Diablo style), keyboard overrides
let wantMove = false;

function damageEnemy(e, dmg, color, crit) {
  e.hp -= dmg;
  e.hitFlash = 6;
  float(e.x, e.y - 20, (crit ? '✦' : '') + Math.round(dmg), crit ? '#ffd75a' : '#ff7b6b');
  burst(e.x, e.y - 14, color || '#ff6b4a', crit ? 10 : 6);
  if (e.hp <= 0 && e.alive) {
    e.alive = false;
    game.kills++;
    if (game.quests) game.quests.kills++;
    grantXp(e.xp || 14);
    burst(e.x, e.y - 10, '#c8b0a0', 14);
    sfx(120, 0.2, 'sawtooth', 0.1);
    // DEATH ANIMATION — the enemy collapses instead of vanishing
    corpses.push({ x: e.x, y: e.y, files: e.files, h: e.h, t: 0, frame: 0, dir: e.kind === 'skeleton' ? 2 : 5 });
    // CULT FRAGMENTS — imp/necromancer kills drop quest fragments
    if (e.dropsFragment) {
      const n = e.kind === 'necromancer' ? 2 : 1;
      for (let i = 0; i < n; i++) loot.push({ kind: 'fragment', x: e.x + (R() - .5) * 20, y: e.y + (R() - .5) * 20, dropT: performance.now() });
    }
    rollLoot(e.x, e.y, game.level);
    // TREE: bloodlust — kills in a combo chain give extra xp
    if (me.comboT > 0 && me.tree.bloodlust) grantXp(me.tree.bloodlust * 6);
  }
}
function enemiesInArc(reach, arc, x, y, dir) {
  return enemies.filter(e => {
    const d = Math.hypot(e.x - x, e.y - y);
    if (d > reach) return false;
    const ang = Math.atan2(e.y - y, e.x - x);
    let rel = ang - dir; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI;
    return Math.abs(rel) < arc;
  });
}
function attack() {
  if (me.atkCd > 0 || !me.alive) return;
  me.atkCd = 18 - Math.min(6, me.sk.celerity);
  me.atkT = 12; me.atkDir = aimAngle;
  // combo: hits within 1.2s escalate ×1 → ×1.35 → ×2.1 (finisher)
  if (me.comboT > 0) me.comboStep = Math.min(2, me.comboStep + 1); else me.comboStep = 0;
  me.comboT = 72;
  const finisher = me.comboStep === 2;
  // LEGENDARY: each equipped legendary adds +8% crit chance
  const crit = R() < 0.1 + me.sk.might * 0.05 + legendaryCritBonus();
  let dmg = (22 + me.sk.might * 9 + (me.bonusAtk || 0)) * [1, 1.35, 2.1][me.comboStep];
  if (crit) {
    dmg *= 1.8;
    // LEGENDARY: each equipped legendary heals +3 HP on crit
    const heal = legendaryHealOnCrit();
    if (heal && me.hp < me.maxhp) { me.hp = Math.min(me.maxhp, me.hp + heal); float(me.x, me.y - 44, '+' + heal + ' ✦', '#6aef8a'); }
  }
  // DURABILITY: the weapon wears with every swing (min dura 0 = 25% effect)
  const w = me.equip.weapon;
  if (w && w.duraMax) w.dura = Math.max(0, w.dura - (R() < 0.12 ? 1 : 0));
  const arc = finisher && me.tree.cleave ? 2.6 : 1.5;
  const reach = 52 + me.sk.might * 4;
  const targets = enemiesInArc(reach, arc, me.x, me.y, aimAngle);
  let hitAny = false;
  for (const e of targets) {
    hitAny = true;
    damageEnemy(e, dmg, finisher ? '#ffd27a' : '#ff9a5a', crit);
    e.stun = Math.max(e.stun || 0, 14 + (finisher ? 20 : 0));
    // TREE: siphon — heal per hit
    if (me.tree.siphon && me.hp < me.maxhp) me.hp = Math.min(me.maxhp, me.hp + me.tree.siphon * 1.5);
    if (finisher) { // knockback
      for (let s = 0; s < 5; s++) { const nx = e.x + Math.cos(aimAngle) * 12, ny = e.y + Math.sin(aimAngle) * 12; if (walkable(nx, ny)) { e.x = nx; e.y = ny; } else break; }
    }
  }
  if (monster && monster.awake && Math.hypot(monster.x - me.x, monster.y - me.y) < reach + 10
    && Math.abs(Math.atan2(monster.y - me.y, monster.x - me.x) - aimAngle) < arc) {
    hitAny = true;
    monster.hp -= dmg; monster.hitFlash = 6; monster.aggro = true;
    float(monster.x, monster.y - 40, (crit ? '✦' : '') + Math.round(dmg), crit ? '#ffd75a' : '#ff7b6b');
    burst(monster.x, monster.y - 30, '#ffd27a', 8);
    if (monster.hp <= 0) killBoss();
  }
  if (!hitAny) me.comboStep = 0;
  // FX: layered slash arcs
  if (finisher) { shakeAdd(5); sfx(90, 0.2, 'sawtooth', 0.18); ring(me.x, me.y - 20, 10, 7, reach + 30, '#ffd27a', 5); }
  else { shakeAdd(1.5); sfx(300 + R() * 200, 0.07, 'square', 0.08); }
  // axe sword trail
  for (let i = 0; i < 3; i++) {
    const a2 = aimAngle + (i - 1) * 0.3;
    particles.push({ x: me.x + Math.cos(a2) * reach * 0.75, y: me.y - 16 + Math.sin(a2) * reach * 0.75, vx: Math.cos(a2) * 3, vy: Math.sin(a2) * 3, life: 9, c: finisher ? '#ffd27a' : '#dff0ff', big: true });
  }
}
// SHADOW DASH (RMB) — quick dodge with brief invulnerability feel
function dash() {
  if (me.dashCd > 0 || !me.alive) return;
  me.dashCd = 90 - me.sk.celerity * 8; me.dashT = 12; me.dashDir = aimAngle;
  // TREE: shadowstep — dash damages what you pass through
  sfx(700, 0.12, 'sine', 0.09);
  for (const p of burstTrail(me.x, me.y, me.dashDir, 60)) { }
}
function burstTrail(x, y, a, len) {
  const arr = [];
  for (let i = 0; i < 6; i++) arr.push(particles.push({ x: x + Math.cos(a) * i * len / 6, y: y + Math.sin(a) * i * len / 6, vx: 0, vy: 0, life: 12, c: '#8a7abf' }));
  return arr;
}
// ARCANE NOVA (W) — mana burst hitting everything around you
function nova() {
  if (me.novaCd > 0 || !me.alive || me.mana < 20) return;
  me.mana -= 20; me.novaCd = 240 - me.sk.sorcery * 30;
  const dmg = (30 + me.sk.sorcery * 14) * (1 + me.tree.tempest * 0.25);
  for (const e of enemies) {
    const d = Math.hypot(e.x - me.x, e.y - me.y);
    if (d < 110) { damageEnemy(e, dmg, '#9ad4ff'); e.stun = 30; }
  }
  if (monster && monster.awake && Math.hypot(monster.x - me.x, monster.y - me.y) < 130) {
    monster.hp -= dmg; monster.aggro = true; float(monster.x, monster.y - 40, Math.round(dmg), '#9ad4ff');
    if (monster.hp <= 0) killBoss();
  }
  ring(me.x, me.y - 20, 12, 9, 120, '#9ad4ff', 5);
  ring(me.x, me.y - 20, 4, 5, 70, 'rgba(180,220,255,0.7)', 2);
  shakeAdd(6);
  sfx(1600, 0.25, 'sawtooth', 0.16); sfx(90, 0.3, 'square', 0.1);
}
// HOOK (E) — grapple from the BR: grabs walls (pulls YOU), yanks enemies to you
let hook = null;
function fireHook() {
  if (hook) { hook = null; sfx(200, 0.08, 'square', 0.06); return; } // press again to cancel
  if (me.hookCd > 0 || !me.alive) return;
  me.hookCd = 70;
  // launch from in front of the hero so an adjacent wall can't instantly swallow it
  const sx = me.x + Math.cos(aimAngle) * 14, sy = me.y - 20 + Math.sin(aimAngle) * 14;
  hook = { x: sx, y: sy, vx: Math.cos(aimAngle) * 13, vy: Math.sin(aimAngle) * 13, state: 'out', max: 300, len: 14, travel: 0, target: null, friendly: false };
  sfx(700, 0.08, 'triangle', 0.08);
}
function updateHook() {
  if (!hook) return;
  if (hook.state === 'out') {
    hook.x += hook.vx; hook.y += hook.vy;
    hook.len += 13; hook.travel += 13;
    const grabbed = enemies.find(e => e.alive && Math.hypot(e.x - hook.x, e.y - 16 - hook.y) < 22);
    if (grabbed) { hook.state = 'pull'; hook.target = grabbed; burst(hook.x, hook.y, '#bfe8ff', 8); sfx(140, 0.15, 'square', 0.12); return; }
    for (const p of net.peers.values()) {
      if (p.alive && Math.hypot(p.x - hook.x, p.y - 16 - hook.y) < 22) { hook.state = 'pull'; hook.target = p; hook.friendly = true; sfx(500, 0.1, 'triangle', 0.08); return; }
    }
    // hook latches ANY wall — no minimum travel (rooms are small; a wall can
    // be 20px away and the pull is still useful). 'out' -> 'pull' always.
    const hitWall = solidAt(hook.x, hook.y); // walls AND out-of-map count
    if (hitWall) { hook.state = 'pull'; sfx(300, 0.12, 'square', 0.08); }
    else if (hook.len > hook.max) hook.state = 'back';
  } else if (hook.state === 'pull') {
    if (hook.friendly) {
      const t = hook.target, tdx = me.x - t.x, tdy = me.y - t.y, td = Math.hypot(tdx, tdy) || 1;
      if (td < 34) { hook = null; burst(t.x, t.y, '#bfe8ff', 6); return; }
      t.x += tdx / td * 8; t.y += tdy / td * 8;
    } else if (hook.target && hook.target.alive) {
      hook.x = hook.target.x; hook.y = hook.target.y - 16;
      const t = hook.target, tdx = me.x - t.x, tdy = me.y - t.y, td = Math.hypot(tdx, tdy) || 1;
      if (td < 46) { damageEnemy(t, 14, '#bfe8ff'); t.stun = 40; burst(t.x, t.y, '#bfe8ff', 14); shakeAdd(6); sfx(90, 0.2, 'sawtooth', 0.14); hook = null; return; }
      const step = Math.min(10, td - 20);
      const nx = t.x + tdx / td * step, ny = t.y + tdy / td * step;
      if (walkable(nx, ny)) { t.x = nx; t.y = ny; }
    } else {
      // WALL: yank me toward the hook point FAST (body collision, stop at wall)
      const dx = hook.x - me.x, dy = hook.y - me.y, d = Math.hypot(dx, dy) || 1;
      const step = Math.min(9, d - 20);
      const nx = me.x + dx / d * step, ny = me.y + dy / d * step;
      if (bodyFree(nx, me.y)) me.x = nx;
      if (bodyFree(me.x, ny)) me.y = ny;
      if (d < 34 || !bodyFree(nx, ny)) hook = null;
    }
  } else if (hook.state === 'back') { hook.len -= 18; if (hook.len <= 0) hook = null; }
}
// POTION (SPACE) — heal
function drinkPotion() {
  if (me.potions <= 0 || !me.alive || me.hp >= me.maxhp) return;
  me.potions--; me.hp = Math.min(me.maxhp, me.hp + me.maxhp * 0.45);
  float(me.x, me.y - 30, '+' + Math.round(me.maxhp * 0.45) + ' HP', '#6aef8a');
  burst(me.x, me.y - 20, '#6aef8a', 10); sfx(800, 0.25, 'sine', 0.12);
}
function killBoss() {
  monster.hp = 0; monster.awake = false; monsterKilled++;
  shakeAdd(14); trauma = 1;
  burst(monster.x, monster.y - 40, '#ffd75a', 40);
  ring(monster.x, monster.y - 30, 10, 10, 160, '#ffd75a', 6);
  sfx(60, 1.0, 'sawtooth', 0.25); sfx(1200, 0.5, 'triangle', 0.15);
  grantXp(120 + game.level * 80);
  say(monster.name + ' FALLS! Stairs revealed — step on ▼', 3600);
  for (let i = 0; i < 3; i++) rollLoot(monster.x + (R() - .5) * 80, monster.y + (R() - .5) * 80, game.level);
  monster.x = -9999; monster.y = -9999;
}
function grantXp(n) {
  me.xp += n;
  while (me.xp >= me.xpNext) {
    me.xp -= me.xpNext; me.level++; me.xpNext = Math.floor(me.xpNext * 1.45);
    me.skillPts++; me.maxhp += 12; me.hp = me.maxhp; me.maxmana += 5; me.mana = me.maxmana;
    float(me.x, me.y - 46, 'LEVEL UP! ' + me.level, '#ffd75a');
    ring(me.x, me.y - 20, 8, 6, 80, '#ffd75a', 4);
    sfx(880, 0.3, 'triangle', 0.15);
    say('LEVEL ' + me.level + ' — +1 skill point (TAB)', 2600);
  }
}
function spendSkill(which) {
  if (me.skillPts <= 0) return;
  const advanced = { cleave: 'might', bloodlust: 'might', shadowstep: 'celerity', tempest: 'sorcery', siphon: 'might', ward: 'sorcery' };
  if (advanced[which] && me.sk[advanced[which]] < 2) { say('Requires ' + advanced[which].toUpperCase() + ' II first!', 1800); return; }
  if (me.tree && me.tree[which] != null) {
    if (me.tree[which] >= 3) { say('MAXED', 1200); return; }
    me.tree[which]++;
  } else {
    if (me.sk[which] >= 3) { say('MAXED — advanced tree unlocked (TAB)', 2000); return; }
    me.sk[which]++;
  }
  me.skillPts--;
  const names = { might: 'MIGHT', celerity: 'CELERITY', sorcery: 'SORCERY', cleave: 'CLEAVE', bloodlust: 'BLOODLUST', shadowstep: 'SHADOWSTEP', tempest: 'TEMPEST', siphon: 'SIPHON', ward: 'WARD' };
  say(names[which] + ' → ' + (me.tree[which] || me.sk[which]), 1800);
  sfx(700, 0.12, 'triangle', 0.1);
  if (treeOpen) renderTree(); // live-update the + buttons and pips
}
let treeOpen = false;
// SKILL TREE — 3 branches, clickable nodes with + buttons. No more K-cycling.
const SKILL_TREE = [
  // WAR branch (might line)
  { id: 'might', name: 'MIGHT', branch: 'WAR', tier: 0, max: 3, req: null, desc: '+9 dmg, +4 reach, +5% crit per level' },
  { id: 'cleave', name: 'CLEAVE', branch: 'WAR', tier: 1, max: 3, req: 'might', desc: 'finisher hits ALL around (wide arc)' },
  { id: 'bloodlust', name: 'BLOODLUST', branch: 'WAR', tier: 2, max: 3, req: 'cleave', desc: 'combo kills give +6 XP per level' },
  { id: 'siphon', name: 'SIPHON', branch: 'WAR', tier: 2, max: 3, req: 'cleave', desc: 'heal +1.5 HP per sword hit, per level' },
  // SPEED branch (celerity line)
  { id: 'celerity', name: 'CELERITY', branch: 'SPEED', tier: 0, max: 3, req: null, desc: '-cooldowns, +6% move speed per level' },
  { id: 'shadowstep', name: 'SHADOWSTEP', branch: 'SPEED', tier: 1, max: 3, req: 'celerity', desc: 'dash damages enemies you pass through' },
  { id: 'riposte', name: 'RIPOSTE', branch: 'SPEED', tier: 2, max: 3, req: 'shadowstep', desc: '+8% counter-attack chance per level' },
  // ARCANE branch (sorcery line)
  { id: 'sorcery', name: 'SORCERY', branch: 'ARCANE', tier: 0, max: 3, req: null, desc: '+14 nova dmg, -nova cooldown per level' },
  { id: 'tempest', name: 'TEMPEST', branch: 'ARCANE', tier: 1, max: 3, req: 'sorcery', desc: 'nova hits +25% per level' },
  { id: 'ward', name: 'WARD', branch: 'ARCANE', tier: 2, max: 3, req: 'tempest', desc: '-8% incoming damage per level' }
];
function skillUnlocked(node) {
  if (!node.req) return true;
  // prereq: core skill at rank II, or any advanced prereq at rank 1+
  return (me.sk[node.req] || 0) >= 2 || (me.tree[node.req] || 0) >= 1;
}
function skillRank(id) { return me.tree[id] !== undefined ? (me.tree[id] || 0) : (me.sk[id] || 0); }
function toggleTree() {
  treeOpen = !treeOpen;
  renderTree();
}
function renderTree() {
  const el = document.getElementById('tree');
  if (!el) return;
  if (!treeOpen) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  const branches = ['WAR', 'SPEED', 'ARCANE'];
  const bColor = { WAR: '#ff7a4a', SPEED: '#7ab0e0', ARCANE: '#b07aff' };
  let html = `<div style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);border:2px solid #6a4a2a;border-radius:16px;padding:18px;background:linear-gradient(160deg,rgba(14,9,6,0.97),rgba(6,4,3,0.97));width:660px;z-index:9;box-shadow:0 0 60px #000, inset 0 0 40px rgba(120,70,20,0.06)">
    <div style="color:#e8a33d;font-weight:bold;letter-spacing:3px;text-align:center;font-size:16px">✦ SKILL TREE ✦</div>
    <div style="color:#9ab;text-align:center;font-size:12px;margin:4px 0 12px">Skill points: <b style="color:#8f8;font-size:14px">${me.skillPts}</b> — click + to spend · TAB closes</div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px">`;
  for (const br of branches) {
    const nodes = SKILL_TREE.filter(n => n.branch === br);
    const col = bColor[br];
    html += `<div><div style="text-align:center;color:${col};font-weight:bold;letter-spacing:2px;border-bottom:1px solid ${col}44;padding-bottom:4px;margin-bottom:10px">${br}</div>`;
    for (const n of nodes) {
      const rank = skillRank(n.id);
      const unlocked = skillUnlocked(n);
      const maxed = rank >= n.max;
      const canBuy = unlocked && !maxed && me.skillPts > 0;
      const pips = Array.from({ length: n.max }, (_, i) => i < rank ? '◆' : '◇').join('');
      html += `<div style="border:1px solid ${rank > 0 ? col : '#3a2a20'};border-radius:10px;padding:7px 9px;margin-bottom:${n.tier < 2 ? '16px' : '0'};background:#0a0605;opacity:${unlocked ? 1 : 0.45}">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <b style="color:${rank > 0 ? col : unlocked ? '#9a8a7a' : '#554a40'};font-size:12px">${n.name}</b>
          ${canBuy ? `<button onclick="spendSkill('${n.id}')" style="font-family:inherit;background:${col}33;color:${col};border:1px solid ${col};border-radius:6px;width:22px;height:22px;font-weight:bold;cursor:pointer;padding:0;line-height:1">+</button>` : maxed ? '<span style="color:#e8a33d;font-size:10px">MAX</span>' : ''}
        </div>
        <div style="color:${col};font-size:11px;letter-spacing:1px">${pips} <span style="color:#665">${rank}/${n.max}</span></div>
        <div style="color:#8a7a6a;font-size:10px;margin-top:2px">${n.desc}</div>
        ${!unlocked ? `<div style="color:#744;font-size:9px;margin-top:2px">requires ${SKILL_TREE.find(x => x.id === n.req).name} II</div>` : ''}
      </div>`;
    }
    html += '</div>';
  }
  html += '</div></div>';
  el.innerHTML = html;
}

// ============================================================
// CHARACTER (C) & BAG (B) panels — Diablo paper-doll UI
// ============================================================
let charOpen = false, bagOpen = false;
function renderPanels() {
 const cEl = document.getElementById('char'), bEl = document.getElementById('bag');
 if (cEl) cEl.style.display = charOpen ? 'block' : 'none';
 if (bEl) bEl.style.display = bagOpen ? 'block' : 'none';
 if (charOpen && cEl) {
   const slotBox = (slot, label, icon) => {
     const it = me.equip[slot];
     const c = it ? RARITY[it.rar || 0].c : '#3a3a3a';
     // PNG pixel-art icon (icon-*.png); the paper-doll placeholder stays emoji
     const im = it ? ICONS[it.icon] : null;
     const shown = im && im.complete && im.naturalWidth
       ? `<img src="assets/${it.icon}" style="width:34px;height:34px;object-fit:contain;margin-top:6px;filter:${'drop-shadow(0 0 4px ' + c + ')'}">`
       : `<div style="font-size:24px;margin-top:6px;filter:${it ? 'drop-shadow(0 0 4px ' + c + ')' : 'grayscale(1) opacity(0.3)'}">${it ? (icon || '🔧') : icon}</div>`;
     return `<div style="border:2px solid ${c};border-radius:10px;width:78px;height:78px;text-align:center;cursor:pointer;background:linear-gradient(180deg,#120c08,#080504);box-shadow:${it ? '0 0 12px ' + c + '55' : 'inset 0 0 8px #000'}"
       onclick="unequipItem('${slot}')" title="${it ? it.name + ' — click to unequip' : label + ' (empty) — click to unequip'}">
       ${shown}
       <div style="color:${it ? c : '#4a4038'};font-size:9px;margin-top:3px;letter-spacing:0.5px">${it ? it.name : label}</div>
       ${it ? `<div style="color:#9ab;font-size:10px;font-weight:bold">+${it.bonus} ${({ atk: 'ATK', hp: 'HP', mana: 'MANA' })[it.stat]}</div>` : `<div style="color:#332a22;font-size:9px">empty</div>`}</div>`;
   };
   const mkEquip = () => me.equip;
   const s = (k) => me.equip[k];
   const sumStat = (st) => { let v = 0; for (const k in me.equip) { const it = me.equip[k]; if (it && it.stat === st) v += it.bonus; } return v; };
   cEl.innerHTML = `<div style="position:fixed;top:50px;left:12px;border:2px solid #6a4a2a;border-radius:14px;padding:14px;background:linear-gradient(160deg,rgba(16,10,6,0.97),rgba(6,4,3,0.97));width:330px;z-index:8;box-shadow:0 0 40px #000, inset 0 0 30px rgba(120,70,20,0.06)">
     <div style="color:#e8a33d;font-weight:bold;letter-spacing:2px;text-align:center">⚔ CHARACTER ⚔ <span style="color:#766;font-size:11px;letter-spacing:0">(C closes)</span></div>
     <div style="color:#c9b8a0;font-size:12px;text-align:center;margin:4px 0 10px">LEVEL ${me.level} KNIGHT · ${me.gold} 🪙</div>
     <div style="display:grid;grid-template-columns:repeat(3,84px);gap:6px;justify-content:center;align-items:start;margin-bottom:10px">
       ${slotBox('helm', 'HELM', '👑')}
       ${slotBox('amulet', 'AMULET', '📿')}
       ${slotBox('cloak', 'CLOAK', '🧥')}
       ${slotBox('shoulders', 'SHOULDER', '🦾')}
       <div style="height:78px;border:2px solid #4a3a20;border-radius:12px;background:radial-gradient(ellipse at 50% 30%,#1c1410,#0a0605);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
         <div style="font-size:26px">🛡</div>
         <div style="color:#e8a33d;font-size:13px;font-weight:bold">Lv ${me.level}</div>
       </div>
       ${slotBox('armor', 'ARMOR', '🛡')}
       ${slotBox('bracers', 'BRACERS', '🪝')}
       ${slotBox('gloves', 'GLOVES', '🧤')}
       ${slotBox('weapon', 'WEAPON', '⚔')}
       ${slotBox('shield', 'OFFHAND', '🛡')}
       ${slotBox('belt', 'BELT', '🪢')}
       ${slotBox('legs', 'LEGS', '🦵')}
       ${slotBox('boots', 'BOOTS', '🥾')}
       ${slotBox('ring', 'RING', '💍')}
       ${slotBox('trinket', 'TRINKET', '🔮')}
       ${slotBox('relic', 'RELIC', '🟣')}
     </div>
     <div style="border-top:1px solid #3a2a18;margin-top:6px;padding-top:8px;color:#9ab;font-size:12px;line-height:1.8">
       <div style="display:flex;justify-content:space-between"><span>❤ HP</span><b style="color:#ff6b6b">${Math.round(me.hp)}/${me.maxhp} <span style="color:#6a5a4a;font-size:10px">(+${sumStat('hp')} gear)</span></b></div>
       <div style="display:flex;justify-content:space-between"><span>✦ MANA</span><b style="color:#7a8aff">${me.mana | 0}/${me.maxmana} <span style="color:#6a5a4a;font-size:10px">(+${sumStat('mana')} gear)</span></b></div>
       <div style="display:flex;justify-content:space-between"><span>⚔ ATTACK</span><b style="color:#ffd75a">${22 + me.sk.might * 9 + (me.bonusAtk || 0)} <span style="color:#6a5a4a;font-size:10px">(+${sumStat('atk')} gear)</span></b></div>
       <div style="display:flex;justify-content:space-between"><span>🧪 POTIONS</span><b>${me.potions}</b></div>
       <div style="display:flex;justify-content:space-between"><span>💀 KILLS</span><b>${game ? game.kills : 0}</b></div>
     </div>
     <div style="color:#665;font-size:10px;margin-top:8px;text-align:center">click a slot to unequip → returns to bag (B)</div>
   </div>`;
 }
 if (bagOpen && bEl) {
   const cells = me.bag.map((it, i) => {
     const im = ICONS[it.icon];
     const pic = im && im.complete && im.naturalWidth ? `<img src="assets/${it.icon}" style="width:28px;height:28px;object-fit:contain">` : `<span style="font-size:20px">${it.icon}</span>`;
     return `<div style="position:relative;border:2px solid ${RARITY[it.rar || 0].c};border-radius:8px;width:52px;height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;background:#0a0705"
     onclick="equipItem(${i})" title="${it.name} +${it.bonus} ${({ atk: 'ATK', hp: 'HP', mana: 'MANA' })[it.stat]}${it.rar === 3 ? ' · LEGENDARY: +8% crit, +3 HP on crit' : ''} — click to equip">
     ${pic}<span style="font-size:9px;color:${RARITY[it.rar || 0].c}">+${it.bonus}</span>
     <span onclick="event.stopPropagation();dropBagItem(${i})" style="position:absolute;top:-6px;right:-6px;width:16px;height:16px;border-radius:50%;background:#2a1410;border:1px solid #6a4a2a;color:#c9a;font-size:9px;line-height:14px;text-align:center;cursor:pointer" title="drop on the ground">↓</span></div>`;
   });
   while (cells.length < 12) cells.push('<div style="border:1px solid #2a2018;border-radius:8px;width:52px;height:52px;background:#060403"></div>');
   bEl.innerHTML = `<div style="position:fixed;top:60px;right:12px;border:2px solid #6a4a2a;border-radius:14px;padding:14px;background:rgba(10,6,5,0.96);width:300px;z-index:8;box-shadow:0 0 40px #000">
     <div style="color:#e8a33d;font-weight:bold">BAG ${me.bag.length}/24 <span style="color:#766;font-size:11px">(B closes)</span></div>
     <div style="color:#866;font-size:11px;margin:4px 0 8px">click = equip · ↓ = drop on the ground</div>
     <div style="display:flex;flex-wrap:wrap;gap:6px">${cells.join('')}</div></div>`;
 }
}
function toggleChar() { charOpen = !charOpen; renderPanels(); sfx(600, 0.08, 'triangle', 0.06); }
function toggleBag() { bagOpen = !bagOpen; renderPanels(); sfx(600, 0.08, 'triangle', 0.06); }

// ---------- input ----------
function onKeyDown(e) {
  const k = e.code || e.key;
  keys[k] = true;
  const gameKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyQ', 'KeyK', 'KeyM', 'KeyC', 'KeyB', 'Tab', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'ShiftLeft', 'ShiftRight', 'Enter'];
  if (gameKeys.includes(e.code) || gameKeys.includes(e.key)) e.preventDefault();
  if (uiMode !== 'play') return;
  // ===== DIABLO-STYLE BINDS =====
  // LMB = attack (also hold-to-walk) · RMB = dash · 1/2/3/4 = ability bar
  // E = talk · SPACE = potion · TAB = skill tree
  if (e.code === 'Digit1' || e.key === '1') { if (!e.repeat) attack(); }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { if (!e.repeat) dash(); } // SHIFT = dash/sprint
  if (e.code === 'Digit3' || e.key === '3') { if (!e.repeat) nova(); }
  if (e.code === 'Digit4' || e.key === '4') { if (!e.repeat) fireHook(); }
  if ((e.code === 'KeyQ' || e.key === 'q') && !e.repeat) attack(); // Q = attack (legacy)
  if ((e.code === 'Space' || e.key === ' ') && !e.repeat) drinkPotion();
  if ((e.code === 'KeyE' || e.key === 'e') && !e.repeat) {
    // nearest interactable wins: chest > smith > granny
    const nc = chests && chests.find(c => !c.broken && Math.hypot(c.x - me.x, c.y - me.y) < 60);
    if (nc) chestInteract();
    else if (vendor && Math.hypot(vendor.x - me.x, vendor.y - me.y) < 80) vendorInteract();
    else grannyInteract();
  }
  if ((e.code === 'KeyM' || e.key === 'm') && !e.repeat) coveMusicToggle();
  if ((e.code === 'KeyK' || e.key === 'k') && !e.repeat) toggleTree(); // K also opens the tree
  if (e.code === 'Tab' || e.key === 'Tab') { e.preventDefault(); toggleTree(); return; }
  if ((e.code === 'KeyC' || e.key === 'c') && !e.repeat) toggleChar();
  if ((e.code === 'KeyB' || e.key === 'b') && !e.repeat) toggleBag();
  if (e.code === 'Escape' || e.key === 'Escape') { charOpen = false; bagOpen = false; treeOpen = false; renderPanels(); if (document.getElementById('tree')) document.getElementById('tree').style.display = 'none'; }
}
function onKeyUp(e) { keys[e.code || e.key] = false; }
// ONE registration only — window+document double-binding made toggle keys
// (TAB/C/B) fire twice per press: open-then-instantly-closed.
window.addEventListener('keydown', onKeyDown, true);
window.addEventListener('keyup', onKeyUp, true);
cv.addEventListener('mousedown', e => {
  e.preventDefault();
  if (uiMode !== 'play') return;
  // clicking an ability-bar slot casts that ability (Diablo interface control)
  if (hoverAbility >= 0) { ABILITIES[hoverAbility].use(); return; }
  if (e.button === 0) { attack(); wantMove = true; }
  if (e.button === 2) fireHook(); // RMB = hook
});
window.addEventListener('mouseup', e => { if (e.button === 0) wantMove = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());

// ---------- background music: SoundCloud widget (own track) ----------
const SC_API = 'https://w.soundcloud.com/player/?url=';
const COVE_TRACK = 'https://soundcloud.com/achtball_official/the-drowned-cove-soundtrack';
const P_OPTS = '&color=%23231d2b&auto_play=true&hide_related=true&show_comments=false&show_user=false&show_reposts=false&visual=false';
// ---------- BACKGROUND MUSIC — synthesized dark dungeon loop ----------
// The SoundCloud widget iframe cost real frame time (video decode +
// cross-frame postMessage) and caused the stutters while streaming.
// This WebAudio loop costs ~0: two oscillators + slow filter sweep.
let scWidget = null, scOn = false, scVol = 0.14; // WebAudio gain scale
let musCtx = null, musNodes = [];
function musicStart() {
  if (scOn) return;
  // kill any pending stop-timer nodes from a previous cycle first
  try { musNodes.forEach(n => { try { n.stop && n.stop(); } catch (e) { } }); } catch (e) { }
  musNodes = [];
  try {
    musCtx = musCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (musCtx.state === 'suspended') musCtx.resume();
    // dark drone: two detuned saws through a low-pass, slow LFO breathing
    const g = musCtx.createGain(); g.gain.value = 0; g.connect(musCtx.destination);
    g.gain.cancelScheduledValues(musCtx.currentTime);
    g.gain.setValueAtTime(0, musCtx.currentTime);
    g.gain.linearRampToValueAtTime(scVol, musCtx.currentTime + 3); // 3s fade-in at consistent quiet volume
    const filt = musCtx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 220; filt.Q.value = 4;
    filt.connect(g);
    const lfo = musCtx.createOscillator(), lfoG = musCtx.createGain();
    lfo.frequency.value = 0.08; lfoG.gain.value = 90; lfo.connect(lfoG).connect(filt.frequency); lfo.start();
    const mk = (f, det) => { const o = musCtx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(filt); o.start(); return o; };
    // D minor-ish: D1 drone + A1 fifth + occasional D2 octave via detune
    const o1 = mk(36.7, 0), o2 = mk(36.7, 7), o3 = mk(55, -5);
    musNodes = [g, filt, lfo, lfoG, o1, o2, o3];
    scOn = true;
    say('🎵 dark cove ambient — M to stop', 2200);
  } catch (e) { }
}
function musicStop() {
  if (!musCtx) return;
  try {
    const g = musNodes[0];
    g.gain.linearRampToValueAtTime(0, musCtx.currentTime + 1.2);
    setTimeout(() => { musNodes.forEach(n => { try { n.stop && n.stop(); } catch (e) { } }); musNodes = []; }, 1400);
  } catch (e) { }
  scOn = false;
}
function coveMusicToggle() {
  if (scOn) musicStop(); else musicStart();
}

// ---------- audio ----------
let AC = null;
function sfx(f, d, type = 'square', v = 0.1) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = f * (0.92 + R() * 0.16);
    g.gain.setValueAtTime(v, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + d);
    o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
  } catch (e) { }
}
function burst(x, y, c, n) {
  // PERF: cap particles — big fights used to spawn hundreds of squares
  if (particles.length > 250) particles.splice(0, particles.length - 250);
  for (let i = 0; i < n; i++) { const a = R() * 6.28, s = R() * 3; particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 18 + R() * 18, c }); }
}
function ring(x, y, r0, vr, maxR, color, width = 3) { rings.push({ x, y, r: r0, vr, maxR, c: color, w: width }); }
function float(x, y, text, c) { floats.push({ x, y, text, c, life: 50 }); }
function shakeAdd(n) { shake = Math.min(shake + n, 14); trauma = Math.min(1, trauma + n / 14); }

// ---------- update ----------
function update() {
  if (uiMode !== 'play' || !game) return;
  game.t++;
  if (msgT > 0 && --msgT === 0) MSG.style.opacity = 0;
  if (hitStop > 0) { hitStop--; return; }
  for (const k of ['atkCd', 'atkT', 'dashCd', 'dashT', 'novaCd', 'hookCd', 'comboT', 'iT']) if (me[k] > 0) me[k]--;
  if (me.comboT <= 0) me.comboStep = 0;
  me.mana = Math.min(me.maxmana, me.mana + 0.06); // mana regen

  // aim: mouse angle from the player (used for ATTACK direction)
  const aimMdx = mouseSX - (me.x - camX), aimMdy = mouseSY - (me.y - 24 - camY);
  if (Math.abs(aimMdx) > 4 || Math.abs(aimMdy) > 4) aimAngle = Math.atan2(aimMdy, aimMdx);
  me.aim = aimAngle;
  // face follows MOVEMENT first (Diablo style: run right = face right);
  // the mouse only sets facing when you ATTACK (in attack())
  // (set in the movement block below)

  // movement: WASD/arrows, or click-to-move toward the mouse
  if (me.alive) {
    let dx = 0, dy = 0;
    if (keys.KeyW || keys.ArrowUp) dy -= 1;
    if (keys.KeyS || keys.ArrowDown) dy += 1;
    if (keys.KeyA || keys.ArrowLeft) dx -= 1;
    if (keys.KeyD || keys.ArrowRight) dx += 1;
    if (!dx && !dy && wantMove) {
      const mdx = mouseSX - (me.x - camX), mdy = mouseSY - (me.y - 24 - camY);
      const md = Math.hypot(mdx, mdy);
      if (md > 26) { dx = mdx / md; dy = mdy / md; }
    }
    me.moving = !!(dx || dy);
    if (me.moving) {
      const l = Math.hypot(dx, dy) || 1;
      let spd = me.speed * (1 + me.sk.celerity * 0.06);
      // dash burst — same per-axis wall collision as normal movement
      // (a dash must never plant you inside a wall; it just moves you faster)
      if (me.dashT > 0) {
        spd *= 2.6;
        // dash follows held keys; if none held, use the aim direction
        let ddx, ddy;
        if (dx || dy) { const dl = Math.hypot(dx, dy) || 1; ddx = dx / dl; ddy = dy / dl; }
        else { ddx = Math.cos(me.dashDir); ddy = Math.sin(me.dashDir); }
        const nx = me.x + ddx * spd, ny = me.y + ddy * spd;
        if (bodyFree(nx, me.y)) me.x = nx; else me.dashT = 0; // wall: dash stops, you slide along it
        if (bodyFree(me.x, ny)) me.y = ny; else me.dashT = 0;
        // safety net: if somehow inside a wall (edge case), push out to nearest open tile
        if (solidAt(me.x, me.y)) {
          for (let r = 1; r <= 4 && solidAt(me.x, me.y); r++) {
            for (let a = 0; a < 8; a++) {
              const ax = me.x + Math.cos(a * Math.PI / 4) * r * TS * 0.5, ay = me.y + Math.sin(a * Math.PI / 4) * r * TS * 0.5;
              if (walkable(ax, ay)) { me.x = ax; me.y = ay; break; }
            }
          }
        }
        // shadowstep: damage on pass
        if (me.tree.shadowstep) for (const e of enemies) if (Math.hypot(e.x - me.x, e.y - me.y) < 26 && !e.dashHit) { e.dashHit = true; damageEnemy(e, 18, '#8a7abf'); }
      } else {
        const nx = me.x + dx / l * spd, ny = me.y + dy / l * spd;
        if (bodyFree(nx, me.y)) me.x = nx;
        if (bodyFree(me.x, ny)) me.y = ny;
      }
      if (!me.dashT) for (const e of enemies) e.dashHit = false;
      // face follows the direction you RUN (Diablo style); mouse only aims attacks
      if (dx) me.face = dx > 0 ? 1 : -1;
      me.vert = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'back' : 'front') : 'side';
      me.ft++; if (me.ft % 6 === 0) me.frame = (me.frame + 1) % 6;
    }
  }

  // hook physics
  updateHook();
  unstick(); // the hero can NEVER stay inside a wall, whatever moved him there
  // loot pickup
  pickupCheck();

  // ENEMIES — Diablo packs: chase when in line of sight, attack in melee
  // PERF: losCache memoizes line-of-sight per enemy (Bresenham was the hot path)
  const losCache = new Map();
  for (const e of enemies) {
    if (!e.alive) continue;
    if (e.hitFlash > 0) e.hitFlash--;
    if (e.stun > 0) { e.stun--; continue; }
    const d = Math.hypot(me.x - e.x, me.y - e.y);
    let seen = losCache.get(e);
    if (seen === undefined) {
      seen = d < 210 && hasLos(e.x, e.y, me.x, me.y) && game.t > 120; // 2s spawn grace
      losCache.set(e, seen);
    }
    if (seen) {
      const ang = Math.atan2(me.y - e.y, me.x - e.x);
      if (e.ranged) {
        // wizzard: keeps distance, casts
        if (d < 90) { const nx = e.x - Math.cos(ang) * e.speed, ny = e.y - Math.sin(ang) * e.speed; if (walkable(nx, ny)) { e.x = nx; e.y = ny; } }
        else if (d > 190) { const nx = e.x + Math.cos(ang) * e.speed * 0.7, ny = e.y + Math.sin(ang) * e.speed * 0.7; if (walkable(nx, ny)) { e.x = nx; e.y = ny; } }
        if (--e.cool <= 0) { e.cool = 90; e.castT = 14; particles.push({ x: e.x, y: e.y - 24, vx: Math.cos(ang) * 5, vy: Math.sin(ang) * 5, life: 40, c: '#b060ff', boltProj: true, dmg: e.dmg }); sfx(400, 0.2, 'sine', 0.08); }
      } else if (d > 26) {
        const nx = e.x + Math.cos(ang) * e.speed, ny = e.y + Math.sin(ang) * e.speed;
        if (walkable(nx, e.y)) e.x = nx;
        if (walkable(e.x, ny)) e.y = ny;
        e.ft++; if (e.ft % 9 === 0) e.frame = (e.frame + 1) % 4;
      }
      if (d < 32 && --e.cool <= 0) { e.cool = 55; hurtPlayer(e.dmg, e.kind.toUpperCase()); }
    }
    e.ft++; if (e.ft % 10 === 0) e.frame = (e.frame + 1) % 4;
  }
  enemies = enemies.filter(e => e.alive);

  // BOSS — the ancient one of this floor; wakes when you come near
  // (NOTE: the wake check must run even while asleep — old condition
  // `monster.awake !== false` meant the sleeping boss was NEVER evaluated,
  // so he stayed frozen forever. Fixed by branching on hp only.)
  if (monster && monster.hp > 0 && monster.x > -999) {
    if (!monster.awake) {
      if (Math.hypot(me.x - monster.x, me.y - monster.y) < 200) {
        monster.awake = true; monster.aggro = true;
        say(monster.name + ' AWAKENS!', 3000); shakeAdd(10); sfx(50, 1.0, 'sawtooth', 0.25);
      }
    } else if (net.host || !net.on) {
      const d = Math.hypot(me.x - monster.x, me.y - monster.y);
      if (d > 30) {
        const ang = Math.atan2(me.y - monster.y, me.x - monster.x);
        const nx = monster.x + Math.cos(ang) * monster.speed, ny = monster.y + Math.sin(ang) * monster.speed;
        // per-axis slide: a big boss must not jam on wall corners
        if (bodyFree(nx, monster.y)) monster.x = nx;
        if (bodyFree(monster.x, ny)) monster.y = ny;
        // boss unstick: if wedged, spiral to the nearest open tile
        if (!bodyFree(monster.x, monster.y)) {
          for (let r = 1; r <= 5; r++) {
            let done = false;
            for (let a = 0; a < 12 && !done; a++) {
              const ax = monster.x + Math.cos(a * Math.PI / 6) * r * TS * 0.45, ay = monster.y + Math.sin(a * Math.PI / 6) * r * TS * 0.45;
              if (bodyFree(ax, ay)) { monster.x = ax; monster.y = ay; done = true; }
            }
            if (done) break;
          }
        }
        monster.ft++; if (monster.ft % 8 === 0) monster.frame = (monster.frame + 1) % 4;
      }
      if (d < 40 && --monster.cool <= 0) { monster.cool = 70; hurtPlayer(16 + game.level * 4, monster.name); ring(monster.x, monster.y - 30, 8, 6, 60, '#ff5050', 4); }
      netSend({ t: 'boss', x: monster.x, y: monster.y, hp: monster.hp, aggro: monster.aggro, awake: monster.awake, frame: monster.frame });
    } else if (net.bossState) {
      monster.x = net.bossState.x; monster.y = net.bossState.y; monster.hp = net.bossState.hp;
      monster.aggro = net.bossState.aggro; monster.awake = net.bossState.awake; monster.frame = net.bossState.frame || 0;
    }
    game.danger = monster.awake ? Math.max(0, Math.min(1, 1 - Math.hypot(me.x - monster.x, me.y - monster.y) / 420)) : 0;
  }

  // projectiles (wizzard bolts)
  particles = particles.filter(p => {
    if (p.boltProj) {
      p.x += p.vx; p.y += p.vy;
      if (Math.hypot(p.x - me.x, p.y - (me.y - 20)) < 20) { hurtPlayer(p.dmg, 'BOLT'); return false; }
      if (solidAt(p.x, p.y)) { burst(p.x, p.y, '#b060ff', 5); return false; }
      return --p.life > 0;
    }
    if (p.heart) { p.y += p.vy; return --p.life > 0; }
    p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy *= 0.9; return --p.life > 0;
  });
  rings = rings.filter(r => { r.r += r.vr; r.vr *= 0.96; return r.r < r.maxR; });
  floats = floats.filter(f => { f.y -= 0.8; return --f.life > 0; });

  // grannies wander gently
  for (const g of granniesQ) {
    g.t = (g.t || 0) + 1 / 60;
    const nx = g.x + Math.cos(g.t * 0.7) * 0.12, ny = g.y + Math.sin(g.t * 0.53) * 0.12;
    if (walkable(nx, ny)) { g.x = nx; g.y = ny; }
  }

  // STAIRS DOWN — deeper into the dark (boss must be dead on floors 0-1)
  if (me.alive && Math.hypot(me.x - stairs.x, me.y - stairs.y) < TS * 0.9) {
    if (game.level < LEVELS.length - 1 && monster.hp > 0) { say('The ' + monster.name + ' bars the way — slay him first!', 2400); }
    else {
      sfx(1100, 0.4, 'triangle', 0.2);
      const nl = game.level < LEVELS.length - 1 ? game.level + 1 : 0;
      say(nl === 0 ? 'You cleared the deep — it loops harder...' : 'Deeper into the dark...', 2400);
      startLevel(nl);
      return;
    }
  }

  // STAIRS UP — climb back one level (always allowed)
  if (stairsUp && me.alive && Math.hypot(me.x - stairsUp.x, me.y - stairsUp.y) < TS * 0.9) {
    sfx(900, 0.4, 'triangle', 0.2);
    say('You climb back up...', 2000);
    startLevel(game.level - 1);
    return;
  }

  // net: broadcast state
  netSend({ t: 'state', x: Math.round(me.x), y: Math.round(me.y), hp: Math.round(me.hp), alive: me.alive, face: me.face, moving: me.moving, aim: Math.round(aimAngle * 100) / 100, atkT: me.atkT });

  // camera follows me, CLAMPED to the map — the void behind map edges
  // (black rectangles) never enters the frame
  let fx = me.x, fy = me.y;
  if (net.peers.size) { let sx = me.x, sy = me.y, n = 1; for (const p of net.peers.values()) { sx += p.x; sy += p.y; n++; } fx = sx / n; fy = sy / n; }
  const maxX = MW * TS - W / 2, maxY = MH * TS - H / 2;
  const cx = Math.max(W / 2, Math.min(maxX, fx)), cy = Math.max(H / 2, Math.min(maxY, fy));
  camX += (cx - W / 2 - camX) * 0.1;
  camY += (cy - H / 2 - camY) * 0.1;
  shake *= 0.86; trauma *= 0.92;
  // dust motes drift
  for (const m of motes) { m.x += m.vx; m.y += m.vy; if (m.y < 0) m.y = MH * TS; if (m.x < 0) m.x = MW * TS; if (m.x > MW * TS) m.x = 0; }
  const dgr = game.danger;
  if (dgr > 0.25 && R() < dgr * 0.08) sfx(55, 0.1, 'sine', 0.2 * Math.min(1, dgr));
}
function hurtPlayer(dmg, by) {
  if (me.iT > 0 || !me.alive) return; // brief invulnerability after a hit — packs can't insta-shred
  const reduce = 1 - me.tree.ward * 0.08;
  me.hp -= dmg * reduce;
  me.iT = 40; // 0.66s
  shakeAdd(5);
  burst(me.x, me.y - 20, '#a33', 6);
  float(me.x, me.y - 40, '-' + Math.round(dmg), '#ff5050');
  if (me.hp <= 0 && me.alive) {
    me.alive = false;
    say('SLAIN by ' + by + ' — respawning...', 3000);
    setTimeout(() => {
      me.alive = true; me.hp = me.maxhp; me.mana = me.maxmana;
      const r0 = rooms[0]; me.x = (r0.cx - 0.5) * TS; me.y = (r0.cy - 0.5) * TS;
    }, 2200);
  }
}

// ============================================================
// RENDER — dark hollow look: torchlight radius, warm fire glow,
// cold blue shadows, fog of war (explored memory), vignette
// ============================================================
const explored = new Set();
function draw() {
  ctx.fillStyle = '#020204'; ctx.fillRect(0, 0, W, H);
  if (uiMode !== 'play' || !game) return;
  const x0 = Math.floor(camX / TS), y0 = Math.floor(camY / TS);
  // ---- floor & walls ----
  for (let y = y0; y <= y0 + H / TS + 1; y++) for (let x = x0; x <= x0 + W / TS + 1; x++) {
    const t = map[y]?.[x];
    const px = x * TS - camX, py = y * TS - camY;
    if (t === undefined) {
      // beyond the map edge — solid dark rock instead of empty black void
      const h = (x * 73856093) ^ (y * 19349663);
      ctx.fillStyle = '#0d0a10'; ctx.fillRect(px, py, TS, TS);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(px + (h & 15), py + 10 + ((h >> 4) & 9), 20, 3);
      continue;
    }
    if (t === 1) {
      // WALL — 0x72 autotiling: the row ABOVE floor shows the wall FACE
      // (wall_mid with top cap), rows deep in the mass show the dark TOP.
      // Out-of-bounds counts as wall.
      const tile = (yy, xx) => (yy < 0 || xx < 0 || yy >= MH || xx >= MW) ? 1 : map[yy][xx];
      const belowIsFloor = tile(y + 1, x) !== 1; // this row faces the room
      const leftFloor = tile(y, x - 1) !== 1, rightFloor = tile(y, x + 1) !== 1;
      let wf;
      if (belowIsFloor) {
        // face row: front of the wall the player sees
        wf = leftFloor ? 'wall_edge_left.png' : rightFloor ? 'wall_edge_right.png' : 'wall_mid.png';
      } else {
        // interior of the wall mass: dark top
        wf = leftFloor ? 'wall_edge_mid_left.png' : rightFloor ? 'wall_edge_mid_right.png' : 'wall_top_mid.png';
      }
      const wim = SPR[wf] || SPR['wall_mid.png'];
      if (wim && wim.complete && wim.naturalWidth) {
        ctx.drawImage(wim, px, py, TS, TS);
        if (belowIsFloor) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px, py + TS, TS, 6); }
      } else {
        ctx.fillStyle = '#12101a'; ctx.fillRect(px, py, TS, TS);
      }
      if (!belowIsFloor) {
        // BEAUTY: interior wall mass was flat black — give it depth:
        // darken toward the top (ambient occlusion) + faint brick seams
        // (deterministic per tile, no flicker)
        const g = ctx.createLinearGradient(0, py, 0, py + TS);
        g.addColorStop(0, 'rgba(30,20,26,0.55)'); g.addColorStop(1, 'rgba(46,30,22,0.18)');
        ctx.fillStyle = g; ctx.fillRect(px, py, TS, TS);
        const h = (x * 73856093) ^ (y * 19349663); // cheap tile hash
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(px + (h & 15), py + 12 + ((h >> 4) & 7), 18, 2);
        ctx.fillRect(px + 4 + ((h >> 8) & 11), py + 27, 16, 2);
        ctx.fillStyle = 'rgba(120,90,60,0.05)';
        ctx.fillRect(px + ((h >> 3) & 12), py + 6 + ((h >> 6) & 9), 14, 3);
      }
    } else if (t === 5) {
      // STAIRS DOWN — glowing descent
      const pul = 0.6 + Math.sin(performance.now() / 300) * 0.25;
      ctx.fillStyle = '#12100c'; ctx.fillRect(px, py, TS, TS);
      for (let s = 0; s < 3; s++) { ctx.fillStyle = `rgba(232,163,61,${pul * (0.9 - s * 0.25)})`; ctx.fillRect(px + 4 + s * 5, py + 8 + s * 9, TS - 8 - s * 10, 6); }
      ctx.fillStyle = '#e8a33d'; ctx.font = 'bold 11px Consolas'; ctx.fillText('▼', px + TS / 2 - 4, py + TS - 4);
    } else if (t === 6) {
      // STAIRS UP — glowing ascent, back the way you came
      const pul = 0.6 + Math.sin(performance.now() / 300) * 0.25;
      ctx.fillStyle = '#12100c'; ctx.fillRect(px, py, TS, TS);
      for (let s = 0; s < 3; s++) { ctx.fillStyle = `rgba(140,200,255,${pul * (0.9 - s * 0.25)})`; ctx.fillRect(px + 4 + s * 5, py + 8 + s * 9, TS - 8 - s * 10, 6); }
      ctx.fillStyle = '#8ac8ff'; ctx.font = 'bold 11px Consolas'; ctx.fillText('▲', px + TS / 2 - 4, py + TS - 4);
    } else {
      // FLOOR — real 0x72 floor tiles, deterministic variant per tile
      const h = (x * 73856093 ^ y * 19349663) & 7;
      const fim = SPR['floor_' + (1 + h) + '.png'];
      if (fim && fim.complete && fim.naturalWidth) {
        ctx.drawImage(fim, px, py, TS, TS);
      } else {
        ctx.fillStyle = '#2e2820'; ctx.fillRect(px, py, TS, TS);
      }
      if (t === 2) { // rubble: skull & bones on the tile
        const sim = SPR['skull.png'];
        if (sim && sim.complete) ctx.drawImage(sim, px + 10, py + 12, 18, 18);
      }
    }
    // decals sit on the floor layer (cracks / old blood)
    if (t === 0 || t === 2) for (const d of decals) {
      if (Math.abs(d.x - (x + 0.5) * TS) > TS || Math.abs(d.y - (y + 0.5) * TS) > TS) continue;
      const dx = d.x - camX, dy = d.y - camY;
      ctx.save(); ctx.translate(dx, dy); ctx.rotate(d.a);
      if (d.kind === 'blood') {
        ctx.fillStyle = 'rgba(90,14,14,0.5)';
        ctx.beginPath(); ctx.ellipse(0, 0, 9 * d.s, 5 * d.s, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = 'rgba(120,20,20,0.35)';
        ctx.beginPath(); ctx.ellipse(4 * d.s, 3 * d.s, 4 * d.s, 2.5 * d.s, 0, 0, 6.29); ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-8 * d.s, 0); ctx.lineTo(2 * d.s, -2 * d.s); ctx.lineTo(8 * d.s, 1 * d.s); ctx.stroke();
      }
      ctx.restore();
    }
  }
  // ---- wall torches: bracket, flame, flickering light pool ----
  for (const t2 of torches) {
    const tx = t2.x - camX, ty = t2.y - camY;
    if (tx < -80 || tx > W + 80 || ty < -80 || ty > H + 80) continue;
    const fl = 0.75 + Math.sin(performance.now() / 90 + t2.flick) * 0.25; // flicker
    // light pool on the floor below
    const lg = ctx.createRadialGradient(tx, ty + 20, 4, tx, ty + 20, 110 * fl);
    lg.addColorStop(0, 'rgba(255,160,60,0.16)'); lg.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = lg; ctx.fillRect(tx - 120, ty - 80, 240, 220);
    // bracket + flame
    ctx.fillStyle = '#2a2018'; ctx.fillRect(tx - 3, ty, 6, 12);
    ctx.fillStyle = `rgba(255,${140 + fl * 60 | 0},40,${0.75 + fl * 0.25})`;
    ctx.beginPath(); ctx.ellipse(tx, ty - 6, 4, 8 * fl + 3, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = `rgba(255,230,150,${0.6 * fl})`;
    ctx.beginPath(); ctx.ellipse(tx, ty - 8, 2, 4 * fl, 0, 0, 6.29); ctx.fill();
  }
  // ---- PROPS: fountains (animated), banners, crates, columns ----
  const animT = Math.floor(performance.now() / 180) % 3; // fountain/chest animation frame
  for (const p of props) {
    const ox = p.x * TS - camX, oy = p.y * TS - camY;
    if (ox < -TS || ox > W + TS || oy < -TS || oy > H + TS) continue;
    if (p.kind === 'fountain') {
      const bim = SPR['wall_fountain_basin_' + p.c + '_anim_f' + animT + '.png'], mim = SPR['wall_fountain_mid_' + p.c + '_anim_f' + animT + '.png'];
      if (mim && mim.complete) ctx.drawImage(mim, ox, oy - TS, TS, TS);   // wall part above
      if (bim && bim.complete) ctx.drawImage(bim, ox, oy, TS, TS);        // basin on floor row
    } else if (p.kind === 'banner') {
      const bim = SPR['wall_banner_' + p.c + '.png'];
      if (bim && bim.complete) ctx.drawImage(bim, ox, oy, TS, TS);
    } else {
      const im = SPR[p.kind === 'crate' ? 'crate.png' : 'column.png'];
      if (im && im.complete) ctx.drawImage(im, ox, oy + (p.kind === 'column' ? -TS * 0.55 : 2), TS, TS);
    }
  }
  // ---- loot on the floor ----
  for (const l of loot) {
    const px = l.x - camX, py = l.y - camY;
    const bob = Math.sin(performance.now() / 250 + l.x) * 2;
    if (l.kind === 'gold') { ctx.fillStyle = '#ffd75a'; ctx.shadowColor = '#ffd75a'; ctx.shadowBlur = 6; ctx.beginPath(); ctx.arc(px, py + bob, 4, 0, 6.29); ctx.fill(); ctx.shadowBlur = 0; }
    else if (l.kind === 'potion') { ctx.fillStyle = '#ff6b8a'; ctx.shadowColor = '#ff6b8a'; ctx.shadowBlur = 6; ctx.fillRect(px - 3, py - 6 + bob, 6, 10); ctx.shadowBlur = 0; }
    else if (l.kind === 'fragment') { // cult fragment: purple soul shard
      // PERF: shadowBlur only in the first 3s after drop (it's expensive)
      const fresh = performance.now() - (l.dropT || 0) < 3000;
      ctx.fillStyle = '#c05aff';
      if (fresh) { ctx.shadowColor = '#c05aff'; ctx.shadowBlur = 9; }
      ctx.save(); ctx.translate(px, py + bob); ctx.rotate(performance.now() / 400);
      ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 0); ctx.lineTo(0, 7); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(px - 1, py - 3 + bob, 2, 4); ctx.shadowBlur = 0;
    }
    else { // gear: the item's own pixel-art icon in a rarity glow (glow only while fresh)
      const rr = RARITY[l.rar] || RARITY[0];
      const c = rr.c;
      const fresh = performance.now() - (l.dropT || 0) < 3000;
      const iconIm = ICONS[l.icon];
      if (iconIm && iconIm.complete && iconIm.naturalWidth) {
        const iw = 20, ih = 20 * iconIm.naturalHeight / iconIm.naturalWidth;
        if (fresh) { ctx.shadowColor = c; ctx.shadowBlur = 10; }
        ctx.drawImage(iconIm, px - iw / 2, py - ih / 2 + bob, iw, ih);
        ctx.shadowBlur = 0;
      } else {
        ctx.save(); ctx.translate(px, py + bob); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = c;
        if (fresh) { ctx.shadowColor = c; ctx.shadowBlur = 10; }
        ctx.fillRect(-5, -5, 10, 10); ctx.restore();
      }
      if (l.rar >= 2) { ctx.fillStyle = c; ctx.font = 'bold 10px Consolas'; ctx.textAlign = 'center'; ctx.fillText(l.name, px, py - 14 + bob); ctx.textAlign = 'left'; }
    }
  }
  // ---- TREASURE CHESTS ----
  for (const c of chests) {
    if (c.x - camX < -TS || c.x - camX > W + TS || c.y - camY < -TS || c.y - camY > H + TS) continue;
    chestDraw(c, camX, camY);
  }
  // ---- the SMITH (per-level vendor) ----
  if (vendor) {
    const px = vendor.x - camX, py = vendor.y - camY;
    const fbob = Math.abs(Math.sin(performance.now() / 160 + vendor.x)) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(px, py + 1, 11, 4, 0, 0, 7); ctx.fill();
    // burly smith: leather apron, glowing forge ember above
    ctx.fillStyle = '#5a3a28'; ctx.fillRect(px - 9, py - 28 - fbob, 18, 26);
    ctx.fillStyle = '#2a1c12'; ctx.fillRect(px - 9, py - 18 - fbob, 18, 16); // apron
    ctx.fillStyle = '#e8a33d'; ctx.fillRect(px - 7, py - 20 - fbob, 14, 3); // apron strap
    ctx.fillStyle = '#d8b090'; ctx.fillRect(px - 6, py - 34 - fbob, 12, 7);
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(px - 6, py - 36 - fbob, 12, 3); // hair
    ctx.fillStyle = '#2b2620'; ctx.fillRect(px - 4, py - 31 - fbob, 2, 2); ctx.fillRect(px + 2, py - 31 - fbob, 2, 2);
    // forge glow + name — the ember pulses
    const emb = 0.5 + Math.sin(performance.now() / 200) * 0.3;
    ctx.fillStyle = `rgba(255,120,40,${emb})`; ctx.beginPath(); ctx.arc(px, py - 44 - fbob, 3.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8a33d'; ctx.font = 'bold 10px Consolas'; ctx.textAlign = 'center';
    ctx.fillText('⚒ ' + vendor.name, px, py - 52 - fbob); ctx.textAlign = 'left';
    if (Math.hypot(vendor.x - me.x, vendor.y - me.y) < 80) { ctx.fillStyle = '#8be26a'; ctx.font = 'bold 11px Consolas'; ctx.textAlign = 'center'; ctx.fillText('[E]', px, py - 60 - fbob); ctx.textAlign = 'left'; }
  }
  // ---- grannies ----
  for (const g of granniesQ) {
    const px = g.x - camX, py = g.y - camY;
    const fbob = Math.abs(Math.sin(performance.now() / 130 + g.x)) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(px, py + 1, 9, 3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = g.c; ctx.fillRect(px - 8, py - 26 - fbob, 16, 22);
    ctx.fillStyle = g.hair; ctx.fillRect(px - 5, py - 34 - fbob, 10, 7);
    ctx.fillStyle = '#d8b090'; ctx.fillRect(px - 5, py - 31 - fbob, 10, 5);
    ctx.fillStyle = '#2b2620'; ctx.fillRect(px - 3, py - 29 - fbob, 2, 2); ctx.fillRect(px + 1, py - 29 - fbob, 2, 2);
    if (!g.questDone) { ctx.fillStyle = '#ffd27a'; ctx.font = 'bold 14px Consolas'; ctx.fillText('!', px - 2, py - 42 - fbob); }
    else { ctx.fillStyle = '#8be26a'; ctx.font = 'bold 12px Consolas'; ctx.fillText('✓', px - 4, py - 42 - fbob); }
  }
  // ---- enemies ----
  for (const e of enemies) {
    if (!e.alive) continue;
    const px = e.x - camX, py = e.y - camY;
    const im = SPR[e.files[e.frame % e.files.length]];
    if (im && im.complete && im.naturalWidth) {
      const sc = e.h / im.naturalHeight, w = im.naturalWidth * sc;
      // DARK HOLLOW grade: the 0x72 pack is bright/comic — one shared filter
      // pulls every enemy into the hero's dark palette (cheap, cached by GPU)
      if (e.hitFlash > 0) { ctx.save(); ctx.filter = 'brightness(2.2)'; }
      else ctx.filter = 'brightness(0.85) saturate(0.6) contrast(1.1)';
      ctx.drawImage(im, px - w / 2, py - e.h, w, e.h);
      if (e.hitFlash > 0) ctx.restore();
      ctx.filter = 'none';
      // HP bar only while damaged AND near the hero's torchlight —
      // bars over pitch-black walls looked like ghosts haunting the dark
      const near = Math.hypot(e.x - me.x, e.y - me.y) < 340;
      if (near && e.hp < e.maxhp) {
        ctx.fillStyle = '#200a0a'; ctx.fillRect(px - 14, py - e.h - 8, 28, 4);
        ctx.fillStyle = '#d33'; ctx.fillRect(px - 14, py - e.h - 8, 28 * Math.max(0, e.hp / e.maxhp), 4);
      }
    }
  }
  // ---- BOSS ----
  if (monster && monster.hp > 0 && monster.x > -999) {
    const px = monster.x - camX, py = monster.y - camY;
    const files = monster.kind === 'big_zombie'
      ? ['big_zombie_run_anim_f0.png', 'big_zombie_run_anim_f1.png', 'big_zombie_run_anim_f2.png', 'big_zombie_run_anim_f3.png']
      : monster.kind === 'chort'
        ? ['chort_run_anim_f0.png', 'chort_run_anim_f1.png', 'chort_run_anim_f2.png', 'chort_run_anim_f3.png']
        : ['big_demon_run_anim_f0.png', 'big_demon_run_anim_f1.png', 'big_demon_run_anim_f2.png', 'big_demon_run_anim_f3.png'];
    const im = SPR[files[monster.frame % 4]];
    if (im && im.complete && im.naturalWidth) {
      const h = 96, sc = h / im.naturalHeight, w = im.naturalWidth * sc;
      if (monster.hitFlash > 0) { monster.hitFlash--; ctx.save(); ctx.filter = 'brightness(2.2)'; }
      ctx.drawImage(im, px - w / 2, py - h, w, h);
      if (ctx.filter) ctx.restore();
      // boss HP bar (top of screen when awake)
      if (monster.awake) {
        const bw = 300;
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(W / 2 - bw / 2 - 2, 12, bw + 4, 14);
        ctx.fillStyle = '#3a0a0a'; ctx.fillRect(W / 2 - bw / 2, 14, bw, 10);
        ctx.fillStyle = '#c03030'; ctx.fillRect(W / 2 - bw / 2, 14, bw * Math.max(0, monster.hp / monster.maxhp), 10);
        ctx.fillStyle = '#ffd0a0'; ctx.font = 'bold 11px Consolas'; ctx.textAlign = 'center';
        ctx.fillText(monster.name, W / 2, 38); ctx.textAlign = 'left';
      }
    }
  }
  // ---- peers ----
  for (const p of net.peers.values()) if (p.alive) drawPlayer(p, false);
  if (me.alive) drawPlayer(me, true);
  // hook rope — GET OVER HERE! kunari spear on a glowing chain (Scorpion style)
  if (hook) {
    const hx = hook.x - camX, hy = hook.y - camY, sx = me.x - camX, sy = me.y - 20 - camY;
    const a = Math.atan2(hy - sy, hx - sx);
    // chain: alternating dark links with a hot glow running along it
    ctx.strokeStyle = '#1a1612'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,120,40,0.5)'; ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 5]); ctx.lineDashOffset = -performance.now() / 12; // energy flows toward the spear
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.setLineDash([]);
    // kunari spear head: barbed diamond, rotated to flight angle
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(a);
    ctx.fillStyle = '#3a3f45'; ctx.shadowColor = '#ff7030'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-2, 5); ctx.lineTo(-6, 0); ctx.lineTo(-2, -5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ff9a40'; ctx.lineWidth = 1; ctx.stroke();
    // barbs
    ctx.strokeStyle = '#565d66'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-2, 5); ctx.lineTo(-7, 9); ctx.moveTo(-2, -5); ctx.lineTo(-7, -9); ctx.stroke();
    ctx.restore();
    // muzzle flash at the hand while flying out
    if (hook.state === 'out' && hook.travel < 30) {
      ctx.fillStyle = 'rgba(255,180,80,0.8)';
      ctx.beginPath(); ctx.arc(sx, sy, 7, 0, 6.29); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
  // ---- particles ----
  for (const p of particles) {
    if (p.boltProj) { ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(p.x - camX, p.y - camY, 4, 0, 6.29); ctx.fill(); ctx.shadowBlur = 0; }
    else { ctx.globalAlpha = Math.min(1, p.life / 20); ctx.fillStyle = p.c; const sz = p.big ? 5 : 3; ctx.fillRect(p.x - camX - sz / 2, p.y - camY - sz / 2, sz, sz); ctx.globalAlpha = 1; }
  }
  // rings
  for (const r of rings) {
    const alpha = Math.max(0, 1 - r.r / r.maxR);
    ctx.strokeStyle = r.c.startsWith('rgba') ? r.c.replace(/[\d.]+\)$/, alpha + ')') : r.c;
    ctx.globalAlpha = r.c.startsWith('rgba') ? 1 : alpha;
    ctx.lineWidth = r.w * (0.4 + alpha * 0.6);
    ctx.beginPath(); ctx.ellipse(r.x - camX, r.y - camY, r.r, r.r * 0.5, 0, 0, 6.29); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // damage floats
  for (const f of floats) {
    ctx.globalAlpha = Math.min(1, f.life / 20);
    ctx.fillStyle = f.c; ctx.font = 'bold 13px Consolas'; ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x - camX, f.y - camY);
    ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  }
  // ==========================================================
  // DARK HOLLOW LIGHTING — torchlight radius around the hero,
  // warm light, deep blue-black darkness beyond. Diablo vibe.
  // ==========================================================
  const lx = me.x - camX, ly = me.y - 24 - camY;
  const lightR = 520 + Math.sin(performance.now() / 180) * 10 + game.danger * -30;
  const g = ctx.createRadialGradient(lx, ly, lightR * 0.3, lx, ly, lightR);
  g.addColorStop(0, 'rgba(255,190,110,0.07)');
  g.addColorStop(0.7, 'rgba(0,0,0,0)');
  g.addColorStop(0.92, 'rgba(2,2,6,0.22)');
  g.addColorStop(1, 'rgba(2,2,6,0.5)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // peer torches too
  for (const p of net.peers.values()) {
    if (!p.alive) continue;
    const px = p.x - camX, py = p.y - 24 - camY;
    const pg = ctx.createRadialGradient(px, py, 8, px, py, 130);
    pg.addColorStop(0, 'rgba(255,190,110,0.08)'); pg.addColorStop(0.7, 'rgba(2,2,6,0.4)'); pg.addColorStop(1, 'rgba(2,2,6,0)');
    ctx.fillStyle = pg; ctx.fillRect(px - 140, py - 140, 280, 280);
  }
  // danger red wash
  if (game.danger > 0.3) { ctx.fillStyle = `rgba(120,0,0,${game.danger * 0.2})`; ctx.fillRect(0, 0, W, H); }
  // vignette + trauma shake overlay
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.4)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
  if (trauma > 0.05) { ctx.fillStyle = `rgba(80,0,0,${trauma * 0.15})`; ctx.fillRect(0, 0, W, H); }
  // dust motes — only near the hero's torchlight, subtle
  for (const m of motes) {
    const mx = m.x - camX, my = m.y - camY;
    if (mx < 0 || mx > W || my < 0 || my > H) continue;
    const tw = 0.4 + Math.sin(performance.now() / 700 + m.ph) * 0.3;
    ctx.fillStyle = `rgba(255,220,160,${tw * 0.35})`;
    ctx.fillRect(mx, my, 2, 2);
  }
  drawAbilityBar();
  drawHUD();
}
// ============================================================
// ABILITY BAR — Diablo-style 4 slots (keys 1-4) with cooldown
// sweep, mana requirement tint, and ready-flash
// ============================================================
const ABILITIES = [
  { key: '1', icon: null, drawIcon: 'sword', name: 'STRIKE', cd: () => me.atkCd, cdMax: () => 18, mana: 0, use: attack },
  { key: '2', icon: null, drawIcon: 'boot', hint: 'SHIFT', name: 'DASH', cd: () => me.dashCd, cdMax: () => 90, mana: 0, use: dash },
  { key: '3', icon: null, drawIcon: 'nova', name: 'NOVA', cd: () => me.novaCd, cdMax: () => 240, mana: 20, use: nova },
  { key: '4', icon: null, drawIcon: 'hook', hint: 'RMB', name: 'HOOK', cd: () => me.hookCd, cdMax: () => 70, mana: 0, use: fireHook }
];
// drawn vector icons — no emoji, consistent style with the game
function drawIcon(name, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24); ctx.lineJoin = 'round';
  if (name === 'sword') {
    ctx.strokeStyle = '#cfd6e0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(7, -7); ctx.stroke();
    ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(-1, 7); ctx.moveTo(-8, 8); ctx.lineTo(-10, 10); ctx.stroke();
    ctx.fillStyle = '#ffd27a'; ctx.fillRect(-3, 0, 7, 2.5);
  } else if (name === 'boot') {
    // winged sandal — angled so it reads as a boot, not an L
    ctx.fillStyle = '#7ab0e0';
    ctx.beginPath();
    ctx.moveTo(-7, -9); ctx.lineTo(-1, -9); ctx.lineTo(-1, 1); // shin
    ctx.lineTo(7, 4); ctx.lineTo(7, 9); ctx.lineTo(-7, 9); // foot
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#cfe6ff'; ctx.fillRect(-7, 7, 14, 2); // sole
    // wing strokes
    ctx.strokeStyle = '#eaf4ff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-1, -6); ctx.lineTo(3, -8); ctx.moveTo(-1, -3); ctx.lineTo(4, -5); ctx.stroke();
  } else if (name === 'nova') {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, r1 = 3 + (i % 2) * 2, r2 = 9 + (i % 2) * 2;
      ctx.strokeStyle = i % 2 ? '#7ab0ff' : '#cfe6ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke();
    }
    ctx.fillStyle = '#eaf4ff'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 6.29); ctx.fill();
  } else if (name === 'hook') {
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-8, 9); ctx.lineTo(2, -2); ctx.stroke();
    ctx.fillStyle = '#3a3f45'; ctx.strokeStyle = '#ff9a40'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(9, -9); ctx.lineTo(1, -4); ctx.lineTo(4, -1); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
function drawAbilityBar() {
  if (uiMode !== 'play') return;
  const slot = 46, gap = 6, n = ABILITIES.length;
  const totalW = n * slot + (n - 1) * gap;
  const bx = W / 2 - totalW / 2, by = H - slot - 10;
  ABILITIES.forEach((a, i) => {
    const x = bx + i * (slot + gap);
    // slot frame
    ctx.fillStyle = 'rgba(8,5,4,0.85)'; ctx.fillRect(x, by, slot, slot);
    ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, by + 1, slot - 2, slot - 2);
    // ready glow
    const cd = a.cd(), ready = cd <= 0 && me.mana >= a.mana;
    if (ready) { ctx.strokeStyle = 'rgba(232,163,61,0.55)'; ctx.lineWidth = 1; ctx.strokeRect(x - 1, by - 1, slot + 2, slot + 2); }
    // icon — drawn vector art, not emoji (shifted down so the corner
    // label no longer overlaps the artwork)
    drawIcon(a.drawIcon, x + slot / 2, by + slot / 2 + 1, 22);
    ctx.textAlign = 'center';
    // cooldown sweep (dark overlay shrinking upward)
    if (cd > 0) {
      const frac = Math.min(1, cd / a.cdMax());
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x + 2, by + 2, slot - 4, (slot - 4) * frac);
      ctx.fillStyle = '#e8a33d'; ctx.font = 'bold 13px Consolas';
      ctx.fillText((cd / 60).toFixed(cd > 120 ? 0 : 1), x + slot / 2, by + slot / 2 + 5);
    } else if (me.mana < a.mana) {
      // not enough mana tint
      ctx.fillStyle = 'rgba(20,30,80,0.55)'; ctx.fillRect(x + 2, by + 2, slot - 4, slot - 4);
    }
    // keybind label — only when NOT on cooldown (cooldown count takes the corner)
    if (cd <= 0) {
      // label tucked into the top-right corner, out of the icon's way
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(8,5,4,0.9)';
      ctx.fillRect(x + slot - 34, by + 2, 32, 13);
      ctx.fillStyle = '#a08a6a'; ctx.font = 'bold 9px Consolas';
      ctx.fillText(a.hint || a.key, x + slot - 4, by + 12);
      ctx.textAlign = 'center';
    }
    ctx.textAlign = 'left';
  });
  // potion chip right of the bar
  const px2 = bx + totalW + 14;
  ctx.font = '18px Consolas'; ctx.textAlign = 'center';
  ctx.fillStyle = me.potions > 0 ? '#ff6b8a' : '#5a5048';
  ctx.fillText('🧪', px2 + 18, by + slot / 2 + 4);
  if (me.potions > 0) { ctx.fillStyle = '#ffd0da'; ctx.font = 'bold 10px Consolas'; ctx.fillText(me.potions, px2 + 18, by + slot - 6); }
  ctx.textAlign = 'left';
  // tooltip on hover — Diablo interface control
  if (hoverAbility >= 0) {
    const a = ABILITIES[hoverAbility];
    const cd = a.cd();
    const desc = {
      STRIKE: 'Swift sword swing in the aim direction. Chain 3 hits for a FINISHER.',
      DASH: 'Shadow dash — quick sprint burst with brief invulnerability.',
      NOVA: 'Arcane burst damaging everything around you. Costs 20 mana.',
      HOOK: 'Grapple: latches walls (pulls you) or yanks an enemy to you. Press again to release.'
    }[a.name];
    const lines = [a.name, desc, (a.hint || 'Key ' + a.key) + (a.mana ? ' · ' + a.mana + ' mana' : ''),
      cd > 0 ? 'Recharging: ' + (cd / 60).toFixed(1) + 's' : 'READY'];
    ctx.font = '12px Consolas';
    const tw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 16;
    const tx = Math.min(W - tw - 8, Math.max(8, mouseSX - tw / 2)), ty = by - 88;
    ctx.fillStyle = 'rgba(5,3,2,0.95)'; ctx.fillRect(tx, ty, tw, 74);
    ctx.strokeStyle = '#6a4a1a'; ctx.strokeRect(tx, ty, tw, 74);
    ctx.fillStyle = '#e8a33d'; ctx.font = 'bold 12px Consolas';
    ctx.fillText(lines[0], tx + 8, ty + 16);
    ctx.fillStyle = '#a08a6a'; ctx.font = '11px Consolas';
    ctx.fillText(lines[1].slice(0, 46), tx + 8, ty + 32);
    ctx.fillText(lines[1].slice(46, 92), tx + 8, ty + 44);
    ctx.fillStyle = '#7a8aff'; ctx.fillText(lines[2], tx + 8, ty + 58);
    ctx.fillStyle = cd > 0 ? '#c06040' : '#6aef8a'; ctx.fillText(lines[3], tx + 8, ty + 70);
  }
}
function drawPlayer(p, isMe) {
  const px = p.x - camX, py = p.y - camY;
  // ONE design: the sword knight. side-view frames, flipped by facing.
  // (vert is kept for compat but every state uses the same set — no mixing)
  let files;
  if (p.atkT > 0) files = ['hero-new-attack-1.png', 'hero-new-attack-2.png', 'hero-new-attack-3.png', 'hero-new-attack-4.png', 'hero-new-attack-5.png'];
  else if (p.moving) {
    // directional walking: front frames walking down, back frames walking up,
    // side frames (flipped by facing) walking left/right — one knight, 3 views
    if (p.vert === 'front') files = ['hero-new-run-down-1.png', 'hero-new-run-down-2.png', 'hero-new-run-down-3.png', 'hero-new-run-down-4.png'];
    else if (p.vert === 'back') files = ['hero-new-run-up-1.png', 'hero-new-run-up-2.png', 'hero-new-run-up-3.png', 'hero-new-run-up-4.png'];
    else files = ['hero-new-run-1.png', 'hero-new-run-2.png', 'hero-new-run-3.png', 'hero-new-run-4.png'];
  } else files = p.vert === 'front' ? ['hero-new-run-down-1.png', 'hero-new-run-down-2.png', 'hero-new-run-down-3.png', 'hero-new-run-down-4.png'] : p.vert === 'back' ? ['hero-new-run-up-1.png', 'hero-new-run-up-2.png', 'hero-new-run-up-3.png', 'hero-new-run-up-4.png'] : ['hero-new-idle-1.png', 'hero-new-idle-2.png', 'hero-new-idle-3.png', 'hero-new-idle-4.png'];
  const im = SPR[files[(p.ft || 0) % files.length]] || SPR['hero-new-idle-1.png'];
  // ANCHOR SIZE: generated sheets have uneven frame crops — every frame of a
  // set is drawn with the FIRST frame's dimensions, centered. Otherwise the
  // knight's width jumps frame-to-frame (looks like two knights flickering).
  const canon = SPR[files[0]] || im;
  const sc = 48 / (canon.naturalHeight || 48), dw = (canon.naturalWidth || 32) * sc;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(px, py + 2, 11, 4, 0, 0, 6.29); ctx.fill();
  if (im && im.complete && im.naturalWidth) {
    // generated sheets carry big empty margins — draw the sprite LARGER
    // (56px) and overdraw the margin: the knight reads crisp at game size
    const H0 = 56, sc = H0 / im.naturalHeight, w = im.naturalWidth * sc;
    const cw = (canon.complete && canon.naturalWidth ? canon.naturalWidth : im.naturalWidth) * (H0 / (canon.naturalHeight || im.naturalHeight));
    const dx = px - cw / 2, ox = (cw - w) / 2; // center the actual frame inside the anchor box
    ctx.save();
    // slash arcs — layered crescent in swing direction
    if (p.atkT > 0) {
      const dir = isMe ? aimAngle : (p.atkDir || 0);
      const prog = 1 - p.atkT / 12;
      for (let i = 0; i < 3; i++) {
        const alpha = [0.9, 0.45, 0.18][i];
        ctx.strokeStyle = me.comboStep === 2 && isMe ? `rgba(255,200,90,${alpha})` : `rgba(220,240,255,${alpha})`;
        ctx.lineWidth = [5, 9, 14][i];
        ctx.beginPath();
        ctx.arc(px, py - 24, 44 - i * 3, dir - 0.9 + prog * 1.8, dir - 0.6 + prog * 1.8);
        ctx.stroke();
      }
    }
    // flip the SIDE view around the sprite's own center — front/back views
    // face the camera and must not mirror. Flip AFTER positioning: the mirror
    // pivots on the drawn sprite center, not the world point, so the knight
    // does not visually jump sideways when he turns around.
    if (p.face < 0 && p.vert === 'side') {
      ctx.translate(dx + ox + w / 2, 0); ctx.scale(-1, 1); ctx.translate(-(dx + ox + w / 2), 0);
    }
    ctx.drawImage(im, dx + ox, py - H0, w, H0);
    ctx.restore();
  }
  if (!isMe) { ctx.strokeStyle = '#e8a33d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, py, 13, 6, 0, 0, 6.29); ctx.stroke(); }
}
let hudLast = '', hudT = 0;
function drawHUD() {
  // PERFORMANCE: HUD-Rebuild jede Frame (60x/s DOM churn) verursacht Lag —
  // nur 10x/s und nur bei tatsächlichem Textwechsel schreiben
  if (++hudT % 6 !== 0) return;
  const xpPct = (me.xp / me.xpNext * 100).toFixed(1);
  const alive = me.alive ? Math.max(0, me.hp | 0) : '☠';
  const sig = alive + '|' + Math.round(me.hp) + '|' + (me.mana | 0) + '|' + me.level + '|' + me.gold + '|' + me.potions + '|' + me.skillPts + '|' + (me.comboStep) + '|' + net.peers.size;
  if (sig === hudLast) return;
  hudLast = sig;
  const bar = (w, pct, bg, border, fill) => `<div style="width:${w}px;height:10px;background:${bg};border:1px solid ${border};border-radius:5px;box-shadow:inset 0 1px 3px #000a"><div style="width:${pct}%;height:100%;background:${fill};border-radius:5px;box-shadow:0 0 6px ${fill}88"></div></div>`;
  HUD.innerHTML = `
 <div style="background:linear-gradient(160deg,rgba(14,9,6,0.92),rgba(6,4,3,0.92));border:1px solid #4a3520;border-radius:12px;padding:10px 14px;box-shadow:0 4px 24px #000c, inset 0 0 20px rgba(120,70,20,0.05)">
    <div style="color:#e8a33d;font-weight:bold;letter-spacing:2px;font-size:12px">${LEVELS[game.level].name}</div>
    <div style="color:#c9b8a0;font-size:12px;margin:3px 0 6px">HP <b style="color:#ff6b6b">${alive}</b>/${me.maxhp} · ✦ ${me.mana | 0} · LVL <b style="color:#ffd75a">${me.level}</b> · 🪙 ${me.gold}${me.potions ? ' · 🧪 ' + me.potions : ''}${me.skillPts ? ` · <b style="color:#8f8">${me.skillPts} PTS (TAB)</b>` : ''}${net.peers.size ? ' · 🧑‍🤝‍🧑 ' + net.peers.size : ''}
    ${me.comboT > 0 ? ` · <b style="color:#ffd27a">COMBO x${me.comboStep + 1}${me.comboStep === 2 ? ' FINISHER!' : ''}</b>` : ''}</div>
    ${bar(300, Math.max(0, me.hp / me.maxhp * 100), '#1a0d0d', '#5a2a2a', 'linear-gradient(90deg,#c03030,#ff6b6b)')}
    <div style="height:3px"></div>
    ${bar(300, me.mana / me.maxmana * 100, '#0d1220', '#2a3a5a', 'linear-gradient(90deg,#2a5acc,#5a8cff)')}
    <div style="height:3px"></div>
    ${bar(300, xpPct, '#1a1a10', '#5a4a2a', 'linear-gradient(90deg,#8a6a1a,#ffd75a)')}
    <div style="font-size:10px;color:#7a6a5a;margin-top:5px;letter-spacing:0.5px">WASD · LMB strike · RMB hook · SHIFT dash · 1/3 abilities · SPACE potion · E talk · C char · B bag · TAB skills · M music</div>
 </div>`;
}
function loop() { update(); draw(); requestAnimationFrame(loop); }

// START: menu shows; if no menu element exists (legacy embed), start solo
if (!document.getElementById('menu')) startSolo();
else netConnect(() => { pollOnline(); }); // passive connect on menu: count me as online
loop();
