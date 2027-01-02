// qa-coop2.mjs — wait long enough for the candidate fallback chain, then check lobby
export default async function run(page, ui) {
  await page.fill('#roomCode', 'TEST1');
  await page.getByText('PLAY CO-OP').click();
  await page.waitForTimeout(11000); // candidates fall through 4s each
  const s = await page.evaluate(() => ({
    on: net.on, room: net.room, host: net.host, id: net.id, url: SERVER_WS,
    lobbyShown: document.getElementById('lobby') ? document.getElementById('lobby').innerHTML.slice(0, 120) : 'none'
  }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-coop-host.png' });
  return s;
}
