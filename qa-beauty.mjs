// qa-beauty.mjs — enter game, take a look screenshot
export default async function run(page, ui) {
	await page.getByText('DESCEND SOLO').click();
	await page.waitForFunction(() => uiMode === 'play' && monster && stairs, null, { timeout: 15000 });
	await page.waitForTimeout(2500);
	await page.screenshot({ path: 'qa-beauty.png' });
	return 'ok';
}
