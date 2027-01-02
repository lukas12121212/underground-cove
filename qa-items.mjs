// qa-items.mjs — TAB, C, B panels + equip/swap flow
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3000);
  // 1) TAB (skill tree)
  await page.keyboard.press('Tab');
  await page.waitForTimeout(300);
  const tabOpen = await page.evaluate(() => document.getElementById('tree').style.display);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(200);
  const tabClosed = await page.evaluate(() => document.getElementById('tree').style.display);
  // 2) C (character) with an item pre-seeded into the bag
  await page.evaluate(() => {
    me.bag.push({ slot: 'weapon', icon: '⚔', stat: 'atk', bonus: 15, rar: 2, name: 'RARE SWORD' });
    me.bag.push({ slot: 'armor', icon: '🛡', stat: 'hp', bonus: 22, rar: 1, name: 'MAGIC ARMOR' });
  });
  await page.keyboard.press('KeyC');
  await page.waitForTimeout(300);
  const charOpen = await page.evaluate(() => ({ disp: document.getElementById('char').style.display, text: document.getElementById('char').innerText.slice(0, 80) }));
  // 3) B (bag) and click-equip the sword
  await page.keyboard.press('KeyB');
  await page.waitForTimeout(300);
  const bagOpen = await page.evaluate(() => document.getElementById('bag').style.display);
  await page.evaluate(() => equipItem(0));
  await page.waitForTimeout(300);
  const equipped = await page.evaluate(() => ({
    weapon: me.equip.weapon && me.equip.weapon.name,
    bonusAtk: me.bonusAtk,
    bagLen: me.bag.length
  }));
  // 4) ESC closes everything
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const esc = await page.evaluate(() => ({ c: document.getElementById('char').style.display, b: document.getElementById('bag').style.display }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-items.png' });
  return { tabOpen, tabClosed, charOpen, bagOpen, equipped, esc };
}
