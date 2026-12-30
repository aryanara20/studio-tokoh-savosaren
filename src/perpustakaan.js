// Perpustakaan Tokoh lokal (localStorage) + panel kiri + dialog Tokoh Baru anti-duplikat.
import { TOKOH_BAWAAN, PETA_BAWAAN, BAKU_UTAMA } from './data/tokoh/index.js';
import { bukaResep, cekKemiripan, slugId } from './inti/resep.js';

const KUNCI_LAMA = 'savosaren.tokoh.';
const KUNCI_DAFTAR = 'savosaren.pustaka.v1';
const KUNCI_AKTIF = 'savosaren.aktif.v1';

const salin = (o) => JSON.parse(JSON.stringify(o));
const el = (tag, isi = {}, ...anak) => {
  const e = document.createElement(tag);
  for (const k in isi) k in e ? (e[k] = isi[k]) : e.setAttribute(k, isi[k]);
  e.append(...anak);
  return e;
};

// Preset dasar saat membuat tokoh baru agar bisa jadi base gender & postur apa pun
export const DASAR_TOKOH = {
  'wanita-hijab': { label: 'Wanita berhijab (sedang)', sumber: 'bu-ratmi' },
  'wanita-muda': { label: 'Wanita pashmina (ramping)', sumber: 'nadia' },
  'wanita-rambut': { label: 'Wanita sanggul (tinggi)', sumber: 'dr-sinta' },
  'wanita-mungil': { label: 'Pelajar kuncir (mungil)', sumber: 'rara' },
  'pria-gempal': { label: 'Pria peci (gempal)', sumber: 'mas-bambang' },
  'pria-tinggi': { label: 'Pria helm/jaket (tinggi ramping)', sumber: 'bang-jaka' },
  'pria-tegap': { label: 'Pria desa (bahu tegap)', sumber: 'pak-karto' },
  'pria-lansia': { label: 'Kakek blangkon (senior)', sumber: 'mbah-darmo' },
};

export function buatPenyimpanan() {
  const muatSemua = () => {
    const peta = new Map();
    for (const b of TOKOH_BAWAAN) peta.set(b.id, bukaResep(b, b).resep);
    // Migrasi kunci lama (bu-ratmi) agar uji & data lama tetap terbaca utuh
    try {
      const lama = JSON.parse(localStorage.getItem(KUNCI_LAMA + BAKU_UTAMA.id));
      if (lama) peta.set(BAKU_UTAMA.id, bukaResep(lama, BAKU_UTAMA).resep);
    } catch {}
    // Muat perpustakaan v1
    try {
      const raw = JSON.parse(localStorage.getItem(KUNCI_DAFTAR));
      if (Array.isArray(raw)) {
        for (const item of raw) {
          if (!item || typeof item !== 'object') continue;
          const acuan = PETA_BAWAAN[item.id] ?? PETA_BAWAAN[item.asal] ?? (item.gender === 'pria' ? PETA_BAWAAN['mas-bambang'] : BAKU_UTAMA);
          try {
            const h = bukaResep(item, acuan).resep;
            peta.set(h.id, h);
          } catch {}
        }
      }
    } catch {}
    return [...peta.values()];
  };

  let daftar = muatSemua();
  const simpanSemua = () => {
    try {
      localStorage.setItem(KUNCI_DAFTAR, JSON.stringify(daftar));
      const ratmi = daftar.find((t) => t.id === BAKU_UTAMA.id);
      if (ratmi) localStorage.setItem(KUNCI_LAMA + BAKU_UTAMA.id, JSON.stringify(ratmi));
      return true;
    } catch {
      return false;
    }
  };

  return {
    daftar: () => daftar,
    ambil: (id) => daftar.find((t) => t.id === id) ?? daftar[0],
    aktifAwal: () => {
      try {
        const id = localStorage.getItem(KUNCI_AKTIF);
        if (id && daftar.some((t) => t.id === id)) return id;
      } catch {}
      return BAKU_UTAMA.id;
    },
    setAktif: (id) => { try { localStorage.setItem(KUNCI_AKTIF, id); } catch {} },
    simpanTokoh(resep) {
      const idx = daftar.findIndex((t) => t.id === resep.id);
      const baru = salin(resep);
      if (idx >= 0) daftar[idx] = baru; else daftar.push(baru);
      return simpanSemua();
    },
    duplikat(sumber, namaBaru) {
      const dupl = salin(sumber);
      dupl.nama = namaBaru || `${sumber.nama} (Salinan)`;
      dupl.id = slugId(dupl.nama, daftar.map((t) => t.id));
      dupl.asal = PETA_BAWAAN[sumber.id] ? sumber.id : sumber.asal ?? sumber.id;
      dupl.versi = 1;
      dupl.terkunci = false;
      dupl.riwayat = [{ versi: 1, catatan: `Diduplikat dari ${sumber.nama} (v${sumber.versi})` }];
      dupl.snapshotVersi = [];
      daftar.push(dupl);
      simpanSemua();
      return dupl;
    },
    hapus(id) {
      if (PETA_BAWAAN[id]) return false;
      daftar = daftar.filter((t) => t.id !== id);
      simpanSemua();
      return true;
    },
    resmiUntuk(id) { // tokoh buatan sendiri kembali ke tokoh asalnya, bukan selalu ke Bu Ratmi
      const t = daftar.find((x) => x.id === id), b = PETA_BAWAAN[id] ?? PETA_BAWAAN[t?.asal] ?? (t?.gender === 'pria' ? PETA_BAWAAN['mas-bambang'] : BAKU_UTAMA);
      return bukaResep(b, b).resep;
    },
    bawaan: (id) => !!PETA_BAWAAN[id],
  };
}

