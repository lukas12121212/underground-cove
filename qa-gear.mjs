// qa-gear.mjs — new 15-slot paperdoll: kill, collect gear, open C + B, no crash
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 15000 });
  // give the player a full test bag covering every new slot
  await page.evaluate(() => {
    for (const it of ITEMS) {
      me.bag.push({ slot: it.slot, icon: it.icon, stat: it.stat, bonus: 5, rar: 2, name: 'EPIC ' + it.text });
    }
    renderPanels();
  });
  await page.keyboard.press('c'); await page.waitForTimeout(400);
  await page.screenshot({ path: 'qa-gear-char.png' });
  await page.keyboard.press('b'); await page.waitForTimeout(400);
  await page.screenshot({ path: 'qa-gear-bag.png' });
  // equip everything via clicks on the first slots
  const errs = await page.evaluate(() => {
    const out = [];
    try { for (let i = 0; i < ITEMS.length; i++) equipItem(0); } catch (e) { out.push(String(e)); }
    try { applyEquip(); } catch (e) { out.push(String(e)); }
    return out;
  });
  await page.keyboard.press('c'); await page.waitForTimeout(300);
  await page.keyboard.press('c'); await page.waitForTimeout(300);
  await page.screenshot({ path: 'qa-gear-equipped.png' });
  return { errs, bag: await page.evaluate(() => me.bag.length), equipCount: await page.evaluate(() => Object.values(me.equip).filter(Boolean).length) };
}
