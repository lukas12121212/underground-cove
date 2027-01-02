// qa-tab2.mjs — click canvas first (like a player), then test TAB/C/B
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3000);
  await page.mouse.click(480, 260); // give the game focus like a real player
  await page.waitForTimeout(200);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(300);
  const tab = await page.evaluate(() => document.getElementById('tree').style.display);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(200);
  const tab2 = await page.evaluate(() => document.getElementById('tree').style.display);
  await page.keyboard.press('KeyC');
  await page.waitForTimeout(300);
  const c = await page.evaluate(() => document.getElementById('char').style.display);
  await page.keyboard.press('KeyC');
  await page.waitForTimeout(200);
  const c2 = await page.evaluate(() => document.getElementById('char').style.display);
  await page.keyboard.press('KeyB');
  await page.waitForTimeout(300);
  const b = await page.evaluate(() => document.getElementById('bag').style.display);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const esc = await page.evaluate(() => document.getElementById('bag').style.display);
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-tab2.png' });
  return { tab, tab2, c, c2, b, esc };
}
