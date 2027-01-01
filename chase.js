// UNDERGROUND COVE — DARK HOLLOW CHASE
// Sword knight: arrows to move, sword slice, shield push, lightning bolt.
// XP bar + levels. Jump ON obstacles. Online coop lobbies (max 4).
'use strict';
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const W = cv.width, H = cv.height;
const TS = 40;

// ===== ERROR TRAP: zeigt Absturz-Fehler direkt im Spiel an =====
window.onerror = function (msg, src, line, col) {
  const el = document.getElementById('errbox') || (() => {
    const d = document.createElement('div'); d.id = 'errbox';
    d.style.cssText = 'position:fixed;top:80px;left:50%;transform:translateX(-50%);background:#5a0a0a;color:#ffb0b0;border:2px solid #f88;border-radius:10px;padding:10px 16px;font-family:Consolas,monospace;font-size:13px;z-index:99;max-width:80%;white-space:pre-wrap';
    document.body.appendChild(d); return d;
  })();
  el.textContent = 'ERROR: ' + msg + ' (line ' + line + ':' + col + ')';
};
// ---------- sprites ----------
const SPR = {};
const FILES = [
  'hero-idle-1.png', 'hero-run-1.png', 'hero-run-2.png', 'hero-run-3.png', 'hero-run-4.png', 'hero-run-5.png', 'hero-run-6.png',
  'hero-jump-1.png', 'hero-jump-2.png', 'hero-jump-3.png', 'hero-jump-4.png',
  'hero-attack-1.png', 'hero-attack-2.png', 'hero-attack-3.png', 'hero-attack-4.png', 'hero-attack-5.png',
  'player-run-front-1.png', 'player-run-front-2.png', 'player-run-front-3.png', 'player-run-front-4.png',
  'player-run-back-1.png', 'player-run-back-2.png', 'player-run-back-3.png', 'player-run-back-4.png',
  'player-idle-1.png', 'player-front.png', 'player-back.png',
  'skeleton-1.png', 'skeleton-4.png',
  'goblin_idle_anim_f0.png', 'goblin_run_anim_f0.png', 'goblin_run_anim_f1.png', 'goblin_run_anim_f2.png', 'goblin_run_anim_f3.png',
  'wizzard_m_idle_anim_f0.png', 'wizzard_m_idle_anim_f1.png', 'wizzard_m_idle_anim_f2.png', 'wizzard_m_idle_anim_f3.png', 'wizzard_m_run_anim_f0.png', 'wizzard_m_run_anim_f1.png', 'wizzard_m_run_anim_f2.png', 'wizzard_m_run_anim_f3.png',
  'pumpkin_dude.png', 'doc.png'
];
// NOTE: pumpkin_dude & ghost removed from gameplay per user — sprites stay on disk only.
FILES.forEach(n => { const i = new Image(); i.src = 'assets/' + n; SPR[n] = i; });

// ---------- seeded rng ----------
let rngState = 1;
function srand(s) { rngState = (s >>> 0) || 1; }
function rnd() { rngState ^= rngState << 13; rngState ^= rngState >>> 17; rngState ^= rngState << 5; return ((rngState >>> 0) / 4294967296); }

// ---------- map ----------
const MW = 64, MH = 46;
// tiles: 0 floor, 1 wall, 2 chair(LOW - jumpable), 3 table(TALL), 5 exit
let map = [], exitDoor = null;
function genHall(level, seed) {
  srand(seed || (1000 + level * 77));
  map = Array.from({ length: MH }, (_, y) => Array.from({ length: MW }, () => 0));
  for (let x = 0; x < MW; x++) { map[0][x] = 1; map[MH - 1][x] = 1; }
  for (let y = 0; y < MH; y++) { map[y][0] = 1; map[y][MW - 1] = 1; }
  for (let i = 4; i < MW - 4; i += 7) { map[2][i] = 1; map[MH - 3][i] = 1; }
  const rows = 4 + Math.min(level, 4);
  for (let r = 0; r < rows; r++) {
    const y = 5 + Math.floor(r * (MH - 10) / rows);
    if (y >= MH - 4) break;
    for (let x = 2; x < MW - 2; x++) {
      if (rnd() < 0.16) continue;
      map[y][x] = rnd() < 0.35 ? 2 : 3; // more chairs (jumpable), some tables
    }
  }
  for (let c = 0; c < 6 + level; c++) {
    const x = 3 + Math.floor(rnd() * (MW - 6));
    const y0 = 4 + Math.floor(rnd() * (MH - 8));
    for (let y = y0; y < y0 + 3 + Math.floor(rnd() * 3); y++) if (map[y]?.[x] === 0) map[y][x] = 2;
  }
  const dy = 2 + Math.floor(rnd() * (MH - 4));
  map[dy][MW - 1] = 5;
  exitDoor = { x: (MW - 1.5) * TS, y: dy * TS + TS / 2 };
}
const tileAt = (x, y) => map[Math.floor(y / TS)]?.[Math.floor(x / TS)];
// wall/table block; chair is JUMPABLE low cover
const blocksAt = (x, y) => { const t = tileAt(x, y); return t === 1 || t === 3; };
const blockedAll = (x, y) => { const t = tileAt(x, y); return t === 1 || t === 2 || t === 3; };

// ---------- player ----------
const mkPlayer = () => ({
  x: 0, y: 0, z: 0, vz: 0, hp: 100, maxhp: 100, stam: 100, speed: 2.8,
  face: 1, frame: 0, ft: 0, moving: false, alive: true,
  xp: 0, level: 1, xpNext: 100, sliceCd: 0, pushCd: 0, boltCd: 0,
  slashT: 0, pushT: 0, boltT: 0, skillPts: 0, spinCd: 0, spinMax: 420, whirlwindT: 0,
  sk: { power: 0, haste: 0, arcane: 0 }, // spent points
  combo: 0, comboT: 0, comboStep: 0, // combo chain
  tree: { whirlwind: 0, riposte: 0, shockwave: 0, storm: 0, vampiric: 0, focus: 0 } // advanced nodes
});
let me = mkPlayer(), peer = null, monster = null, game = null, enemies = [], particles = [];
const keys = {};
let camX = 0, camY = 0, shake = 0, msgT = 0;
const MSG = document.getElementById('msg'), HUD = document.getElementById('hud');
function say(t, ms = 2600) { MSG.textContent = t; MSG.style.opacity = 1; msgT = ms / 16.7; }

