/* ---------- Utilities: safe HTML, ids, dates, small helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = s => new Raw(String(s));
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const out = v => v == null || v === false || v === true ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(out).join('') : esc(v);
/* html`...` escapes every interpolated value unless it is itself html`...` or raw(). Always use it. */
const html = (st, ...v) => new Raw(st.reduce((a, s, i) => a + s + (i < v.length ? (typeof v[i] === 'boolean' && s.endsWith('="') ? String(v[i]) : out(v[i])) : ''), ''));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''));
const clone = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const p2 = n => String(n).padStart(2, '0');
const dayOf = ts => { const d = new Date(ts); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const today = () => dayOf(Date.now());
const DAY = 864e5;
const fmtDate = v => { if (!v) return ''; const d = typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(v + 'T12:00') : new Date(v); return isNaN(d) ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
const ago = ts => { const d = Math.round((new Date(today() + 'T12:00') - new Date(dayOf(ts) + 'T12:00')) / DAY); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : d < 60 ? `${Math.round(d / 7)} weeks ago` : d < 730 ? `${Math.round(d / 30.4)} months ago` : `${Math.round(d / 365)} years ago`; };
const plural = (n, w, ws) => `${fmtNum(n)} ${n === 1 ? w : ws || w + 's'}`;
const fmtNum = n => Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 });
const norm = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* Seconds <-> "h:mm:ss". "1:30" is read as hours:minutes because audiobooks are long. */
const fmtTime = s => { if (s == null) return ''; s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return `${h}:${p2(m)}:${p2(x)}`; };
const sayTime = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return [h ? h + 'h' : '', m ? m + 'm' : '', x ? x + 's' : ''].filter(Boolean).join(' ') || '0m'; };
const parseTime = v => { v = String(v || '').trim(); if (!v) return null; let m; if (/^\d+(:\d{1,2}){1,2}$/.test(v)) { const p = v.split(':').map(Number); return p[0] * 3600 + p[1] * 60 + (p[2] || 0); } if ((m = v.match(/^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+)\s*m)?\s*(?:(\d+)\s*s)?$/i)) && (m[1] || m[2] || m[3])) return Math.round((+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0)); return NaN; };
const safeUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
const list = s => [...new Set(String(s || '').split(',').map(x => x.trim()).filter(Boolean))];
const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
