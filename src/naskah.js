// Panel "Pakai di Naskah" lokal (tanpa API): deteksi tokoh perpustakaan dari naskah/storyboard,
// tandai nama baru yang belum punya aset, sarankan pose + ekspresi, dan hasilkan daftar shot konsisten.
import { POSE } from './inti/pose.js';
import { EKSPRESI } from './inti/ekspresi.js';

const el = (tag, isi = {}, ...anak) => {
  const e = document.createElement(tag);
  for (const k in isi) k in e ? (e[k] = isi[k]) : e.setAttribute(k, isi[k]);
  e.append(...anak);
  return e;
};

const CONTOH_NASKAH = `ADEGAN 1 — WARUNG BU RATMI (PAGI)
Bu Ratmi: (tersenyum ramah, melambai) Mari mampir, Mas Bambang! Lauk hangat baru matang!
Mas Bambang: (tertawa, siap kerja) Siap Bu, habis ini saya dorong gerobak bakso ke depan kampus.
Bang Jaka: (lari terburu-buru, kaget) Bu, pesanan nasi goreng dua bungkus sudah jadi? Pelanggan nunggu!
Nadia: (berpikir, bingung) Wah ramai banget pagi ini. Mbak Rina belum datang ya?
dr. Sinta: (percaya diri, menunjuk papan) Jangan lupa minum air putih ya semuanya!`;

const ATURAN_POSE = [
  ['lari', /\b(lari|berlari|terburu|ngebut|kejar)\b/i],
  ['jalan', /\b(jalan|berjalan|melangkah|datang|pergi|dorong)\b/i],
  ['duduk', /\b(duduk|istirahat|nongkrong|makan|minum)\b/i],
  ['melambai', /\b(lambai|melambai|sapa|halo|mari|dadah)\b/i],
  ['menunjuk', /\b(tunjuk|menunjuk|arahkan|lihat itu|papan)\b/i],
  ['berpikir', /\b(pikir|berpikir|renung|bingung|hmm|kira-kira)\b/i],
  ['kaget', /\b(kaget|terkejut|astaga|waduh|hah)\b/i],
  ['tertawa', /\b(tawa|tertawa|ngakak|haha|hehe)\b/i],
  ['sedih', /\b(sedih|murung|kecewa|menangis|lemas)\b/i],
  ['siapKerja', /\b(siap|kerja|masak|bikin|racik|semangat)\b/i],
  ['percayaDiri', /\b(percaya diri|mantap|bangga|tegas|yakin)\b/i],
];

const ATURAN_EKSPRESI = [
  ['tertawa', /\b(tawa|tertawa|ngakak|haha|hehe|gembira)\b/i],
  ['kaget', /\b(kaget|terkejut|astaga|waduh|hah|!)\b/i],
  ['marah', /\b(marah|kesal|geram|bentak|jangan begitu)\b/i],
  ['bingung', /\b(bingung|heran|tanya|kenapa|\?)\b/i],
  ['sedih', /\b(sedih|murung|maaf|kasihan|kecewa)\b/i],
  ['mengantuk', /\b(ngantuk|mengantuk|lelah|capek|tidur)\b/i],
  ['percayaDiri', /\b(percaya diri|mantap|tegas|siap|tenang)\b/i],
  ['senang', /\b(senyum|tersenyum|ramah|senang|terima kasih|mari)\b/i],
];

// Petunjuk dalam kurung didahulukan; kata di dialog hanya dipakai bila petunjuknya tidak dikenali.
function tebak(teks, aturan, bawaan) {
  const petunjuk = [...teks.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]).join(', '), dialog = teks.replace(/\([^)]*\)/g, ' ');
  for (const bagian of [petunjuk, dialog]) for (const [id, rx] of aturan) if (rx.test(bagian)) return id;
  return bawaan;
}

