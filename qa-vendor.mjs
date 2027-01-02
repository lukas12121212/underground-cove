// qa-vendor.mjs — smith spawns per level, E opens panel, heal/repair/sell work
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 15000 });
  const r = await page.evaluate(() => {
    const out = {};
    out.vendorExists = !!vendor && !!vendor.name;
    // walk the player to the smith and open the panel
    me.x = vendor.x - 40; me.y = vendor.y;
    me.gold = 500; me.hp = 30; me.maxhp = 100;
    for (const it of ITEMS) me.bag.push({ slot: it.slot, icon: it.icon, stat: it.stat, bonus: 6, rar: 1, name: it.text, dura: 30, duraMax: 40 });
    me.equip.weapon = { slot: 'weapon', icon: 'icon-sword.png', stat: 'atk', bonus: 9, rar: 1, name: 'WORN BLADE', dura: 10, duraMax: 40 };
    out.repairCostBefore = vendorRepairCost(); // weapon 30 missing + bag 10 each = 30 + 150 = 180
    vendorInteract();
    out.panelOpen = document.getElementById('vendor').style.display === 'block';
    const goldBefore = me.gold, bagBefore = me.bag.length;
    vendorSell(0);
    out.sellWorked = me.gold > goldBefore && me.bag.length === bagBefore - 1;
    vendorRepair();
    out.repaired = me.equip.weapon.dura === me.equip.weapon.duraMax;
    out.goldAfter = me.gold;
    vendorHeal();
    out.healed = me.hp === me.maxhp;
    vendorBuyPotion();
    out.potionBought = me.potions >= 1;
    return out;
  });
  await page.screenshot({ path: 'qa-vendor.png' });
  return r;
}
