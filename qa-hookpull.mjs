// qa-hookpull.mjs — does the hook actually MOVE the player when latched?
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3500);
  const r = await page.evaluate(() => new Promise(res => {
    // aim at nearest wall in +x
    let ax = 0, ay = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let rr = 2; rr <= 10; rr++) { if (solidAt(me.x + dx * rr * TS * 0.6, me.y + dy * rr * TS * 0.6)) { ax = dx; ay = dy; break; } }
      if (ax || ay) break;
    }
    aimAngle = Math.atan2(ay, ax);
    mouseSX = me.x - camX + Math.cos(aimAngle) * 200; mouseSY = me.y - 24 - camY + Math.sin(aimAngle) * 200;
    const x0 = me.x, y0 = me.y;
    fireHook();
    const states = [];
    let n = 0;
    const iv = setInterval(() => {
      states.push({ t: n * 100, st: hook && hook.state, hx: hook && Math.round(hook.x - me.x), mx: Math.round(me.x - x0), my: Math.round(me.y - y0), free: bodyFree(me.x, me.y) });
      if (++n > 16) { clearInterval(iv); res({ ax, ay, states }); }
    }, 100);
  }));
  return r;
}
