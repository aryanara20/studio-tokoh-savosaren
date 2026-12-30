# Studio Tokoh SAVOSAREN

Studio karakter 3D lokal untuk membuat tokoh **sekali**, lalu memakainya ulang dengan pose dan ekspresi berbeda. Tanpa backend, akun, atau API berbayar.

[![Delapan tokoh Studio Tokoh SAVOSAREN](promo/sampul.png)](promo/savosaren-promo.mp4)

[Tonton video promo (53 detik, tanpa suara)](promo/savosaren-promo.mp4)

**Status: Fase 1 selesai.** Delapan tokoh bawaan, 13 pose, 9 ekspresi, rangka 82 tulang (jari tiga ruas, siku, lutut, belikat, jari kaki, dan 25 tulang muka), tab Mimik, tab Bicara, ekspor GLB dengan pemeriksaan, serta server MCP untuk agent. Fase 2 (undo/redo, IndexedDB, thumbnail, lineup) dan sisa Fase 3 belum dikerjakan.

## Cuplikan

| 8 tokoh siap pakai | 13 pose, 9 ekspresi |
|---|---|
| ![Delapan tokoh bawaan tampil bergantian](promo/cuplikan-tokoh.gif) | ![Mas Bambang berganti pose](promo/cuplikan-pose.gif) |
| **Ubah rambut, baju, dan aksesori** | **Teks jadi gerak mulut** |
| ![Rara berganti rambut, baju, dan kacamata](promo/cuplikan-ubah.gif) | ![Nadia mengucapkan dialog](promo/cuplikan-bicara.gif) |

**Ekspor GLB dengan rangka dan animasi**

![Bang Jaka berjalan dengan rangka terlihat](promo/cuplikan-glb.gif)

## Baru di versi ini

- Tokoh tampil dulu saat studio dibuka, gambar mini pose dan ekspresi menyusul.
- Shader disiapkan bersamaan, jadi layar siap lebih cepat.
- Naskah memakai pose dan ekspresi tiap adegan.
- Petunjuk dalam kurung didahulukan saat Naskah menebak pose dan ekspresi.
- Ikon tab browser.

## Cara jalan

Butuh Node.js 22 atau lebih baru.

```bash
npm install && npm run dev
```

Browser terbuka sendiri. Untuk versi jadi: `npm run build`, hasilnya di `dist/`. Jangan buka `dist/index.html` dengan klik dua kali; jalankan `npm run preview`.

## Dipakai oleh agent (MCP)

Server MCP `savosaren` membuat tokoh, memotret, dan mengekspor GLB atas perintah agent. Perlu Edge atau Chrome untuk merender; lokasi lain bisa diisi lewat variabel `SAVOSAREN_BROWSER`.

| Agent | Cara |
|---|---|
| Claude Code, Cursor, Codex, Antigravity | Buka folder ini. Pengaturannya sudah ada di `.mcp.json`, `.cursor/mcp.json`, `.codex/config.toml`, dan `.agents/mcp_config.json`. Setujui server saat diminta. |
| Claude Desktop, Hermes, dan pemakaian dari folder lain | `npm run mcp:pasang` menampilkan rencana. `npm run mcp:pasang -- --tulis` menuliskannya. Berkas lama disalin dulu sebagai cadangan. |
| Muse Code | Hanya berjalan di macOS dan Linux. Di Windows, jalankan pemasang yang sama dari dalam WSL2, dengan Node.js dan Chrome atau Chromium terpasang di sana. |

Tokoh buatan agent disimpan di `aset/tokoh/*.json` dan muncul di Perpustakaan. Hasil PNG dan GLB masuk ke `keluaran/`. Aturan untuk agent ada di `AGENTS.md`.

## Dialog dan gerak mulut

Tab **Bicara** mengubah teks menjadi gerak mulut. Mulut mengikuti bunyi tiap suku kata bahasa Indonesia dengan 12 bentuk. Angka, rupiah, dan singkatan umum dibaca sebagai kata.

- **Suara komputer:** dipakai bila browser punya suara Indonesia. Edge biasanya punya.
- **Rekaman sendiri:** mulut diluruskan ke bagian yang bersuara. Paling pas bila jeda di rekaman sama banyak dengan tanda baca di teks. Rekaman tidak ikut tersimpan; yang disimpan hanya waktunya.
- **Raut:** berganti per kalimat dari kata kuncinya, misalnya "waduh" menjadi kaget. Bisa dimatikan.
- **Naskah:** tombol *Terapkan dan ucapkan* memutar baris dialog langsung.
- **Game:** dialog tersimpan menjadi klip `bicara_<nama>`. Untuk dialog yang disusun di dalam game, pakai *Unduh jadwal mulut* bersama klip `mulut_*` atau morph `viseme_*`.

