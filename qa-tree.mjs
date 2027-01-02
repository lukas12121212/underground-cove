// qa-tree.mjs — open TAB, verify 3 branches, spend a point via the + button
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  await page.evaluate(() => { me.skillPts = 3; });
  await page.keyboard.press('Tab');
  await page.waitForTimeout(400);
  const open = await page.evaluate(() => ({
    disp: document.getElementById('tree').style.display,
    text: document.getElementById('tree').innerText.replace(/\n+/g, ' | ').slice(0, 200),
    plusButtons: document.querySelectorAll('#tree button').length,
    branches: ['WAR', 'SPEED', 'ARCANE'].map(b => document.getElementById('tree').innerText.includes(b))
  }));
  // spend a point on MIGHT via its + button
  await page.evaluate(() => spendSkill('might'));
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({
    mightRank: me.sk.might, pts: me.skillPts,
    treeOpenStill: document.getElementById('tree').style.display === 'block',
    pipsFilled: document.getElementById('tree').innerText.includes('◆◇') || document.getElementById('tree').innerText.includes('◆◇')
  }));
  // locked node shows requirement
  const locked = await page.evaluate(() => document.getElementById('tree').innerText.includes('requires MIGHT II'));
  await page.screenshot({ path: 'C:/Users/DCI-Student/games/underground-cove/qa-tree.png' });
  await page.keyboard.press('Tab');
  return { open, after, locked };
}
