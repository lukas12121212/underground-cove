// qa-hook.mjs — fire hook AT a wall from inside a room, verify pull engages
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3500);
  // find a wall direction: step outward until solidAt hits, from current pos probe 4 dirs
  const probe = await page.evaluate(() => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let r = 1; r <= 12; r++) {
        const x = me.x + dx * r * TS, y = me.y + dy * r * TS;
        if (solidAt(x, y)) return { dx, dy, dist: r * TS };
      }
    }
    return null;
  });
  if (!probe) return { error: 'no wall nearby' };
  // aim at that wall point on screen
  const sx = probe.dx * Math.min(probe.dist, 260), sy = probe.dy * Math.min(probe.dist, 260);
  await page.evaluate(([ax, ay]) => { mouseSX = me.x - camX + ax; mouseSY = me.y - 24 - camY + ay; }, [sx, sy]);
  await page.keyboard.press('Digit4');
  await page.waitForTimeout(400);
  const engaged = await page.evaluate(() => hook ? hook.state : 'none');
  const before = await page.evaluate(() => ({ x: me.x, y: me.y }));
  await page.waitForTimeout(900);
  const after = await page.evaluate(() => ({ x: me.x, y: me.y, hook: hook ? hook.state : 'done', free: bodyFree(me.x, me.y) }));
  const moved = Math.hypot(after.x - before.x, after.y - before.y) > 40;
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-hook.png' });
  return { probe, engaged, moved, after };
}
