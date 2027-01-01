// The Underground Cove — story-mode 2.5D horror, top-down with sprite animations.
// Uses Rusthaven Royale sprites (same hero + cult enemies), houses, jump, punch.
'use strict';
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const W = cv.width, H = cv.height;
const TS = 48;

const PAL = {
  wallA:'#16232b', wallB:'#0c141a', floorA:'#0e1a20', floorB:'#122028',
  lamp:'#ffd27a', blood:'#5a1420', gun:'#c9a227'
};

// ---------- asset loading ----------
const SPR = {};
function img(name){ const i = new Image(); i.src = 'assets/' + name; SPR[name] = i; return i; }
const sheets = {
  idleSide:  ['hero-idle-1.png','hero-idle-2.png','hero-idle-3.png','hero-idle-4.png'],
  runSide:   ['hero-run-1.png','hero-run-2.png','hero-run-3.png','hero-run-4.png','hero-run-5.png','hero-run-6.png'],
  jump:      ['hero-jump-1.png','hero-jump-2.png','hero-jump-3.png','hero-jump-4.png'],
  punch:     ['hero-attack-1.png','hero-attack-2.png','hero-attack-3.png','hero-attack-4.png','hero-attack-5.png'],
  hurt:      ['hero-hurt.png'],
  // enemy types (horror theme)
  skeleton:     ['skeleton-1.png','skeleton-2.png','skeleton-3.png','skeleton-4.png','skeleton-5.png','skeleton-6.png','skeleton-7.png','skeleton-8.png'],
  skeletonClothed: ['skeleton-clothed-1.png','skeleton-clothed-2.png','skeleton-clothed-3.png','skeleton-clothed-4.png','skeleton-clothed-5.png','skeleton-clothed-6.png','skeleton-clothed-7.png','skeleton-clothed-8.png'],
  ghost:     ['ghost-1.png','ghost-2.png','ghost-3.png','ghost-4.png'],
  hellGato:  ['hell-gato-1.png','hell-gato-2.png','hell-gato-3.png','hell-gato-4.png'],
  demon:     ['big_demon_idle_anim_f0.png','big_demon_idle_anim_f1.png','big_demon_idle_anim_f2.png','big_demon_idle_anim_f3.png'],
  zombie:    ['big_zombie_run_anim_f0.png','big_zombie_run_anim_f1.png','big_zombie_run_anim_f2.png','big_zombie_run_anim_f3.png'],
  death:     ['enemy-death-1.png','enemy-death-2.png','enemy-death-3.png','enemy-death-4.png','enemy-death-5.png']
};
for (const k in sheets) sheets[k].forEach(img);

// ---------- cave map ----------
const MW = 60, MH = 44;
let map = [];
function genMap(seed){
  let s = seed;
  const rnd = () => (s = (s*1103515245+12345) & 0x7fffffff) / 0x7fffffff;
  map = Array.from({length:MH},(_,y)=>Array.from({length:MW},(_,x)=>{
    if (x===0||y===0||x===MW-1||y===MH-1) return 1;
    return rnd() < 0.42 ? 1 : 0;
  }));
  for (let it=0; it<4; it++){
    const nm = map.map(r=>r.slice());
    for (let y=1;y<MH-1;y++) for (let x=1;x<MW-1;x++){
      let n=0; for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++) n+=map[y+dy][x+dx];
      nm[y][x] = n>=5 ? 1 : 0;
    }
    map = nm;
  }
  const lbl = Array.from({length:MH},()=>Array(MW).fill(0));
  let best=null, bestN=0, id=0;
  for (let y=1;y<MH-1;y++) for (let x=1;x<MW-1;x++){
    if (map[y][x]===0 && !lbl[y][x]){
      id++; let q=[[x,y]], n=0; lbl[y][x]=id;
      while(q.length){ const [cx,cy]=q.pop(); n++;
        for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
          const nx=cx+dx, ny=cy+dy;
          if(map[ny]?.[nx]===0 && !lbl[ny][nx]){ lbl[ny][nx]=id; q.push([nx,ny]); }
        }}
      if (n>bestN){ bestN=n; best=id; }
    }
  }
  for (let y=1;y<MH-1;y++) for (let x=1;x<MW-1;x++)
    if (map[y][x]===0 && lbl[y][x]!==best) map[y][x]=1;
  carveHouses();
}
function solid(x,y){ return map[Math.floor(y/TS)]?.[Math.floor(x/TS)] !== 0; }

