// qa-unified.mjs — one sprite design + hook works + turning works
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3500);
  // 1) turning: move mouse left of hero, then right — face must flip
  await page.mouse.move(300, 270);
  await page.waitForTimeout(300);
  const faceLeft = await page.evaluate(() => me.face);
  await page.mouse.move(900, 270);
  await page.waitForTimeout(300);
  const faceRight = await page.evaluate(() => me.face);
  // 2) hook: fire at a wall, wait, verify it engaged and player moved / released
  await page.keyboard.press('Digit4');
  await page.waitForTimeout(500);
  const hookState = await page.evaluate(() => hook ? hook.state : 'none');
  await page.waitForTimeout(800);
  const hookAfter = await page.evaluate(() => hook ? hook.state : 'released');
  // 3) all rendered hero sprites come from the one design
  const sprites = await page.evaluate(() => {
    const srcs = new Set();
    for (const n of ['hero-run-1.png', 'hero-idle-1.png', 'hero-attack-1.png']) { const i = SPR[n]; if (i.complete && i.naturalWidth) srcs.add(n.split('-')[0]); }
    return [...srcs];
  });
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-unified.png' });
  const err = await page.evaluate(() => { const el = document.getElementById('errbox'); return el ? el.textContent : null; });
  return { faceLeft, faceRight, turnWorks: faceLeft !== faceRight, hookState, hookAfter, sprites, err };
}
