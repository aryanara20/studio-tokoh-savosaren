// Panel kanan: 8 tab kustomisasi (Tokoh, Tubuh, Wajah, Rambut, Baju, Aksesori, Sendi, Aturan)
// + Preset postur cepat + Kunci Desain + Riwayat Versi + Buku Tokoh otomatis.
import { SENDI } from './inti/sendi.js';
import { POSE, LABEL_TANGAN } from './inti/pose.js';
import { EKSPRESI, OTOT } from './inti/ekspresi.js';
import { GAYA_RAMBUT } from './inti/rambut.js';
import { LEHER_JENIS, PROPERTI_TANGAN } from './inti/properti.js';
import {
  BAJU_JENIS, LUARAN_JENIS, BAWAHAN_JENIS, SEPATU_JENIS,
  BENTUK_WAJAH, BENTUK_MATA, BENTUK_HIDUNG, AKSESORI_TELINGA, AKSESORI_TANGAN, AKSESORI_MUKA, GAYA_KUMIS, BENTUK_KACAMATA, JENIS_TAS, GENDER_OPSI,
  buatBukuTokoh,
} from './inti/resep.js';

const g = (jalur, label, min, maks, langkah = 0.01) => ({ t: 'geser', jalur, label, min, maks, langkah });
const w = (jalur, label, palet) => ({ t: 'warna', jalur, label, palet });
const s = (jalur, label) => ({ t: 'saklar', jalur, label });
const p = (jalur, label, opsi) => ({ t: 'pilih', jalur, label, opsi });
const h = (label) => ({ t: 'judul', label });

const KAIN = ['#efdcba', '#1f8580', '#e0a02f', '#a5402f', '#4d6b3c', '#34527d', '#7c4a78', '#2a2d34'];
const RAMBUT_PALET = ['#201713', '#3b261b', '#5e3c24', '#8d8580', '#d8d4ce', '#efdcba', '#7f9682', '#1c7a49'];
const KULIT_PALET = ['#f0c49c', '#e3b085', '#dba277', '#c4875a', '#a66a42', '#8c5636', '#693f25'];

const PRESET_TUBUH = {
  ramping: { label: 'Ramping', v: { tinggi: 1.0, lebarBadan: 0.90, bahu: 0.94, pinggul: 0.96, perut: 0.90, ukuranKepala: 1.0 } },
  sedang: { label: 'Sedang', v: { tinggi: 1.0, lebarBadan: 1.02, bahu: 1.0, pinggul: 1.0, perut: 1.0, ukuranKepala: 1.0 } },
  gempal: { label: 'Gempal', v: { tinggi: 1.0, lebarBadan: 1.15, bahu: 1.08, pinggul: 1.08, perut: 1.24, ukuranKepala: 0.98 } },
  tinggi: { label: 'Tinggi Tegap', v: { tinggi: 1.10, lebarBadan: 0.96, bahu: 1.12, pinggul: 0.95, perut: 0.94, ukuranKepala: 0.95 } },
  mungil: { label: 'Mungil', v: { tinggi: 0.87, lebarBadan: 0.88, bahu: 0.92, pinggul: 0.94, perut: 0.90, ukuranKepala: 1.07 } },
};

const RAMBUT_OPSI = Object.fromEntries(Object.entries(GAYA_RAMBUT).map(([k, v]) => [k, v.label]));

