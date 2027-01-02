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
// NOTE: pumpkin_dude & ghost are loaded but NEVER used in gameplay per user request.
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
  monster = { x: (MW - 8) * TS, y: (MH / 2) * TS, speed: L.speed, frame: 0, ft: 0, visible: false, rage: 0, aggro: false, wanderA: Math.random() * 6.28, wanderT: 0 };
  for (let k = 0; k < L.minions; k++) spawnMinion(i);
  spawnCultists(i);
  spawnGrannies(i);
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

// ===== CULTISTS (from Drovik Kings BR) — robed sect fighters, drawn in code =====
// Patrol until you get close, then swarm. Drop XP on death.
let cultists = [];
function spawnCultists(level) {
  cultists = [];
  const n = 3 + level * 2;
  for (let k = 0; k < n; k++) {
    const p = findOpen();
    cultists.push({ x: p.x, y: p.y, hp: 50, maxhp: 50, speed: 1.15 + level * 0.1, frame: 0, ft: 0, cool: 0, hitFlash: 0, hostile: false, wx: p.x, wy: p.y, wt: 0 });
  }
}

// ===== GRANNIES (the folk from the early BR days) — friendly quest NPCs =====
// Wander peacefully; press E near one to get a quest. Completing it = reward.
let grannies = [];
const GRANNY_NAMES = ['Agnes', 'Mabel', 'Edith', 'Doris', 'Winnie'];
const GRANNY_QUESTS = [
  { text: 'These DEVILS took my knitting circle! Slay 3 of them, dear.', kind: 'kills', need: 3, reward: 60, toast: 'My brave boy! Come back when 3 lie cold.' },
  { text: 'I lost my CAT down here. Hook me 1 monster with that rope of yours, dear.', kind: 'hook', need: 1, reward: 45, toast: 'That rope reminds me of my late husband. Use it, dear!' },
  { text: 'Fresh bones for my stew — 2 skeletons, quickly!', kind: 'cultkills', need: 2, reward: 55, toast: 'Mind the robes, they bite.' }
];
function spawnGrannies(level) {
  grannies = [];
  const n = Math.min(2 + level, 4);
  for (let k = 0; k < n; k++) {
    const p = findOpen();
    grannies.push({ x: p.x, y: p.y, hp: 999, dir: 1, t: Math.random() * 3, speed: 0.35,
      c: ['#8a7f6e', '#9c6a5a', '#6e8aa0', '#8a9a6a'][k % 4],
      hair: ['#b8b0a0', '#d8d0c0', '#c0b8a8'][k % 3], name: GRANNY_NAMES[k % GRANNY_NAMES.length],
      quest: GRANNY_QUESTS[(k + level) % GRANNY_QUESTS.length], questDone: false, near: false });
  }
  if (!game.quests) game.quests = { kills: 0, hooks: 0, cultkills: 0 };
}
function grannyInteract() {
  for (const g of grannies) {
    if (Math.hypot(g.x - me.x, g.y - me.y) < 60) {
      if (g.questDone) { say(g.name + ': “You already did my bidding, dear. Go on!”', 2200); return; }
      if (!g.accepted) {
        g.accepted = true;
        say(g.name + ': “' + g.quest.text + '”', 4200);
        sfx(600, 0.15, 'triangle', 0.08);
      } else if (g.quest.kind === 'kills' && game.quests.kills >= g.quest.need
        || g.quest.kind === 'hook' && game.quests.hooks >= g.quest.need
        || g.quest.kind === 'cultkills' && game.quests.cultkills >= g.quest.need) {
        g.questDone = true; game.quests[g.quest.kind] -= g.quest.need;
        grantXp(g.quest.reward);
        say(g.name + ': “' + 'Bless your heart, dear!' + '” — +' + g.quest.reward + ' XP', 3200);
        sfx(1100, 0.3, 'triangle', 0.14); burst(g.x, g.y, '#ffd27a', 12);
      } else {
        const have = g.quest.kind === 'kills' ? game.quests.kills : g.quest.kind === 'hook' ? game.quests.hooks : game.quests.cultkills;
        say(g.name + ': “' + g.quest.toast + '” (' + Math.min(have, g.quest.need) + '/' + g.quest.need + ')', 2600);
      }
      return;
    }
  }
  say('Nobody to talk to here. Find the grannies!', 1400);
}