// carve houses/props into open space
let houses = [];
function carveHouses(){
  houses = [];
  const tries = 14;
  for (let i=0;i<tries;i++){
    const w = 3+Math.floor(Math.random()*2), h = 2+Math.floor(Math.random()*2);
    const hx = 2+Math.floor(Math.random()*(MW-w-4)), hy = 2+Math.floor(Math.random()*(MH-h-4));
    // only place on open ground
    let ok = true;
    for (let y=hy-1;y<hy+h+1;y++) for (let x=hx-1;x<hx+w+1;x++)
      if (map[y]?.[x]!==0) ok=false;
    if (!ok) continue;
    for (let y=hy;y<hy+h;y++) for (let x=hx;x<hx+w;x++) map[y][x]=2; // house floor
    for (let x=hx;x<hx+w;x++){ map[hy][x]=3; map[hy+h-1][x]=3; }   // wall top/bot
    for (let y=hy;y<hy+h;y++){ map[y][hx]=3; map[y][hx+w-1]=3; }   // wall l/r
    map[hy+h-1][hx+Math.floor(w/2)] = 4;                            // door (bottom)
    houses.push({x:hx, y:hy, w, h});
  }
}

// ---------- entities ----------
const player = { x:0, y:0, a:0, hp:100, maxhp:100, speed:2.4, ammo:90, mags:4, reload:0, score:0,
                 z:0, vz:0, facing:'side', frame:0, ft:0, punchT:0, moving:false };
let enemies = [], bullets = [], particles = [], pickups = [];
const keys = {};
let camX=0, camY=0, shake=0, mission=0, msgT=0;

const MSG = document.getElementById('msg'), HUD = document.getElementById('hud');
function say(t){ MSG.textContent = t; MSG.style.opacity = 1; msgT = 180; }

const MISSIONS = [
  { name:'M1 — DROP IN',  kills:0,  need:8,  text:'Clear the first cavern — 8 hostiles' },
  { name:'M2 — THE HOLLOW', kills:0, need:12, text:'Hostiles incoming — 12 kills' },
  { name:'M3 — EXTRACTION', kills:0, need:15, text:'Hold the cove — 15 kills, then reach the beacon' }
];
let beacon = null;

function startMission(i){
  mission = i;
  genMap(1000 + i*77);
  do { player.x = (2+Math.random()*(MW-4))*TS; player.y = (2+Math.random()*(MH-4))*TS; }
  while (solid(player.x, player.y));
  enemies = []; bullets = []; pickups = [];
  const m = MISSIONS[i];
  for (let k=0;k<m.need + 4;k++) spawnEnemy();
  for (let k=0;k<8;k++){
    let x,y; do { x=(1+Math.random()*(MW-2))*TS; y=(1+Math.random()*(MH-2))*TS; } while (solid(x,y));
    pickups.push({x,y,type: Math.random()<0.5?'ammo':'med'});
  }
  say(m.name + ' — ' + m.text);
}
function spawnEnemy(){
  let x,y; do { x=(1+Math.random()*(MW-2))*TS; y=(1+Math.random()*(MH-2))*TS; }
  while (solid(x,y) || Math.hypot(x-player.x,y-player.y) < 300);
  // weighted horror enemy mix: skeleton common, ghost/hell-gato mid, demon/zombie rare+tanky
  const r = Math.random();
  let kind, hp, speed;
  if (r < 0.34){ kind='skeleton'; hp=35; speed=1.2; }
  else if (r < 0.55){ kind='skeletonClothed'; hp=40; speed=1.0; }
  else if (r < 0.75){ kind='ghost'; hp=25; speed=1.6; }        // fast, fragile
  else if (r < 0.90){ kind='hellGato'; hp=45; speed=1.4; }
  else if (r < 0.96){ kind='zombie'; hp=90; speed=0.7; }        // tank, slow
  else { kind='demon'; hp=140; speed=0.55; }                    // mini-boss
  enemies.push({x,y,a:0,hp,maxhp:hp,speed: speed*(1+mission*0.15),cool:0, kind, frame:0, ft:0});
}

// ---------- audio ----------
let AC = null;
function sfx(freq, dur, type='square', vol=0.12){
  try {
    AC = AC || new (window.AudioContext||window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = freq * (0.9+Math.random()*0.2);
    g.gain.setValueAtTime(vol, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime+dur);
    o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime+dur);
  } catch(e){}
}

