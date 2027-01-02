// qa-direct.mjs — call the ability functions directly, bypassing keys
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3500);
  const direct = await page.evaluate(() => {
    const out = {};
    try { fireHook(); out.hookCreated = !!hook; out.hookState = hook && hook.state; } catch (e) { out.hookErr = e.message; }
    try { attack(); out.attackOk = true; } catch (e) { out.attackErr = e.message; }
    try { dash(); out.dashOk = true; out.dashT = me.dashT; } catch (e) { out.dashErr = e.message; }
    out.uiMode = uiMode;
    out.hookCd = me.hookCd;
    return out;
  });
  await page.waitForTimeout(600);
  const after = await page.evaluate(() => ({ hook: hook && hook.state, hookTravel: hook && Math.round(hook.travel) }));
  // now keyboard: does Digit4 reach the handler?
  await page.keyboard.press('Digit4');
  await page.waitForTimeout(300);
  const viaKey = await page.evaluate(() => ({ hook: hook && hook.state, hookCd: me.hookCd }));
  return { direct, after, viaKey };
}
