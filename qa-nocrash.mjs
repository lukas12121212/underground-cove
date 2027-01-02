// qa-attack-nocrash.mjs — spam attacks and nova in a pack; no RARITY crash allowed
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await page.evaluate(() => {
    const e0 = enemies[0];
    if (e0) { me.x = e0.x - 50; me.y = e0.y; me.hp = 999; me.maxhp = 999; me.mana = 300; me.maxmana = 300; me.novaCd = 0; me.atkCd = 0; }
  });
  // alternate attack and nova 10 times
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(220);
    await page.keyboard.press('Digit3');
    await page.waitForTimeout(280);
  }
  const s = await page.evaluate(() => ({ kills: game.kills, loot: loot.length, bag: me.bag.length, alive: me.alive }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-nocrash.png' });
  return { s, errs };
}
