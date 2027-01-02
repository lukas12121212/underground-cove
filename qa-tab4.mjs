// qa-tab4.mjs — use Playwright's real key pipeline; first click canvas to focus, no button blur issue
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3000);
  await page.mouse.click(200, 500); // canvas area, bottom-left (no ability bar there)
  await page.waitForTimeout(300);
  const focus = await page.evaluate(() => document.activeElement && document.activeElement.tagName);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(300);
  const tab = await page.evaluate(() => ({ tree: document.getElementById('tree').style.display, focused: document.activeElement && document.activeElement.tagName }));
  return { focus, tab };
}