const TAB = {
  Tubuh: [
    g('tubuh.tinggi', 'Tinggi badan', 0.80, 1.22),
    g('tubuh.lebarBadan', 'Lebar badan', 0.85, 1.24),
    g('tubuh.bahu', 'Lebar bahu', 0.85, 1.25),
    g('tubuh.pinggul', 'Lebar pinggul', 0.85, 1.25),
    g('tubuh.perut', 'Volume perut', 0.85, 1.32),
    g('tubuh.ukuranKepala', 'Ukuran kepala', 0.88, 1.12),
    g('tubuh.panjangTorso', 'Panjang badan', 0.90, 1.16),
    g('tubuh.panjangLengan', 'Panjang lengan', 0.90, 1.14),
    g('tubuh.panjangKaki', 'Panjang kaki', 0.86, 1.20),
    g('tubuh.ukuranTangan', 'Ukuran tangan', 0.85, 1.20),
    g('tubuh.ukuranKaki', 'Ukuran kaki', 0.88, 1.15),
  ],
  Wajah: [
    p('wajah.bentuk', 'Bentuk wajah', BENTUK_WAJAH),
    w('wajah.kulit', 'Kulit', KULIT_PALET),
    g('wajah.pipi', 'Pipi', 0.85, 1.15),
    g('wajah.dagu', 'Dagu', 0.75, 1.35),
    p('wajah.bentukHidung', 'Bentuk hidung', BENTUK_HIDUNG),
    g('wajah.hidung', 'Ukuran hidung', 0.75, 1.45),
    g('wajah.telinga', 'Ukuran telinga', 0.75, 1.45),
    g('wajah.rona', 'Rona pipi', 0, 1.4),
    g('wajah.kerutan', 'Kerutan usia', 0, 1.0, 0.05),
    h('Mata, Alis & Mulut'),
    p('wajah.mata.bentuk', 'Bentuk mata', BENTUK_MATA),
    s('wajah.buluMata', 'Bulu mata lentik'),
    g('wajah.mata.ukuran', 'Ukuran mata', 0.82, 1.15),
    g('wajah.mata.jarak', 'Jarak mata', 0.075, 0.092, 0.001),
    w('wajah.mata.warna', 'Mata', ['#5b3320', '#2e1c14', '#7a4a22', '#4f5a34', '#3d5a73']),
    g('wajah.alis.tebal', 'Tebal alis', 0.6, 1.7),
    w('wajah.alis.warna', 'Alis', ['#3a2118', '#1d1411', '#6b4326', '#d2cec8']),
    g('wajah.mulut.tebal', 'Tebal bibir', 0.6, 1.8),
    w('wajah.mulut.warnaBibir', 'Bibir', ['#a34a40', '#c05a55', '#8a352f', '#b06a55']),
    h('Kumis & Kacamata'),
    p('wajah.kumis.gaya', 'Kumis / jenggot', GAYA_KUMIS),
    w('wajah.kumis.warna', 'Warna kumis', ['#211510', '#3a2118', '#5c4b42', '#d9d6d0']),
    s('wajah.kacamata.aktif', 'Pakai kacamata'),
    p('wajah.kacamata.bentuk', 'Bentuk kacamata', BENTUK_KACAMATA),
    w('wajah.kacamata.warna', 'Bingkai', ['#7a3b1d', '#1f1a18', '#c4963b', '#8f2f2a']),
  ],
  Rambut: [
    p('rambut.gaya', 'Gaya rambut / penutup', RAMBUT_OPSI),
    w('rambut.warna', 'Warna utama', RAMBUT_PALET),
    w('rambut.bros', 'Bros / aksen / list', ['#d8a23a', '#c9ccd2', '#d94e43', '#1f242b', '#785024']),
  ],
  Baju: [
    h('Atasan'),
    p('kostum.baju.jenis', 'Model baju', BAJU_JENIS),
    w('kostum.baju.warna', 'Warna baju', KAIN),
    w('kostum.baju.warnaList', 'List / motif / kerah', KAIN),
    h('Luaran'),
    p('kostum.luaran.jenis', 'Model luaran', LUARAN_JENIS),
    w('kostum.luaran.warna', 'Warna luaran', KAIN),
    w('kostum.luaran.warnaList', 'Tepi / strip', KAIN),
    h('Bawahan'),
    p('kostum.bawahan.jenis', 'Model bawahan', BAWAHAN_JENIS),
    w('kostum.bawahan.warna', 'Warna bawahan', KAIN),
    w('kostum.bawahan.warnaMotif', 'Motif batik / sarung'),
    w('kostum.bawahan.warnaAksen', 'Aksen batik / sarung'),
    h('Alas Kaki'),
    p('kostum.sepatu.jenis', 'Model sepatu', SEPATU_JENIS),
    w('kostum.sepatu.warna', 'Warna sepatu', KAIN),
    w('kostum.sepatu.warnaSol', 'Sol'),
    w('kostum.sepatu.warnaKausKaki', 'Kaus kaki'),
  ],
  Aksesori: [
    h('Tas'),
    s('kostum.tas.aktif', 'Pakai tas'),
    p('kostum.tas.jenis', 'Jenis tas', JENIS_TAS),
    p('kostum.tas.sisi', 'Letak selempang', { kiri: 'Pinggul kiri', kanan: 'Pinggul kanan' }),
    w('kostum.tas.warna', 'Warna tas', KAIN),
    w('kostum.tas.warnaTali', 'Warna tali', KAIN),
    h('Pita'),
    s('kostum.pita.aktif', 'Pakai pita'),
    p('kostum.pita.letak', 'Letak', { dada: 'Dada', kerudung: 'Bawah dagu' }),
    w('kostum.pita.warna', 'Warna pita', KAIN),
    h('Leher & Properti Tangan'),
    p('kostum.leher.jenis', 'Aksesori leher', LEHER_JENIS),
    w('kostum.leher.warna', 'Warna leher', ['#f2e7d0', '#c95b3c', '#223447', '#c9a76a', '#8c2d25']),
    p('kostum.propertiKiri', 'Benda tangan kiri', PROPERTI_TANGAN),
    p('kostum.propertiKanan', 'Benda tangan kanan', PROPERTI_TANGAN),
    p('tangan.kiri', 'Bentuk tangan kiri', LABEL_TANGAN),
    p('tangan.kanan', 'Bentuk tangan kanan', LABEL_TANGAN),
    h('Telinga, Pergelangan & Muka'),
    p('kostum.telinga.jenis', 'Aksesori telinga', AKSESORI_TELINGA),
    w('kostum.telinga.warna', 'Warna aksesori telinga', ['#d8a23a', '#c9ccd2', '#24262b', '#d94e43', '#34527d']),
    p('kostum.pergelangan.jenis', 'Pergelangan', AKSESORI_TANGAN),
    p('kostum.pergelangan.sisi', 'Dipakai di', { kiri: 'Tangan kiri', kanan: 'Tangan kanan' }),
    w('kostum.pergelangan.warna', 'Warna pergelangan', ['#2a2d34', '#8a4526', '#d8a23a', '#c9ccd2', '#d94e43']),
    p('kostum.muka.jenis', 'Penutup muka', AKSESORI_MUKA),
    w('kostum.muka.warna', 'Warna penutup muka', ['#8fb4c8', '#f2efe6', '#24262b', '#d98a9a']),
  ],
};

