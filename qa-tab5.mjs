// qa-tab5.mjs — is onKeyDown even reached? instrument from inside
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3000);
  const probe = await page.evaluate(() => {
    window.__hits = [];
    document.addEventListener('keydown', e => window.__hits.push((e.code || e.key) + '@' + (e.eventPhase === 1 ? 'capture' : 'bubble')), true);
    return 'instrumented';
  });
  await page.keyboard.press('Tab');
  await page.waitForTimeout(300);
  const hits = await page.evaluate(() => ({ hits: window.__hits, tree: document.getElementById('tree').style.display, uiMode }));
  await page.keyboard.press('KeyC');
  await page.waitForTimeout(300);
  const hits2 = await page.evaluate(() => ({ hits: window.__hits, char: document.getElementById('char').style.display }));
  return { probe, hits, hits2 };
}
