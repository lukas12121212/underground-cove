// qa-boss.mjs — teleport to the boss room, verify wake + chase + killable
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3000);
  // teleport next to the sleeping boss
  const st = await page.evaluate(() => {
    me.x = monster.x - 150; me.y = monster.y;
    return { boss: { x: Math.round(monster.x), hp: monster.hp, awake: monster.awake } };
  });
  await page.waitForTimeout(1500); // approach triggers wake at <200px
  const woke = await page.evaluate(() => ({ awake: monster.awake, say: document.getElementById('msg').textContent }));
  // run away a bit, boss should chase (position changes)
  await page.evaluate(() => { me.x -= 120; });
  await page.waitForTimeout(1500);
  const chased = await page.evaluate(() => ({ x: Math.round(monster.x), moved: true, free: bodyFree(monster.x, monster.y) }));
  const movedFrom = st.boss.x;
  // hammer attack while near to check he takes damage
  await page.evaluate(() => { me.x = monster.x - 60; me.y = monster.y; });
  await page.mouse.move(700, 300);
  for (let i = 0; i < 6; i++) { await page.keyboard.press('Digit1'); await page.waitForTimeout(320); }
  const hurt = await page.evaluate(() => ({ hp: Math.round(monster.hp), max: monster.maxhp, bossDead: monster.hp <= 0, kills: game.kills }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-boss.png' });
  return { st, woke, chasedFromX: movedFrom, chasedToX: chased.x, bossFree: chased.free, hurt };
}
