// qa-coop-sizes.mjs — verify lobby shows size and same-knight peers
export default async function run(page, ui) {
  // set party to 2, join room
  await page.evaluate(() => setParty(2));
  await page.fill('#roomCode', 'STRM1');
  await page.getByText('PLAY CO-OP').click();
  await page.waitForTimeout(7000); // fallback chain: 2 renders + 8090 fail, then 8091 connects
  const lobby = await page.evaluate(() => ({
    room: net.room, size: net.size, on: net.on,
    lobbyText: document.getElementById('lobby').innerText.replace(/\n+/g, ' | ').slice(0, 140)
  }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-lobby.png' });
  return lobby;
}
