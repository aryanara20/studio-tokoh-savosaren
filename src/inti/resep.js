// Pelengkap & pemeriksa resep savosaren.aset/1.
// Resep lama (v1/v2 Bu Ratmi) dibuka apa adanya tanpa merusak tampilan; bidang baru diisi nilai netral.
import { TUBUH_BAKU } from './rig.js';
import { EKSPRESI, OTOT } from './ekspresi.js';
import { POSE, LABEL_TANGAN } from './pose.js';
import { SENDI } from './sendi.js';
import { GAYA_RAMBUT } from './rambut.js';
import { LEHER_JENIS, PROPERTI_TANGAN } from './properti.js';

const WARNA = /^#[0-9a-f]{6}$/i, salin = (o) => JSON.parse(JSON.stringify(o));

export const BAJU_JENIS = {
  'blus-panjang': 'Blus lengan panjang',
  kaos: 'Kaos lengan pendek',
  'kemeja-batik': 'Kemeja batik',
  'kemeja-kantor': 'Kemeja kantor',
  'jas-dokter': 'Jas dokter / lab',
  'baju-koki': 'Baju koki / warung',
  'baju-petani': 'Baju petani (3/4)',
  'seragam-pelajar': 'Seragam / kemeja pendek',
  'kaos-panjang': 'Kaos lengan panjang',
  polo: 'Kaos polo',
  koko: 'Baju koko',
  kebaya: 'Kebaya',
  gamis: 'Gamis panjang',
  hoodie: 'Hoodie',
};
export const LUARAN_JENIS = {
  tanpa: 'Tanpa luaran',
  celemek: 'Celemek bersaku',
  'jaket-ojol': 'Jaket ojol / kurir',
  'jas-hujan': 'Jas hujan',
  blazer: 'Blazer / jas',
  rompi: 'Rompi kerja',
  kardigan: 'Kardigan panjang',
  'jaket-bomber': 'Jaket bomber',
};
export const BAWAHAN_JENIS = {
  'rok-batik-kawung': 'Rok batik kawung',
  'rok-plisket': 'Rok plisket',
  'sarung-kotak': 'Sarung tenun kotak',
  'celana-panjang': 'Celana panjang',
  'celana-pendek': 'Celana pendek',
  jogger: 'Celana jogger',
  kulot: 'Celana kulot',
  kargo: 'Celana kargo',
  'rok-polos': 'Rok panjang polos',
  'rok-pendek': 'Rok pendek',
};
export const SEPATU_JENIS = {
  flat: 'Sepatu flat',
  sneakers: 'Sneakers / olahraga',
  pantofel: 'Sepatu pantofel',
  'sandal-jepit': 'Sandal jepit',
  'sepatu-bot': 'Sepatu bot sawah/kerja',
  boots: 'Boots semata kaki',
  selop: 'Selop',
};
export const BENTUK_WAJAH = { bulat: 'Bulat ramah', oval: 'Oval seimbang', tirus: 'Tirus muda', tegas: 'Rahang tegas', kotak: 'Kotak', hati: 'Hati', panjang: 'Panjang' };
export const BENTUK_MATA = { bulat: 'Bulat', almond: 'Almond', sipit: 'Sipit', sayu: 'Sayu', besar: 'Besar berbinar' };
export const BENTUK_HIDUNG = { bulat: 'Bulat', mancung: 'Mancung', lebar: 'Lebar', pesek: 'Pesek', kecil: 'Kecil' };
export const AKSESORI_TELINGA = { tanpa: 'Tanpa', 'anting-bulat': 'Anting bulat', 'anting-gantung': 'Anting gantung', headphone: 'Headphone' };
export const AKSESORI_TANGAN = { tanpa: 'Tanpa', 'jam-tangan': 'Jam tangan', gelang: 'Gelang' };
export const AKSESORI_MUKA = { tanpa: 'Tanpa', masker: 'Masker kain' };
export const GAYA_KUMIS = { tanpa: 'Tanpa kumis', tipis: 'Kumis tipis', tebal: 'Kumis tebal', 'jenggot-rapi': 'Kumis & jenggot rapi', 'jenggot-kakek': 'Kumis & jenggot kakek' };
export const BENTUK_KACAMATA = { bulat: 'Bulat', kotak: 'Kotak modern', oval: 'Oval tipis', hitam: 'Kacamata hitam' };
export const JENIS_TAS = { selempang: 'Tas selempang', ransel: 'Tas ransel punggung' };
export const GENDER_OPSI = { wanita: 'Wanita', pria: 'Pria', netral: 'Netral' };