const LEVELS = [
  { name: 'HALL 1 — THE GREAT HALL', monster: 'skeleton', speed: 1.5, rage: 0.0008, minions: 6 },
  { name: 'HALL 2 — THE BANQUET', monster: 'wizzard', speed: 1.75, rage: 0.001, minions: 9 },
  { name: 'HALL 3 — THE DEMON FEAST', monster: 'demon', speed: 2.0, rage: 0.0013, minions: 12 }
];

// ---------- netcode: lobby coop (up to 4) ----------
let net = { ws: null, id: 0, on: false, peers: new Map(), room: null, host: false, monsterState: null };
function netConnect(cb) {
  try {
    const ws = new WebSocket(WS_URL);
    net.ws = ws;
    ws.onopen = () => { net.on = true; cb && cb(true); };
    ws.onclose = () => { net.on = false; say('NET LOST'); };
    ws.onerror = () => { };
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      switch (m.t) {
        case 'welcome': net.id = m.id; break;
        case 'room': net.room = m.room; net.host = m.host; renderLobby(m); break;
        case 'start': beginRun(m.level, m.seed, m.youAre); break;
        case 'peer':
          net.peers.set(m.id, { x: m.x, y: m.y, hp: m.hp, alive: m.alive, frame: 0, ft: 0, face: m.face || 1, moving: m.moving, z: 0, vz: 0, name: m.name || 'ally' });
          break;
        case 'state': { const p = net.peers.get(m.id); if (p) Object.assign(p, { x: m.x, y: m.y, hp: m.hp, alive: m.alive, face: m.face, moving: m.moving }); break; }
        case 'leave': net.peers.delete(m.id); break;
        case 'monster': if (!net.host) net.monsterState = m; break;
        case 'hit': // server-relayed melee: I decide my own damage
          if (m.targetId === net.id) { me.hp -= m.dmg; shake = 8; if (me.hp <= 0) { me.alive = false; say('SLAIN — respawning in the hall...', 3000); setTimeout(() => { me.alive = true; me.hp = me.maxhp; const e = findOpen(); me.x = e.x; me.y = e.y; }, 2500); } }
          break;
        case 'level':
          if (!game || m.level !== game.level) startLevel(m.level, m.seed);
          break;
      }
    };
  } catch (e) { }
}
function netSend(o) { if (net.on && net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(o)); }

// ---------- lobby UI ----------
let uiMode = 'menu';
function renderLobby(m) {
  const el = document.getElementById('lobby');
  if (!el) return;
  el.innerHTML = `<div style="border:2px solid #7fd8c9;border-radius:14px;padding:14px 18px;max-width:420px;margin:0 auto;background:rgba(10,20,25,0.92)">
    <div style="color:#7fd8c9;font-weight:bold">ROOM <b style="font-size:20px;letter-spacing:3px">${m.room}</b></div>
    <div style="color:#9ab;margin-top:6px">${m.host ? 'You host. Share the code!' : 'Joined ' + m.room}</div>
    <div style="color:#cba;margin-top:8px">Fighters inside: <b>${m.count}/4</b></div>
    ${m.host ? '<button id="goBtn" style="margin-top:10px;font-family:inherit;background:#1a3328;color:#8f8;border:2px solid #8f8;border-radius:10px;padding:10px 22px;cursor:pointer">⚔ START THE RUN</button>' : '<div style="color:#778;margin-top:10px">waiting for host…</div>'}
    <div style="color:#667;margin-top:8px;font-size:12px">solo anytime — friends join the same code, max 4</div>
 </div>`;
  if (m.host) document.getElementById('goBtn').onclick = () => netSend({ t: 'start' });
}
function joinRoom(code) {
  netConnect(() => {
    netSend({ t: 'room', room: (code || 'COVE').toUpperCase().slice(0, 6), name: 'knight' });
    say('In room. Waiting for host to start...', 4000);
  });
}

// ---------- start ----------
function startSolo() { if (!net.on) net.host = true; beginRun(0, null); }
function beginRun(level, seed, youAre) {
  uiMode = 'play';
  const menuEl = document.getElementById('menu'); if (menuEl) menuEl.style.display = 'none';
  const lobbyEl = document.getElementById('lobby'); if (lobbyEl) lobbyEl.style.display = 'none';
  game = { level, t: 0, danger: 0 };
  startLevel(level, seed);
}
function startLevel(i, seed) {
  const s = seed || (1000 + i * 77);
  if (game) { game.level = i; game.t = 0; game.danger = 0; } else game = { level: i, t: 0, danger: 0 };
  genHall(i, s);
  enemies = [];
  me = mkPlayer();
  const e0 = findOpen(); me.x = e0.x; me.y = e0.y;
  const L = LEVELS[i];
  monster = { x: (MW - 8) * TS, y: (MH / 2) * TS, speed: L.speed, frame: 0, ft: 0, visible: false, rage: 0 };
  for (let k = 0; k < L.minions; k++) spawnMinion(i);
  if (net.on) netSend({ t: 'level', level: i, seed: s });
  say(L.name + ' — the ' + L.monster + ' wakes in 8s...', 4000);
}
function findOpen() {
  let x, y;
  do { x = (2 + Math.random() * (MW - 6)) * TS; y = (2 + Math.random() * (MH - 4)) * TS; } while (blockedAll(x, y));
  return { x, y };
}
function spawnMinion(level) {
  const p = findOpen();
  const r = Math.random();
  let kind, hp, speed;
  if (r < 0.4) { kind = 'doc'; hp = 40; speed = 1.0; }
  else if (r < 0.75) { kind = 'goblin'; hp = 35; speed = 1.5; }
  else { kind = 'wizzard'; hp = 28; speed = 0.9; }
  enemies.push({ x: p.x, y: p.y, hp, maxhp: hp, speed: speed * (1 + level * 0.12), kind, frame: 0, ft: 0, cool: 0 });
}