// ===== GRAPPLING HOOK (BR magnet version) — A fires toward the mouse =====
// grabs enemies (yanks THEM to you + impact), latches walls (pulls YOU),
// grabbing a peer/ally just tugs them your way. Press A again to release.
let hook = null; // {x, y, vx, vy, len, state, target, friendly}
let mouseSX = 0, mouseSY = 0; // last mouse position in canvas coords
function fireHook() {
  // CANCEL: pressing A while the hook is out releases it instantly
  if (hook) { hook = null; sfx(200, 0.08, 'square', 0.06); return; }
  // aim at the mouse cursor if it has moved, else last facing dir
  const px = me.x - camX, py = me.y - 20 - camY;
  const mdx = mouseSX - px, mdy = mouseSY - py;
  const a = (mouseSX || mouseSY) ? Math.atan2(mdy, mdx) : slashDir;
  hook = { x: me.x, y: me.y - 20, vx: Math.cos(a) * 13, vy: Math.sin(a) * 13, state: 'out', max: 280, len: 0, travel: 0 };
  sfx(700, 0.08, 'triangle', 0.08);
  say('HOOK OUT → ' + (a * 180 / Math.PI | 0) + '°', 600);
}
function updateHook() {
  if (!hook) return;
  if (hook.state === 'out') {
    hook.x += hook.vx; hook.y += hook.vy;
    hook.len += 13; hook.travel += 13;
    // grabbed a monster? it STAYS hooked — anchor follows it
    if (monster.visible && Math.hypot(monster.x - hook.x, monster.y - 20 - hook.y) < 26) {
      hook.state = 'pull'; hook.target = monster; hook.friendly = false;
      burst(hook.x, hook.y, '#bfe8ff', 8); sfx(140, 0.15, 'square', 0.12);
      return;
    }
    // grabbed a minion/cultist? yank IT toward you, small impact damage
    const grabbed = [...enemies, ...cultists].find(e => Math.hypot(e.x - hook.x, e.y - 20 - hook.y) < 22);
    if (grabbed) {
      hook.state = 'pull'; hook.target = grabbed; hook.friendly = false;
      if (cultists.includes(grabbed)) grabbed.hitFlash = 0.3;
      if (game && game.quests) game.quests.hooks++;
      burst(hook.x, hook.y, '#bfe8ff', 8); sfx(140, 0.15, 'square', 0.12);
      return;
    }
    // grabbed a peer/ally? gently haul THEM to you (rescue assist)
    for (const p of net.peers.values()) {
      if (p.alive && Math.hypot(p.x - hook.x, p.y - 20 - hook.y) < 22) {
        hook.state = 'pull'; hook.target = p; hook.friendly = true;
        sfx(500, 0.1, 'triangle', 0.08);
        return;
      }
    }
    const hitWall = tileAt(hook.x, hook.y) === 1 || tileAt(hook.x, hook.y) === 3;
    if (hook.len > hook.max || hitWall) {
      // wall too close: just bounce back (a pull would only shove you 9px)
      if (hitWall && hook.travel < 50) { hook.state = 'back'; if (hook.travel < 26) say('HOOK: aim at a wall further away!', 1200); }
      else if (hitWall) { hook.state = 'pull'; sfx(300, 0.12, 'square', 0.08); } // latched a wall — reel in!
      else hook.state = 'back';
    }
  } else if (hook.state === 'pull') {
    // a live target keeps moving — the rope follows it
    if (hook.target && (hook.target.hp === undefined || hook.target.hp > 0)) {
    if (hook.target === monster || enemies.includes(hook.target) || cultists.includes(hook.target)) { hook.x = hook.target.x; hook.y = hook.target.y - 20; }
      else { hook.x = hook.target.x; hook.y = hook.target.y - 20; }
    }
    const tx = hook.x, ty = hook.y + 20;
    const dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy) || 1;
    if (hook.friendly) {
      // FRIENDLY target: rope hauls THEM to you
      const t = hook.target, tdx = me.x - t.x, tdy = me.y - t.y, td = Math.hypot(tdx, tdy) || 1;
      if (td < 34) { hook = null; burst(t.x, t.y, '#bfe8ff', 6); return; }
      t.x += tdx / td * 8; t.y += tdy / td * 8;
    } else if (hook.target) {
      // ENEMY target: yank it to you + impact slam
      const t = hook.target, tdx = me.x - t.x, tdy = me.y - t.y, td = Math.hypot(tdx, tdy) || 1;
      if (td < 44) {
        if (t === monster) say('The beast barely budges!', 1200);
        else { t.hp -= 12; t.stun = 40; }
        burst(t.x, t.y, '#bfe8ff', 14); shake = 8;
        sfx(90, 0.2, 'sawtooth', 0.14);
        hook = null; return;
      }
      const step = Math.min(10, td - 20);
      const nx = t.x + tdx / td * step, ny = t.y + tdy / td * step;
      if (!blockedAll(nx, ny)) { t.x = nx; t.y = ny; }
      // keep me anchored in place
    } else {
      // WALL: yank me toward the hook point FAST
      if (d < 30) { hook = null; return; }
      me.x += dx / d * 9; me.y += dy / d * 9;
      if (blockedAll(me.x, me.y)) hook = null;
    }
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
  try {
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
  // cultists are sliceable too (they're in the hall with you)
  const targets = [...enemies, ...cultists];
  for (const e of targets) {
    const d = Math.hypot(e.x - me.x, e.y - me.y);
    const ang = Math.atan2(e.y - me.y, e.x - me.x);
    let rel = ang - slashDir; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI;
    if (d < reach && Math.abs(rel) < arc) {
      hitAny = true;
      e.hp -= baseDmg; e.stun = 20 + (finisher ? 25 : 0);
      if (c && cultists.includes(e)) e.hitFlash = 0.3;
      burst(e.x, e.y, finisher ? '#ffd27a' : '#ffcc66', finisher ? 14 : 8);
      // knockback on finisher
      if (finisher) { const ka = ang; for (let s = 0; s < 5; s++) { const nx = e.x + Math.cos(ka) * 12, ny = e.y + Math.sin(ka) * 12; if (!blockedAll(nx, ny)) { e.x = nx; e.y = ny; } else break; } }
      // TREE: vampiric — heal on hit
      if (me.tree.vampiric && me.hp < me.maxhp) me.hp = Math.min(me.maxhp, me.hp + me.tree.vampiric * 2);
      // TREE: riposte — hit enemies also give extra xp on combo finisher kill
      if (e.hp <= 0 && me.tree.riposte) grantXp(me.tree.riposte * 8);
    }
  }
  // the Ancient One: swinging at him (in reach + facing) ENRAGES him — attack-first rule
  if (monster.visible && !monster.aggro && Math.hypot(monster.x - me.x, monster.y - me.y) < reach + 10
    && Math.abs(Math.atan2(monster.y - me.y, monster.x - me.x) - slashDir) < arc) {
    monster.aggro = true; shake = 12; sfx(50, 1.0, 'sawtooth', 0.25); burst(monster.x, monster.y - 30, '#ff4040', 22);
    say('THE ANCIENT ONE IS ENRAGED!', 2200);
  }
  // new game object guard for quest counters
  if (!game.quests) game.quests = { kills: 0, hooks: 0, cultkills: 0 };
  if (!hitAny) me.comboStep = 0; // miss breaks the chain
  // FX: shockwave ring on finisher, slash trail on every swing
  if (finisher) ring(me.x, me.y - 20, 10, 7, reach + 30, '#ffd27a', 5);
  else ring(me.x, me.y - 20, 6, 9, reach, 'rgba(220,240,255,0.9)', 2);
  slashTrail(me.x, me.y, slashDir, reach, finisher ? '#ffd27a' : '#dff0ff');
  } catch (err) { say('SLICE BUG: ' + err.message); console.error(err); }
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
  // shockwave ring FX around you
  ring(me.x, me.y - 20, 8, 6, 70 + me.tree.shockwave * 40, me.tree.shockwave ? '#c8f' : '#8ac', 3);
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
  // lightning also enrages the Ancient One if he is in range
  if (monster.visible && !monster.aggro && Math.hypot(monster.x - me.x, monster.y - me.y) < 260) {
    monster.aggro = true; shake = 12; sfx(50, 1.0, 'sawtooth', 0.25); burst(monster.x, monster.y - 30, '#ff4040', 22);
    say('YOUR LIGHTNING STRUCK THE ANCIENT ONE!', 2200);
  }
  for (const { e } of inRange) {
    e.hp -= 45 + me.sk.arcane * 18;
    burst(e.x, e.y, '#aee8ff', 14);
    particles.push({ x: e.x, y: e.y - 100, vy: 18, life: 8, c: '#dff4ff', bolt: true, tx: e.x, ty: e.y });
    e.stun = 30;
    // crackling impact: small rings + electric sparks at each strike point
    ring(e.x, e.y - 20, 4, 5, 34, '#dff4ff', 2);
    for (let s = 0; s < 5; s++) particles.push({ x: e.x, y: e.y - 20, vx: (Math.random() - .5) * 6, vy: (Math.random() - .5) * 6, life: 12, c: '#bfe8ff', bolt: true, tx: e.x + (Math.random() - .5) * 30, ty: e.y - 20 + (Math.random() - .5) * 30 });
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
  // double shockwave ripple for the spin
  ring(me.x, me.y - 20, 12, 8, 100, '#ffd27a', 5);
  ring(me.x, me.y - 20, 4, 5, 70, 'rgba(255,230,150,0.6)', 2);
  // spin slash also enrages the Ancient One if he is close
  if (monster.visible && !monster.aggro && Math.hypot(monster.x - me.x, monster.y - me.y) < 110) {
    monster.aggro = true; shake = 12; sfx(50, 1.0, 'sawtooth', 0.25); burst(monster.x, monster.y - 30, '#ff4040', 22);
    say('YOUR BLADE STRUCK THE ANCIENT ONE!', 2200);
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
  if ((e.code === 'KeyE' || e.key === 'e') && !e.repeat) grannyInteract();
  if ((e.code === 'KeyM' || e.key === 'm') && !e.repeat) coveMusicToggle();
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
// mouse tracking for hook aiming (canvas coords = screen coords, canvas fills the wrap)
cv.addEventListener('mousemove', e => {
  const r = cv.getBoundingClientRect();
  mouseSX = (e.clientX - r.left) * (cv.width / r.width);
  mouseSY = (e.clientY - r.top) * (cv.height / r.height);
});

// ---------- background music: SoundCloud widget (own track) ----------
const SC_API = 'https://w.soundcloud.com/player/?url=';
const COVE_TRACK = 'https://soundcloud.com/achtball_official/the-drowned-cove-soundtrack';
const P_OPTS = '&color=%23231d2b&auto_play=true&hide_related=true&show_comments=false&show_user=false&show_reposts=false&visual=false';
let scWidget = null, scOn = false, scVol = 30;
function ensureCoveMusic() {
  if (scWidget) return;
  const f = document.getElementById('coveMusic');
  const mk = () => {
    if (!window.SC || !window.SC.Widget) { say('⚠ SoundCloud API not loaded — check your connection', 3000); return; }
    scWidget = window.SC.Widget(f);
    scWidget.bind(window.SC.Widget.Events.READY, () => {
      try { scWidget.setVolume(scVol); } catch (e) { }
      if (scOn) { try { scWidget.play(); } catch (e) { } }
    });
    if (scOn) { try { scWidget.play(); } catch (e) { } }
  };
  if (!f) {
    const nf = document.createElement('iframe');
    nf.id = 'coveMusic'; nf.width = '300'; nf.height = '166';
    nf.scrolling = 'no'; nf.frameBorder = 'no'; nf.allow = 'autoplay';
    nf.style.cssText = 'position:fixed;bottom:52px;left:12px;z-index:19;display:none;border-radius:12px;overflow:hidden;box-shadow:0 6px 24px #000a';
    nf.src = SC_API + encodeURIComponent(COVE_TRACK) + P_OPTS;
    document.body.appendChild(nf);
  }
  // widget API script may load after us — wait for window.SC (max 10s)
  if (window.SC && window.SC.Widget) mk();
  else {
    let waited = 0;
    const t = setInterval(() => {
      if (window.SC && window.SC.Widget) { clearInterval(t); mk(); }
      else if ((waited += 250) > 10000) { clearInterval(t); say('⚠ SoundCloud API not available', 2500); }
    }, 250);
  }
}
function coveMusicToggle() {
  ensureCoveMusic();
  const f = document.getElementById('coveMusic');
  scOn = !scOn;
  if (f) f.style.display = scOn ? 'block' : 'none';
  if (scWidget) { try { scOn ? scWidget.play() : scWidget.pause(); scWidget.setVolume(scVol); } catch (e) { } }
  // sticky volume retries: the widget sometimes ignores setVolume right after play
  if (scOn) { let t = 0; const tick = () => { try { scWidget.setVolume(scVol); } catch (e) { } if (++t < 5) setTimeout(tick, 600); }; tick(); }
  say(scOn ? '🎵 THE DROWNED COVE — playing' : '🎵 music off', 1600);
}

// ---------- audio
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
// expanding shockwave ring FX (stored separately so they render as clean circles)
let rings = [];
function ring(x, y, r0, vr, maxR, color, width = 3) { rings.push({ x, y, r: r0, vr, maxR, c: color, w: width }); }
// a horizontal slash trail: bright crescent that fades quickly
function slashTrail(x, y, ang, reach, color) {
  for (let k = 0; k < 3; k++) {
    const a2 = ang + (k - 1) * 0.25;
    particles.push({ x: x + Math.cos(a2) * reach * 0.7, y: y - 20 + Math.sin(a2) * reach * 0.7, vx: Math.cos(a2) * 4, vy: Math.sin(a2) * 4, life: 9, c: color, big: true });
  }
}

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
    if (keys.ArrowLeft) dx -= 1; if (keys.ArrowRight || keys.KeyD) dx += 1;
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
    if (e.hp <= 0) { burst(e.x, e.y, '#caa', 12); grantXp(e.kind === 'wizzard' ? 30 : 20); game.quests.kills++; sfx(120, 0.2, 'sawtooth', 0.1); return false; }
    return true;
  });

  // cultists (Drovik Kings style): patrol until you come near, then swarm
  for (const c of cultists) {
    if (c.hp <= 0) continue;
    c.hitFlash = Math.max(0, c.hitFlash - 1);
    const d = Math.hypot(me.x - c.x, me.y - c.y);
    if (!c.hostile && d < 150) { c.hostile = true; say('A CULTIST spots you — “An UNWILLING one!”', 1800); sfx(80, 0.3, 'sawtooth', 0.12); }
    if (c.hostile) {
      if (d > 26) {
        const ang = Math.atan2(me.y - c.y, me.x - c.x);
        const nx = c.x + Math.cos(ang) * c.speed, ny = c.y + Math.sin(ang) * c.speed;
        if (!blockedAll(nx, c.y)) c.x = nx;
        if (!blockedAll(c.x, ny)) c.y = ny;
      }
      if (d < 30 && --c.cool <= 0) { c.cool = 60; me.hp -= 9; shake = 5; burst(me.x, me.y, '#c05a8a', 5); if (me.hp <= 0 && me.alive) { me.alive = false; say('THE COVEn GOT YOU...', 2500); setTimeout(() => { me.alive = true; me.hp = me.maxhp; const p = findOpen(); me.x = p.x; me.y = p.y; }, 2200); } }
    } else {
      // peaceful patrol around home spot
      if (--c.wt <= 0) { c.wt = 90 + Math.random() * 120; c.wx = c.x + (Math.random() - .5) * 160; c.wy = c.y + (Math.random() - .5) * 160; }
      const dx2 = c.wx - c.x, dy2 = c.wy - c.y, d2 = Math.hypot(dx2, dy2);
      if (d2 > 6) { const nx = c.x + dx2 / d2 * c.speed * 0.4, ny = c.y + dy2 / d2 * c.speed * 0.4; if (!blockedAll(nx, ny)) { c.x = nx; c.y = ny; } else c.wt = 0; }
    }
    c.ft++; if (c.ft % 10 === 0) c.frame = (c.frame + 1) % 4;
  }
  cultists = cultists.filter(c => { if (c.hp <= 0) { burst(c.x, c.y, '#c05a8a', 14); grantXp(28); game.quests.cultkills++; ring(c.x, c.y - 14, 6, 4, 40, '#c05a8a', 2); sfx(110, 0.22, 'sawtooth', 0.1); return false; } return true; });

  // grannies: gentle wander
  for (const g of grannies) {
    g.t += 1 / 60;
    g.x += Math.cos(g.t * 0.7) * g.speed * 0.2; g.y += Math.sin(g.t * 0.53) * g.speed * 0.2;
    if (blockedAll(g.x, g.y)) { g.x -= Math.cos(g.t * 0.7) * g.speed * 0.2; g.y -= Math.sin(g.t * 0.53) * g.speed * 0.2; }
  }

  // monster (host sims it in coop; solo always)
  // NEW BEHAVIOR: the big skeleton is a NEUTRAL special NPC — it only hunts you
  // once someone has attacked it (aggro). Before that it slowly patrols around.
  if (net.host || !net.on) {
    if (monster.visible) {
      if (monster.aggro) {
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
      } else {
        // peaceful patrol: slow wander, ignores everyone
        if (--monster.wanderT <= 0) { monster.wanderA = Math.random() * 6.28; monster.wanderT = 120 + Math.random() * 180; }
        const nx = monster.x + Math.cos(monster.wanderA) * 0.35, ny = monster.y + Math.sin(monster.wanderA) * 0.35;
        if (!blockedAll(nx, ny)) { monster.x = nx; monster.y = ny; } else monster.wanderT = 0;
        if (!monster.warned) {
          // first-time warning when you get close
          if (Math.hypot(me.x - monster.x, me.y - monster.y) < 130) { monster.warned = true; say('THE ANCIENT ONE watches you… leave him be.', 2600); sfx(55, 0.6, 'sine', 0.14); }
        }
      }
      monster.ft++; if (monster.ft % 8 === 0) monster.frame = (monster.frame + 1) % 4;
      // heart FX: floating hearts over the skeleton — red & angry when aggro,
      // soft pink & slow when it's a peaceful NPC
      if (game.t % 50 === 0) {
        particles.push({
          x: monster.x + (Math.random() * 30 - 15), y: monster.y - 95,
          vx: (Math.random() - .5) * 0.4, vy: -0.5 - Math.random() * 0.3,
          life: 55, heart: true, c: monster.aggro ? '#ff5050' : '#ff9ab8', sz: monster.aggro ? 9 : 7
        });
      }
      netSend({ t: 'monster', x: monster.x, y: monster.y, visible: true, frame: monster.frame, rage: monster.rage, aggro: monster.aggro });
    }
    game.danger = (monster.visible && monster.aggro) ? Math.max(0, Math.min(1, 1 - Math.hypot(me.x - monster.x, me.y - monster.y) / 420)) : 0;
  } else if (net.monsterState) {
    monster.x = net.monsterState.x; monster.y = net.monsterState.y;
    monster.visible = net.monsterState.visible; monster.frame = net.monsterState.frame;
    if (net.monsterState.aggro && !monster.aggro) say('THE ANCIENT ONE IS ENRAGED!', 2200);
    monster.aggro = !!net.monsterState.aggro;
    game.danger = (monster.visible && monster.aggro) ? Math.max(0, Math.min(1, 1 - Math.hypot(me.x - monster.x, me.y - monster.y) / 420)) : 0;
  }

  // my damage from monster (self-authoritative) — only when it is ANGRY at you
  const md = Math.hypot(me.x - monster.x, me.y - monster.y);
  if (monster.visible && monster.aggro && me.alive && md < 28) {
    me.hp -= 4; shake = 8;
    if (me.hp <= 0) { me.alive = false; say('THE ' + LEVELS[game.level].monster.toUpperCase() + ' GOT YOU', 3000); setTimeout(() => { me.alive = true; me.hp = me.maxhp; const p = findOpen(); me.x = p.x; me.y = p.y; }, 2200); }
  }

  // particles
  particles = particles.filter(p => {
    if (p.bolt) { p.y += p.vy; return p.y < p.ty; }
    p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy *= 0.9; return --p.life > 0;
  });
  // shockwave rings expand and fade
  rings = rings.filter(r => { r.r += r.vr; r.vr *= 0.96; return r.r < r.maxR; });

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
        ctx.strokeStyle = p.finisherStyle ? `rgba(255,200,90,${alpha})` : `rgba(220,240,255,${alpha})`;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.arc(px, py - 20, 44 - i * 3, slashDir - 0.9 + prog * 1.8 - back, slashDir - 0.6 + prog * 1.8 - back * 0.4);
        ctx.stroke();
      }
      // motion blur crescent (filled, alpha fades as swing completes)
      const bl = 0.25 * (1 - prog);
      ctx.fillStyle = p.finisherStyle ? `rgba(255,210,120,${bl})` : `rgba(200,225,255,${bl})`;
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
  // cultists (Drovik Kings style: robed figure, hood, glowing eyes — pure canvas)
  for (const c of cultists) {
    if (c.hp <= 0) continue;
    const px = c.x - camX, py = c.y - camY;
    const cbob = Math.abs(Math.sin(performance.now() / 160 + c.x * .1)) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(px, py + 4, 11, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a3340';
    ctx.beginPath(); ctx.moveTo(px, py - 32 - cbob); ctx.lineTo(px - 11, py + 2); ctx.lineTo(px + 11, py + 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a4254'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(px - 2, py - 26 - cbob); ctx.lineTo(px - 5, py - 2); ctx.stroke();
    ctx.fillStyle = '#241f28';
    ctx.beginPath(); ctx.arc(px, py - 27 - cbob, 5.5, 0, 7); ctx.fill();
    const glow = 0.5 + Math.sin(performance.now() / 400 + c.x) * .5;
    ctx.fillStyle = `rgba(255,120,80,${.5 + glow * .5})`;
    ctx.fillRect(px - 3.5, py - 28 - cbob, 2, 2);
    ctx.fillRect(px + 1.5, py - 28 - cbob, 2, 2);
    ctx.fillStyle = '#c05a8a'; ctx.fillRect(px - 3, py - 16 - cbob, 6, 2);
    if (c.hitFlash > 0) { ctx.fillStyle = `rgba(255,80,80,${c.hitFlash * 3})`; ctx.fillRect(px - 10, py - 32 - cbob, 20, 34); }
    if (c.hp < c.maxhp) {
      ctx.fillStyle = '#000'; ctx.fillRect(px - 10, py - 40 - cbob, 20, 4);
      ctx.fillStyle = '#c05a8a'; ctx.fillRect(px - 9, py - 39 - cbob, 18 * (c.hp / c.maxhp), 2);
    }
  }
  // grannies (the folk from the early BR days): tunic, bun, basket — pure canvas
  for (const g of grannies) {
    const px = g.x - camX, py = g.y - camY;
    const fbob = Math.abs(Math.sin(performance.now() / 130 + g.x)) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(px, py + 1, 9, 3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = g.c; ctx.fillRect(px - 8, py - 26 - fbob, 16, 22);
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(px - 8, py - 26 - fbob, 16, 5);
    ctx.fillStyle = '#5a4632'; ctx.fillRect(px - 8, py - 10 - fbob, 16, 3);
    ctx.fillStyle = g.hair; ctx.fillRect(px - 5, py - 34 - fbob, 10, 7);
    ctx.fillStyle = '#d8b090'; ctx.fillRect(px - 5, py - 31 - fbob, 10, 5);
    ctx.fillStyle = '#2b2620'; ctx.fillRect(px - 3, py - 29 - fbob, 2, 2); ctx.fillRect(px + 1, py - 29 - fbob, 2, 2);
    ctx.fillStyle = '#8a6a4a'; ctx.fillRect(px + 9, py - 14 - fbob, 6, 7);
    ctx.fillStyle = '#6e5640'; ctx.fillRect(px + 9, py - 14 - fbob, 6, 2);
    // quest marker: ! above head when quest available, ✓ when done
    if (!g.questDone) { ctx.fillStyle = '#ffd27a'; ctx.font = 'bold 14px Consolas'; ctx.fillText('!', px - 2, py - 42 - fbob); }
    else { ctx.fillStyle = '#8be26a'; ctx.font = 'bold 12px Consolas'; ctx.fillText('✓', px - 4, py - 42 - fbob); }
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
  // draw hook rope — thick rope, bright claw tip with a small glow
  if (hook) {
    const hx = hook.x - camX, hy = hook.y - camY, sx = me.x - camX, sy = me.y - 20 - camY;
    ctx.strokeStyle = 'rgba(185,160,106,0.9)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,217,160,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = '#ffe9a0';
    ctx.shadowColor = '#ffe9a0'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(hx, hy, 5, 0, 6.29); ctx.fill();
    ctx.shadowBlur = 0;
  }
  // particles
  for (const p of particles) {
    if (p.bolt) { ctx.strokeStyle = '#dff4ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x - camX + (Math.random() * 10 - 5), p.y - camY); ctx.lineTo(p.x - camX, p.y - camY + 8); ctx.stroke(); }
    else if (p.heart) {
      // true heart shape: two bezier curves, gentle wobble while it floats up
      const s = p.sz, wobble = Math.sin(p.life / 8) * 1.5;
      const x = p.x - camX + wobble, y = p.y - camY;
      ctx.globalAlpha = Math.min(1, p.life / 25);
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.9);
      ctx.bezierCurveTo(x - s * 1.4, y - s * 0.2, x - s * 0.6, y - s * 1.1, x, y - s * 0.3);
      ctx.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.2, x, y + s * 0.9);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    else { ctx.globalAlpha = Math.min(1, p.life / 20); ctx.fillStyle = p.c; const sz = p.big ? 5 : 3; ctx.fillRect(p.x - camX - sz / 2, p.y - camY - sz / 2, sz, sz); ctx.globalAlpha = 1; }
  }
  // shockwave rings
  for (const r of rings) {
    const alpha = Math.max(0, 1 - r.r / r.maxR);
    ctx.strokeStyle = r.c.startsWith('rgba') ? r.c.replace(/[\d.]+\)$/, alpha + ')') : r.c;
    ctx.globalAlpha = r.c.startsWith('rgba') ? 1 : alpha;
    ctx.lineWidth = r.w * (0.4 + alpha * 0.6);
    ctx.beginPath(); ctx.ellipse(r.x - camX, r.y - camY, r.r, r.r * 0.45, 0, 0, 6.29); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (game.danger > 0.3) { ctx.fillStyle = `rgba(120,0,0,${game.danger * 0.22})`; ctx.fillRect(0, 0, W, H); }

  // HUD: hp, stamina, XP bar, skills
  const xpPct = (me.xp / me.xpNext * 100).toFixed(1);
  HUD.innerHTML = `<b>${LEVELS[game.level].name}</b> · HP <b>${me.alive ? me.hp | 0 : '☠'}</b> · LVL <b>${me.level}</b>${me.skillPts ? ` · <b style="color:#8f8">${me.skillPts} SKILL PTS (K)</b>` : ''}
 <div style="width:280px;height:8px;background:#1a1f24;border:1px solid #345;border-radius:4px;margin-top:4px"><div style="width:${xpPct}%;height:100%;background:#66aaff;border-radius:4px"></div></div>
 <div style="width:280px;height:5px;background:#1a1f24;border:1px solid #345;border-radius:3px;margin-top:2px"><div style="width:${(100 - me.spinCd / me.spinMax * 100).toFixed(0)}%;height:100%;background:${me.spinCd > 0 ? '#8a6a2a' : '#ffd27a'};border-radius:3px"></div></div>
 <div style="font-size:11px;color:#89a;margin-top:2px">R SPIN SLASH ${me.spinCd > 0 ? '(charging ' + (me.spinCd / 60 | 0) + 's)' : 'READY!'}</div>
 <div style="font-size:11px;color:#89a;margin-top:2px">↑↓←→ move · SPACE jump · F sword · D special · S bolt · A hook · <b>E talk</b> · SHIFT sprint · <b>M music 🎵</b> · TAB skills${me.skillPts ? ' · K spends: ' + ['SWORD', 'HASTE', 'ARCANE', 'WHIRLWIND', 'RIPOSTE', 'SHOCKWAVE', 'STORM', 'VAMPIRIC', 'FOCUS'][me.skillMenu || 0] : ''}${me.comboT > 0 ? ` · <b style="color:#ffd27a">COMBO x${me.comboStep + 1}${me.comboStep === 2 ? ' FINISHER!' : ''}</b>` : ''}</div>`;
  if (shake > 4) { ctx.fillStyle = 'rgba(120,0,0,0.12)'; ctx.fillRect(0, 0, W, H); }
}
function loop() { update(); draw(); requestAnimationFrame(loop); }
// START: solo immediately — no menu click needed (menu page can still call startSolo/joinRoom)
if (!game) startSolo();
loop();
