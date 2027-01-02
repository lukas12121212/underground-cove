// qa-ambience.mjs — verify torches/decals/motes render and RMB fires the hook
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  const amb = await page.evaluate(() => ({ torches: torches.length, decals: decals.length, motes: motes.length }));
  // RMB hook: aim at a wall, right-click
  const hook = await page.evaluate(() => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let r = 2; r <= 10; r++) {
        if (solidAt(me.x + dx * r * TS * 0.6, me.y + dy * r * TS * 0.6)) {
          aimAngle = Math.atan2(dy, dx);
          mouseSX = me.x - camX + Math.cos(aimAngle) * 150; mouseSY = me.y - 24 - camY + Math.sin(aimAngle) * 150;
          fireHook();
          return { fired: !!hook };
        }
      }
    }
    return { fired: false };
  });
  // now verify a REAL right-click triggers it too
  await page.evaluate(() => { hook = null; });
  await page.mouse.click(700, 300, { button: 'right' });
  await page.waitForTimeout(200);
  const rmb = await page.evaluate(() => ({ hookAfterRMB: !!hook, state: hook && hook.state }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-ambience.png' });
  return { amb, hook, rmb };
}
