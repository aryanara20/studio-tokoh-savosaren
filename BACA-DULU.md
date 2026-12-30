# Studio Tokoh SAVOSAREN: paket lengkap

## Menjalankan

1. Pasang Node.js 22 atau lebih baru.
2. Ekstrak ZIP ini, lalu buka terminal di foldernya.
3. Jalankan `npm install` sekali. Perlu internet.
4. Jalankan `npm run dev`. Browser terbuka sendiri.

Folder `node_modules` tidak disertakan karena isinya berbeda antara Windows, macOS, dan Linux.

## Isi

| Folder | Isi |
|---|---|
| `src`, `dist` | Kode studio dan versi jadinya |
| `mcp` | Server MCP dan pemasangnya untuk agent |
| `aset/tokoh` | Tempat tokoh buatan agent |
| `hasil/glb-game` | 8 tokoh, mesh ringkas, T-pose, nama tulang Godot |
| `hasil/glb-detail` | 8 tokoh, mesh penuh, A-pose, nama tulang Indonesia |
| `hasil/lembar-tokoh` | Empat sudut dan palet HEX tiap tokoh |
| `tests` | Pemeriksaan otomatis (Python dan Playwright) |

Tiap GLB berisi 45 klip: 13 pose, 9 ekspresi, 11 bentuk tangan, dan 12 bentuk mulut. Klip dialog (`bicara_*`) muncul sesudah Anda menyimpan dialog di tab Bicara, lalu mengekspor ulang.

## Menghubungkan agent

- Claude Code, Cursor, Codex, Antigravity: buka folder ini dan setujui server `savosaren`.
- Claude Desktop, Hermes, Muse: `npm run mcp:pasang` untuk melihat rencana, lalu `npm run mcp:pasang -- --tulis`. Muse Code di Windows dijalankan dari dalam WSL2.

Penjelasan lengkap ada di `README.md`. Aturan untuk agent ada di `AGENTS.md`.
