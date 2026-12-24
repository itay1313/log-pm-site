#!/usr/bin/env node
/**
 * The still of the road (assets/img/road-wide.jpg, road-tall.jpg): what stands under "תחומי פעילות" for reduced motion, a
 * phone on its side, no script or no WebGL. It is a frame of the live scene, so take it again whenever road-scene.js
 * changes: build the theme, open a site that runs it, and
 *
 *   NODE_PATH=$(npm root -g) node tools/road-still.mjs http://localhost:8899/
 */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const site = process.argv[2] || 'http://localhost:8899/';
const to = new URL('../wp-content/themes/log/assets/img/', import.meta.url).pathname;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [name, width, height, signs] of [['wide', 1920, 1080, 1.55], ['tall', 810, 1440, 1.32]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.addInitScript(() => {
    localStorage.setItem('log-bg-video', 'off'); // the traffic stands
    for (const key of ['log-ra', 'log-logo']) sessionStorage.setItem(key, '1'); // and the opening has been seen
  });
  await page.goto(site, { waitUntil: 'load' });
  await page.waitForSelector('html.street-on.drive-on', { state: 'attached' }); // both chapters have their full length
  const stand = () => page.evaluate((signs) => { // before the second sign's crossing: the cafe on the corner, and a planned house going up
    const areas = document.querySelector('.street__areas');
    const y = areas.getBoundingClientRect().top + scrollY + ((areas.offsetHeight - innerHeight) * signs) / areas.querySelectorAll('.domain__link').length;
    window.LOGlenis?.scrollTo(y, { immediate: true, force: true });
    scrollTo(0, y);
  }, signs);
  await stand();
  await page.waitForSelector('.street__scene.is-live', { state: 'attached' });
  await stand();
  await page.addStyleTag({ content: 'body, body * { visibility: hidden !important; } body .street__scene canvas { visibility: visible !important; }' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${to}road-${name}.jpg`, type: 'jpeg', quality: 82 });
  await page.close();
}
await browser.close();
