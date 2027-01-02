// qa-mousedown.mjs — instrument the mousedown handler to see what's happening
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  const probe = await page.evaluate(() => {
    window.__log = [];
    cv.addEventListener('mousedown', e => window.__log.push('cv mousedown b' + e.button));
    window.addEventListener('mousedown', e => window.__log.push('win mousedown b' + e.button));
    document.addEventListener('contextmenu', () => window.__log.push('ctxmenu'), true);
    return 'ok';
  });
  await page.evaluate(() => { me.hookCd = 0; });
  await page.mouse.click(700, 300, { button: 'right' });
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => ({ log: window.__log, hook: !!hook, hoverAbility, uiMode }));
  return r;
}
