// qa-kill.mjs — verify the boss actually dies and what 'stairs' does after
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  const r = await page.evaluate(() => new Promise(res => {
    const out = {};
    out.before = { hp: Math.round(monster.hp), awake: monster.awake, dist: Math.round(Math.hypot(monster.x - me.x, monster.y - me.y)) };
    // teleport next to boss, aim at him, strike
    me.x = monster.x - 45; me.y = monster.y;
    aimAngle = 0; mouseSX = me.x - camX + 300; mouseSY = me.y - camY;
    attack();
    out.afterAttack = { hp: Math.round(monster.hp), killed: monster.hp <= 0 || monster.x < -999 };
    // now force kill via the game's own function and step on stairs
    if (monster.hp > 0) killBoss();
    out.afterKill = { hp: Math.round(monster.hp), stairs: !!stairs };
    setTimeout(() => {
      me.x = stairs.x; me.y = stairs.y;
      setTimeout(() => {
        out.afterStep = { lvl: game.level, hasUp: !!stairsUp, msg: document.getElementById('msg').textContent };
        res(out);
      }, 900);
    }, 200);
  }));
  return r;
}