// ===== GRAPPLING HOOK (from Battle Royale) — C fires toward cursor/last dir =====
let hook = null; // {x, y, vx, vy, len, state}
function fireHook() {
  // CANCEL: pressing A while the hook is out releases it instantly
  if (hook) { hook = null; sfx(200, 0.08, 'square', 0.06); return; }
  const a = slashDir; // aims where you last moved/faced
  hook = { x: me.x, y: me.y - 20, vx: Math.cos(a) * 14, vy: Math.sin(a) * 14, state: 'out', max: 150 }; // SHORT hook
  sfx(700, 0.08, 'triangle', 0.08);
}
function updateHook() {
  if (!hook) return;
  if (hook.state === 'out') {
    hook.x += hook.vx; hook.y += hook.vy;
    hook.len += 14;
    const hitWall = tileAt(hook.x, hook.y) === 1 || tileAt(hook.x, hook.y) === 3;
    if (hook.len > hook.max || hitWall) {
      if (hitWall) { hook.state = 'pull'; sfx(300, 0.12, 'square', 0.08); } // latched a wall — reel in!
      else hook.state = 'back';
    }
  } else if (hook.state === 'pull') {
    // yank player toward hook point FAST
    const dx = hook.x - me.x, dy = hook.y - me.y, d = Math.hypot(dx, dy);
    if (d < 30) { hook = null; return; }
    me.x += dx / d * 9; me.y += dy / d * 9; // fast zip, ignores slow tiles but not walls
    if (blockedAll(me.x, me.y)) hook = null;
  } else if (hook.state === 'back') {
    hook.len -= 18;
    if (hook.len <= 0) hook = null;
  }
}
function grantXp(n) {
  me.xp += n;
  while (me.xp >= me.xpNext) {
    me.xp -= me.xpNext; me.level++; me.xpNext = Math.floor(me.xpNext * 1.4);
    me.skillPts++; me.maxhp += 10; me.hp = me.maxhp;
    say('LEVEL UP! ' + me.level + ' — +1 skill point (press K)', 2600);
    sfx(880, 0.3, 'triangle', 0.15);
  }
}
function spendSkill(which) {
  if (me.skillPts <= 0) return;
  // basic tree first: power/haste/arcane up to 3 each, then advanced nodes unlock
  const advanced = { whirlwind: 'power', riposte: 'power', shockwave: 'haste', storm: 'arcane', vampiric: 'power', focus: 'arcane' };
  if (advanced[which] && me.sk[advanced[which]] < 2) { say('Requires ' + advanced[which].toUpperCase() + ' II first!', 1800); return; }
  if (me.tree && me.tree[which] != null) {
    if (me.tree[which] >= 3) { say('MAXED', 1200); return; }
    me.tree[which]++;
  } else {
    if (me.sk[which] >= 3) { say('MAXED — advanced tree unlocked (TAB)', 2000); return; }
    me.sk[which]++;
  }
  me.skillPts--;
  const names = { power: 'SWORD POWER', haste: 'SWIFTNESS', arcane: 'ARCANE BOLT', whirlwind: 'WHIRLWIND', riposte: 'RIPOSTE', shockwave: 'SHOCKWAVE', storm: 'STORM CALL', vampiric: 'VAMPIRIC', focus: 'FOCUS' };
  say(names[which] + ' → ' + (me.tree[which] || me.sk[which]), 1800);
}
// skill tree UI (TAB)
let treeOpen = false;
function toggleTree() {
  treeOpen = !treeOpen;
  const el = document.getElementById('tree');
  if (!el) return;
  if (!treeOpen) { el.style.display = 'none'; return; }
  const B = me.sk, A = me.tree;
  const node = (name, lvl, max, req, desc) => `<div style="border:1px solid ${lvl>=max?'#8f8':'#456'};border-radius:8px;padding:6px 10px;margin:4px;background:#0b1318">
    <b style="color:${lvl>0?'#ffd27a':'#89a'}">${name} ${lvl}/${max}</b>
    <div style="color:#678;font-size:11px">${req ? 'needs ' + req + ' II · ' : ''}${desc}</div></div>`;
  el.style.display = 'block';
  el.innerHTML = `<div style="position:fixed;top:60px;right:12px;border:2px solid #567;border-radius:14px;padding:14px;background:rgba(5,10,14,0.94);width:290px;z-index:7">
    <div style="color:#c9b8a0;font-weight:bold">SKILL TREE — ${me.skillPts} point(s) <span style="color:#678">(TAB to close, K cycles)</span></div>
    <div style="color:#778;font-size:11px;margin:6px 0">— CORE —</div>
    ${node('SWORD POWER', B.power, 3, null, '+12 dmg, +6 reach per level')}
    ${node('SWIFTNESS', B.haste, 3, null, '-2s cooldown, +6% speed')}
    ${node('ARCANE BOLT', B.arcane, 3, null, '-15s cd, +18 bolt dmg')}
    <div style="color:#778;font-size:11px;margin:6px 0">— ADVANCED (need core II) —</div>
    ${node('WHIRLWIND', A.whirlwind||0, 3, 'POWER', 'F+F+F finisher hits ALL around')}
    ${node('RIPOSTE', A.riposte||0, 3, 'POWER', 'kills in combo give +8 XP/lvl')}
    ${node('SHOCKWAVE', A.shockwave||0, 3, 'HASTE', 'E push damages & stuns harder')}
    ${node('STORM CALL', A.storm||0, 3, 'ARCANE', 'Q hits +1/lvl targets')}
    ${node('VAMPIRIC', A.vampiric||0, 3, 'POWER', 'heal +2/lvl per sword hit')}
    ${node('FOCUS', A.focus||0, 3, 'ARCANE', 'combo window +0.4s/lvl')}
  </div>`;
}

