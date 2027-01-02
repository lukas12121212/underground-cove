// qa-rmb2.mjs — RMB hook test with cooldown cleared first
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  await page.evaluate(() => { me.hookCd = 0; });
  await page.mouse.click(700, 300, { button: 'right' });
  await page.waitForTimeout(250);
  const r1 = await page.evaluate(() => ({ hook: !!hook, state: hook && hook.state }));
  // let it resolve, then fire again via RMB
  await page.waitForTimeout(1300);
  await page.evaluate(() => { me.hookCd = 0; });
  await page.mouse.click(400, 300, { button: 'right' });
  await page.waitForTimeout(250);
  const r2 = await page.evaluate(() => ({ hook: !!hook, state: hook && hook.state }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-ambience.png' });
  return { r1, r2 };
}
