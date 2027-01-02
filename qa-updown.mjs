// qa-updown.mjs — descend to floor 2, then climb back up to floor 1
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  // descend
  await page.evaluate(() => new Promise(res => {
    killBoss();
    setTimeout(() => { me.x = stairs.x; me.y = stairs.y; setTimeout(res, 900); }, 300);
  }));
  await page.waitForFunction(() => game && game.level === 1 && stairsUp, null, { timeout: 8000 });
  const lvl2 = await page.evaluate(() => ({ level: game.level, upStairs: !!stairsUp, boss: monster && monster.name }));
  // climb back up
  await page.evaluate(() => new Promise(res => {
    me.x = stairsUp.x; me.y = stairsUp.y;
    setTimeout(res, 900);
  }));
  await page.waitForFunction(() => game && game.level === 0, null, { timeout: 8000 });
  const lvl1 = await page.evaluate(() => ({ level: game.level, upOnFloor1: !!stairsUp, boss: monster && monster.name }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-updown.png' });
  return { lvl2, lvl1 };
}