Bunyi *e* pada "enak" dan "emas" ditebak dari awal katanya, jadi sesekali bisa keliru.

## Ekspor GLB

| Pilihan | Isi |
|---|---|
| Mode `detail` | Mesh penuh, untuk render |
| Mode `game` | Sekitar 50 sampai 80 ribu segitiga, bahan digabung |
| Pose dasar | A-pose atau T-pose |
| Nama tulang | Indonesia, Godot, Mixamo, atau VRM |

Tiap GLB diperiksa sebelum diunduh: telapak di y = 0, tanpa NaN, bobot tulang ternormalisasi, nama unik, trek animasi utuh, dan skala 1 unit = 1 meter. Gerak kerudung dipanggang ke 100 tulang bantu, sehingga tokoh berhijab punya 182 tulang.

## Isi proyek

| Berkas | Isi |
|---|---|
| `src/data/tokoh/*.json` | Resep tokoh |
| `src/inti/sdf.js` | Pembentuk mesh mulus dari fungsi jarak, bobot tulang otomatis, bayangan celah |
| `src/inti/rig.js` | Patokan ukuran tubuh, 82 tulang bernama, IK lengan dan kaki, nama tulang Godot/Mixamo/VRM |
| `src/inti/bentuk.js` | Bentuk kepala, tangan, blus, rok, celemek, sepatu |
| `src/inti/kain.js` | Hijab: pola kain, lipatan, dan simulasi (gravitasi, regangan, tabrakan) |
| `src/inti/wajah.js` | Mata berkelopak, alis, mulut, tahi lalat, kacamata |
| `src/inti/aksesori.js` | Tas, tali, dan pita; mengikuti kain dan badan, menghindari lengan |
| `src/inti/sendi.js` | Batas sudut dan geseran Atur Sendi |
| `src/inti/resep.js` | Pemeriksaan dan pelengkapan resep lama |
| `src/inti/ekspor.js`, `src/zip.js` | Ekspor GLB dan pembungkus ZIP |
| `src/inti/muka.js` | Tulang dan otot muka |
| `src/inti/bicara.js`, `src/bicara-panel.js` | Teks dialog menjadi gerak mulut; tab Bicara |
| `src/inti/praterbang.js` | Perapian dan pemeriksaan GLB |
| `mcp/` | Server MCP, perender, dan pemasang untuk agent |
| `src/panel.js` | Tab kustomisasi |
| `src/inti/tokoh.js` | Perakit resep menjadi tokoh |
| `src/inti/pose.js`, `ekspresi.js` | Pose, animasi, transisi, ekspresi |
| `src/inti/panggung.js` | Cahaya, lantai, kamera, latar |
| `tests/` | Pemeriksaan otomatis (Python + Playwright) |

## Skema resep `savosaren.aset/1`

Satuan meter. Semua angka di `tubuh` adalah pengali; 1 berarti ukuran baku.

| Bidang | Arti |
|---|---|
| `skema`, `jenis` | Versi skema; jenis aset `tokoh` (nanti juga `lokasi`, `properti`) |
| `id`, `nama`, `peran`, `tag` | Identitas |
| `versi`, `terkunci` | Nomor versi desain dan status kunci |
| `tubuh` | `tinggi`, `lebarBadan`, `ukuranKepala`, `panjangTorso`, `panjangLengan`, `panjangKaki`, `ukuranTangan`, `ukuranKaki` |
| `wajah` | `kulit`, `rona`, `pipi`, `dagu`, `hidung`, `mata`, `alis`, `mulut`, `tahiLalat[]`, `kacamata` |
| `rambut` | `gaya`, `warna`, warna pelengkap |
| `kostum` | Slot `baju`, `luaran`, `bawahan`, `sepatu`; tiap slot punya `jenis` dan warna |
| `kostum.tas` | `aktif`, `sisi` (`kiri`/`kanan`), `warna`, `warnaTali` |
| `kostum.pita` | `aktif`, `letak` (`dada`/`kerudung`), `warna` |
| `poseKustom[]` | `id`, `nama`, `dasar` (pose bawaan), `geser` (derajat x, y, z per sendi) |
| `geser` | Geseran sendi yang sedang dipakai tetapi belum dinamai |
| `pose`, `ekspresi` | Keadaan awal |
| `aturan` | `ciriWajib[]`, `tidakBolehBerubah[]` |
| `riwayat[]` | Catatan perubahan tiap versi desain |
| `catatan` | Teks bebas |

