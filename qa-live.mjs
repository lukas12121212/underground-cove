// qa-live.mjs — reproduce on the LIVE GitHub Pages site
export default async function run(page, ui) {
  const errs = [];
  page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(4000);
  // walk around, attack things, take damage — see if the loop dies
  for (let i = 0; i < 6; i++) {
    await page.keyboard.down('KeyD'); await page.waitForTimeout(250); await page.keyboard.up('KeyD');
    await page.keyboard.down('KeyS'); await page.waitForTimeout(200); await page.keyboard.up('KeyS');
    await page.mouse.move(700, 300); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up();
  }
  const mid = await page.evaluate(() => ({ t: game.t, alive: me.alive, hp: Math.round(me.hp), enemiesNear: enemies.length }));
  // go find the boss: teleport near, wait for wake, watch position twice
  const boss = await page.evaluate(() => { me.x = monster.x - 150; me.y = monster.y; return Math.round(monster.hp); });
  await page.waitForTimeout(1800);
  const wokeAt = await page.evaluate(() => ({ awake: monster.awake, x: Math.round(monster.x), y: Math.round(monster.y) }));
  await page.evaluate(() => { me.x -= 130; });
  await page.waitForTimeout(1600);
  const chase = await page.evaluate(() => ({ x: Math.round(monster.x), y: Math.round(monster.y) }));
  // hook test against the nearest wall
  const hook = await page.evaluate(() => {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) for (let r = 2; r <= 10; r++) {
      const x = me.x + dx * r * TS * 0.6, y = me.y + dy * r * TS * 0.6;
      if (solidAt(x, y)) { aimAngle = Math.atan2(dy, dx); fireHook(); return { fired: !!hook, dx, dy, r }; }
    }
    return { fired: false };
  });
  await page.waitForTimeout(1000);
  const hookEnd = await page.evaluate(() => ({ state: hook && hook.state, moved: 'checked-later' }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-live.png' });
  return { mid, bossHp: boss, wokeAt, chase, hook, hookEnd, errs };
}