// ---------- combat ----------
let slashDir = 0; // facing direction for sword attacks (single declaration)
function slice() {
  if (me.sliceCd > 0 || !me.alive) return;
  me.sliceCd = 26 - Math.min(10, me.sk.haste * 2);
  // ----- COMBO SYSTEM: consecutive hits within 1.2s escalate damage -----
  // steps: 1 normal → 2 faster+stronger → 3 heavy finisher (2x, knockback)
  if (me.comboT > 0) me.comboStep = Math.min(2, me.comboStep + 1); else me.comboStep = 0;
  me.comboT = 72 + me.tree.focus * 24; // combo window, FOCUS extends it
  const comboMul = [1, 1.35, 2.1][me.comboStep];
  const finisher = me.comboStep === 2;
  me.slashT = finisher && me.tree.whirlwind ? 18 : 14; me.slashT0 = me.slashT;
  me.finisherStyle = finisher;
  // TREE: whirlwind — the finisher hits ALL enemies around you, not just a 1.5-arc
  const arc = me.tree.whirlwind && finisher ? Math.PI : 1.5;
  if (finisher) { shake = Math.min(shake + 4, 12); sfx(90, 0.2, 'sawtooth', 0.18); }
  const reach = (46 + me.sk.power * 6) * (finisher ? 1.25 : 1), baseDmg = (34 + me.sk.power * 12) * comboMul;
  let hitAny = false;
  const targets = [...enemies, ...(monster.visible ? [{ x: monster.x, y: monster.y, isBoss: true, hp: 99999 }] : [])];
  for (const e of targets) {
    const d = Math.hypot(e.x - me.x, e.y - me.y);
    const ang = Math.atan2(e.y - me.y, e.x - me.x);
    let rel = ang - slashDir; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI;
    if (d < reach && Math.abs(rel) < arc) {
      hitAny = true;
      if (e.isBoss) { say('The ' + LEVELS[game.level].monster + ' shrugs off steel!', 1400); }
      else {
        e.hp -= baseDmg; e.stun = 20 + (finisher ? 25 : 0);
        burst(e.x, e.y, finisher ? '#ffd27a' : '#ffcc66', finisher ? 14 : 8);
        // knockback on finisher
        if (finisher) { const ka = ang; for (let s = 0; s < 5; s++) { const nx = e.x + Math.cos(ka) * 12, ny = e.y + Math.sin(ka) * 12; if (!blockedAll(nx, ny)) { e.x = nx; e.y = ny; } else break; } }
        // TREE: vampiric — heal on hit
        if (me.tree.vampiric && me.hp < me.maxhp) me.hp = Math.min(me.maxhp, me.hp + me.tree.vampiric * 2);
        // TREE: riposte — hit enemies also give extra xp on combo finisher kill
        if (e.hp <= 0 && me.tree.riposte) grantXp(me.tree.riposte * 8);
      }
    }
  }
  if (!hitAny) me.comboStep = 0; // miss breaks the chain
  sfx(hitAny ? 220 : 700, hitAny ? 0.12 : 0.06, hitAny ? 'sawtooth' : 'square', 0.12);
}
// (slashDir already declared above — single source of truth)
function push() {
  if (me.pushCd > 0 || !me.alive) return;
  me.pushCd = 90; me.pushT = 16;
  for (const e of enemies) {
    const d = Math.hypot(e.x - me.x, e.y - me.y);
    if (d < 70) {
      const ang = Math.atan2(e.y - me.y, e.x - me.x);
      for (let s = 0; s < 6; s++) {
        const nx = e.x + Math.cos(ang) * 14, ny = e.y + Math.sin(ang) * 14;
        if (!blockedAll(nx, ny)) { e.x = nx; e.y = ny; } else break;
      }
      e.hp -= 10 + me.tree.shockwave * 15; e.stun = 40 + me.tree.shockwave * 20;
      burst(e.x, e.y, me.tree.shockwave ? '#c8f' : '#8ac', 6 + me.tree.shockwave * 4);
    }
  }
  sfx(140, 0.18, 'sawtooth', 0.14);
}
function bolt() {
  if (me.boltCd > 0 || !me.alive) return;
  me.boltCd = Math.max(50, 150 - me.sk.arcane * 15);
  // lightning strikes the nearest N enemies in range (storm call adds targets)
  const maxTargets = 3 + me.tree.storm;
  const inRange = enemies
    .map(e => ({ e, d: Math.hypot(e.x - me.x, e.y - me.y) }))
    .filter(o => o.d < 260).sort((a, b) => a.d - b.d).slice(0, maxTargets);
  for (const { e } of inRange) {
    e.hp -= 45 + me.sk.arcane * 18;
    burst(e.x, e.y, '#aee8ff', 14);
    particles.push({ x: e.x, y: e.y - 100, vy: 18, life: 8, c: '#dff4ff', bolt: true, tx: e.x, ty: e.y });
    e.stun = 30;
  }
  shake = Math.min(shake + 5, 12);
  sfx(1600, 0.25, 'sawtooth', 0.16);
  sfx(90, 0.3, 'square', 0.1);
}
function jump() {
  if (!me.alive || me.z > 0) return;
  // can hop ONTO chairs (tile 2)
  me.vz = 5.6; me.hop = true;
  sfx(500, 0.1, 'triangle', 0.07);
}
// ----- SPIN SLASH special (R): full-circle 360° attack, damage scales with combos -----
function spinSlash() {
  if (me.spinCd > 0 || !me.alive) return;
  me.spinCd = 420 - me.sk.haste * 30; // 7s base, swiftness shortens
  me.whirlwindT = 26;                 // visual spin duration
  const dmg = (50 + me.sk.power * 15 + me.comboStep * 20) * (1 + me.tree.whirlwind * 0.25);
  let hits = 0;
  for (const e of enemies) {
    const d = Math.hypot(e.x - me.x, e.y - me.y);
    if (d < 80) {
      e.hp -= dmg; e.stun = 50;
      // radial knockback away from you
      const ang = Math.atan2(e.y - me.y, e.x - me.x);
      for (let s = 0; s < 8; s++) {
        const nx = e.x + Math.cos(ang) * 14, ny = e.y + Math.sin(ang) * 14;
        if (!blockedAll(nx, ny)) { e.x = nx; e.y = ny; } else { e.hp -= 15; break; }
      }
      burst(e.x, e.y, '#ffd27a', 12);
      hits++;
    }
  }
  shake = 10;
  sfx(120, 0.35, 'sawtooth', 0.2); sfx(600, 0.2, 'triangle', 0.12);
  say(hits ? 'SPIN SLASH! ' + hits + ' hit!' : 'SPIN SLASH — nothing in range', 1200);
}