export function buatPerpustakaanUI({ wadah, penyimpanan, aktifId, saatPilih, saatBaru, saatDuplikat, saatHapus, saatEksporKoleksi }) {
  let cari = '', filterGender = 'semua', filterTag = '';
  const daftarWadah = el('div', { className: 'pustaka-daftar' });
  const inputCari = el('input', { type: 'search', placeholder: 'Cari nama, peran, tag…', 'aria-label': 'Cari tokoh di perpustakaan', oninput: () => { cari = inputCari.value.trim().toLowerCase(); gambar(); } });
  const filterBar = el('div', { className: 'pustaka-filter' });
  const tagBar = el('div', { className: 'pustaka-tag' });

  const kepala = el('div', { className: 'pustaka-atas' },
    el('div', { className: 'pustaka-judul' },
      el('h2', {}, 'Perpustakaan'),
      el('div', { className: 'pustaka-aksi' },
        el('button', { type: 'button', className: 'utama kecil', onclick: () => bukaDialogBaru() }, '+ Baru'),
        el('button', { type: 'button', className: 'kecil', title: 'Unduh seluruh koleksi sebagai JSON', onclick: () => saatEksporKoleksi() }, 'Koleksi')
      )
    ),
    inputCari,
    filterBar,
    tagBar
  );
  wadah.replaceChildren(kepala, daftarWadah);

  // Dialog modal Tokoh Baru dengan saran tokoh mirip (anti-duplikat)
  function bukaDialogBaru(namaAwal = '') {
    const lama = document.querySelector('#modal-baru'); if (lama) lama.remove();
    const nIn = el('input', { type: 'text', value: namaAwal, placeholder: 'Misal: Mas Adi, Bu Tejo, Rina…', maxLength: 40 });
    const pIn = el('input', { type: 'text', placeholder: 'Misal: Tukang cukur, Kasir minimarket…', maxLength: 50 });
    const tIn = el('input', { type: 'text', placeholder: 'Tag pisah koma: warung, muda, hijab' });
    const baseSel = el('select', {}, ...Object.entries(DASAR_TOKOH).map(([k, d]) => el('option', { value: k }, d.label)));
    const saranBox = el('div', { className: 'saran-mirip' });

    const perbaruiSaran = () => {
      const tag = tIn.value.split(',').map((s) => s.trim()).filter(Boolean);
      const mirip = cekKemiripan({ nama: nIn.value, peran: pIn.value, tag }, penyimpanan.daftar());
      saranBox.replaceChildren();
      if (!mirip.length) return;
      saranBox.append(
        el('p', { className: 'saran-judul' }, 'Tokoh mirip sudah ada — pertimbangkan pakai ulang agar cerita konsisten:'),
        ...mirip.map(({ tokoh, alasan }) => el('div', { className: 'saran-item' },
          el('div', {}, el('strong', {}, tokoh.nama), el('small', {}, ` · ${tokoh.peran} (${alasan.join(', ')})`)),
          el('button', { type: 'button', className: 'kecil utama', onclick: () => { modal.remove(); saatPilih(tokoh.id); } }, 'Pakai ini')
        ))
      );
    };
    nIn.oninput = pIn.oninput = tIn.oninput = perbaruiSaran;

    const buat = (e) => {
      e.preventDefault();
      const nama = nIn.value.trim(); if (!nama) { nIn.focus(); return; }
      const peran = pIn.value.trim() || 'Tokoh baru';
      const tag = tIn.value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      const sumberId = DASAR_TOKOH[baseSel.value].sumber;
      const sumber = penyimpanan.resmiUntuk(sumberId);
      const baru = salin(sumber);
      baru.nama = nama;
      baru.peran = peran;
      baru.tag = tag.length ? tag : [baru.gender || 'tokoh'];
      baru.id = slugId(nama, penyimpanan.daftar().map((t) => t.id));
      baru.versi = 1;
      baru.terkunci = false;
      baru.riwayat = [{ versi: 1, catatan: `Dibuat dari dasar ${DASAR_TOKOH[baseSel.value].label}` }];
      baru.snapshotVersi = [];
      baru.catatan = '';
      modal.remove();
      saatBaru(baru);
    };

    const modal = el('div', { id: 'modal-baru', className: 'modal-latar', onclick: (e) => { if (e.target === modal) modal.remove(); } },
      el('form', { className: 'modal-kotak', onsubmit: buat },
        el('div', { className: 'modal-kepala' }, el('h3', {}, 'Buat Tokoh Baru'), el('button', { type: 'button', className: 'tutup', onclick: () => modal.remove() }, '✕')),
        el('label', { className: 'medan' }, 'Nama tokoh', nIn),
        el('label', { className: 'medan' }, 'Peran / profesi', pIn),
        el('label', { className: 'medan' }, 'Tag (pisah koma)', tIn),
        el('label', { className: 'medan' }, 'Dasar postur & gaya awal', baseSel),
        saranBox,
        el('div', { className: 'modal-aksi' },
          el('button', { type: 'button', onclick: () => modal.remove() }, 'Batal'),
          el('button', { type: 'submit', className: 'utama' }, 'Buat Tokoh')
        )
      )
    );
    document.body.append(modal);
    nIn.focus();
    perbaruiSaran();
  }

  function gambar() {
    const semua = penyimpanan.daftar();
    const idAktif = aktifId();
    // Filter gender
    filterBar.replaceChildren(...[['semua', 'Semua'], ['wanita', 'Wanita'], ['pria', 'Pria']].map(([k, l]) =>
      el('button', { type: 'button', className: filterGender === k ? 'aktif' : '', onclick: () => { filterGender = k; gambar(); } }, l)
    ));
    // Tag populer
    const hitungTag = new Map();
    for (const t of semua) for (const tg of (t.tag || [])) hitungTag.set(tg, (hitungTag.get(tg) || 0) + 1);
    const topTag = [...hitungTag.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k);
    tagBar.replaceChildren(
      ...topTag.map((tg) => el('button', { type: 'button', className: filterTag === tg ? 'aktif' : '', onclick: () => { filterTag = filterTag === tg ? '' : tg; gambar(); } }, `#${tg}`))
    );

    const cocok = semua.filter((t) => {
      if (filterGender !== 'semua' && (t.gender || 'wanita') !== filterGender) return false;
      if (filterTag && !(t.tag || []).includes(filterTag)) return false;
      if (cari) {
        const gab = `${t.nama} ${t.peran} ${(t.tag || []).join(' ')}`.toLowerCase();
        if (!gab.includes(cari)) return false;
      }
      return true;
    });

    daftarWadah.replaceChildren(
      ...(cocok.length ? cocok.map((t) => {
        const terpilih = t.id === idAktif;
        const swatch = el('span', { className: 'kartu-palet', title: 'Palet warna utama' },
          el('i', { style: `background:${t.wajah.kulit}` }),
          el('i', { style: `background:${t.rambut.warna}` }),
          el('i', { style: `background:${t.kostum.baju.warna}` }),
          el('i', { style: `background:${t.kostum.bawahan.warna}` })
        );
        const tombolAksi = el('div', { className: 'kartu-aksi' },
          el('button', { type: 'button', title: 'Duplikat tokoh ini', onclick: (e) => { e.stopPropagation(); saatDuplikat(t.id); } }, 'Duplikat'),
          ...(!penyimpanan.bawaan(t.id) ? [el('button', { type: 'button', className: 'bahaya', title: 'Hapus tokoh kustom', onclick: (e) => { e.stopPropagation(); saatHapus(t.id); } }, 'Hapus')] : [])
        );
        return el('div', {
          className: `kartu-tokoh${terpilih ? ' terpilih' : ''}`,
          role: 'button', tabIndex: 0, 'data-tokoh': t.id,
          onclick: () => saatPilih(t.id),
          onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); saatPilih(t.id); } },
        },
          el('div', { className: 'kartu-baris' },
            el('strong', {}, t.nama),
            el('span', { className: `lencana${t.terkunci ? ' kunci' : ''}` }, t.terkunci ? `🔒 v${t.versi}` : `v${t.versi}`)
          ),
          el('div', { className: 'kartu-peran' }, t.peran),
          el('div', { className: 'kartu-bawah' }, swatch, tombolAksi)
        );
      }) : [el('p', { className: 'kosong' }, 'Tidak ada tokoh yang cocok dengan filter.')])
    );
  }

  gambar();
  return { gambar, bukaDialogBaru };
}
