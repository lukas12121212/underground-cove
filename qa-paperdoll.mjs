// qa-paperdoll.mjs — seed every slot, verify the 9-slot paperdoll renders + unequip works
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  await page.evaluate(() => {
    // seed one item per slot
    const items = [
      ['helm', '👑', 'hp', 12], ['amulet', '📿', 'mana', 9], ['shoulders', '🦾', 'hp', 14],
      ['gloves', '🧤', 'atk', 8], ['weapon', '⚔', 'atk', 15], ['belt', '🪢', 'hp', 10],
      ['armor', '🛡', 'hp', 22], ['boots', '🥾', 'hp', 11], ['ring', '💍', 'mana', 7]
    ];
    items.forEach(([slot, icon, stat, bonus], i) => me.equip[slot] = { slot, icon, stat, bonus, rar: i % 4, name: 'TEST ' + slot.toUpperCase() });
    applyEquip();
  });
  await page.keyboard.press('KeyC');
  await page.waitForTimeout(400);
  const sheet = await page.evaluate(() => ({
    html: document.getElementById('char').innerText.replace(/\n+/g, ' | ').slice(0, 400),
    slots: Object.keys(me.equip).length,
    filled: Object.values(me.equip).filter(Boolean).length
  }));
  // unequip the helm: click its box
  await page.evaluate(() => unequipItem('helm'));
  await page.waitForTimeout(200);
  const after = await page.evaluate(() => ({ helmEmpty: !me.equip.helm, bagHas: me.bag.some(b => b.slot === 'helm'), bagLen: me.bag.length }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-paperdoll.png' });
  return { sheet, after };
}
