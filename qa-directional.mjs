// qa-directional.mjs — walk each direction, screenshot each facing
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  const shots = [];
  const seq = [
    { key: 'KeyS', label: 'down', note: 'front view expected' },
    { key: 'KeyW', label: 'up', note: 'back view expected' },
    { key: 'KeyA', label: 'left', note: 'side flipped' },
    { key: 'KeyD', label: 'right', note: 'side normal' }
  ];
  for (const s of seq) {
    await page.keyboard.down(s.key);
    await page.waitForTimeout(450);
    await page.screenshot({ path: `C:/Users/DCI-Student/games/underground-cove/qa-dir-${s.label}.png` });
    await page.keyboard.up(s.key);
    await page.waitForTimeout(150);
  }
  return 'done';
}
