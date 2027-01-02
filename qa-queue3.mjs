// qa-queue3.mjs — inline queue card inside menu, health line, cancel returns clean
export default async function run(page, ui) {
  await page.evaluate(() => setParty(2));
  await page.getByText('PLAY CO-OP').click();
  await page.waitForTimeout(6500); // fallback reaches local relay
  await page.waitForTimeout(500); // health fetch
  const q = await page.evaluate(() => ({
    menuStillVisible: document.getElementById('menu').style.display !== 'none',
    queueCard: document.getElementById('queueInfo').innerText.replace(/\n+/g, ' | ').slice(0, 200)
  }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-queue3.png' });
  await page.getByText('Cancel').click();
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => ({
    cardGone: document.getElementById('queueInfo').style.display === 'none',
    menuStillThere: document.getElementById('menu').style.display !== 'none'
  }));
  return { q, after };
}
