// QA: load the game in a headless browser, check console errors, take a shot.
import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport:{width:1000, height:600} });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
await page.goto('http://127.0.0.1:8124/');
await page.waitForTimeout(1200);
await page.screenshot({ path:'qa-cove-1.png' });
// move + shoot
await page.mouse.move(700, 300);
await page.mouse.down(); await page.waitForTimeout(300); await page.mouse.up();
await page.keyboard.down('KeyW'); await page.waitForTimeout(800); await page.keyboard.up('KeyW');
await page.screenshot({ path:'qa-cove-2.png' });
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
