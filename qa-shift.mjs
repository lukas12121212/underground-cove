// qa-shift-dash.mjs — SHIFT triggers dash, 2 no longer does
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  const x0 = await page.evaluate(() => me.x);
  await page.keyboard.down('KeyD');
  await page.keyboard.press('ShiftLeft'); // dash while moving
  await page.waitForTimeout(350);
  await page.keyboard.up('KeyD');
  const r1 = await page.evaluate(() => ({ dashT: me.dashT, dashCd: me.dashCd, moved: me.x - window.__x0 || 0 }));
  const moved = await page.evaluate(x0 => Math.round(me.x - x0), x0);
  // key 2 should do nothing now
  await page.evaluate(() => { me.dashCd = 0; });
  const cdBefore = await page.evaluate(() => me.dashCd);
  await page.keyboard.press('Digit2');
  await page.waitForTimeout(150);
  const r2 = await page.evaluate(cdBefore => ({ cdUnchanged: me.dashCd === cdBefore }), cdBefore);
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-shift.png' });
  return { dashFiredOnShift: r1.dashCd > 0, movedPx: moved, key2Dead: r2.cdUnchanged };
}
