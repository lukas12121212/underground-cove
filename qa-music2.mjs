// qa-music2.mjs — autoplay on run start, quiet volume, no script error on M
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(4000); // musicStart should have kicked in
  const r = await page.evaluate(() => new Promise(res => {
    if (!scWidget) { res({ widget: false, err: document.getElementById('errbox')?.textContent || null }); return; }
    scWidget.getVolume(v => {
      document.getElementById('errbox')?.remove();
      res({ widget: true, volume: v, err: document.getElementById('errbox')?.textContent || null });
    });
  }));
  // press M — no script error box should appear
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(800);
  const errAfterM = await page.evaluate(() => document.getElementById('errbox')?.textContent || null);
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-music2.png' });
  return { ...r, errAfterM };
}