// ---------- input (hardened: capture phase, e.key fallback, always preventDefault for game keys) ----------
function onKeyDown(e) {
  const k = e.code || e.key;
  keys[k] = true;
  // alias arrows/keys both ways so either naming works
  if (e.code === 'ArrowUp' || e.key === 'ArrowUp') keys.ArrowUp = true;
  if (e.code === 'ArrowDown' || e.key === 'ArrowDown') keys.ArrowDown = true;
  if (e.code === 'ArrowLeft' || e.key === 'ArrowLeft') keys.ArrowLeft = true;
  if (e.code === 'ArrowRight' || e.key === 'ArrowRight') keys.ArrowRight = true;
  const gameKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyE', 'KeyQ', 'KeyK', 'ShiftLeft', 'ShiftRight', 'Enter'];
  if (gameKeys.includes(e.code) || gameKeys.includes(e.key)) e.preventDefault();
  if (uiMode !== 'play') return;
  // ===== HOME-ROW LAYOUT =====
  // SPACE = jump (thumb) · F = slice (Zeigefinger) · D = spin slash (Mittelfinger)
  // S = magic bolt (Ringfinger) · A = hook (kleiner Finger)
  if ((e.code === 'Space' || e.key === ' ') && !e.repeat) jump();
  if ((e.code === 'KeyF' || e.key === 'f') && !e.repeat) slice();
  if ((e.code === 'KeyD' || e.key === 'd') && !e.repeat) spinSlash();
  if ((e.code === 'KeyS' || e.key === 's') && !e.repeat) bolt();
  if ((e.code === 'KeyA' || e.key === 'a') && !e.repeat) fireHook();
  if ((e.code === 'KeyK' || e.key === 'k') && !e.repeat) { spendSkill(['power', 'haste', 'arcane', 'whirlwind', 'riposte', 'shockwave', 'storm', 'vampiric', 'focus'][me.skillMenu || 0]); me.skillMenu = ((me.skillMenu || 0) + 1) % 9; }
  if (e.code === 'Tab' || e.key === 'Tab') { e.preventDefault(); toggleTree(); }
}
function onKeyUp(e) {
  const k = e.code || e.key;
  keys[k] = false;
  if (e.code === 'ArrowUp' || e.key === 'ArrowUp') keys.ArrowUp = false;
  if (e.code === 'ArrowDown' || e.key === 'ArrowDown') keys.ArrowDown = false;
  if (e.code === 'ArrowLeft' || e.key === 'ArrowLeft') keys.ArrowLeft = false;
  if (e.code === 'ArrowRight' || e.key === 'ArrowRight') keys.ArrowRight = false;
}
window.addEventListener('keydown', onKeyDown, true);   // capture: beats every other listener
window.addEventListener('keyup', onKeyUp, true);
document.addEventListener('keydown', onKeyDown, true);
document.addEventListener('keyup', onKeyUp, true);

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
function burst(x, y, c, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = Math.random() * 3; particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 18 + Math.random() * 18, c }); } }

