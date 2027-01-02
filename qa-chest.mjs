// qa-chest.mjs — chests spawn per level, E cracks them, loot bursts, traps exist
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 15000 });
  const r = await page.evaluate(() => {
    const out = {};
    out.chestCount = chests.length;
    const c = chests[0];
    out.chestLocked = c.locked && !c.broken;
    // force-crack deterministically: stand next, try until broken (max 8 tries)
    me.x = c.x - 30; me.y = c.y;
    me.hp = me.maxhp;
    let lootBefore = loot.length;
    for (let t = 0; t < 8 && !c.broken; t++) chestInteract();
    out.brokeOpen = c.broken;
    out.lootSpawned = loot.length - lootBefore;
    out.hpTookTrapDamage = me.hp < me.maxhp;
    // duplicate-key check: chest tiles should not block movement (chests are not solid)
    return out;
  });
  await page.screenshot({ path: 'qa-chest.png' });
  return r;
}
