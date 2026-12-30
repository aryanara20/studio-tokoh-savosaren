# Studio Tokoh SAVOSAREN: panduan untuk agent

Folder ini berisi studio tokoh 3D dan server MCP bernama `savosaren`. Tokoh disimpan sebagai resep JSON. Resep yang sama selalu menghasilkan tokoh yang sama.

## Aturan kerja

1. Tokoh dibuat sekali lalu dipakai ulang. Panggil `daftar_tokoh` sebelum `buat_tokoh`.
2. Jangan mengubah desain tokoh yang sudah ada kecuali pengguna memintanya. Untuk adegan baru, ganti pose, ekspresi, dan sudut lewat `potret_tokoh`.
3. Tokoh bawaan di `src/data/tokoh` tidak boleh diubah. Buat turunannya dengan `buat_tokoh`.
4. Jangan membuka kunci desain. Hanya pengguna yang melakukannya, di tab Aturan.
5. Lihat hasil dengan `potret_tokoh` atau `lembar_tokoh` sebelum melapor selesai.

## Alat MCP

| Alat | Kegunaan |
| --- | --- |
| `daftar_tokoh`, `baca_tokoh` | Melihat tokoh, resep, dan Buku Tokoh |
| `daftar_opsi` | Pilihan muka, rambut, pakaian, aksesori, tubuh, pose, otot muka, sendi, dan ekspor |
| `buat_tokoh`, `ubah_tokoh` | Membuat dan mengubah tokoh di `aset/tokoh` |
| `buat_pose`, `buat_ekspresi` | Menambah pose dan mimik bernama |
| `buat_dialog`, `jadwal_mulut`, `potret_dialog` | Teks dialog menjadi gerak mulut dan raut: disimpan, dihitung saja, atau dipotret |
| `potret_tokoh`, `lembar_tokoh` | PNG satu sudut, atau empat sudut dengan palet HEX |
| `ekspor_glb` | GLB dengan rangka dan klip animasi |
| `arsipkan_tokoh` | Memindahkan tokoh buatan ke arsip, hanya bila diminta |

Hasil PNG dan GLB masuk ke folder `keluaran`.

## Memilih ekspor GLB

- Godot: `mode: game`, `bind: T`, `nama_tulang: godot`.
- Unity, Unreal, atau animasi Mixamo: `bind: T`, `nama_tulang: mixamo`.
- Render dan sinema: `mode: detail`.

Klip di dalam GLB: pose (`santai`, `jalan`, dan seterusnya), `ekspresi_*`, `tangan_*`, `mulut_*` (satu per bentuk mulut), dan `bicara_*` (satu per dialog tersimpan). Klip `bicara_*` hanya menggerakkan muka, jadi putar bersama klip pose. Satu unit sama dengan satu meter, dan telapak berada di y = 0.

## Mengubah kode

- Jalankan `npm run build` sesudah setiap perubahan. Hasilnya harus tanpa galat.
- Resep lama harus tetap terbuka. Bidang baru wajib punya nilai bawaan di `src/inti/resep.js`.
- Uji visual dijalankan bertahap, paling banyak tiga tokoh: `python tests/batch.py bu-ratmi nadia rara`.
- Uji server MCP: `npm run mcp:cek`.
