// qa-online.mjs — open the page, the badge must show online knights (anonymously)
export default async function run(page, ui) {
  // page 1 opens (counts as online via passive connect)
  await page.waitForTimeout(5000); // connect + first poll
  const badge1 = await page.evaluate(() => document.getElementById('onlineBadge').innerText);
  // page 2 opens in same context — second browser tab counts too
  const page2 = await page.context().newPage();
  await page2.goto('http://127.0.0.1:8124/chase.html');
  await page2.waitForTimeout(5000);
  const badge2 = await page.evaluate(() => document.getElementById('onlineBadge').innerText);
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-online.png' });
  await page2.close();
  return { badge1, badge2 };
}
