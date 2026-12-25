/* Draws the app icons from the AKASHA mark. Needs playwright; only rerun it if the mark changes. */
import { createRequire } from 'module'; import fs from 'fs'; const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright');
const M = '<path d="M4 32S15 13 32 13s28 19 28 19-11 19-28 19S4 32 4 32Z"/><path d="M22 47V29L32 17l10 12v18"/><path d="M32 25v20M27 35l5-5 5 5"/><path d="M32 4v5M32 55v5"/>';
const svg = (k, r) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="g" cy=".35"><stop stop-color="#1d3f9e"/><stop offset="1" stop-color="#05070f"/></radialGradient></defs><rect width="64" height="64" rx="${r}" fill="url(#g)"/><g transform="translate(32 32) scale(${k}) translate(-32 -32)" fill="none" stroke="#b5d2ff" stroke-width="2.200">${M}</g></svg>`;
fs.writeFileSync('src/icons/icon.svg', svg(.82, 12));
const b = await chromium.launch(), p = await b.newPage();
for (const [n, s, k, r] of [['icon-192', 192, .82, 12], ['icon-512', 512, .82, 12], ['maskable-512', 512, .62, 0], ['apple-touch-icon', 180, .76, 0]]) { await p.setViewportSize({ width: s, height: s }); await p.setContent(`<style>*{margin:0}svg{display:block;width:${s}px}</style>${svg(k, r)}`); await p.screenshot({ path: `src/icons/${n}.png`, omitBackground: true }); }
await b.close();
