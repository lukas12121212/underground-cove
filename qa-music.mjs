// qa-music.mjs — press M, verify no error and music state toggles
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3000);
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(1500);
  const on = await page.evaluate(() => ({
    err: document.getElementById('errbox') ? document.getElementById('errbox').textContent : null,
    msg: document.getElementById('msg').textContent,
    iframe: !!document.getElementById('coveMusic')
  }));
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(400);
  const off = await page.evaluate(() => ({ msg: document.getElementById('msg').textContent, err: document.getElementById('errbox') ? document.getElementById('errbox').textContent : null }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-music.png' });
  return { on, off };
}