export const AKSESORI_BAKU = {
  tas: { aktif: false, jenis: 'selempang', sisi: 'kiri', warna: '#e0a02f', warnaTali: '#8a4526' },
  pita: { aktif: false, letak: 'dada', warna: '#a5402f' },
};

export function slugId(nama, ada = []) {
  const dasar = String(nama || 'tokoh').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tokoh';
  const set = new Set(ada);
  if (!set.has(dasar)) return dasar;
  let n = 2; while (set.has(`${dasar}-${n}`)) n++;
  return `${dasar}-${n}`;
}

// acuan: resep bawaan, sumber nilai untuk bidang wajib yang hilang. Hasil: { resep, laporan[] }
export function bukaResep(mentah, acuan) {
  if (!mentah || typeof mentah !== 'object' || Array.isArray(mentah)) throw new Error('Berkas ini bukan resep tokoh.');
  if (mentah.skema && !String(mentah.skema).startsWith('savosaren.aset/')) throw new Error(`Skema "${mentah.skema}" tidak dikenal.`);
  if (mentah.jenis && mentah.jenis !== 'tokoh') throw new Error(`Jenis aset "${mentah.jenis}" belum didukung.`);
  const r = salin(mentah), lap = [];
  const isi = (a, b, jalur) => {
    for (const k in b) {
      const p = jalur ? `${jalur}.${k}` : k;
      if (a[k] === undefined || a[k] === null || typeof a[k] !== typeof b[k] || Array.isArray(a[k]) !== Array.isArray(b[k]) || (typeof b[k] === 'number' && !Number.isFinite(a[k])) || (typeof b[k] === 'string' && WARNA.test(b[k]) && !WARNA.test(a[k]))) {
        lap.push(p); a[k] = salin(b[k]);
      } else if (typeof b[k] === 'object' && !Array.isArray(b[k])) isi(a[k], b[k], p);
    }
  };

  r.kostum ??= {};
  for (const k in AKSESORI_BAKU) {
    if (typeof r.kostum[k] !== 'object' || !r.kostum[k]) { r.kostum[k] = salin(AKSESORI_BAKU[k]); lap.push(`kostum.${k}`); }
    const { jenis, ...intiAks } = AKSESORI_BAKU[k];
    isi(r.kostum[k], intiAks, `kostum.${k}`);
    if (k === 'tas' && !JENIS_TAS[r.kostum.tas.jenis]) r.kostum.tas.jenis = 'selempang';
  }

  const { kostum, wajah, rambut, tubuh, ...sisa } = acuan, { tas, pita, leher, propertiKiri, propertiKanan, ...baju } = kostum;
  const tubuhInti = { tinggi: 1, lebarBadan: 1, ukuranKepala: 1, panjangTorso: 1, panjangLengan: 1, panjangKaki: 1, ukuranTangan: 1, ukuranKaki: 1 };
  isi(r, { skema: 'savosaren.aset/1', jenis: 'tokoh', id: sisa.id, nama: sisa.nama, peran: sisa.peran, tag: [], versi: 1, terkunci: false, wajah, rambut, tubuh: tubuhInti, kostum: baju }, '');

  // Bidang tambahan (opsional pada resep lama -> diisi diam-diam agar resep v1/v2 tetap mulus tanpa mengubah tampilan)
  for (const k of ['bahu', 'pinggul', 'perut']) {
    if (typeof r.tubuh[k] !== 'number' || !Number.isFinite(r.tubuh[k])) r.tubuh[k] = 1;
  }
  for (const k in TUBUH_BAKU) r.tubuh[k] = Math.min(1.35, Math.max(0.72, r.tubuh[k]));
  if (!GENDER_OPSI[r.gender]) r.gender = 'wanita';
  if (!BENTUK_WAJAH[r.wajah.bentuk]) r.wajah.bentuk = 'bulat';
  if (typeof r.wajah.kerutan !== 'number' || !Number.isFinite(r.wajah.kerutan)) r.wajah.kerutan = 0;
  if (!r.wajah.kumis || typeof r.wajah.kumis !== 'object') r.wajah.kumis = { gaya: 'tanpa', warna: r.wajah.alis.warna };
  if (!GAYA_KUMIS[r.wajah.kumis.gaya]) r.wajah.kumis.gaya = 'tanpa';
  if (!WARNA.test(r.wajah.kumis.warna || '')) r.wajah.kumis.warna = r.wajah.alis.warna;
  if (!BENTUK_KACAMATA[r.wajah.kacamata?.bentuk]) r.wajah.kacamata.bentuk = 'bulat';
  if (r.wajah.kacamata.aktif === undefined) r.wajah.kacamata.aktif = true;
  if (!GAYA_RAMBUT[r.rambut.gaya]) r.rambut.gaya = 'hijab-segiempat';
  if (!BAJU_JENIS[r.kostum.baju.jenis]) r.kostum.baju.jenis = 'blus-panjang';
  if (!LUARAN_JENIS[r.kostum.luaran.jenis]) r.kostum.luaran.jenis = 'celemek';
  if (!BAWAHAN_JENIS[r.kostum.bawahan.jenis]) r.kostum.bawahan.jenis = 'rok-batik-kawung';
  if (!SEPATU_JENIS[r.kostum.sepatu.jenis]) r.kostum.sepatu.jenis = 'flat';
  if (!r.kostum.leher || typeof r.kostum.leher !== 'object') r.kostum.leher = { jenis: 'tanpa', warna: '#f3ead8' };
  if (!LEHER_JENIS[r.kostum.leher.jenis]) r.kostum.leher.jenis = 'tanpa';
  if (!WARNA.test(r.kostum.leher.warna || '')) r.kostum.leher.warna = '#f3ead8';
  if (!PROPERTI_TANGAN[r.kostum.propertiKiri]) r.kostum.propertiKiri = 'tanpa';
  if (!PROPERTI_TANGAN[r.kostum.propertiKanan]) r.kostum.propertiKanan = 'tanpa';

  // Ragam bentuk muka, aksesori kecil, bentuk tangan, dan ekspresi buatan sendiri
  if (!BENTUK_MATA[r.wajah.mata.bentuk]) r.wajah.mata.bentuk = 'bulat';
  if (!BENTUK_HIDUNG[r.wajah.bentukHidung]) r.wajah.bentukHidung = 'bulat';
  const batas = (o, k, a, b, baku) => { o[k] = Number.isFinite(o[k]) ? Math.min(b, Math.max(a, o[k])) : baku; };
  batas(r.wajah.mulut, 'tebal', 0.6, 1.8, 1); batas(r.wajah, 'telinga', 0.75, 1.45, 1);
  if (typeof r.wajah.buluMata !== 'boolean') r.wajah.buluMata = r.gender !== 'pria';
  const kecil = (k, opsi, warna) => { const o = r.kostum[k]; r.kostum[k] = { ...(o && typeof o === 'object' ? o : {}) }; if (!Object.hasOwn(opsi, r.kostum[k].jenis)) r.kostum[k].jenis = 'tanpa'; if (!WARNA.test(r.kostum[k].warna || '')) r.kostum[k].warna = warna; };
  kecil('telinga', AKSESORI_TELINGA, '#d8a23a'); kecil('pergelangan', AKSESORI_TANGAN, '#2a2d34'); kecil('muka', AKSESORI_MUKA, '#8fb4c8');
  if (r.kostum.pergelangan.sisi !== 'kanan') r.kostum.pergelangan.sisi = 'kiri';
  r.tangan = Object.fromEntries(['kiri', 'kanan'].map((x) => [x, Object.hasOwn(LABEL_TANGAN, r.tangan?.[x] ?? '') ? r.tangan[x] : 'auto']));
  const jepitMuka = (m) => Object.fromEntries(Object.entries(m ?? {}).filter(([k, v]) => OTOT[k] && Number.isFinite(v) && v).map(([k, v]) => [k, Math.min(OTOT[k][2], Math.max(OTOT[k][1], v))]));
  r.muka = jepitMuka(r.muka);
  const jepitF = (f) => (Array.isArray(f) && f.length && f.length <= 200 && f.every((q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite) && q[1] > q[0] && q[0] >= 0) ? f.map((q) => q.map((v) => +v.toFixed(3))) : null), batasD = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
  r.dialog = (Array.isArray(r.dialog) ? r.dialog : []).filter((q) => q && typeof q.id === 'string' && typeof q.teks === 'string' && q.teks.trim()).slice(0, 60).map((q) => ({ id: q.id, nama: String(q.nama || q.id).slice(0, 40), teks: q.teks.slice(0, 2000), kecepatan: batasD(q.kecepatan, 0.5, 2, 1), kuat: batasD(q.kuat, 0.4, 1.5, 1), raut: q.raut !== false, ekspresi: typeof q.ekspresi === 'string' ? q.ekspresi : '', frasa: jepitF(q.frasa) }));
  r.ekspresiKustom = (Array.isArray(r.ekspresiKustom) ? r.ekspresiKustom : []).filter((q) => q && typeof q.id === 'string' && typeof q.nama === 'string' && EKSPRESI[q.dasar]).map((q) => ({ id: q.id, nama: q.nama.slice(0, 40), dasar: q.dasar, muka: jepitMuka(q.muka) }));
  if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(r.id)) { r.id = slugId(r.id).slice(0, 60); lap.push('id'); }

  if (r.kostum.tas.sisi !== 'kanan') r.kostum.tas.sisi = 'kiri';
  if (r.kostum.pita.letak !== 'kerudung') r.kostum.pita.letak = 'dada';

  const saring = (g) => Object.fromEntries(Object.entries(g ?? {}).filter(([k, v]) => SENDI[k] && Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)));
  r.geser = saring(r.geser);
  r.poseKustom = (Array.isArray(r.poseKustom) ? r.poseKustom : []).filter((p) => p && typeof p.id === 'string' && typeof p.nama === 'string' && POSE[p.dasar]).map((p) => ({ id: p.id, nama: p.nama.slice(0, 40), dasar: p.dasar, geser: saring(p.geser) }));
  if (!POSE[r.pose] && !r.poseKustom.some((p) => p.id === r.pose)) { r.pose = 'santai'; lap.push('pose'); }
  if (!EKSPRESI[r.ekspresi] && !r.ekspresiKustom.some((q) => q.id === r.ekspresi)) { r.ekspresi = 'senang'; lap.push('ekspresi'); }

  if (!r.aturan || typeof r.aturan !== 'object') r.aturan = { ciriWajib: [], tidakBolehBerubah: ['wajah', 'tubuh', 'rambut', 'kostum'] };
  if (!Array.isArray(r.aturan.ciriWajib)) r.aturan.ciriWajib = [];
  if (!Array.isArray(r.aturan.tidakBolehBerubah)) r.aturan.tidakBolehBerubah = ['wajah', 'tubuh', 'rambut', 'kostum'];
  if (!Array.isArray(r.riwayat)) r.riwayat = [{ versi: r.versi || 1, catatan: 'Desain awal' }];
  if (!Array.isArray(r.snapshotVersi)) r.snapshotVersi = [];
  if (typeof r.catatan !== 'string') r.catatan = '';
  return { resep: r, laporan: lap };
}

