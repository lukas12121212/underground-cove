// qa-musiccycle.mjs — autoplay (quiet) -> M off -> M on (SAME quiet volume)
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(4500); // autoplay + fade-in
  const v1 = await page.evaluate(() => new Promise(res => scWidget ? res('legacy') : (musNodes[0] ? res(Math.round(musNodes[0].gain.value * 1000) / 1000) : res('no-node'))));
  await page.keyboard.press('KeyM'); // off
  await page.waitForTimeout(1700);
  const off = await page.evaluate(() => ({ on: scOn }));
  await page.keyboard.press('KeyM'); // on again
  await page.waitForTimeout(3600); // full fade
  const v2 = await page.evaluate(() => ({ on: scOn, vol: musNodes[0] ? Math.round(musNodes[0].gain.value * 1000) / 1000 : null }));
  return { v1, off, v2 };
}
