// qa-perf2.mjs — measure frames IN GAMEPLAY with synth music on
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 15000 });
  await page.waitForTimeout(1500); // music fade-in done
  await page.evaluate(() => {
    const e0 = enemies[0]; if (e0) { me.x = e0.x - 60; me.y = e0.y; me.hp = 999; me.maxhp = 999; }
    window.__frames = [];
    let last = performance.now();
    let counting = true;
    const tick = () => { if (!counting) return; const now = performance.now(); window.__frames.push(now - last); last = now; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    window.__stopCounting = () => counting = false;
  });
  for (let i = 0; i < 12; i++) { await page.keyboard.press('Digit1'); await page.waitForTimeout(180); }
  const r = await page.evaluate(() => {
    window.__stopCounting();
    const f = window.__frames.slice(10);
    f.sort((a, b) => a - b);
    const avg = f.reduce((a, b) => a + b, 0) / f.length;
    return { frames: f.length, avgMs: Math.round(avg * 10) / 10, p95: Math.round(f[Math.floor(f.length * 0.95)] * 10) / 10, fps: Math.round(1000 / avg), musicOn: scOn };
  });
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-perf2.png' });
  return r;
}