// ---------- input ----------
addEventListener('keydown', e=>{ keys[e.code]=true; if(e.code==='KeyR') reload(); if(e.code==='Space'&&!e.repeat) jump(); });
addEventListener('keyup', e=> keys[e.code]=false);
cv.addEventListener('mousemove', e=>{
  const r = cv.getBoundingClientRect();
  const mx = (e.clientX-r.left)*(W/r.width), my = (e.clientY-r.top)*(H/r.height);
  player.aimA = Math.atan2(my+camY - (player.y - player.z), mx+camX - player.x);
  player.a = player.aimA;
});
cv.addEventListener('mousedown', ()=> shoot());
function jump(){
  if (player.z===0){ player.vz = 5.2; sfx(500,0.12,'triangle',0.08); }
}
function reload(){
  if (player.reload>0 || player.mags<=0) return;
  player.reload = 90; sfx(200,0.15,'sawtooth',0.08);
}
function shoot(){
  if (player.reload>0) return;
  if (player.ammo<=0){ say('OUT OF AMMO — press R'); return; }
  player.ammo--;
  const a = player.a;
  bullets.push({x:player.x+Math.cos(a)*14, y:player.y+Math.sin(a)*14,
                vx:Math.cos(a)*11, vy:Math.sin(a)*11, life:50, mine:true});
  shake = Math.min(shake+2, 8); sfx(900,0.06,'square',0.1);
}
function punch(){
  if (player.punchT>0) return;
  player.punchT = 16; sfx(350,0.08,'square',0.08);
  for (const e of enemies){
    const d = Math.hypot(e.x-player.x, e.y-player.y);
    if (d < 34){
      const ang = Math.atan2(e.y-player.y, e.x-player.x);
      e.hp -= 25; e.x += Math.cos(ang)*14; e.y += Math.sin(ang)*14;
      burst(e.x, e.y, PAL.blood, 6);
      if (e.hp<=0){ e.dead=true; player.score+=15; MISSIONS[mission].kills++; burst(e.x,e.y,'#7a4055',14); }
    }
  }
}
addEventListener('keydown', e=>{ if (e.code==='KeyF' && !e.repeat) punch(); });