export function analisisNaskah(teks, daftarTokoh) {
  const baris = String(teks || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const dipakai = new Map(); // id -> tokoh
  const belumAda = new Set();
  const shots = [];

  // Siapkan regex nama tokoh di perpustakaan (termasuk nama pendek)
  const polaTokoh = daftarTokoh.map((t) => {
    const bagian = t.nama.split(/\s+/).filter((w) => w.length > 2 && !/^(bu|pak|mas|bang|mbah|dr\.?)$/i.test(w));
    const varian = [t.nama, ...bagian].map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return { tokoh: t, rx: new RegExp(`\\b(${varian.join('|')})\\b`, 'i') };
  });

  // Pola calon nama tokoh baru (misal "Mbak Rina", "Pak Lurah", atau pembicara di depan tanda ":")
  const rxPanggilan = /\b((?:Bu|Pak|Mas|Mbak|Bang|Mbah|Dokter|dr\.)\s+[A-Z][a-z]{2,18})\b/g;

  let noShot = 1;
  for (const b of baris) {
    // Deteksi pembicara sebelum ":"
    const mDialog = b.match(/^([A-Za-z.\s]{2,28}):\s*(.+)$/);
    const cocokBaris = [];
    for (const p of polaTokoh) {
      if (p.rx.test(b)) {
        dipakai.set(p.tokoh.id, p.tokoh);
        cocokBaris.push(p.tokoh);
      }
    }
    if (mDialog) {
      const pembicara = mDialog[1].trim(), isi = mDialog[2].trim();
      const target = polaTokoh.find((p) => p.rx.test(pembicara))?.tokoh ?? null;
      if (target) {
        const pose = tebak(isi, ATURAN_POSE, target.pose || 'santai');
        const ekspresi = tebak(isi, ATURAN_EKSPRESI, target.ekspresi || 'senang');
        shots.push({ no: noShot++, tokoh: target, dialog: isi, pose, ekspresi });
      } else if (!/^(adegan|scene|latar|narator|catatan|cut)/i.test(pembicara)) {
        belumAda.add(pembicara);
      }
    }
    for (const m of b.matchAll(rxPanggilan)) {
      const kandidat = m[1].trim();
      if (!polaTokoh.some((p) => p.rx.test(kandidat))) belumAda.add(kandidat);
    }
  }

  return {
    dipakai: [...dipakai.values()],
    belumAda: [...belumAda],
    shots,
  };
}

export function bukaModalNaskah({ daftarTokoh, saatTerapkanShot, saatBuatTokohBaru, kabar }) {
  const lama = document.querySelector('#modal-naskah'); if (lama) lama.remove();
  const area = el('textarea', { rows: 6, value: CONTOH_NASKAH, placeholder: 'Tempel naskah dialog atau storyboard di sini…' });
  const hasilBox = el('div', { className: 'naskah-hasil' });

  const jalankan = () => {
    const h = analisisNaskah(area.value, daftarTokoh());
    hasilBox.replaceChildren();

    // 1. Tokoh wajib pakai ulang
    const secPakai = el('div', { className: 'naskah-blok' },
      el('h4', {}, `Tokoh Perpustakaan Terdeteksi (${h.dipakai.length}) — Pakai Ulang`),
      ...(h.dipakai.length ? h.dipakai.map((t) => el('div', { className: 'naskah-tokoh' },
        el('div', {},
          el('strong', {}, `${t.nama} `),
          el('small', {}, `v${t.versi}${t.terkunci ? ' 🔒 Terkunci' : ' · Draf'} — ${t.peran}`),
          el('div', { className: 'naskah-ciri' }, (t.aturan?.ciriWajib || []).slice(0, 2).join(' · ') || 'Belum ada ciri wajib')
        ),
        el('button', { type: 'button', className: 'kecil', onclick: () => { modal.remove(); saatTerapkanShot(t.id, t.pose, t.ekspresi); } }, 'Buka')
      )) : [el('p', { className: 'kosong' }, 'Belum ada tokoh perpustakaan yang disebut dalam teks.')])
    );

    // 2. Tokoh baru belum punya aset
    const secBaru = el('div', { className: 'naskah-blok' },
      el('h4', {}, `Nama Baru Belum Punya Aset (${h.belumAda.length})`),
      ...(h.belumAda.length ? h.belumAda.map((nama) => el('div', { className: 'naskah-tokoh baru' },
        el('span', {}, el('strong', {}, nama), ' — belum ada di perpustakaan'),
        el('button', { type: 'button', className: 'kecil utama', onclick: () => { modal.remove(); saatBuatTokohBaru(nama); } }, '+ Buat Tokoh')
      )) : [el('p', { className: 'kosong' }, 'Semua tokoh di naskah sudah punya aset resmi.')])
    );

    // 3. Daftar Shot
    const teksEkspor = [
      '=== DAFTAR SHOT & CHECKLIST KONSISTENSI SAVOSAREN ===',
      `Tokoh dipakai ulang: ${h.dipakai.map((t) => `${t.nama} (v${t.versi})`).join(', ') || '-'}`,
      `Tokoh baru perlu dibuat: ${h.belumAda.join(', ') || '-'}`,
      '',
      ...h.shots.map((s) => `Shot #${s.no} | ${s.tokoh.nama} (v${s.tokoh.versi}) | Pose: ${POSE[s.pose]?.label ?? s.pose} | Ekspresi: ${EKSPRESI[s.ekspresi]?.label ?? s.ekspresi}\n   "${s.dialog}"`),
    ].join('\n');

    const secShot = el('div', { className: 'naskah-blok' },
      el('div', { className: 'naskah-shot-atas' },
        el('h4', {}, `Daftar Shot Disarankan (${h.shots.length})`),
        el('button', { type: 'button', className: 'kecil', onclick: async () => { try { await navigator.clipboard.writeText(teksEkspor); kabar('Daftar shot disalin ke papan klip'); } catch { kabar('Gagal menyalin'); } } }, 'Salin Daftar Shot')
      ),
      ...(h.shots.length ? h.shots.map((s) => el('div', { className: 'naskah-shot' },
        el('div', {},
          el('strong', {}, `#${s.no} ${s.tokoh.nama}`),
          el('span', { className: 'tag-shot' }, `${POSE[s.pose]?.label ?? s.pose} · ${EKSPRESI[s.ekspresi]?.label ?? s.ekspresi}`),
          el('p', {}, s.dialog)
        ),
        el('button', { type: 'button', className: 'kecil utama', onclick: () => { modal.remove(); saatTerapkanShot(s.tokoh.id, s.pose, s.ekspresi, s.dialog); } }, 'Terapkan dan ucapkan')
      )) : [el('p', { className: 'kosong' }, 'Tulis baris dialog format "Nama: dialog…" untuk memunculkan shot otomatis.')])
    );

    hasilBox.append(secPakai, secBaru, secShot);
  };

  const modal = el('div', { id: 'modal-naskah', className: 'modal-latar', onclick: (e) => { if (e.target === modal) modal.remove(); } },
    el('div', { className: 'modal-kotak lebar' },
      el('div', { className: 'modal-kepala' },
        el('h3', {}, 'Pakai di Naskah (Pemeriksa Konsistensi Lokal)'),
        el('button', { type: 'button', className: 'tutup', onclick: () => modal.remove() }, '✕')
      ),
      el('p', { className: 'petunjuk' }, 'Tempel naskah dialog atau rencana adegan. Studio otomatis mendeteksi tokoh perpustakaan yang harus dipakai ulang dan menyarankan pose serta ekspresinya.'),
      area,
      el('div', { className: 'modal-aksi kiri' },
        el('button', { type: 'button', className: 'utama', onclick: jalankan }, 'Analisis Naskah'),
        el('button', { type: 'button', onclick: () => { area.value = CONTOH_NASKAH; jalankan(); } }, 'Muat Contoh')
      ),
      hasilBox
    )
  );
  document.body.append(modal);
  jalankan();
}
