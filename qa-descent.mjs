// qa-descent.mjs — what happens after stepping on the stairs? watch level + monster
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  const descend = await page.evaluate(() => new Promise(res => {
    monster.hp = 1; me.hp = 9999; aimAngle = Math.atan2(monster.y - me.y, monster.x - me.x);
    mouseSX = me.x - camX + Math.cos(aimAngle) * 100; mouseSY = me.y - 24 - camY + Math.sin(aimAngle) * 100;
    me.x = monster.x - 40; me.y = monster.y;
    attack();
    setTimeout(() => {
      me.x = stairs.x; me.y = stairs.y;
      // sample what happens over the next 2s
      const samples = [];
      let n = 0;
      const iv = setInterval(() => {
        samples.push({ t: n * 250, lvl: game && game.level, hasMonster: !!monster, hasStairs: !!stairs, err: (document.getElementById('errbox') || {}).textContent || null });
        if (++n >= 8) { clearInterval(iv); res(samples); }
      }, 250);
    }, 400);
  }));
  return { descend };
}