export const ambil = (o, jalur) => jalur.split('.').reduce((a, k) => a?.[k], o);
export const taruh = (o, jalur, v) => { const k = jalur.split('.'), z = k.pop(); k.reduce((a, b) => (a[b] ??= {}), o)[z] = v; };
const el = (tag, isi = {}, ...anak) => { const e = document.createElement(tag); for (const k in isi) k in e ? (e[k] = isi[k]) : e.setAttribute(k, isi[k]); e.append(...anak); return e; };
const angka = (v, n = 2) => Number(v ?? 0).toFixed(n).replace('.', ',');

export function buatPanel({
  resep, resmi, ubah, ubahMeta, geser, saatGeser, simpanPose, hapusPose,
  bicara, muka, dasarMuka, saatMuka, simpanEkspresi, hapusEkspresi, angin, saatAngin,
  saatKunci, saatVersiBaru, saatBukaSnapshot, saatModeSeret, modeSeret, kabar,
}) {
  const wTab = document.querySelector('#tab'), wIsi = document.querySelector('#isi');
  let aktif = 'Tubuh', sendi = 'kepala';
  const nama = ['Tokoh', ...Object.keys(TAB), 'Mimik', 'Bicara', 'Sendi', 'Aturan'];

  const terkunci = () => !!resep().terkunci;

  const bannerKunci = () => el('div', { className: 'pita-kunci' },
    el('span', {}, '🔒 Desain terkunci. Pose, ekspresi, dan Atur Sendi tetap bebas.'),
    el('button', { type: 'button', className: 'kecil', onclick: () => { saatKunci(false); gambar(); } }, 'Buka Kunci')
  );

  const baris = (d) => {
    const id = 'f-' + (d.jalur ?? d.label).replace(/\W/g, '-');
    if (d.t === 'judul') return el('h3', {}, d.label);
    const v = ambil(resep(), d.jalur);
    const dis = terkunci();
    if (d.t === 'geser') {
      const n = d.langkah < 0.01 ? 3 : 2, val = Number.isFinite(v) ? v : d.min;
      const o = el('output', {}, angka(val, n));
      const i = el('input', {
        type: 'range', id, min: d.min, max: d.maks, step: d.langkah, value: val, disabled: dis,
        oninput: () => { o.textContent = angka(+i.value, n); },
        onchange: () => ubah(d.jalur, +i.value),
      });
      return el('div', { className: 'baris' }, el('label', { htmlFor: id }, d.label, o), i);
    }
    if (d.t === 'saklar') {
      const i = el('input', { type: 'checkbox', id, checked: v !== false && v !== undefined || (v === undefined), disabled: dis, onchange: () => ubah(d.jalur, i.checked) });
      return el('div', { className: 'baris datar' }, el('label', { htmlFor: id }, d.label), i);
    }
    if (d.t === 'pilih') {
      const i = el('select', { id, disabled: dis, onchange: () => ubah(d.jalur, i.value) },
        ...Object.entries(d.opsi).map(([k, l]) => el('option', { value: k, selected: k === v }, l)));
      return el('div', { className: 'baris datar' }, el('label', { htmlFor: id }, d.label), i);
    }
    const colVal = typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : '#888888';
    const i = el('input', { type: 'color', id, value: colVal, disabled: dis, oninput: () => ubah(d.jalur, i.value, true), onchange: () => ubah(d.jalur, i.value) });
    return el('div', { className: 'baris datar' },
      el('label', { htmlFor: id }, d.label),
      el('span', { className: 'palet' }, ...(d.palet ?? []).map((c) => el('button', {
        type: 'button', title: c, disabled: dis, 'aria-label': `${d.label} ${c}`, style: `background:${c}`,
        onclick: () => { i.value = c; ubah(d.jalur, c); },
      }))),
      i
    );
  };

  function gambarTokohTab() {
    const r = resep(), dis = terkunci();
    if (dis) wIsi.append(bannerKunci());
    const nIn = el('input', { type: 'text', value: r.nama, maxLength: 40, disabled: dis, onchange: () => ubahMeta('nama', nIn.value.trim() || r.nama) });
    const pIn = el('input', { type: 'text', value: r.peran, maxLength: 50, disabled: dis, onchange: () => ubahMeta('peran', pIn.value.trim() || r.peran) });
    const gSel = el('select', { disabled: dis, onchange: () => ubahMeta('gender', gSel.value) }, ...Object.entries(GENDER_OPSI).map(([k, l]) => el('option', { value: k, selected: k === (r.gender || 'wanita') }, l)));
    const tIn = el('input', { type: 'text', value: (r.tag || []).join(', '), placeholder: 'warung, hijab, ibu', disabled: dis, onchange: () => ubahMeta('tag', tIn.value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)) });
    const cIn = el('textarea', { rows: 3, value: r.catatan || '', placeholder: 'Kepribadian, cara bicara, latar belakang…', disabled: dis, onchange: () => ubahMeta('catatan', cIn.value) });
    wIsi.append(
      el('div', { className: 'baris' }, el('label', {}, 'Nama tokoh'), nIn),
      el('div', { className: 'baris' }, el('label', {}, 'Peran / profesi'), pIn),
      el('div', { className: 'baris datar' }, el('label', {}, 'Gender'), gSel),
      el('div', { className: 'baris' }, el('label', {}, 'Tag (pisah koma)'), tIn),
      el('div', { className: 'baris' }, el('label', {}, 'Catatan karakter'), cIn),
      el('div', { className: 'dua' },
        el('button', { type: 'button', className: r.terkunci ? '' : 'utama', onclick: () => { saatKunci(!r.terkunci); gambar(); } }, r.terkunci ? '🔓 Buka Kunci Desain' : '🔒 Kunci Desain'),
        el('button', { type: 'button', onclick: () => { aktif = 'Aturan'; gambar(); } }, 'Buku Tokoh & Versi')
      )
    );
  }

  function gambarMimik() { // geseran otot muka di atas ekspresi yang sedang dipakai
    const M = muka(); wIsi.append(el('p', { className: 'petunjuk' }, `Geseran di atas ekspresi ${EKSPRESI[dasarMuka()].label.toLowerCase()}. Kulit, bibir, alis, kumis, dan kacamata ikut bergerak.`));
    for (const [k, [label, min, maks]] of Object.entries(OTOT)) {
      const der = maks > 3, tulis = (x) => (der ? `${Math.round(x)}°` : angka(x)), o = el('output', {}, tulis(M[k] ?? 0));
      const i = el('input', { type: 'range', id: `muka-${k}`, min, max: maks, step: der ? 1 : 0.05, value: M[k] ?? 0, oninput: () => { o.textContent = tulis(+i.value); saatMuka(k, Math.abs(+i.value) < 1e-6 ? 0 : +i.value); } });
      wIsi.append(el('div', { className: 'baris' }, el('label', { htmlFor: i.id }, label, o), i));
    }
    const n = el('input', { type: 'text', id: 'nama-ekspresi', maxLength: 40, placeholder: 'Nama ekspresi baru…' });
    wIsi.append(el('div', { className: 'dua' }, el('button', { type: 'button', id: 'reset-muka', onclick: () => { saatMuka(null); gambar(); } }, 'Reset mimik')),
      el('form', { className: 'simpan-pose', onsubmit: (e) => { e.preventDefault(); if (!n.value.trim()) { n.focus(); return; } simpanEkspresi(n.value.trim()); gambar(); } }, n, el('button', { type: 'submit', className: 'utama' }, 'Simpan sebagai ekspresi')));
    const K = resep().ekspresiKustom ?? [];
    if (K.length) wIsi.append(el('h3', {}, 'Ekspresi tersimpan'), ...K.map((k) => el('div', { className: 'baris datar' }, el('span', {}, k.nama, el('small', {}, ` dari ${EKSPRESI[k.dasar].label}`)), el('button', { type: 'button', 'aria-label': `Hapus ekspresi ${k.nama}`, onclick: () => { hapusEkspresi(k.id); gambar(); } }, 'Hapus'))));
  }

  function gambarSendi() {
    const G = geser(), d = SENDI[sendi], v = G[sendi] ?? [0, 0, 0];
    const aktifSeret = modeSeret();
    wIsi.append(
      el('div', { className: 'kotak-seret' },
        el('div', {}, el('strong', {}, 'Seret titik kuning di 3D'), el('small', {}, 'Aktifkan rangka, lalu seret langsung bahu, siku, tangan, pinggul, lutut, atau kepala di panggung.')),
        el('button', { type: 'button', className: aktifSeret ? 'utama kecil' : 'kecil', onclick: () => { saatModeSeret(!aktifSeret); gambar(); } }, aktifSeret ? 'Seret 3D: Aktif' : 'Aktifkan Seret 3D')
      )
    );
    const pilih = el('select', { id: 'pilih-sendi', onchange: () => { sendi = pilih.value; gambar(); } },
      ...[['Badan', (k, q) => !q.jari && !/_(kiri|kanan)$/.test(k)], ['Sisi kiri', (k, q) => !q.jari && k.endsWith('_kiri')], ['Sisi kanan', (k, q) => !q.jari && k.endsWith('_kanan')], ['Jari tangan kiri', (k, q) => q.jari && k.endsWith('_kiri')], ['Jari tangan kanan', (k, q) => q.jari && k.endsWith('_kanan')]].map(([grup, uji]) => el('optgroup', { label: grup },
        ...Object.entries(SENDI).filter(([k, q]) => uji(k, q)).map(([k, q]) => el('option', { value: k, selected: k === sendi }, q.label + (G[k]?.some((x) => x) ? ' (diubah)' : ''))))));
    wIsi.append(el('div', { className: 'baris datar' }, el('label', { htmlFor: 'pilih-sendi' }, 'Sendi'), pilih));
    d.s.forEach((q, i) => {
      if (!q) return;
      const o = el('output', {}, `${Math.round(v[i])}°`);
      const r = el('input', {
        type: 'range', id: `sendi-${i}`, min: q[1], max: q[2], step: 1, value: v[i],
        oninput: () => { const n = [...(geser()[sendi] ?? [0, 0, 0])]; n[i] = +r.value; o.textContent = `${r.value}°`; saatGeser(sendi, n); },
      });
      wIsi.append(el('div', { className: 'baris' }, el('label', { htmlFor: r.id }, q[0], o), r));
    });
    const n = el('input', { type: 'text', id: 'nama-pose', maxLength: 40, placeholder: 'Nama pose baru…' });
    const f = el('form', { className: 'simpan-pose', onsubmit: (e) => { e.preventDefault(); if (!n.value.trim()) { n.focus(); return; } simpanPose(n.value.trim()); gambar(); } }, n, el('button', { type: 'submit', className: 'utama' }, 'Simpan sebagai pose'));
    wIsi.append(
      el('div', { className: 'dua' },
        el('button', { type: 'button', id: 'reset-sendi', onclick: () => { saatGeser(sendi, [0, 0, 0]); gambar(); } }, 'Reset sendi ini'),
        el('button', { type: 'button', id: 'reset-semua', onclick: () => { saatGeser(null); gambar(); } }, 'Reset semua')
      ),
      f
    );
    const K = resep().poseKustom;
    if (K.length) wIsi.append(el('h3', {}, 'Pose tersimpan'), ...K.map((k) => el('div', { className: 'baris datar' },
      el('span', {}, k.nama, el('small', {}, ` dari ${POSE[k.dasar].label}`)),
      el('button', { type: 'button', 'aria-label': `Hapus pose ${k.nama}`, onclick: () => { hapusPose(k.id); gambar(); } }, 'Hapus')
    )));
  }

  function gambarAturan() {
    const r = resep(), buku = buatBukuTokoh(r);
    // Kunci Desain
    wIsi.append(
      el('h3', {}, 'Kunci Desain & Versi'),
      el('div', { className: 'baris datar' },
        el('span', {}, el('strong', {}, `Status: ${r.terkunci ? '🔒 Terkunci' : 'Draf terbuka'}`), el('small', {}, ` · v${r.versi}`)),
        el('button', { type: 'button', className: r.terkunci ? '' : 'utama', onclick: () => { saatKunci(!r.terkunci); gambar(); } }, r.terkunci ? 'Buka Kunci' : 'Kunci Desain')
      )
    );
    // Simpan versi baru
    const cVer = el('input', { type: 'text', placeholder: 'Catatan perubahan versi ini…', maxLength: 80 });
    wIsi.append(
      el('form', { className: 'simpan-pose', onsubmit: (e) => { e.preventDefault(); saatVersiBaru(cVer.value.trim() || `Pembaruan v${r.versi + 1}`); cVer.value = ''; gambar(); } },
        cVer, el('button', { type: 'submit', className: 'utama' }, `Simpan Versi Baru (v${r.versi + 1})`)
      )
    );
    // Ciri Wajib
    wIsi.append(el('h3', {}, 'Ciri Wajib Tokoh'));
    const ciri = r.aturan?.ciriWajib ?? [];
    for (const [idx, c] of ciri.entries()) {
      wIsi.append(el('div', { className: 'baris datar ciri-item' },
        el('span', {}, `• ${c}`),
        el('button', { type: 'button', className: 'kecil', disabled: terkunci(), onclick: () => { const baru = ciri.filter((_, i) => i !== idx); ubahMeta('aturan.ciriWajib', baru); gambar(); } }, '✕')
      ));
    }
    if (!terkunci()) {
      const cBaru = el('input', { type: 'text', placeholder: 'Tambah ciri wajib baru…', maxLength: 80 });
      wIsi.append(el('form', { className: 'simpan-pose', onsubmit: (e) => { e.preventDefault(); if (!cBaru.value.trim()) return; ubahMeta('aturan.ciriWajib', [...ciri, cBaru.value.trim()]); cBaru.value = ''; gambar(); } }, cBaru, el('button', { type: 'submit' }, '+ Tambah Ciri')));
    }

    // Buku Tokoh otomatis
    wIsi.append(
      el('h3', {}, 'Buku Tokoh (Character Bible)'),
      el('div', { className: 'buku-kotak' },
        el('strong', {}, buku.judul),
        el('div', { className: 'buku-palet' }, ...buku.palet.map(([nm, hex]) => el('span', { className: 'chip-warna', title: `${nm}: ${hex}` }, el('i', { style: `background:${hex}` }), `${nm} ${hex.toUpperCase()}`))),
        el('small', {}, `Proporsi: ${buku.proporsi.join(' · ')}`),
        el('small', {}, `Penampilan: ${buku.identitas.join(' · ')}`),
        el('button', { type: 'button', className: 'kecil utama', onclick: async () => { try { await navigator.clipboard.writeText(buku.teksSalin); kabar('Buku Tokoh disalin ke papan klip'); } catch { kabar('Gagal menyalin'); } } }, 'Salin Buku Tokoh')
      )
    );

    // Riwayat Versi + buka snapshot
    wIsi.append(el('h3', {}, 'Riwayat Versi'));
    const snaps = r.snapshotVersi ?? [];
    for (const hItem of [...(r.riwayat ?? [])].reverse()) {
      const snap = snaps.find((s) => s.versi === hItem.versi);
      wIsi.append(el('div', { className: 'baris datar riwayat-item' },
        el('span', {}, el('strong', {}, `v${hItem.versi} `), el('small', {}, hItem.catatan)),
        ...(snap ? [el('button', { type: 'button', className: 'kecil', onclick: () => { saatBukaSnapshot(snap); gambar(); } }, 'Buka')] : [])
      ));
    }
  }

  const barisAngin = () => { const o = el('output', {}, `${angka(angin(), 1)} m/s`), i = el('input', { type: 'range', id: 'angin', min: 0, max: 8, step: 0.5, value: angin(), oninput: () => { saatAngin(+i.value); o.textContent = `${angka(+i.value, 1)} m/s`; } }); return el('div', { className: 'baris' }, el('label', { htmlFor: 'angin' }, 'Angin pada kain', o), i); };

  function gambar() {
    wTab.replaceChildren(...nama.map((n) => el('button', {
      type: 'button', role: 'tab', 'aria-selected': String(n === aktif), 'data-tab': n,
      onclick: () => { aktif = n; gambar(); wIsi.scrollTop = 0; },
    }, n)));
    wIsi.replaceChildren();
    if (aktif === 'Tokoh') return gambarTokohTab();
    if (aktif === 'Mimik') return gambarMimik();
    if (aktif === 'Bicara') return bicara().gambar(wIsi);
    if (aktif === 'Sendi') return gambarSendi();
    if (aktif === 'Aturan') return gambarAturan();
    if (terkunci()) wIsi.append(bannerKunci());
    if (aktif === 'Tubuh') {
      wIsi.append(
        el('h3', {}, 'Preset Postur Cepat'),
        el('div', { className: 'preset-bar' }, ...Object.values(PRESET_TUBUH).map((pr) => el('button', {
          type: 'button', className: 'kecil', disabled: terkunci(),
          onclick: () => { ubah(Object.entries(pr.v).map(([k, val]) => [`tubuh.${k}`, val])); gambar(); },
        }, pr.label)))
      );
    }
    wIsi.append(
      ...TAB[aktif].map(baris),
      ...(aktif === 'Rambut' && resep().rambut.gaya.startsWith('hijab') ? [barisAngin()] : []),
      el('div', { className: 'dua' }, el('button', {
        type: 'button', id: 'kembalikan', disabled: terkunci(),
        onclick: () => { const ac = resmi(); ubah(TAB[aktif].filter((d) => d.jalur).map((d) => [d.jalur, ambil(ac, d.jalur)])); gambar(); },
      }, 'Kembalikan tab ini ke resmi'))
    );
  }
  gambar();
  return {
    gambar,
    pilihSendi(k) { if (SENDI[k]) { sendi = k; aktif = 'Sendi'; gambar(); } },
    tabAktif: () => aktif, bukaTab(n) { aktif = n; gambar(); },
  };
}