Resep yang sama selalu menghasilkan mesh yang sama persis (diuji lewat sidik SHA-256).

Resep yang dibuka selalu diperiksa: bidang yang hilang atau salah diisi nilai resmi dan jumlahnya ditampilkan. Resep tanpa `tas`/`pita` dibuka dengan keduanya mati.

## Hijab sebagai kain

Hijab adalah satu lembar kain: 4.800 titik simulasi, digambar pada kisi empat kali lebih rapat. Tiap frame kain ditarik gravitasi, ditahan benangnya, dan didorong keluar dari kepala, badan, lengan, serta tangan.

- **Pola:** `tinggiTepi` mengatur seberapa jauh kain menutup dada, bahu, dan punggung.
- **Lipatan:** `lilit` (gulungan bawah dagu), `kipas` (tarikan di dada), `jumbai` (tepi bawah).
- **Kelenturan:** `kaku` mengatur seberapa kuat kain mengikuti tulang.

Potret dan pergantian pose seketika selalu memulai kain dari pola awal, sehingga hasilnya dapat diulang. Saat animasi berjalan, posisi kain bergantung pada gerak sebelumnya, seperti kain asli.

GLB tidak membawa simulasi. Gerak hijab tiap klip dipanggang ke tulang bantu `kain_*` (`src/inti/ekspor.js`).

## Menambah pose atau ekspresi

- **Pose:** tambahkan entri di `POSE` (`src/inti/pose.js`). Lengan bisa memakai sudut (`atas`, `bawah`, `tangan` dalam derajat) atau sasaran IK (`ik`, `siku`). Kaki selalu IK sehingga telapak menapak.
- **Ekspresi:** tambahkan entri di `EKSPRESI` (`src/inti/ekspresi.js`). Isi hanya angka yang berbeda dari `DASAR`.

Tombol dan gambar mininya muncul otomatis.

## Pemeriksaan

```bash
npm run build
python3 tests/periksa.py
python3 tests/tembus.py
python3 tests/simpan.py
python3 tests/potret.py tests/keluaran/cek.jpg lari:kaget:-90 duduk:senang:180
```

`periksa.py` juga mengukur kain: `tembus mm / regangan rata-rata % / regangan maksimum %` per pose. `hidup.py` memotret kain di tengah transisi.

`potret.py` menerima `pose:ekspresi:sudut:fokus:waktu`.

## Godot dan video

Tombol **Unduh GLB** menghasilkan satu berkas siap pakai: pivot di kaki (Y=0), tinggi sekitar 1,45 m, satu rangka 82 tulang bernama Indonesia (`lengan_atas_kiri`), dan klip berikut.

- Pose: `santai`, `jalan`, `lari`, dan seterusnya, termasuk pose kustom.
- Ekspresi: `ekspresi_senang`, `ekspresi_marah`, dan seterusnya. Klip ekspresi hanya menggerakkan wajah, jadi bisa dicampur dengan klip pose.

Di Godot: seret GLB ke folder proyek, buka sebagai scene, lalu putar klip dari `AnimationPlayer`. Untuk pose + ekspresi bersamaan, pakai `AnimationTree` dengan `Add2`/`Blend2` atau dua `AnimationPlayer`. Setel klip ke mode berulang (loop) di tab Import.

Gerak hijab di GLB sudah dipanggang per klip; tali dan tas mengikuti tulang. Bangku pose duduk tidak ikut. Di halaman artifact, GLB dibungkus ZIP karena halaman itu menolak berkas `.glb`.

## Rencana

1. **Fase 2:** undo/redo, penyimpanan IndexedDB, thumbnail 3D di Perpustakaan, lineup dengan penggaris cm.
2. **Fase 3:** soket aksesori `.glb`, turnaround sheet di panel, lensa dan toon, status produksi, perbandingan versi.
3. Sesudahnya: aset `lokasi` dan `properti` dengan amplop resep yang sama.

## Lisensi

Kode, tokoh bawaan, dan berkas di `hasil` serta `promo` memakai [lisensi MIT](LICENSE).

Pustaka yang dipakai tetap memakai lisensinya sendiri, antara lain Three.js dan meshoptimizer (MIT) serta fon Plus Jakarta Sans (SIL OFL 1.1).
