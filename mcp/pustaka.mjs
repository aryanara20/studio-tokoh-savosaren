// Berkas tokoh untuk server MCP. Tokoh bawaan (src/data/tokoh) hanya dibaca; tokoh buatan ditulis ke aset/tokoh.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bukaResep, slugId, cekKemiripan, buatBukuTokoh } from '../src/inti/resep.js';

export const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BAWAAN = path.join(AKAR, 'src/data/tokoh'), ASET = path.join(AKAR, 'aset/tokoh'), ID = /^[a-z0-9][a-z0-9-]{0,59}$/;
const bacaFolder = async (d, jenis) => { const f = await fs.readdir(d).catch(() => []), o = []; for (const n of f.filter((x) => x.endsWith('.json')).sort()) { try { o.push({ jenis, berkas: path.join(d, n), mentah: JSON.parse(await fs.readFile(path.join(d, n), 'utf8')) }); } catch (e) { console.error(`Lewati ${n}: ${e.message}`); } } return o; };

export async function semua() {
  const b = await bacaFolder(BAWAAN, 'bawaan'), peta = new Map(b.map((x) => [x.mentah.id, x.mentah])), buka = (x) => { const m = x.mentah, acuan = peta.get(m.id) ?? peta.get(m.asal) ?? peta.get(m.gender === 'pria' ? 'mas-bambang' : 'bu-ratmi'); return { ...x, ...bukaResep(m, acuan) }; };
  const hasil = new Map(b.map((x) => [x.mentah.id, buka(x)])); for (const x of await bacaFolder(ASET, 'buatan')) { try { const t = buka(x); if (!hasil.has(t.resep.id)) hasil.set(t.resep.id, t); } catch (e) { console.error(`Lewati ${x.berkas}: ${e.message}`); } }
  return hasil;
}
export async function ambil(id) { const s = await semua(), t = s.get(id); if (!t) throw new Error(`Tokoh "${id}" tidak ada. Yang ada: ${[...s.keys()].join(', ')}`); return t; }

// { "kostum.baju.warna": "#aa3322", "tubuh.tinggi": 1.05 } -> resep baru; jalur yang tidak dikenal ditolak supaya salah ketik ketahuan
export function terapkan(resep, perubahan) {
  const r = structuredClone(resep); for (const [jalur, nilai] of Object.entries(perubahan ?? {})) {
    const k = jalur.split('.'), z = k.pop(); if ([...k, z].some((q) => ['__proto__', 'constructor', 'prototype'].includes(q))) throw new Error(`Jalur "${jalur}" ditolak.`); if (['id', 'skema', 'jenis', 'terkunci', 'versi', 'riwayat', 'snapshotVersi'].includes(k[0] ?? z)) throw new Error(`"${jalur}" tidak bisa diubah lewat perubahan.`);
    let o = r; for (const q of k) { if (typeof o?.[q] !== 'object' || o[q] === null) throw new Error(`Jalur "${jalur}" tidak dikenal. Lihat daftar_opsi.`); o = o[q]; }
    if (!(z in o)) throw new Error(`Jalur "${jalur}" tidak dikenal. Lihat daftar_opsi.`); if (typeof o[z] !== typeof nilai) throw new Error(`"${jalur}" harus berupa ${typeof o[z]}, bukan ${typeof nilai}.`); o[z] = nilai;
  }
  const hijab = (g) => g.startsWith('hijab'); if (hijab(resep.rambut.gaya) && !hijab(r.rambut.gaya) && !perubahan['rambut.warna']) r.rambut.warna = '#2b1b14'; // warna kain jangan terbawa menjadi warna rambut
  const h = bukaResep(r, resep); for (const [j, v] of Object.entries(perubahan ?? {})) if (typeof v === 'string' && j.split('.').reduce((a, q) => a?.[q], h.resep) !== v) throw new Error(`Nilai ${JSON.stringify(v)} tidak sah untuk "${j}". Lihat daftar_opsi.`);
  const beda = Object.entries(perubahan ?? {}).filter(([j, v]) => typeof v !== 'object' && j.split('.').reduce((a, q) => a?.[q], h.resep) !== v).map(([j, v]) => `${j}: ${JSON.stringify(v)} menjadi ${JSON.stringify(j.split('.').reduce((a, q) => a?.[q], h.resep))}`);
  return { resep: h.resep, disesuaikan: beda };
}
export async function tulis(resep) { if (!ID.test(resep.id)) throw new Error('id tokoh tidak sah.'); await fs.mkdir(ASET, { recursive: true }); const f = path.join(ASET, `${resep.id}.json`), t = `${f}.tmp`; await fs.writeFile(t, JSON.stringify(resep, null, 2)); await fs.rename(t, f); return f; }
export async function arsipkan(id) { const t = await ambil(id); if (t.jenis !== 'buatan') throw new Error('Tokoh bawaan tidak bisa diarsipkan.'); if (t.resep.terkunci) throw new Error('Desain terkunci. Minta pengguna membuka kuncinya di studio.'); const d = path.join(ASET, '_arsip'); await fs.mkdir(d, { recursive: true }); const f = path.join(d, `${id}-${Date.now()}.json`); await fs.rename(t.berkas, f); return f; }
export async function bolehUbah(id) { const t = await ambil(id); if (t.jenis !== 'buatan') throw new Error(`"${id}" tokoh bawaan. Buat turunannya dengan buat_tokoh (dasar: "${id}").`); if (t.resep.terkunci) throw new Error(`Desain "${t.resep.nama}" terkunci. Hanya pengguna yang boleh membukanya, di tab Aturan.`); return t; }
export { slugId, cekKemiripan, buatBukuTokoh };
