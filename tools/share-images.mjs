#!/usr/bin/env node
/**
 * Draws the pictures a shared link shows (log-core/inc/share.php): 1200×630 JPGs in assets/brand/.
 * The book's own language: night, the city in lines, one thin line, one orange dot, a Rubik Black headline.
 *
 *   node tools/share-images.mjs      (needs Playwright, and `npm run build` in the theme for tokens.css)
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const theme = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'wp-content/themes/log/assets');
const uri = (file, type) => `data:${type};base64,${readFileSync(join(theme, file)).toString('base64')}`;
const font = (family, file, range) => `@font-face { font-family: ${family}; src: url(${uri(`fonts/${file}.woff2`, 'font/woff2')}); font-weight: 200 900; unicode-range: ${range}; }`;
const HE = 'U+0590-05FF, U+200C-2010', LA = 'U+0000-00FF';

const page = ({ kicker, title, line, ground, y = '50%' }) => `<!doctype html><html dir="rtl"><meta charset="utf-8"><style>
${readFileSync(join(theme, 'brand/tokens.css'), 'utf8')}
${font('Rubik', 'rubik-hebrew', HE)}${font('Rubik', 'rubik-latin', LA)}${font('Assistant', 'assistant-hebrew', HE)}${font('Assistant', 'assistant-latin', LA)}
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; position: relative; overflow: hidden; color: var(--night-ink); font-family: Assistant;
  background: linear-gradient(to left, var(--night) 34%, transparent 78%), url(${uri(`brand/backgrounds/log-background-${ground}.jpg`, 'image/jpeg')}) 0 ${y} / 1300px auto, var(--night); }
.words { position: absolute; right: 80px; bottom: 209px; }
p { font-size: 30px; line-height: 1.3; }
.kicker { color: var(--works); font-weight: 600; margin-bottom: 14px; }
h1 { font: 900 104px/.95 Rubik; letter-spacing: -.01em; }
h1 i { display: inline-block; width: .2em; height: .2em; margin-right: .05em; border-radius: 50%; background: var(--works); }
.line { position: absolute; inset: auto 0 180px; height: 2px; background: linear-gradient(to left, color-mix(in srgb, var(--night-ink) 45%, transparent) 72%, var(--works) 72%); }
.dot { position: absolute; left: calc(28% - 8px); bottom: 173px; width: 16px; height: 16px; border-radius: 50%; background: var(--works); }
.under { position: absolute; right: 80px; bottom: 108px; font-size: 34px; }
</style><div class="words"><p class="kicker">${kicker}</p><h1>${title}<i></i></h1></div><i class="line"></i><i class="dot"></i><p class="under">${line}</p></html>`;

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [name, set] of Object.entries({
  book: { kicker: 'השפה העיצובית של לוג', title: 'ספר המותג', line: 'מאחורי כל קו יש אנשים.', ground: 'west' },
  site: { kicker: 'תכנון עירוני בכל קנה מידה', title: 'לוג ניהול<br>פרויקטים', line: 'מתכננים. מחברים. מובילים.', ground: 'plan', y: '100%' },
})) {
  await tab.setContent(page(set));
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: join(theme, `brand/share-${name}.jpg`), type: 'jpeg', quality: 84 });
}
await browser.close();
