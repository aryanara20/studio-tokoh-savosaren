// ZIP tanpa kompresi berisi satu berkas.
const T = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
export async function bungkusZip(nama, blob) {
  const isi = new Uint8Array(await blob.arrayBuffer()), n = new TextEncoder().encode(nama); let c = -1; for (const b of isi) c = T[(c ^ b) & 255] ^ (c >>> 8); c = ~c >>> 0;
  const kepala = (pusat) => { const L = pusat ? 46 : 30, d = new DataView(new ArrayBuffer(L)); let o = 0; const s = (v) => { d.setUint16(o, v, true); o += 2; }, l = (v) => { d.setUint32(o, v, true); o += 4; }; l(pusat ? 0x02014b50 : 0x04034b50); if (pusat) s(20); s(20); s(0x800); s(0); s(0); s(0x21); l(c); l(isi.length); l(isi.length); s(n.length); s(0); return d.buffer; };
  const p = 46 + n.length, a = 30 + n.length + isi.length, u = new DataView(new ArrayBuffer(22)); u.setUint32(0, 0x06054b50, true); u.setUint16(8, 1, true); u.setUint16(10, 1, true); u.setUint32(12, p, true); u.setUint32(16, a, true);
  return new Blob([kepala(false), n, isi, kepala(true), n, u.buffer], { type: 'application/zip' });
}
