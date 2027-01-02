// qa-darkhollow3.mjs — fight test: walk into a pack, attack, verify balance
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3000);
  // walk toward enemies with WASD while spamming attack
  for (let i = 0; i < 8; i++) {
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(300);
    await page.keyboard.up('KeyD');
    await page.mouse.move(640, 270);
    await page.mouse.down({ button: 'left' });
    await page.waitForTimeout(200);
    await page.mouse.up({ button: 'left' });
  }
  const s = await page.evaluate(() => ({
    hp: Math.round(me.hp), alive: me.alive, kills: game.kills,
    enemies: enemies.filter(e => e.alive).length,
    xp: me.xp, level: me.level, gold: me.gold, loot: loot.length
  }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-in-game.png' });
  return s;
}
