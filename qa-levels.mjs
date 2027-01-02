// qa-levels2.mjs — robust: re-grab live references each step, guard nulls
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  // descend
  const d1 = await page.evaluate(() => new Promise(res => {
    if (!monster || !stairs) return res({ err: 'not ready' });
    monster.hp = 1; me.hp = 9999; me.x = monster.x - 40; me.y = monster.y;
    attack();
    setTimeout(() => { me.x = stairs.x; me.y = stairs.y; setTimeout(() => res({ ok: true }), 800); }, 300);
  }));
  await page.waitForFunction(() => game && game.level === 1 && stairs !== null, null, { timeout: 8000 });
  const lvl2 = await page.evaluate(() => ({ level: game.level, up: !!stairsUp, boss: monster && monster.name }));
  // climb back up
  const d2 = await page.evaluate(() => new Promise(res => {
    if (!stairsUp) return res({ err: 'no stairsUp' });
    me.x = stairsUp.x; me.y = stairsUp.y;
    setTimeout(() => res({ ok: true }), 800);
  }));
  await page.waitForFunction(() => game && game.level === 0, null, { timeout: 8000 });
  const lvl1 = await page.evaluate(() => ({ level: game.level }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-levels.png' });
  return { d1, lvl2, d2, lvl1 };
}