// ---------- update ----------
function update(){
  let dx=0, dy=0;
  if (keys.KeyW||keys.ArrowUp) dy-=1; if (keys.KeyS||keys.ArrowDown) dy+=1;
  if (keys.KeyA||keys.ArrowLeft) dx-=1; if (keys.KeyD||keys.ArrowRight) dx+=1;
  player.moving = !!(dx||dy);
  if (player.moving){
    const l = Math.hypot(dx,dy);
    const nx = player.x + dx/l*player.speed, ny = player.y + dy/l*player.speed;
    if (!solid(nx, player.y)) player.x = nx;
    if (!solid(player.x, ny)) player.y = ny;
    player.facing = Math.abs(dx)>=Math.abs(dy) ? 'side' : (dy<0?'back':'front');
  }
  // jump physics
  if (player.vz!==0 || player.z>0){ player.z += player.vz; player.vz -= 0.5; if (player.z<=0){ player.z=0; player.vz=0; } }
  if (player.reload>0){ player.reload--; if(player.reload===0){ player.mags--; player.ammo=30; } }
  if (player.punchT>0) player.punchT--;

  bullets = bullets.filter(b=>{
    b.x+=b.vx; b.y+=b.vy; b.life--;
    if (solid(b.x,b.y)){ burst(b.x,b.y,PAL.lamp,4); return false; }
    for (const e of enemies){
      if (!e.dead && Math.hypot(b.x-e.x,b.y-e.y)<14){
        e.hp -= 20; burst(b.x,b.y,PAL.blood,6); shake=Math.min(shake+2,8);
        if (e.hp<=0){ e.dead=true; player.score+=10; MISSIONS[mission].kills++;
          burst(e.x,e.y,'#7a4055',14); sfx(120,0.2,'sawtooth',0.1); }
        return false;
      }
    }
    return b.life>0;
  });
  enemies = enemies.filter(e=>!e.dead);

  for (const e of enemies){
    const d = Math.hypot(player.x-e.x, player.y-e.y);
    e.a = Math.atan2(player.y-e.y, player.x-e.x);
    if (d < 340 && d > 70){
      const nx = e.x+Math.cos(e.a)*e.speed, ny = e.y+Math.sin(e.a)*e.speed;
      if (!solid(nx,e.y)) e.x = nx;
      if (!solid(e.x,ny)) e.y = ny;
      e.ft = (e.ft||0)+1; if (e.ft%10===0) e.frame=((e.frame||0)+1)%4;
    }
    if (e.kind==='ghost' && d < 26){ // ghost melee: grabs you
      if (--e.cool<=0){ e.cool=90; player.hp-=10; shake=Math.min(shake+5,12); burst(player.x,player.y,PAL.blood,8); sfx(160,0.15,'sawtooth',0.12); }
    }
    else if (d < 300 && --e.cool<=0){
      e.cool = (e.kind==='demon'? 30 : 60) + Math.random()*60;
      bullets.push({x:e.x,y:e.y,vx:Math.cos(e.a)*7,vy:Math.sin(e.a)*7,life:60});
      sfx(300,0.07,'square',0.05);
    }
  }
  bullets = bullets.filter(b=>{
    if (!b.mine && Math.hypot(b.x-player.x,b.y-player.y)<12){
      player.hp -= 8; shake = Math.min(shake+4,12); burst(b.x,b.y,PAL.blood,5);
      return false;
    }
    return true;
  });
  if (player.hp < player.maxhp && player.hp > 0) player.hp += 0.03;

  pickups = pickups.filter(p=>{
    if (Math.hypot(p.x-player.x,p.y-player.y)<22){
      if (p.type==='ammo'){ player.mags++; say('+1 MAG'); } else { player.hp=Math.min(player.maxhp,player.hp+40); say('+40 HP'); }
      sfx(700,0.1,'triangle',0.1); return false;
    } return true;
  });

  const m = MISSIONS[mission];
  if (m.kills >= m.need){
    if (mission < MISSIONS.length-1){ startMission(mission+1); }
    else if (!beacon){
      let x,y; do { x=(1+Math.random()*(MW-2))*TS; y=(1+Math.random()*(MH-2))*TS; } while (solid(x,y));
      beacon = {x,y}; say('EXTRACTION BEACON ONLINE — reach the golden light!'); sfx(1200,0.5,'triangle',0.15);
    }
  }
  if (beacon && Math.hypot(beacon.x-player.x,beacon.y-player.y)<32){
    say('MISSION COMPLETE — Score: '+player.score); sfx(1500,0.6,'triangle',0.15);
    beacon = null; player.score += 100; startMission(0);
  }
  if (player.hp<=0){
    say('YOU DIED — respawning…'); sfx(80,0.6,'sawtooth',0.2);
    player.hp = player.maxhp; player.ammo=30; player.mags=4;
    startMission(mission);
  }

  camX += (player.x - W/2 - camX)*0.1;
  camY += (player.y - H/2 - camY)*0.1;
  shake *= 0.88;
  if (msgT>0 && --msgT===0) MSG.style.opacity = 0;
}
function burst(x,y,c,n){
  for(let i=0;i<n;i++){ const a=Math.random()*6.28, s=Math.random()*3;
    particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:20+Math.random()*20,c}); }
}
function updateParticles(){
  particles = particles.filter(p=>{ p.x+=p.vx; p.y+=p.vy; p.vx*=0.9; p.vy*=0.9; return --p.life>0; });
}

