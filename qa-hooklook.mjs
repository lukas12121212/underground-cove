// qa-hooklook.mjs — fire the hook and screenshot the kunari mid-flight
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  await page.evaluate(() => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let r = 4; r <= 10; r++) {
        if (solidAt(me.x + dx * r * TS * 0.7, me.y + dy * r * TS * 0.7)) {
          aimAngle = Math.atan2(dy, dx);
          mouseSX = me.x - camX + Math.cos(aimAngle) * 200; mouseSY = me.y - 24 - camY + Math.sin(aimAngle) * 200;
          fireHook();
          return;
        }
      }
    }
  });
  await page.waitForTimeout(160); // mid-flight
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-hooklook.png' });
  // walk-down run frames on screen too
  await page.keyboard.down('KeyS');
  await page.waitForTimeout(350);
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-rundown.png' });
  await page.keyboard.up('KeyS');
  return 'ok';
}
