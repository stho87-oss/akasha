/* Builds both versions from src/. Usage: node build.mjs [version]. No dependencies are needed at run time. */
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { execSync } from 'child_process';
const V = process.argv[2] || JSON.parse(fs.readFileSync('package.json')).version, read = f => fs.readFileSync(f, 'utf8');
const js = `'use strict';\n(() => {\nconst APP_VERSION = '${V}';\n` + fs.readdirSync('src/js').sort().map(f => `\n/* ==== ${f} ==== */\n` + read('src/js/' + f)).join('') + (process.env.AKASHA_TEST ? '\nwindow.__t = { S, Store, live, eventsOf, notesOf, buildBackup, parseBackup, loadAll, commit, newTitle, changeTitle, makeEvent, MEDIA, meta, render, go, get route() { return route; }, booted, setMeta, ...(typeof TEST_EXPORTS === "undefined" ? {} : TEST_EXPORTS) };' : '') + '\n})();\n';
const css = fs.readdirSync('src/css').sort().map(f => read('src/css/' + f)).join('\n');
const fonts = [['Marcellus', 'marcellus.woff2', '400'], ['Albert Sans', 'albert-sans.woff2', '100 900']];
const face = src => fonts.map(([n, f, w]) => `@font-face{font-family:"${n}";src:url(${src(f)}) format("woff2");font-weight:${w};font-display:swap}`).join('\n') + '\n';
const tpl = read('src/index.html'), out = process.env.OUT || 'dist', pwa = out + '/pwa';
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(pwa + '/fonts', { recursive: true }); fs.mkdirSync(pwa + '/icons');
const fill = o => Object.entries(o).reduce((s, [k, v]) => s.replace(`__${k}__`, () => v), tpl);
// Offline import dependencies: fflate 0.8.4 and sql.js 1.17.0 (asm keeps the CSP intact).
const vendor = fs.readdirSync('src/vendor').sort();
/* PWA */
const csp = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";
fs.writeFileSync(pwa + '/index.html', fill({ BUILD: 'pwa', HEAD: `<meta http-equiv="Content-Security-Policy" content="${csp}">\n<link rel="manifest" href="./manifest.webmanifest">\n<link rel="icon" href="./icons/icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="./icons/apple-touch-icon.png">\n<link rel="stylesheet" href="./app.css">`, SCRIPT: '<script src="./app.js"></script>' }));
fs.writeFileSync(pwa + '/app.js', js); fs.writeFileSync(pwa + '/app.css', face(f => `./fonts/${f}`) + css);
for (const [, f] of fonts) fs.copyFileSync('src/fonts/' + f, `${pwa}/fonts/${f}`); fs.copyFileSync('src/fonts/OFL.txt', pwa + '/fonts/OFL.txt');
for (const f of fs.readdirSync('src/icons')) fs.copyFileSync('src/icons/' + f, pwa + '/icons/' + f);
fs.writeFileSync(pwa + '/manifest.webmanifest', JSON.stringify({ id: './', name: 'AKASHA', short_name: 'AKASHA', description: 'A personal archive of worlds, stories and adventures.', start_url: './', scope: './', display: 'standalone', orientation: 'any', background_color: '#05070f', theme_color: '#05070f', lang: 'en', categories: ['entertainment', 'books'], icons: [{ src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: './icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 2));
fs.cpSync('src/vendor', pwa + '/vendor', { recursive: true });
const files = ['./', './app.js', './app.css', './manifest.webmanifest', ...vendor.map(f => './vendor/' + f), ...fonts.map(f => './fonts/' + f[1]), ...fs.readdirSync('src/icons').map(f => './icons/' + f)];
const h = crypto.createHash('sha256'); h.update(read(pwa + '/index.html') + js + css + read('src/sw.js')); for (const f of files.slice(4)) h.update(fs.readFileSync(path.join(pwa, f)));
fs.writeFileSync(pwa + '/sw.js', read('src/sw.js').replace('__HASH__', h.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(files)));
/* Portable */
const data = f => 'data:font/woff2;base64,' + fs.readFileSync('src/fonts/' + f).toString('base64');
fs.writeFileSync(out + '/AKASHA.html', fill({ BUILD: 'portable', HEAD: `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; base-uri 'none'; form-action 'none'">\n<link rel="icon" href="data:image/svg+xml;base64,${fs.readFileSync('src/icons/icon.svg').toString('base64')}">\n<style>${face(data)}${css}</style>`, SCRIPT: vendor.filter(f => f.endsWith(".js")).map(f => "<script>" + read("src/vendor/" + f).replace(/<\/script/gi, "<\\/script") + "</script>").join("") + `<script>${js.replace(/<\/script/gi, '<\\/script')}</script>` }));
if (!process.env.AKASHA_TEST) execSync('zip -qr ../AKASHA-PWA.zip .', { cwd: pwa });
console.log('built', V, (js.length / 1024 | 0) + 'KB js', fs.readdirSync(out).join(' '));
