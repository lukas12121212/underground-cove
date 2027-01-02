// qa-both.mjs — C and B open at the same time, both panels visible
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  await page.evaluate(() => {
    me.bag.push({ slot: 'weapon', icon: '⚔', stat: 'atk', bonus: 15, rar: 2, name: 'RARE SWORD' });
    me.equip.helm = { slot: 'helm', icon: '👑', stat: 'hp', bonus: 12, rar: 1, name: 'MAGIC HELM' };
    applyEquip();
  });
  await page.keyboard.press('KeyC');
  await page.waitForTimeout(250);
  await page.keyboard.press('KeyB');
  await page.waitForTimeout(400);
  const both = await page.evaluate(() => ({
    char: document.getElementById('char').style.display,
    bag: document.getElementById('bag').style.display
  }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-both.png' });
  return both;
}