// ---------- render ----------
function drawSprite(frames, x, y, h, flip){
  const im = SPR[frames[0]];
  if (!im.complete || !im.naturalWidth) return;
  const sc = h / im.naturalHeight, w = im.naturalWidth * sc;
  ctx.save();
  if (flip){ ctx.scale(-1,1); }
  ctx.drawImage(im, x - w/2, y - h, w, h);
  ctx.restore();
}
function pickFrames(){
  const p = player;
  if (p.punchT>0) return sheets.punch;
  if (p.z>0) return sheets.jump; // real jump animation now
  if (p.moving){
    if (p.facing==='side') return sheets.runSide;
    if (p.facing==='front') return sheets.runFront;
    return sheets.runBack;
  }
  return sheets.idleSide;
}
function draw(){
  ctx.fillStyle = PAL.wallB; ctx.fillRect(0,0,W,H);
  const x0=Math.floor(camX/TS), y0=Math.floor(camY/TS);
  for (let y=y0;y<=y0+H/TS+1;y++) for (let x=x0;x<=x0+W/TS+1;x++){
    const t = map[y]?.[x]; if (t===undefined) continue;
    const px = x*TS-camX, py = y*TS-camY;
    if (t===1){ ctx.fillStyle = PAL.wallA; ctx.fillRect(px,py,TS,TS); ctx.fillStyle='#1e323c'; ctx.fillRect(px,py,TS,3); }
    else if (t===2){ ctx.fillStyle = '#241a12'; ctx.fillRect(px,py,TS,TS); }
    else if (t===3){ ctx.fillStyle = '#3a2a1c'; ctx.fillRect(px,py,TS,TS); ctx.fillStyle='#241a12'; ctx.fillRect(px,py,TS,6); }
    else if (t===4){ ctx.fillStyle = '#241a12'; ctx.fillRect(px,py,TS,TS); }
    else { ctx.fillStyle = ((x+y)&1)?PAL.floorA:PAL.floorB; ctx.fillRect(px,py,TS,TS); }
  }
  // door glow on houses
  for (const h of houses){
    const dx = (h.x + Math.floor(h.w/2))*TS - camX, dy = (h.y+h.h)*TS - camY;
    ctx.fillStyle='rgba(255,210,122,0.25)'; ctx.fillRect(dx-6, dy-2, 12, 10);
  }
  // beacon
  if (beacon){
    const b = beacon, g = ctx.createRadialGradient(b.x-camX,b.y-camY,2,b.x-camX,b.y-camY,40);
    g.addColorStop(0,'#ffe9a0'); g.addColorStop(1,'rgba(255,210,122,0)');
    ctx.fillStyle=g; ctx.fillRect(b.x-camX-40,b.y-camY-40,80,80);
  }
  // pickups
  for (const p of pickups){
    const px=p.x-camX, py=p.y-camY;
    ctx.fillStyle = p.type==='ammo'?PAL.gun:'#6fd66f'; ctx.fillRect(px-5,py-5,10,10);
  }
  // particles
  for (const p of particles){ ctx.globalAlpha=Math.min(1,p.life/20);
    ctx.fillStyle=p.c; ctx.fillRect(p.x-camX-1.5,p.y-camY-1.5,3,3); }
  ctx.globalAlpha=1;
  // enemies (horror mix, animated)
  for (const e of enemies){
    const px=e.x-camX, py=e.y-camY;
    const frames = sheets[e.kind] || sheets.skeleton;
    const im = SPR[frames[(e.frame||0) % frames.length]];
    if (im && im.complete && im.naturalWidth){
      const big = (e.kind==='demon'||e.kind==='zombie');
      const h = big ? 78 : 52, sc = h/im.naturalHeight, w = im.naturalWidth*sc;
      if (e.kind==='ghost') ctx.globalAlpha = 0.75;
      ctx.drawImage(im, px-w/2, py-h, w, h);
      ctx.globalAlpha = 1;
      // hp bar for tanks
      if (big || e.hp < e.maxhp){
        ctx.fillStyle='#200a0a'; ctx.fillRect(px-14, py-h-6, 28, 4);
        ctx.fillStyle='#d33'; ctx.fillRect(px-14, py-h-6, 28*Math.max(0,e.hp/e.maxhp), 4);
      }
    }
  }
  // player
  const px=player.x-camX, py=player.y-camY - player.z;
  const lg = ctx.createRadialGradient(px,py,4,px,py,140);
  lg.addColorStop(0,'rgba(255,210,122,0.22)'); lg.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=lg; ctx.fillRect(px-140,py-140,280,280);
  const frames = pickFrames();
  const idx = player.moving||player.punchT>0 ? Math.floor(player.ft/6)%frames.length : Math.floor(player.ft/20)%frames.length;
  const im = SPR[frames[idx]];
  if (im && im.complete && im.naturalWidth){
    const sc = 56/im.naturalHeight, w = im.naturalWidth*sc;
    ctx.save();
    if (player.facing==='side' && Math.cos(player.a)<0){ ctx.translate(px,0); ctx.scale(-1,1); ctx.translate(-px,0); }
    ctx.drawImage(im, px-w/2, py-56, w, 56);
    ctx.restore();
  }
  player.ft = (player.ft||0)+1;
  // bullets
  for (const b of bullets){ ctx.fillStyle = b.mine?PAL.lamp:'#ff6b6b';
    ctx.fillRect(b.x-camX-2,b.y-camY-1.5,4,3); }

  HUD.innerHTML = `<b>${MISSIONS[mission].name}</b> · ${MISSIONS[mission].text}<br>` +
    `HP <b>${Math.max(0,player.hp|0)}</b> · AMMO <b>${player.ammo}${player.reload>0?' (R)':''}</b> · MAGS <b>${player.mags}</b> · KILLS <b>${MISSIONS[mission].kills}/${MISSIONS[mission].need}</b> · SCORE <b>${player.score}</b> · PUNCH <b>F</b> · JUMP <b>SPACE</b>`;
  if (shake>4){ ctx.fillStyle='rgba(180,20,30,0.15)'; ctx.fillRect(0,0,W,H); }
}

function loop(){ update(); updateParticles(); draw(); requestAnimationFrame(loop); }
startMission(0);
loop();
