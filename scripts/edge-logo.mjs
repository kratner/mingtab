// Renders the Edge Add-ons store logo (300×300, required by Partner Center)
// from the shipped icon concept: docs/store/edge-logo-300.png.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const svg = readFileSync(path.join(root, 'branding', 'icons', 'd-ming.svg'));
const src = 'data:image/svg+xml;base64,' + svg.toString('base64');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 300, height: 300 }, deviceScaleFactor: 1 });
await page.setContent(`<style>html,body{margin:0;background:transparent}</style><img src="${src}" width="300" height="300">`);
await page.locator('img').evaluate((img) => img.decode());
const out = path.join(root, 'docs', 'store', 'edge-logo-300.png');
await page.screenshot({ path: out, omitBackground: true });
await browser.close();
console.log(`→ ${path.relative(root, out)}`);
