// qa-hooktrace.mjs — sample hook state every frame during a wall pull
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForTimeout(3500);
  const probe = await page.evaluate(() => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let r = 1; r <= 14; r++) {
        const x = me.x + dx * r * TS, y = me.y + dy * r * TS;
        if (solidAt(x, y)) return { dx, dy, dist: r * TS, wx: x, wy: y };
      }
    }
    return null;
  });
  await page.evaluate(([ax, ay]) => { mouseSX = me.x - camX + ax; mouseSY = me.y - 24 - camY + ay; }, [probe.dx * 150, probe.dy * 150]);
  await page.evaluate(() => { window.__trace = []; const orig = fireHook; });
  await page.keyboard.press('Digit4');
  const trace = await page.evaluate(() => new Promise(res => {
    const t = [];
    let n = 0;
    const iv = setInterval(() => {
      t.push({ n, st: hook ? hook.state : 'null', hx: hook && Math.round(hook.x), hy: hook && Math.round(hook.y), mx: Math.round(me.x), my: Math.round(me.y), aim: Math.round(aimAngle * 57.3) });
      if (++n > 25 || (!hook && n > 3)) { clearInterval(iv); res(t); }
    }, 50);
  }));
  return { probe, trace };
}
