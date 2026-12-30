// Merender tokoh lewat halaman studio di browser tanpa jendela (Edge, Chrome, atau Chromium Playwright).
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { AKAR } from './pustaka.mjs';

const DIST = path.join(AKAR, 'dist'), TIPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.json': 'application/json' };
let siap = null, server = null, peramban = null;

async function terbaru(d) { let t = 0; for (const e of await fs.readdir(d, { withFileTypes: true, recursive: true })) if (e.isFile()) t = Math.max(t, (await fs.stat(path.join(e.parentPath, e.name))).mtimeMs); return t; }
async function bangun() { // dist dibuat ulang bila sumber lebih baru
  const f = path.join(DIST, 'index.html'); if (existsSync(f) && (await fs.stat(f)).mtimeMs >= await terbaru(path.join(AKAR, 'src'))) return;
  console.error('Membangun studio…'); const { build } = await import('vite'); await build({ root: AKAR, logLevel: 'silent' });
}
async function buka() {
  await bangun();
  server = http.createServer(async (q, s) => { try { const p = path.normalize(path.join(DIST, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'))); if (!p.startsWith(DIST + path.sep)) throw 0; const b = await fs.readFile(p); s.writeHead(200, { 'content-type': TIPE[path.extname(p)] ?? 'application/octet-stream' }); s.end(b); } catch { s.writeHead(404); s.end(); } });
  await new Promise((ok, gagal) => server.once('error', gagal).listen(0, '127.0.0.1', ok));
  const { chromium } = await import('playwright-core'), args = ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'], coba = process.env.SAVOSAREN_BROWSER ? [{ executablePath: process.env.SAVOSAREN_BROWSER }] : [{ channel: 'msedge' }, { channel: 'chrome' }, {}]; const galat = [];
  for (const c of coba) try { peramban = await chromium.launch({ headless: true, args, ...c }); break; } catch (e) { galat.push(e.message.split('\n')[0]); }
  if (!peramban) throw new Error(`Tidak ada browser untuk merender. Pasang Edge atau Chrome, atau isi SAVOSAREN_BROWSER dengan lokasi browser. (${galat.join(' | ')})`);
  const h = await peramban.newPage({ viewport: { width: 1000, height: 800 } }); h.setDefaultTimeout(180000); await h.goto(`http://127.0.0.1:${server.address().port}/?uji`); await h.waitForFunction('window.studio'); peramban.on('disconnected', () => { siap = null; server?.close(); }); return h;
}
const halaman = () => (siap ??= buka().catch((e) => { siap = null; server?.close(); throw e; }));
let antre = Promise.resolve(); const giliran = (f) => { const h = antre.then(f); antre = h.catch(() => {}); return h; }; // satu halaman, satu pekerjaan

export const potret = (resep, daftar) => giliran(async () => { const h = await halaman(); return (await h.evaluate(([r, d]) => { studio.rakitSaja(r); return d.map((o) => studio.potret(o).toDataURL('image/png').split(',')[1]); }, [resep, daftar])).map((b) => Buffer.from(b, 'base64')); });
export const deretDialog = (resep, d, n) => giliran(async () => { const h = await halaman(); return Buffer.from(await h.evaluate(([r, d, n]) => {
  studio.rakitSaja(r); const J = studio.susunBicara(d.teks, d), W = 300, H = 320, K = Math.min(6, n), c = document.createElement('canvas'); c.width = W * K; c.height = (H + 34) * Math.ceil(n / K); const x = c.getContext('2d'); x.fillStyle = '#2b1c14'; x.fillRect(0, 0, c.width, c.height); x.font = '500 17px "Plus Jakarta Sans Variable", sans-serif';
  for (let i = 0; i < n; i++) { const t = J.durasi * (i + 0.5) / n, k = J.kata.find((q) => t >= q.a && t < q.b), X = (i % K) * W, Y = Math.floor(i / K) * (H + 34); x.drawImage(studio.potret({ ...d, detik: t, ekspresi: d.ekspresi || r.ekspresi, fokus: 'wajah', sudut: -12, lebar: W, tinggiGambar: H }), X, Y); x.fillStyle = '#f4ecdd'; x.fillText(`${t.toFixed(2)} dtk  ${k?.kata ?? ''}`, X + 10, Y + H + 23); }
  return c.toDataURL('image/png').split(',')[1];
}, [resep, d, n]), 'base64'); });
export const lembar = (resep, judul, palet) => giliran(async () => { const h = await halaman(); return Buffer.from(await h.evaluate(([r, judul, palet]) => {
  studio.rakitSaja(r); const W = 520, H = 700, c = document.createElement('canvas'); c.width = W * 4 + 80; c.height = H + 300; const x = c.getContext('2d'); x.fillStyle = '#f4ecdd'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#2b1c14'; x.font = '700 46px "Plus Jakarta Sans Variable", sans-serif'; x.fillText(judul[0], 40, 74); x.font = '400 24px "Plus Jakarta Sans Variable", sans-serif'; x.fillText(judul[1], 40, 112);
  [[0, 'Depan'], [-40, 'Serong'], [-90, 'Samping'], [180, 'Belakang']].forEach(([s, n], i) => { x.drawImage(studio.potret({ pose: 'santai', ekspresi: 'senang', sudut: s, lebar: W, tinggiGambar: H, latar: 'polos' }), 40 + i * W, 128); x.fillStyle = '#6b5142'; x.fillText(n, 40 + i * W + W / 2 - 34, 128 + H + 8); });
  palet.forEach(([n, w], i) => { const X = 40 + i * 262, Y = H + 170; x.fillStyle = w; x.beginPath(); x.roundRect(X, Y, 52, 52, 10); x.fill(); x.strokeStyle = '#0003'; x.stroke(); x.fillStyle = '#2b1c14'; x.font = '600 20px "Plus Jakarta Sans Variable", sans-serif'; x.fillText(n, X + 64, Y + 22); x.font = '400 19px "Plus Jakarta Sans Variable", sans-serif'; x.fillText(w.toUpperCase(), X + 64, Y + 46); }); return c.toDataURL('image/png').split(',')[1];
}, [resep, judul, palet]), 'base64'); });
export const glb = (resep, opsi) => giliran(async () => { const h = await halaman(), [b, laporan] = await h.evaluate(async ([r, o]) => { studio.rakitSaja(r); const u = await studio.buatGLB(o); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return [btoa(s), studio.laporan]; }, [resep, opsi]); return { data: Buffer.from(b, 'base64'), laporan }; });
export async function tutup() { await peramban?.close().catch(() => {}); server?.close(); }
