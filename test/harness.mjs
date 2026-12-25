import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const require = createRequire(import.meta.url); export const { chromium, webkit } = require(process.env.PW || 'playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain' };
export const serve = (dir, port) => new Promise(r => { const hits = []; const s = http.createServer((q, a) => { const u = q.url.split('?')[0]; hits.push(u); const f = path.join(s.dir, u.endsWith('/') ? u + 'index.html' : u); fs.readFile(f, (e, b) => { a.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(e ? '' : b); }); }); s.dir = dir; s.hits = hits; s.listen(port, () => r(s)); });
export const results = [];
export async function test(name, fn) { const t = Date.now(); try { const note = await fn(); results.push({ name, ok: true, note }); console.log('PASS', name, note ? '| ' + note : '', `(${Date.now() - t}ms)`); } catch (e) { results.push({ name, ok: false, err: e.message }); console.log('FAIL', name, '\n    ', e.message.split('\n').slice(0, 6).join('\n     ')); } }
export const eq = (a, b, m = '') => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`${m} expected ${y} got ${x}`); };
export const ok = (v, m) => { if (!v) throw new Error('not true: ' + m); };
export const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
export async function fresh(browser, url, opts = {}) {
  const ctx = await browser.newContext({ ...PHONE, acceptDownloads: true, ...opts }), p = await ctx.newPage(); p.errs = []; p.ext = [];
  p.on('pageerror', e => p.errs.push(e.message + ' ' + String(e.stack).split('\n').slice(1,4).join('|'))); p.on('console', m => { if (m.type() === 'error') p.errs.push(m.text()); }); ctx.on('request', r => { if (!r.url().startsWith(new URL(url).origin) && !/^(data|blob|file):/.test(r.url())) p.ext.push(r.url()); });
  p.setDefaultTimeout(5000); await p.goto(url); await p.waitForSelector('body.ready'); return p;
}
export const T_ = (p, title) => p.evaluate(t => __t.live().find(x => x.title === t), title);
export async function add(p, title, medium, status, prog = {}) {
  await p.click('#nav .add'); await p.fill('.sheet [name=title]', title); await p.selectOption('.sheet [name=medium]', medium); await p.selectOption('.sheet [name=status]', status);
  for (const k in prog) await p.fill(`.sheet [name=${k}]`, String(prog[k])); await p.click('.sheet .btn.pri'); await p.waitForSelector('.sheet', { state: 'detached' });
}
export async function openT(p, title) { const t = await T_(p, title); await p.evaluate(i => __t.go('title/' + i), t.id); await p.waitForSelector('.v-title h1'); return t; }
