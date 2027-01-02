// qa-dashwall.mjs — dash into walls in several directions, verify never stuck
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3500);
  const results = [];
  // face and dash toward each direction; then check tile under player is walkable
  const dirs = [
    { key: 'KeyA', name: 'left' }, { key: 'KeyD', name: 'right' },
    { key: 'KeyW', name: 'up' }, { key: 'KeyS', name: 'down' }
  ];
  for (const d of dirs) {
    // walk toward a wall first (1s to hit it), then dash into it
    await page.keyboard.down(d.key);
    await page.waitForTimeout(1100);
    await page.keyboard.press('Digit2'); // dash while holding toward wall
    await page.waitForTimeout(600);
    await page.keyboard.up(d.key);
    const s = await page.evaluate(() => ({
      x: Math.round(me.x), y: Math.round(me.y),
      tile: tileAt(me.x, me.y),           // 1 = inside wall (BUG), 0/2 = fine
      walkable: walkable(me.x, me.y),
      alive: me.alive
    }));
    results.push({ dir: d.name, ...s });
  }
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-dashwall.png' });
  const stuck = results.filter(r => !r.walkable);
  return { results, stuckCount: stuck.length };
}