// Cek kemiripan tokoh sebelum buat baru agar kreator tidak membuat duplikat tidak sengaja.
export function cekKemiripan(kandidat, daftar) {
  const kata = (s) => new Set(String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2));
  const kNama = kata(kandidat.nama), kPeran = kata(kandidat.peran), kTag = new Set((kandidat.tag || []).map((t) => t.toLowerCase()));
  const hasil = [];
  for (const t of daftar) {
    let skor = 0, alasan = [];
    const n2 = String(t.nama || '').toLowerCase(), n1 = String(kandidat.nama || '').toLowerCase();
    if (n1 && n2 && (n2.includes(n1) || n1.includes(n2))) { skor += 45; alasan.push('Nama mirip'); }
    else {
      const irisanNama = [...kNama].filter((w) => kata(t.nama).has(w));
      if (irisanNama.length) { skor += 30; alasan.push(`Nama memuat "${irisanNama[0]}"`); }
    }
    const irisanPeran = [...kPeran].filter((w) => kata(t.peran).has(w));
    if (irisanPeran.length) { skor += 35; alasan.push(`Peran serupa (${irisanPeran.join(', ')})`); }
    const irisanTag = [...kTag].filter((w) => (t.tag || []).map((x) => x.toLowerCase()).includes(w));
    if (irisanTag.length) { skor += 20 * irisanTag.length; alasan.push(`Tag sama (${irisanTag.join(', ')})`); }
    if (kandidat.gender && t.gender === kandidat.gender && skor > 0) skor += 10;
    if (skor >= 25) hasil.push({ tokoh: t, skor: Math.min(100, skor), alasan });
  }
  return hasil.sort((a, b) => b.skor - a.skor).slice(0, 3);
}

