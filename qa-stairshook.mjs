// qa-stairshook.mjs — verify stairs work after boss death + hook fires visibly
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3000);
  // 1) stairs: teleport onto them while boss ALIVE -> blocked; kill boss -> descent works
  const blocked = await page.evaluate(() => {
    me.x = stairs.x; me.y = stairs.y;
    return { bossHp: Math.round(monster.hp), msg: document.getElementById('msg').textContent };
  });
  await page.waitForTimeout(400);
  const blockedMsg = await page.evaluate(() => document.getElementById('msg').textContent);
  // 2) hook: fire it at any wall, verify the hook object exists & pulls
  const hookTest = await page.evaluate(() => {
    me.x = stairs.x + 200; me.y = stairs.y;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
      let found = null;
      for (let r = 2; r <= 10; r++) { const x = me.x + dx * r * TS * 0.6, y = me.y + dy * r * TS * 0.6; if (solidAt(x, y)) { found = { dx, dy }; break; } }
      if (found) { aimAngle = Math.atan2(found.dy, found.dx); mouseSX = me.x - camX + Math.cos(aimAngle) * 200; mouseSY = me.y - 24 - camY + Math.sin(aimAngle) * 200; break; }
    }
    fireHook();
    return { created: !!hook, state: hook && hook.state, aim: Math.round(aimAngle * 57.3) };
  });
  await page.waitForTimeout(350);
  const hookMid = await page.evaluate(() => hook ? { state: hook.state, travel: Math.round(hook.travel) } : 'gone');
  await page.waitForTimeout(1200);
  const hookEnd = await page.evaluate(() => ({ hook: hook && hook.state, moved: Math.round(Math.hypot(me.x - (stairs.x + 200), me.y - stairs.y)), free: bodyFree(me.x, me.y) }));
  // 3) kill boss with god mode, verify descent to level 2
  const descend = await page.evaluate(() => new Promise(res => {
    monster.hp = 1; me.hp = 9999;
    const lx = monster.x, ly = monster.y;
    me.x = lx - 40; me.y = ly;
    attack();
    setTimeout(() => {
      me.x = stairs.x; me.y = stairs.y;
      setTimeout(() => res({ level: game.level, bossHp: Math.round(monster.hp), bossName: monster.name }), 500);
    }, 300);
  }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-stairs.png' });
  return { blockedMsg, hookTest, hookMid, hookEnd, descend };
}
