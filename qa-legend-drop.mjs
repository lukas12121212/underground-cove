// qa-legend-drop.mjs — legendary crit/heal + bag drop button
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 15000 });
  const r = await page.evaluate(() => {
    const out = {};
    // 1) legendary powers: equip 2 legendaries, check crit bonus + heal
    me.equip.weapon = { slot: 'weapon', icon: 'icon-sword.png', stat: 'atk', bonus: 9, rar: 3, name: 'LEGENDARY BLADE' };
    me.equip.cloak = { slot: 'cloak', icon: 'icon-cloak.png', stat: 'mana', bonus: 6, rar: 3, name: 'LEGENDARY CLOAK' };
    applyEquip();
    me.hp = 50;
    out.critBonus = legendaryCritBonus();   // expect 0.16
    out.heal = legendaryHealOnCrit();       // expect 6
    // 2) drop: fill bag, drop one, check loot on ground
    for (const it of ITEMS) me.bag.push({ slot: it.slot, icon: it.icon, stat: it.stat, bonus: 4, rar: 1, name: it.text });
    const bagBefore = me.bag.length;
    dropBagItem(0);
    out.bagBefore = bagBefore; out.bagAfter = me.bag.length;
    out.gearOnGround = loot.filter(l => l.kind === 'gear').length;
    return out;
  });
  await page.screenshot({ path: 'qa-legend-drop.png' });
  return r;
}
