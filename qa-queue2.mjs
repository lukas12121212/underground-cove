// qa-queue2.mjs — menu flow: pick 2er party, join queue, verify UI, cancel
export default async function run(page, ui) {
  await page.evaluate(() => setParty(2));
  await page.getByText('PLAY CO-OP').click();
  await page.waitForTimeout(6000); // fallback chain reaches the local relay
  const q1 = await page.evaluate(() => ({ on: net.on, lobby: document.getElementById('lobby').innerText.replace(/\n+/g, ' | ').slice(0, 160) }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-queue.png' });
  // cancel
  await page.getByText('CANCEL').click();
  await page.waitForTimeout(600);
  const q2 = await page.evaluate(() => ({ wantCoop: net.wantCoop, menuBack: document.getElementById('menu').style.display }));
  return { q1, q2 };
}
