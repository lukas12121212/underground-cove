// qa-monster.mjs — check monster state after DESCEND, is the boss created?
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(4000);
  return await page.evaluate(() => ({
    uiMode, game: game && { level: game.level, t: game.t },
    monsterNull: monster === null,
    monster: monster && { kind: monster.kind, hp: monster.hp, awake: monster.awake, x: Math.round(monster.x) },
    rooms: rooms.length, stairs: stairs && { x: Math.round(stairs.x) },
    stairsUp: stairsUp && { x: Math.round(stairsUp.x) },
    enemies: enemies.length,
    err: document.getElementById('errbox') && document.getElementById('errbox').textContent
  }));
}
