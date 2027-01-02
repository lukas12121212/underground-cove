// qa-debug.mjs — dump exact positions to find the light-offset bug
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(4000);
  const s = await page.evaluate(() => ({
    me: { x: Math.round(me.x), y: Math.round(me.y) },
    cam: { x: Math.round(camX), y: Math.round(camY) },
    lightShouldBe: { x: Math.round(me.x - camX), y: Math.round(me.y - 24 - camY) },
    tileUnderMe: tileAt(me.x, me.y),
    room0: rooms[0],
    mouse: { x: mouseSX, y: mouseSY }
  }));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-debug.png' });
  return s;
}
