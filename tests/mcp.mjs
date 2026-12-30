// Uji server MCP lewat klien stdio sungguhan. Tokoh uji diarsipkan lagi di akhir.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
const c = new Client({ name: 'uji', version: '1' }), t = new StdioClientTransport({ command: process.execPath, args: ['mcp/server.mjs'], env: { ...process.env }, stderr: 'inherit' });
await c.connect(t); const alat = (await c.listTools()).tools.map((x) => x.name); console.log(alat.length, 'alat:', alat.join(', '));
const pakai = async (name, a = {}) => { const m = Date.now(), r = await c.callTool({ name, arguments: a }, undefined, { timeout: 400000 }), k = r.content.map((x) => (x.type === 'text' ? x.text : `[gambar ${Math.round(x.data.length * 0.75 / 1024)} KB]`)).join(' '); console.log(`${r.isError ? 'DITOLAK' : 'ok'} ${name} ${((Date.now() - m) / 1000).toFixed(1)}s`, k.replace(/\s+/g, ' ').slice(0, 330)); try { return JSON.parse(r.content.at(-1).text); } catch { return null; } };
await pakai('daftar_tokoh'); await pakai('daftar_opsi', { bagian: 'pakaian' }); await pakai('baca_tokoh', { id: 'rara' });
await pakai('buat_tokoh', { dasar: 'mas-bambang', nama: 'Mas Bambang', peran: 'Penjual bakso' });
const b = await pakai('buat_tokoh', { dasar: 'nadia', nama: 'Uji Sari Montir', peran: 'Montir motor', tag: ['uji'], perubahan: { 'rambut.gaya': 'kuncir-dua', 'kostum.baju.jenis': 'hoodie', 'kostum.baju.warna': '#d9862f', 'kostum.luaran.jenis': 'tanpa', 'kostum.bawahan.jenis': 'kargo', 'kostum.sepatu.jenis': 'boots', 'tubuh.tinggi': 9 } });
const id = b.id, g = await pakai('daftar_opsi', { bagian: 'gerak' }), OTOT0 = Object.keys(g['otot muka [label, min, maks]'])[0];
await pakai('ubah_tokoh', { id, perubahan: { 'kostum.luaran.jenis': 'sayap' } });
await pakai('ubah_tokoh', { id, perubahan: { 'kostum.baju.wrna': '#ffffff' } }); await pakai('ubah_tokoh', { id: 'bu-ratmi', perubahan: { 'wajah.dagu': 1 } }); await pakai('ubah_tokoh', { id, perubahan: { 'wajah.mata.bentuk': 'sipit' } });
const p = await pakai('buat_pose', { id, nama: 'Angkat tangan', dasar: 'santai', geser: { lengan_atas_kiri: [0, 0, 60], jari_telunjuk_1_kiri: [30, 0, 0], kepala: [0, 15, 0] } }), e = await pakai('buat_ekspresi', { id, nama: 'Senyum miring', dasar: 'senang', otot: { [OTOT0]: 0.3 } });
await pakai('jadwal_mulut', { teks: 'Halo, apa kabar?' }); await pakai('jadwal_mulut', { teks: 'Halo', frasa: [[2, 1]] }); await pakai('buat_dialog', { id, nama: 'Sapa', teks: 'Selamat siang! Motornya kenapa, Pak?' }); await pakai('buat_dialog', { id, nama: 'Kosong', teks: '(diam)' }); await pakai('potret_dialog', { id, teks: 'Selamat siang! Motornya kenapa, Pak?' });
await pakai('potret_tokoh', { id, pose: p?.pose ?? 'santai', ekspresi: e?.ekspresi ?? 'senang' }); await pakai('potret_tokoh', { id, pose: 'terbang' }); await pakai('lembar_tokoh', { id });
await pakai('ekspor_glb', { id, mode: 'game', bind: 'T', nama_tulang: 'godot' }); await pakai('arsipkan_tokoh', { id: 'rara' }); await pakai('arsipkan_tokoh', { id }); await c.close();