// ---------- update ----------
function update() {
  if (uiMode !== 'play' || !game) return;
  game.t++;
  if (msgT > 0 && --msgT === 0) MSG.style.opacity = 0;
  if (!monster.visible && game.t > 8 * 60) { monster.visible = true; say('IT IS AWAKE.', 2000); sfx(60, 0.8, 'sawtooth', 0.22); shake = 10; }

  // timers
  for (const k of ['sliceCd', 'pushCd', 'boltCd', 'slashT', 'pushT', 'comboT', 'spinCd']) if (me[k] > 0) me[k]--;
  if (me.comboT <= 0) me.comboStep = 0;
  // TREE: shockwave — push also damages & stuns harder
  // (applied inside push below)

  // movement: arrows (WASD also works as bonus)
  if (me.alive) {
    let dx = 0, dy = 0;
    if (keys.ArrowUp || keys.KeyW) dy -= 1; if (keys.ArrowDown || keys.KeyS) dy += 1;
    if (keys.ArrowLeft || keys.KeyA) dx -= 1; if (keys.ArrowRight || keys.KeyD) dx += 1;
    me.moving = !!(dx || dy);
    const sprint = keys.ShiftLeft && me.stam > 0 && me.moving;
    if (sprint) me.stam = Math.max(0, me.stam - 0.8); else me.stam = Math.min(100, me.stam + 0.3);
    // standing on a chair? high ground: faster + you can see
    const onChair = tileAt(me.x, me.y) === 2 && me.z === 0;
    const spd = me.speed * (sprint ? 1.6 : 1) * (1 + me.sk.haste * 0.06) * (me.z > 0 ? 1.1 : 1) * (onChair ? 1.15 : 1);
    if (me.moving) {
      const l = Math.hypot(dx, dy);
      const nx = me.x + dx / l * spd, ny = me.y + dy / l * spd;
      if (!blocksAt(nx, me.y)) me.x = nx;
      if (!blocksAt(me.x, ny)) me.y = ny;
      if (dx) me.face = dx > 0 ? 1 : -1;
      me.vert = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'back' : 'front') : 'side'; // up = back view, down = front view
      slashDir = Math.atan2(dy, dx) || slashDir;
      me.ft++; if (me.ft % 6 === 0) me.frame = (me.frame + 1) % 6;
    }
    // jump physics; landing on a chair is allowed (low tile)
    if (me.vz !== 0 || me.z > 0) {
      me.z += me.vz; me.vz -= 0.5;
      if (me.z <= 0) { me.z = 0; me.vz = 0; if (tileAt(me.x, me.y) === 2) { me.z = 8; me.vz = 0; } sfx(150, 0.06, 'square', 0.05); }
    }
  }

  // enemies
  for (const e of enemies) {
    if (e.stun > 0) { e.stun--; continue; }
    const d = Math.hypot(me.x - e.x, me.y - e.y);
    const ang = Math.atan2(me.y - e.y, me.x - e.x);
    if (d > 30) {
      const nx = e.x + Math.cos(ang) * e.speed, ny = e.y + Math.sin(ang) * e.speed;
      if (!blockedAll(nx, e.y)) e.x = nx;
      if (!blockedAll(e.x, ny)) e.y = ny;
      e.ft++; if (e.ft % 9 === 0) e.frame = (e.frame + 1) % 4;
    }
    if (d < 30 && --e.cool <= 0) { e.cool = 55; me.hp -= e.kind === 'doc' ? 12 : e.kind === 'goblin' ? 10 : 14; shake = 6; burst(me.x, me.y, '#a33', 5); if (me.hp <= 0 && me.alive) { me.alive = false; say('SLAIN...', 2500); setTimeout(() => { me.alive = true; me.hp = me.maxhp; const p = findOpen(); me.x = p.x; me.y = p.y; }, 2200); } }
  }
  enemies = enemies.filter(e => {
    if (e.hp <= 0) { burst(e.x, e.y, '#caa', 12); grantXp(e.kind === 'wizzard' ? 30 : 20); sfx(120, 0.2, 'sawtooth', 0.1); return false; }
    return true;
  });

  // monster (host sims it in coop; solo always)
  if (net.host || !net.on) {
    if (monster.visible) {
      const cands = [];
      if (me.alive) cands.push(me);
      for (const p of net.peers.values()) if (p.alive) cands.push(p);
      if (!cands.length) cands.push(me);
      let bt = cands[0], bd = 1e9;
      for (const c of cands) { const d = Math.hypot(c.x - monster.x, c.y - monster.y); if (d < bd) { bd = d; bt = c; } }
      const tx = bt.x - monster.x, ty = bt.y - monster.y, d = Math.hypot(tx, ty) || 1;
      const sp = monster.speed * (1 + monster.rage);
      monster.rage += LEVELS[game.level].rage;
      monster.x += tx / d * sp; monster.y += ty / d * sp;
      if (blockedAll(monster.x, monster.y)) { monster.x -= tx / d * sp * 0.7; monster.y -= ty / d * sp * 0.7; }
      monster.ft++; if (monster.ft % 8 === 0) monster.frame = (monster.frame + 1) % 4;
      netSend({ t: 'monster', x: monster.x, y: monster.y, visible: true, frame: monster.frame, rage: monster.rage });
    }
    game.danger = monster.visible ? Math.max(0, Math.min(1, 1 - Math.hypot(me.x - monster.x, me.y - monster.y) / 420)) : 0;
  } else if (net.monsterState) {
    monster.x = net.monsterState.x; monster.y = net.monsterState.y;
    monster.visible = net.monsterState.visible; monster.frame = net.monsterState.frame;
    game.danger = monster.visible ? Math.max(0, Math.min(1, 1 - Math.hypot(me.x - monster.x, me.y - monster.y) / 420)) : 0;
  }

  // my damage from monster (self-authoritative)
  const md = Math.hypot(me.x - monster.x, me.y - monster.y);
  if (monster.visible && me.alive && md < 28) {
    me.hp -= 4; shake = 8;
    if (me.hp <= 0) { me.alive = false; say('THE ' + LEVELS[game.level].monster.toUpperCase() + ' GOT YOU', 3000); setTimeout(() => { me.alive = true; me.hp = me.maxhp; const p = findOpen(); me.x = p.x; me.y = p.y; }, 2200); }
  }

  // particles
  particles = particles.filter(p => {
    if (p.bolt) { p.y += p.vy; return p.y < p.ty; }
    p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy *= 0.9; return --p.life > 0;
  });

  // exit
  const exMe = me.alive && Math.hypot(me.x - exitDoor.x, me.y - exitDoor.y) < TS * 0.9;
  let exPeer = false;
  for (const p of net.peers.values()) if (p.alive && Math.hypot(p.x - exitDoor.x, p.y - exitDoor.y) < TS * 0.9) exPeer = true;
  if (exMe || exPeer) {
    sfx(1100, 0.4, 'triangle', 0.2);
    const nl = game.level < LEVELS.length - 1 ? game.level + 1 : 0;
    startLevel(nl);
    say(nl === 0 ? 'YOU ESCAPED — loop harder!' : 'NEXT HALL...', 2200);
    return;
  }

  // net: send my state
  netSend({ t: 'state', x: me.x, y: me.y, hp: me.hp, alive: me.alive, face: me.face, moving: me.moving });

  // camera
  let fx = me.x, fy = me.y;
  if (net.peers.size) { let sx = me.x, sy = me.y, n = 1; for (const p of net.peers.values()) { sx += p.x; sy += p.y; n++; } fx = sx / n; fy = sy / n; }
  camX += (fx - W / 2 - camX) * 0.1;
  camY += (fy - H / 2 - camY) * 0.1;
  shake *= 0.88;
  const dgr = game.danger;
  if (dgr > 0.25 && Math.random() < dgr * 0.08) sfx(55, 0.1, 'sine', 0.2 * Math.min(1, dgr));
}

