// qa-baglive2.mjs — B open + gear pickup => bag cell appears WITHOUT closing/reopening
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 15000 });
  // open the bag and put a gear drop right on the player
  await page.keyboard.press('b');
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => {
    loot.push({ kind: 'gear', x: me.x, y: me.y, rar: 2, slot: 'cloak', icon: 'icon-cloak.png', stat: 'mana', bonus: 7, dropT: performance.now(), name: 'EPIC CLOAK' });
    return me.bag.length;
  });
  await page.waitForTimeout(700); // pickupCheck runs each frame
  const after = await page.evaluate(() => me.bag.length);
  const shown = await page.evaluate(() => document.getElementById('bag').innerHTML.includes('EPIC CLOAK'));
  await page.screenshot({ path: 'qa-baglive2.png' });
  return { before, after, epicCloakVisibleInOpenBag: shown };
}
