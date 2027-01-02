// qa-stuckstress.mjs — chaos test: dash + hook + move everywhere, body must stay free
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3500);
  const bad = [];
  for (let i = 0; i < 30; i++) {
    const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
    const k = keys[Math.floor(Math.random() * 4)];
    await page.keyboard.down(k);
    await page.waitForTimeout(120 + Math.random() * 250);
    // random ability while moving
    const r = Math.random();
    if (r < 0.45) await page.keyboard.press('Digit2');          // dash
    else if (r < 0.65) { await page.keyboard.press('Digit4'); await page.waitForTimeout(300); await page.keyboard.press('Digit4'); } // hook + cancel
    await page.waitForTimeout(300 + Math.random() * 300);
    await page.keyboard.up(k);
    const s = await page.evaluate(() => ({ x: Math.round(me.x), y: Math.round(me.y), free: bodyFree(me.x, me.y), canMove: (() => { // can we still walk after all that?
      return bodyFree(me.x + 1, me.y) || bodyFree(me.x - 1, me.y) || bodyFree(me.x, me.y + 1) || bodyFree(me.x, me.y - 1);
    })() }));
    if (!s.free || !s.canMove) bad.push({ i, ...s });
  }
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-stuck.png' });
  return { checks: 30, stuck: bad.length, bad };
}
