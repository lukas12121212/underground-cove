// qa-bossdmg.mjs — stand point-blank facing the boss, verify damage lands
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3000);
  const setup = await page.evaluate(() => {
    me.x = monster.x - 50; me.y = monster.y; monster.awake = true; monster.aggro = true;
    mouseSX = W / 2 + 200; mouseSY = H / 2; // aim right toward the boss
    return { aim: aimAngle, dist: Math.round(Math.hypot(monster.x - me.x, monster.y - me.y)) };
  });
  await page.waitForTimeout(400);
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(200);
  const after1 = await page.evaluate(() => ({ hp: Math.round(monster.hp), comboStep: me.comboStep }));
  for (let i = 0; i < 5; i++) { await page.keyboard.press('Digit1'); await page.waitForTimeout(300); }
  const final = await page.evaluate(() => ({ hp: Math.round(monster.hp), max: monster.maxhp, dead: monster.hp <= 0 }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-bossdmg.png' });
  return { setup, after1, final };
}
