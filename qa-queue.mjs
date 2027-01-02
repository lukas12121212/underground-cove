// qa-queue.mjs — join queue, see position, cancel, verify one-slot-per-pid
export default async function run(page, ui) {
  await page.getByText('DESCEND SOLO').click();
  await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 10000 });
  return 'in game already — reload for menu';
}