// ---------- render ----------
function drawPlayer(p, isMe) {
  const px = p.x - camX, py = p.y - camY - (p.z || 0);
  // remove the lamp-guy chase — monster only wakes at 8s and hunts; no auto-follow human image
  let files;
  if (p.slashT > 0) files = ['hero-attack-2.png', 'hero-attack-3.png', 'hero-attack-4.png'];
  else if (p.z > 0 || p.hopT) files = ['hero-jump-2.png', 'hero-jump-3.png'];
  else if (p.moving) {
    if (p.vert === 'front') files = ['player-run-front-1.png', 'player-run-front-2.png', 'player-run-front-3.png', 'player-run-front-4.png'];
    else if (p.vert === 'back') files = ['player-run-back-1.png', 'player-run-back-2.png', 'player-run-back-3.png', 'player-run-back-4.png'];
    else files = ['hero-run-1.png', 'hero-run-2.png', 'hero-run-3.png', 'hero-run-4.png', 'hero-run-5.png', 'hero-run-6.png'];
  }
  else files = p.vert === 'front' ? ['player-front.png'] : p.vert === 'back' ? ['player-back.png'] : ['hero-idle-1.png'];
  const im = SPR[files[(p.ft || 0) % files.length]] || SPR['hero-idle-1.png'];
  if (im && im.complete && im.naturalWidth) {
    const sc = 50 / im.naturalHeight, w = im.naturalWidth * sc;
    ctx.save();
    // sword swing arc — gradient trail, fading behind the blade
    if (p.slashT > 0) {
      const prog = 1 - p.slashT / (p.slashT0 || 14);
      // 3 layered arcs: bright leading edge, mid trail, faint tail
      for (let i = 0; i < 3; i++) {
        const alpha = [0.9, 0.45, 0.18][i];
        const width = [5, 9, 14][i];
        const back = i * 0.5;
        ctx.strokeStyle = finisherStyle ? `rgba(255,200,90,${alpha})` : `rgba(220,240,255,${alpha})`;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.arc(px, py - 20, 44 - i * 3, slashDir - 0.9 + prog * 1.8 - back, slashDir - 0.6 + prog * 1.8 - back * 0.4);
        ctx.stroke();
      }
      // motion blur crescent (filled, alpha fades as swing completes)
      const bl = 0.25 * (1 - prog);
      ctx.fillStyle = finisherStyle ? `rgba(255,210,120,${bl})` : `rgba(200,225,255,${bl})`;
      ctx.beginPath();
      ctx.moveTo(px, py - 20);
      ctx.arc(px, py - 20, 46, slashDir - 1.1 + prog * 1.6, slashDir - 0.5 + prog * 1.6);
      ctx.closePath(); ctx.fill();
      // sparks at the blade tip
      if (Math.random() < 0.5) {
        const a = slashDir + prog * 1.8 - 0.75;
        particles.push({ x: p.x + Math.cos(a) * 44, y: p.y - 20 + Math.sin(a) * 44, vx: Math.cos(a) * 2, vy: Math.sin(a) * 2 - 1, life: 10, c: '#ffe9a0' });
      }
    }
    // WHIRLWIND special (finisher + tree node): full spinning slash, 2 revolutions
    if (p.whirlwindT > 0) {
      p.whirlwindT--;
      const spin = (1 - p.whirlwindT / 26) * Math.PI * 4; // two full turns
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = `rgba(255,200,90,${[0.8, 0.4, 0.15][i]})`;
        ctx.lineWidth = [5, 10, 16][i];
        ctx.beginPath();
        ctx.arc(px, py - 20, 46 - i * 4, spin - i * 0.4, spin + 1.2 - i * 0.4);
        ctx.stroke();
      }
      if (p.whirlwindT % 4 === 0) {
        const a = Math.random() * 6.28;
        particles.push({ x: p.x + Math.cos(a) * 48, y: p.y - 20 + Math.sin(a) * 48, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, life: 14, c: '#ffd27a' });
      }
    }
    if (p.face < 0) { ctx.translate(px, 0); ctx.scale(-1, 1); ctx.translate(-px, 0); }
    ctx.drawImage(im, px - w / 2, py - 50, w, 50);
    ctx.restore();
  }
  if (!isMe) { ctx.strokeStyle = '#7fd8c9'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, p.y - camY, 13, 6, 0, 0, 6.29); ctx.stroke(); }
}
function draw() {
  ctx.fillStyle = '#020405'; ctx.fillRect(0, 0, W, H);
  if (uiMode !== 'play' || !game) return;
  const x0 = Math.floor(camX / TS), y0 = Math.floor(camY / TS);
  for (let y = y0; y <= y0 + H / TS + 1; y++) for (let x = x0; x <= x0 + W / TS + 1; x++) {
    const t = map[y]?.[x]; if (t === undefined) continue;
    const px = x * TS - camX, py = y * TS - camY;
    if (t === 1) { ctx.fillStyle = '#0a1216'; ctx.fillRect(px, py, TS, TS); ctx.fillStyle = '#1c2c34'; ctx.fillRect(px, py, TS, 4); }
    else if (t === 2) { // chair — jumpable
      ctx.fillStyle = '#101c22'; ctx.fillRect(px, py, TS, TS);
      ctx.fillStyle = '#4a3520'; ctx.fillRect(px + 7, py + 8, 26, 24);
      ctx.fillStyle = '#6b4d2c'; ctx.fillRect(px + 7, py + 4, 26, 6);
    }
    else if (t === 3) { // table — solid wall-like
      ctx.fillStyle = '#101c22'; ctx.fillRect(px, py, TS, TS);
      ctx.fillStyle = '#3a2a1c'; ctx.fillRect(px, py + 4, TS, 30);
      ctx.fillStyle = '#57402a'; ctx.fillRect(px, py, TS, 6);
    }
    else if (t === 5) {
      const g = ctx.createRadialGradient(px + TS / 2, py + TS / 2, 2, px + TS / 2, py + TS / 2, TS);
      g.addColorStop(0, 'rgba(120,255,120,0.85)'); g.addColorStop(1, 'rgba(120,255,120,0)');
      ctx.fillStyle = '#12200f'; ctx.fillRect(px, py, TS, TS);
      ctx.fillStyle = g; ctx.fillRect(px - TS, py - TS, TS * 3, TS * 3);
    }
    else ctx.fillStyle = ((x + y) & 1) ? '#101c22' : '#0d171d', ctx.fillRect(px, py, TS, TS);
  }
  // exit arrow
  const exX = exitDoor.x - camX, exY = exitDoor.y - camY;
  if (exX > W - 120) { ctx.fillStyle = '#8f8'; ctx.font = 'bold 20px Consolas'; ctx.fillText('→', W - 50, exitDoor.y - camY); }
  // enemies
  for (const e of enemies) {
    const px = e.x - camX, py = e.y - camY;
    // sprite per enemy kind — all real sprite sheets, no ghosts
    let file;
    if (e.kind === 'doc') file = 'doc.png';
    else if (e.kind === 'goblin') file = ['goblin_run_anim_f0.png', 'goblin_run_anim_f1.png', 'goblin_run_anim_f2.png', 'goblin_run_anim_f3.png'][e.frame % 4];
    else if (e.kind === 'wizzard') file = ['wizzard_m_run_anim_f0.png', 'wizzard_m_run_anim_f1.png', 'wizzard_m_run_anim_f2.png', 'wizzard_m_run_anim_f3.png'][e.frame % 4];
    else file = ['skeleton-1.png', 'skeleton-4.png'][e.frame % 2];
    const im = SPR[file];
    if (im && im.complete && im.naturalWidth) {
      const h = e.kind === 'wizzard' ? 50 : 46, sc = h / im.naturalHeight, w = im.naturalWidth * sc;
      ctx.drawImage(im, px - w / 2, py - h, w, h);
      ctx.globalAlpha = 1;
      { // always show health bar
        ctx.fillStyle = '#200a0a'; ctx.fillRect(px - 14, py - h - 8, 28, 4);
        ctx.fillStyle = '#d33'; ctx.fillRect(px - 14, py - h - 8, 28 * Math.max(0, e.hp / e.maxhp), 4);
      }
    }
  }
  // monster
  if (monster && monster.visible) {
    const px = monster.x - camX, py = monster.y - camY;
    const base = LEVELS[game.level].monster;
    const files = base === 'skeleton' ? ['skeleton-1.png', 'skeleton-4.png']
      : base === 'wizzard' ? ['wizzard_m_run_anim_f0.png', 'wizzard_m_run_anim_f1.png', 'wizzard_m_run_anim_f2.png', 'wizzard_m_run_anim_f3.png']
        : ['big_demon_run_anim_f0.png', 'big_demon_run_anim_f1.png', 'big_demon_run_anim_f2.png', 'big_demon_run_anim_f3.png'];
    const im = SPR[files[monster.frame % files.length]];
    if (im && im.complete && im.naturalWidth) {
      const h = base === 'skeleton' ? 84 : base === 'wizzard' ? 80 : 100;
      const sc = h / im.naturalHeight, w = im.naturalWidth * sc;
      ctx.drawImage(im, px - w / 2, py - h, w, h);
    }
    if (game.danger > 0.6) {
      const g = ctx.createRadialGradient(px, py - 10, 2, px, py - 10, 60);
      g.addColorStop(0, 'rgba(255,40,40,0.35)'); g.addColorStop(1, 'rgba(255,40,40,0)');
      ctx.fillStyle = g; ctx.fillRect(px - 60, py - 70, 120, 120);
    }
  }
  // peers
  for (const p of net.peers.values()) if (p.alive) drawPlayer(p, false);
  // me
  if (me.alive) drawPlayer(me, true);
  updateHook();
  // draw hook rope
  if (hook) {
    ctx.strokeStyle = '#b9a06a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(me.x - camX, me.y - 20 - camY); ctx.lineTo(hook.x - camX, hook.y - camY); ctx.stroke();
    ctx.fillStyle = '#e8d9a0'; ctx.beginPath(); ctx.arc(hook.x - camX, hook.y - camY, 4, 0, 6.29); ctx.fill();
  }
  // particles
  for (const p of particles) {
    if (p.bolt) { ctx.strokeStyle = '#dff4ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x - camX + (Math.random() * 10 - 5), p.y - camY); ctx.lineTo(p.x - camX, p.y - camY + 8); ctx.stroke(); }
    else { ctx.globalAlpha = Math.min(1, p.life / 20); ctx.fillStyle = p.c; ctx.fillRect(p.x - camX - 1.5, p.y - camY - 1.5, 3, 3); ctx.globalAlpha = 1; }
  }
  if (game.danger > 0.3) { ctx.fillStyle = `rgba(120,0,0,${game.danger * 0.22})`; ctx.fillRect(0, 0, W, H); }

  // HUD: hp, stamina, XP bar, skills
  const xpPct = (me.xp / me.xpNext * 100).toFixed(1);
  HUD.innerHTML = `<b>${LEVELS[game.level].name}</b> · HP <b>${me.alive ? me.hp | 0 : '☠'}</b> · LVL <b>${me.level}</b>${me.skillPts ? ` · <b style="color:#8f8">${me.skillPts} SKILL PTS (K)</b>` : ''}
 <div style="width:280px;height:8px;background:#1a1f24;border:1px solid #345;border-radius:4px;margin-top:4px"><div style="width:${xpPct}%;height:100%;background:#66aaff;border-radius:4px"></div></div>
 <div style="width:280px;height:5px;background:#1a1f24;border:1px solid #345;border-radius:3px;margin-top:2px"><div style="width:${(100 - me.spinCd / me.spinMax * 100).toFixed(0)}%;height:100%;background:${me.spinCd > 0 ? '#8a6a2a' : '#ffd27a'};border-radius:3px"></div></div>
 <div style="font-size:11px;color:#89a;margin-top:2px">R SPIN SLASH ${me.spinCd > 0 ? '(charging ' + (me.spinCd / 60 | 0) + 's)' : 'READY!'}</div>
 <div style="font-size:11px;color:#89a;margin-top:2px">↑↓←→ move · SPACE jump · F sword · E shield-push · Q lightning · SHIFT sprint · TAB skill tree${me.skillPts ? ' · K spends: ' + ['SWORD', 'HASTE', 'ARCANE', 'WHIRLWIND', 'RIPOSTE', 'SHOCKWAVE', 'STORM', 'VAMPIRIC', 'FOCUS'][me.skillMenu || 0] : ''}${me.comboT > 0 ? ` · <b style="color:#ffd27a">COMBO x${me.comboStep + 1}${me.comboStep === 2 ? ' FINISHER!' : ''}</b>` : ''}</div>`;
  if (shake > 4) { ctx.fillStyle = 'rgba(120,0,0,0.12)'; ctx.fillRect(0, 0, W, H); }
}
function loop() { update(); draw(); requestAnimationFrame(loop); }
// START: solo immediately — no menu click needed (menu page can still call startSolo/joinRoom)
if (!game) startSolo();
loop();
