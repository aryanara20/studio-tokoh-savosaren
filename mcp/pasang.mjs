#!/usr/bin/env node
// Mendaftarkan server MCP savosaren ke pengaturan agent di komputer ini.
//   node mcp/pasang.mjs                      hanya menampilkan rencana, tidak menulis apa pun
//   node mcp/pasang.mjs --tulis              menulis ke semua agent yang foldernya sudah ada
//   node mcp/pasang.mjs --tulis codex muse   hanya agent yang disebut (dibuatkan bila belum ada)
// Berkas lama selalu disalin dulu ke <nama>.cadangan-<waktu>. Isi lain di berkas itu tidak diubah.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AKAR } from './pustaka.mjs';

const R = process.env.SAVOSAREN_RUMAH ?? os.homedir(), server = path.join(AKAR, 'mcp', 'server.mjs').replaceAll('\\', '/'), dasar = { command: 'node', args: [server] };
const claude = process.platform === 'win32' ? path.join(process.env.APPDATA ?? path.join(R, 'AppData/Roaming'), 'Claude') : process.platform === 'darwin' ? path.join(R, 'Library/Application Support/Claude') : path.join(R, '.config/Claude');
const json = (kunci, isi, awal = {}) => (teks) => { const o = teks.trim() ? JSON.parse(teks) : { ...awal }; o[kunci] = { ...o[kunci], savosaren: isi }; return JSON.stringify(o, null, 2) + '\n'; };
const toml = (teks) => (/^\s*\[mcp_servers\.("?)savosaren\1\]/m.test(teks) ? teks : `${teks.trimEnd()}${teks.trim() ? '\n\n' : ''}[mcp_servers.savosaren]\ncommand = "node"\nargs = [${JSON.stringify(server)}]\nstartup_timeout_sec = 30\ntool_timeout_sec = 300\n`);
const yaml = (teks) => {
  const blok = (s) => `${s}savosaren:\n${s}${s}command: node\n${s}${s}args: [${JSON.stringify(server)}]\n${s}${s}timeout: 300\n`, m = teks.match(/^mcp_servers:[ \t]*(.*)$/m);
  if (!m) return `${teks.trimEnd()}${teks.trim() ? '\n\n' : ''}mcp_servers:\n${blok('  ')}`;
  if (/^[ \t]+savosaren:/m.test(teks)) return teks;
  if (m[1].trim() && !/^(\{\s*\}|#.*)$/.test(m[1].trim())) throw new Error('mcp_servers ditulis dalam satu baris; tambahkan savosaren secara manual');
  const sesudah = teks.slice(m.index + m[0].length + 1), indent = sesudah.match(/^([ \t]+)\S/)?.[1] ?? '  ';
  return `${teks.slice(0, m.index)}mcp_servers:\n${blok(indent)}${sesudah}`;
};
const AGENT = {
  'claude-desktop': ['Claude Desktop', path.join(claude, 'claude_desktop_config.json'), json('mcpServers', dasar)],
  cursor: ['Cursor', path.join(R, '.cursor/mcp.json'), json('mcpServers', dasar)],
  codex: ['Codex', path.join(process.env.CODEX_HOME ?? path.join(R, '.codex'), 'config.toml'), toml],
  antigravity: ['Antigravity', path.join(R, '.gemini/config/mcp_config.json'), json('mcpServers', dasar)],
  hermes: ['Hermes', path.join(R, '.hermes/config.yaml'), yaml],
  muse: ['Muse Code', path.join(R, '.config/muse/settings.json'), json('mcp_servers', { transport: 'stdio', ...dasar, enabled: true, mode: 'optional' }, { schema_version: 1 })],
};
const arg = process.argv.slice(2), tulis = arg.includes('--tulis'), pilih = arg.filter((a) => !a.startsWith('--')), asing = pilih.filter((a) => !AGENT[a]); if (asing.length) { console.error(`Agent tidak dikenal: ${asing.join(', ')}. Pilihan: ${Object.keys(AGENT).join(', ')}`); process.exit(1); }
if (!fs.existsSync(path.join(AKAR, 'node_modules/@modelcontextprotocol/sdk'))) { console.error('Jalankan "npm install" dulu di folder studio.'); process.exit(1); }
let ada = 0; for (const [id, [nama, berkas, ubah]] of Object.entries(AGENT)) {
  if (pilih.length ? !pilih.includes(id) : !fs.existsSync(path.dirname(berkas))) { if (!pilih.length) console.log(`- ${nama}: belum terpasang di sini, dilewati`); continue; }
  try {
    const lama = fs.existsSync(berkas) ? fs.readFileSync(berkas, 'utf8') : '', baru = ubah(lama.replace(/^\uFEFF/, '')); if (baru === lama) { console.log(`- ${nama}: sudah terdaftar`); continue; }
    ada++; if (!tulis) { console.log(`- ${nama}: akan ditulis ke ${berkas}`); continue; }
    fs.mkdirSync(path.dirname(berkas), { recursive: true }); if (lama) fs.copyFileSync(berkas, `${berkas}.cadangan-${Date.now()}`); fs.writeFileSync(berkas, baru); console.log(`- ${nama}: terdaftar di ${berkas}`);
  } catch (e) { console.log(`- ${nama}: TIDAK diubah, ${e.message}`); process.exitCode = 1; }
}
console.log(`\nClaude Code: buka folder studio ini (memakai .mcp.json), atau daftarkan untuk semua proyek:\n  claude mcp add --scope user savosaren -- node "${server}"`); if (!tulis && ada) console.log('\nBelum ada yang ditulis. Ulangi dengan --tulis.'); if (tulis && ada) console.log('\nTutup lalu buka lagi agent yang bersangkutan.');
