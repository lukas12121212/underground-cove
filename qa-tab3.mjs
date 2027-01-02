// qa-tab3.mjs — diagnose why keys seem dead: log uiMode + dispatch synthetic event
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3000);
  const base = await page.evaluate(() => ({ uiMode, hasMenu: getComputedStyle(document.getElementById('menu')).display }));
  // synthetic event straight through the handler
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Tab', key: 'Tab', bubbles: true })));
  await page.waitForTimeout(300);
  const viaSynthetic = await page.evaluate(() => document.getElementById('tree').style.display);
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Tab', key: 'Tab', bubbles: true })));
  // real key
  await page.keyboard.press('Tab');
  await page.waitForTimeout(300);
  const viaReal = await page.evaluate(() => document.getElementById('tree').style.display);
  await page.keyboard.press('KeyC');
  await page.waitForTimeout(300);
  const c = await page.evaluate(() => ({ d: document.getElementById('char').style.display, uiMode }));
  return { base, viaSynthetic, viaReal, c };
}
