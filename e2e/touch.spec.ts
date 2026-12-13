import path from 'node:path';
import type { CDPSession, Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

// Touch on a phone (kratner/planning#68): a finger swiping over cards scrolls the board and never picks a card up,
// however long it rested first; pressing and holding the ⠿ grip picks it up on purpose. Real touch input through the DevTools protocol, so the browser's own
// touch-action and scrolling apply, as on a phone.

// Collections A(a1 a2 a3), B(b1 b2), C(c1) in one space.
const fixture = path.resolve(import.meta.dirname, 'data/toby-dnd.json');

async function setUp(page: Page, extensionId: string, height = 800) {
  page.on('dialog', (d) => d.accept());
  // Phone-narrow; the scroll test makes it short too, so the board has somewhere to scroll.
  await page.setViewportSize({ width: 390, height });
  await page.goto(`chrome-extension://${extensionId}/src/sidepanel/index.html`);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Toby export (.json)').setInputFiles(fixture);
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.locator('.card')).toHaveCount(6);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cdp.send('Emulation.setEmitTouchEventsForMouse', { enabled: false });
  return cdp;
}

const cardTitles = (page: Page, collection: string) =>
  page.getByRole('region', { name: collection, exact: true }).locator('.card-title').allTextContents();

/** Every scroll offset on the page added up: whichever element scrolls the board, this changes when it does. */
const scrolled = (page: Page) =>
  page.evaluate(() => {
    let sum = window.scrollY;
    for (const el of document.querySelectorAll('*')) sum += el.scrollTop;
    return sum;
  });

const centre = async (l: Locator) => {
  const b = (await l.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

const touch = (cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) =>
  cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });

/** Finger down at `from`, rest `holdMs`, glide to `to` in steps, lift. Returns whether a card was picked up. */
async function fingerDrag(page: Page, cdp: CDPSession, from: { x: number; y: number }, to: { x: number; y: number }, holdMs: number) {
  await touch(cdp, 'touchStart', from);
  if (holdMs) await page.waitForTimeout(holdMs);
  const steps = 15;
  for (let i = 1; i <= steps; i++) {
    await touch(cdp, 'touchMove', { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps });
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(100);
  const pickedUp = (await page.locator('.drag-overlay').count()) > 0;
  await touch(cdp, 'touchEnd');
  return pickedUp;
}

test('a finger swiping up from a card scrolls the board and moves nothing', async ({ page, extensionId }) => {
  const cdp = await setUp(page, extensionId, 500);
  const start = await centre(page.locator('.card', { hasText: 'a1' }));
  const before = await scrolled(page);
  // The browser's own touch scroll, starting on a card.
  await cdp.send('Input.synthesizeScrollGesture', {
    x: start.x,
    y: start.y,
    yDistance: -150,
    gestureSourceType: 'touch',
    speed: 800,
  });
  await expect.poll(() => scrolled(page)).toBeGreaterThan(before);
  await expect(page.locator('.drag-overlay')).toHaveCount(0);
  expect(await cardTitles(page, 'A')).toEqual(['a1', 'a2', 'a3']);
  expect(await cardTitles(page, 'B')).toEqual(['b1', 'b2']);
});

test('a quick finger swipe across cards never drags one', async ({ page, extensionId }) => {
  const cdp = await setUp(page, extensionId);
  const a = page.getByRole('region', { name: 'A', exact: true });
  const pickedUp = await fingerDrag(page, cdp, await centre(a.locator('.card', { hasText: 'a1' })), await centre(a.locator('.card', { hasText: 'a3' })), 0);
  expect(pickedUp).toBe(false);
  expect(await cardTitles(page, 'A')).toEqual(['a1', 'a2', 'a3']);
});

const grip = (page: Page, card: string) => page.locator('.card', { hasText: card }).locator('.row-grip');

test('a finger that rests on a card body, then moves, scrolls and never drags', async ({ page, extensionId }) => {
  const cdp = await setUp(page, extensionId);
  const a = page.getByRole('region', { name: 'A', exact: true });
  // Longer than the hold: only the grip picks a card up.
  const pickedUp = await fingerDrag(page, cdp, await centre(a.locator('.card-title', { hasText: 'a1' })), await centre(a.locator('.card', { hasText: 'a3' })), 800);
  expect(pickedUp).toBe(false);
  expect(await cardTitles(page, 'A')).toEqual(['a1', 'a2', 'a3']);
});

test('a short press on the grip, then moving, does not drag', async ({ page, extensionId }) => {
  const cdp = await setUp(page, extensionId);
  const a = page.getByRole('region', { name: 'A', exact: true });
  expect(await fingerDrag(page, cdp, await centre(grip(page, 'a1')), await centre(a.locator('.card', { hasText: 'a3' })), 250)).toBe(false);
  expect(await cardTitles(page, 'A')).toEqual(['a1', 'a2', 'a3']);
});

test('press and hold the grip, then move: the card drags and lands', async ({ page, extensionId }) => {
  const cdp = await setUp(page, extensionId);
  const a = page.getByRole('region', { name: 'A', exact: true });
  expect(await fingerDrag(page, cdp, await centre(grip(page, 'a1')), await centre(a.locator('.card', { hasText: 'a3' })), 700)).toBe(true);
  await expect.poll(() => cardTitles(page, 'A')).toEqual(['a2', 'a3', 'a1']);
});

test('press and hold the grip, then lift without moving: nothing moves and no link opens', async ({ page, context, extensionId }) => {
  const cdp = await setUp(page, extensionId);
  let opened = 0;
  context.on('page', () => opened++);
  const p = await centre(grip(page, 'a2'));
  await touch(cdp, 'touchStart', p);
  await page.waitForTimeout(700);
  await touch(cdp, 'touchEnd');
  await page.waitForTimeout(800);
  expect(opened).toBe(0);
  expect(await cardTitles(page, 'A')).toEqual(['a1', 'a2', 'a3']);
});

test('a touch on the grip turns off the browser\'s own long-press; a touch on the card body does not', async ({ page, extensionId }) => {
  await setUp(page, extensionId);
  // Android's long-press (text selection, menu, native drag) cancels the touch and dropped a card the moment it was
  // picked up (#68). Cancelling touchstart on the grip stops it; elsewhere the browser keeps its gestures.
  const prevented = (selector: string) =>
    page.locator(selector).first().evaluate((el) => {
      const r = el.getBoundingClientRect();
      const t = new Touch({ identifier: 1, target: el, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 });
      const e = new TouchEvent('touchstart', { touches: [t], targetTouches: [t], changedTouches: [t], bubbles: true, cancelable: true });
      el.dispatchEvent(e);
      el.dispatchEvent(new TouchEvent('touchcancel', { changedTouches: [t], bubbles: true, cancelable: true }));
      return e.defaultPrevented;
    });
  expect(await prevented('.card .row-grip')).toBe(true);
  expect(await prevented('.card .card-title')).toBe(false);
});