// Buku Tokoh otomatis (Character Bible) untuk menjaga konsistensi produksi lintas episode.
export function buatBukuTokoh(r) {
  const palet = [
    ['Kulit', r.wajah.kulit],
    ['Rambut / Penutup', r.rambut.warna],
    ['Aksen Kepala', r.rambut.bros],
    ['Baju Utama', r.kostum.baju.warna],
    ...(r.kostum.luaran.jenis !== 'tanpa' ? [['Luaran', r.kostum.luaran.warna]] : []),
    ['Bawahan', r.kostum.bawahan.warna],
    ['Sepatu', r.kostum.sepatu.warna],
    ...(r.kostum.tas.aktif ? [['Tas', r.kostum.tas.warna]] : []),
  ];
  const proporsi = [
    `Tinggi ${Math.round(r.tubuh.tinggi * 145)} cm (×${r.tubuh.tinggi.toFixed(2)})`,
    `Lebar ×${r.tubuh.lebarBadan.toFixed(2)}`,
    `Bahu ×${(r.tubuh.bahu ?? 1).toFixed(2)}`,
    `Perut ×${(r.tubuh.perut ?? 1).toFixed(2)}`,
    `Kepala ×${r.tubuh.ukuranKepala.toFixed(2)}`,
  ];
  const identitas = [
    `${GAYA_RAMBUT[r.rambut.gaya]?.label ?? r.rambut.gaya}`,
    `${BAJU_JENIS[r.kostum.baju.jenis] ?? r.kostum.baju.jenis}`,
    ...(r.kostum.luaran.jenis !== 'tanpa' ? [LUARAN_JENIS[r.kostum.luaran.jenis]] : []),
    `${BAWAHAN_JENIS[r.kostum.bawahan.jenis] ?? r.kostum.bawahan.jenis}`,
    `${SEPATU_JENIS[r.kostum.sepatu.jenis] ?? r.kostum.sepatu.jenis}`,
  ];
  return {
    judul: `${r.nama} — ${r.peran} (v${r.versi}${r.terkunci ? ' · TERKUNCI' : ''})`,
    palet, proporsi, identitas,
    ciriWajib: r.aturan?.ciriWajib ?? [],
    tidakBolehBerubah: r.aturan?.tidakBolehBerubah ?? [],
    teksSalin: [
      `BUKU TOKOH SAVOSAREN: ${r.nama} (${r.peran}) — v${r.versi} ${r.terkunci ? '[TERKUNCI]' : '[DRAF]'}`,
      `ID: ${r.id} | Gender: ${GENDER_OPSI[r.gender] || r.gender} | Tag: ${(r.tag || []).join(', ') || '-'}`,
      `Proporsi: ${proporsi.join(', ')}`,
      `Penampilan: ${identitas.join(', ')}`,
      `Palet HEX: ${palet.map(([n, c]) => `${n} ${c.toUpperCase()}`).join(' | ')}`,
      `Ciri Wajib: ${(r.aturan?.ciriWajib || []).length ? r.aturan.ciriWajib.map((c) => `- ${c}`).join('\n') : '- (belum diisi)'}`,
      `Tidak Boleh Berubah: ${(r.aturan?.tidakBolehBerubah || []).join(', ')}`,
      r.catatan ? `Catatan: ${r.catatan}` : '',
    ].filter(Boolean).join('\n'),
  };
}
