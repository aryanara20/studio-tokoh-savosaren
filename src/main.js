import './gaya.css';
import * as THREE from 'three';
import { BAKU_UTAMA } from './data/tokoh/index.js';
import { siapkanMesin } from './inti/sdf.js';
import { buatTokoh } from './inti/tokoh.js';
import { buatPanggung, buatBangku, LATAR } from './inti/panggung.js';
import { POSE, DUDUK, Pemutar } from './inti/pose.js';
import { EKSPRESI, ambilEkspresi } from './inti/ekspresi.js';
import { susunBicara, VISEME } from './inti/bicara.js';
import { buatBicara } from './bicara-panel.js';
import { SENDI } from './inti/sendi.js';
import { bukaResep, slugId } from './inti/resep.js';
import { bungkusZip } from './zip.js';
import { buatPanel, taruh, ambil } from './panel.js';
import { buatPenyimpanan, buatPerpustakaanUI } from './perpustakaan.js';
import { bukaModalNaskah } from './naskah.js';

const $ = (s) => document.querySelector(s);
const ikon = {
  kamera: '<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/><circle cx="12" cy="12" r="2.6"/>',
  putar: '<path d="M20 12a8 8 0 1 1-2.6-5.9M20 3.5V8h-4.5"/>',
  rangka: '<circle cx="12" cy="4.6" r="2.1"/><path d="M12 6.8v7.4M5.5 10.2 12 8.6l6.5 1.6M8 21l4-6.8L16 21"/>',
  main: '<path d="M8 5.2v13.6L19 12z"/>', jeda: '<path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/>',
};
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ikon[n]}</svg>`;
const jeda = () => new Promise((r) => setTimeout(r, 30));
const salin = (o) => JSON.parse(JSON.stringify(o));

async function mulai() {
  const kabar = (t) => { $('#info').textContent = t; };
  const modeUji = location.search.includes('uji');
  const penyimpanan = buatPenyimpanan();
  const idAwal = modeUji ? BAKU_UTAMA.id : penyimpanan.aktifAwal();
  let resep = salin(penyimpanan.ambil(idAwal));
  let latarKini = 'gelap';
  let kotor = false;
  let modeSeret3D = false;

  await jeda(); await siapkanMesin();
  const panggung = buatPanggung($('#kanvas')), t0 = performance.now();
  let tokoh = buatTokoh(resep);
  const lama = performance.now() - t0;
  panggung.adegan.add(tokoh.akar); panggung.tinggi = tokoh.tinggi;
  const pemutar = new Pemutar(tokoh);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) pemutar.main = false;
  let bangku = buatBangku(DUDUK(tokoh.ukuran)); bangku.position.z = -0.045; panggung.adegan.add(bangku);
  // Shader dikompilasi bersamaan di latar selagi panel dan kain disiapkan; tanpa ini GPU mengerjakannya satu per satu.
  const shaderSiap = panggung.r.compileAsync(panggung.adegan, panggung.kamera).catch(() => {});

  const perbaruiHeader = () => {
    $('#tokoh-aktif strong').textContent = resep.nama + (resep.terkunci ? ' 🔒' : '');
    $('#tokoh-aktif span').textContent = `${resep.peran} · v${resep.versi}`;
  };
  perbaruiHeader();

  /* rangka + titik kontrol kuning di setiap sendi (bisa diseret langsung!) */
  let rangka = null, titik = [];
  const buatRangka = (tampak) => {
    if (rangka) panggung.adegan.remove(rangka, ...titik.map((t) => t.m));
    rangka = new THREE.SkeletonHelper(tokoh.rig.tulang.pinggul);
    rangka.visible = tampak; rangka.material.linewidth = 2;
    rangka.setColors?.(new THREE.Color('#ffe2a0'), new THREE.Color('#e2b04a'));
    panggung.adegan.add(rangka);
    titik = tokoh.rig.daftar.filter((b) => !b.name.startsWith('jari')).map((b) => {
      const bisa = !!SENDI[b.name];
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(bisa ? 0.017 : 0.010, 14, 10),
        new THREE.MeshBasicMaterial({ color: bisa ? '#ffc53d' : '#c4a98d', depthTest: false, toneMapped: false })
      );
      m.renderOrder = 99; m.visible = tampak; m.userData.sendi = bisa ? b.name : null;
      panggung.adegan.add(m);
      return { b, m };
    });
  };
  buatRangka(false);

  /* gambar mini langsung dari tokoh aktif */
  const mini = (kanvas, fokus, sudut, model = tokoh) => {
    const { r, kamera } = panggung; r.setPixelRatio(1); r.setSize(148, 148, false); kamera.aspect = 1; kamera.updateProjectionMatrix(); panggung.bidik(sudut, fokus);
    model.akar.updateMatrixWorld(true); panggung.render(model); kanvas.width = kanvas.height = 148; kanvas.getContext('2d').drawImage(r.domElement, 0, 0);
  };
  const kini = { pose: resep.pose, ekspresi: resep.ekspresi };
  const sudutPose = (id) => (id === 'jalan' || id === 'lari' ? 50 : id === 'melambai' ? -14 : 12);
  const strip = (wadah, data, saatPilih) => Object.entries(data).map(([id, d]) => {
    const b = document.createElement('button'), c = document.createElement('canvas');
    b.type = 'button'; b.dataset.id = id; b.append(c, d.label); b.onclick = () => saatPilih(id); $(wadah).append(b);
    return { id, b, c, d };
  });
  const tombolPose = strip('#strip-pose', POSE, (id) => pilihPose(id));
  const tombolEks = strip('#strip-ekspresi', EKSPRESI, (id) => pilihEkspresi(id));
  let tombolKustom = [], eksKustom = [], bicara = null;
  const isiEksKustom = (potretkan = true) => { for (const t of eksKustom) t.b.remove(); eksKustom = strip('#strip-ekspresi', Object.fromEntries((resep.ekspresiKustom ?? []).map((p) => [p.id, { label: p.nama }])), (id) => pilihEkspresi(id)); if (!potretkan || !eksKustom.length) return; pemutar.gantiPose('santai', true); bangku.visible = false; for (const t of eksKustom) { pemutar.gantiEkspresi(t.id, true); mini(t.c, 'wajah', -8); } };

  /* Gambar mini menyusul sesudah tokoh tampil. Yang dipotret kembaran tokoh, jadi pose dan kain di panggung tidak terganggu. */
  let antreanMini = 0, ditekan = false, sentuhan = -Infinity;
  addEventListener('pointerdown', () => { ditekan = true; }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { ditekan = false; sentuhan = performance.now(); }, true);
  for (const n of ['wheel', 'keydown']) addEventListener(n, () => { sentuhan = performance.now(); }, { capture: true, passive: true });

  // Satu gambar mini, lalu panggung dikembalikan persis seperti semula sebelum browser sempat menggambar.
  const miniKembaran = (kembar, kanvas, fokus, sudut, pakaiBangku) => {
    const { r, kamera, kendali } = panggung, ukuran = r.getSize(new THREE.Vector2()), rasio = r.getPixelRatio(), aspek = kamera.aspect, tinggi = panggung.tinggi;
    const posisi = kamera.position.clone(), target = kendali.target.clone(), sembunyi = [tokoh.akar, bangku, rangka, ...titik.map((t) => t.m)].map((o) => [o, o.visible]);
    for (const [o] of sembunyi) o.visible = false;
    bangku.visible = pakaiBangku; panggung.adegan.add(kembar.akar); panggung.tinggi = kembar.tinggi; panggung.latar('transparan');
    try { mini(kanvas, fokus, sudut, kembar); } finally {
      kembar.akar.removeFromParent(); for (const [o, v] of sembunyi) o.visible = v;
      panggung.tinggi = tinggi; setLatar(latarKini); r.setPixelRatio(rasio); r.setSize(ukuran.x, ukuran.y, false);
      kamera.aspect = aspek; kamera.updateProjectionMatrix(); kendali.target.copy(target); kamera.position.copy(posisi); kamera.lookAt(target);
      panggung.render(tokoh);
    }
  };

  const susulkanMini = async () => {
    const nomor = ++antreanMini, r = salin(resep), batal = () => nomor !== antreanMini;
    const kerja = [
      ...tombolPose.map(({ id, c, d }) => ({ c, pose: id, eks: d.ekspresi, waktu: 0.35, fokus: 'badan', sudut: sudutPose(id), bangku: !!d.bangku })),
      ...tombolEks.map(({ id, c }) => ({ c, pose: 'santai', eks: id, waktu: 0, fokus: 'wajah', sudut: -8, bangku: false })),
      ...tombolKustom.map(({ id, c, d }) => ({ c, pose: id, eks: POSE[d.dasar].ekspresi, waktu: 0, fokus: 'badan', sudut: sudutPose(d.dasar), bangku: !!POSE[d.dasar].bangku })),
      ...eksKustom.map(({ id, c }) => ({ c, pose: 'santai', eks: id, waktu: 0, fokus: 'wajah', sudut: -8, bangku: false })),
    ];
    for (const { c } of kerja) c.width = c.height = 148; // kosongkan gambar tokoh sebelumnya
    const giliran = async () => { do await new Promise((ok) => setTimeout(ok, 60)); while (!batal() && (ditekan || performance.now() - sentuhan < 400)); return !batal(); };
    let kembar = null;
    try {
      await shaderSiap;
      if (!await giliran()) return;
      kembar = buatTokoh(r); const p = new Pemutar(kembar); let poseKini = null;
      for (const k of kerja) {
        if (!await giliran()) return;
        p.waktu = k.waktu; p.gantiEkspresi(k.eks, true);
        if (poseKini !== k.pose) { p.gantiPose(k.pose, true); poseKini = k.pose; }
        miniKembaran(kembar, k.c, k.fokus, k.sudut, k.bangku);
      }
    } catch (e) { console.error('Gambar mini gagal dibuat:', e); } finally { kembar?.buang(); }
  };

  const potretSemuaStrip = () => {
    const poseSimpan = kini.pose, eksSimpan = kini.ekspresi, geserSimpan = salin(pemutar.geser);
    pemutar.waktu = 0;
    for (const t of tombolKustom) t.b.remove();
    tombolKustom = strip('#strip-pose', Object.fromEntries((resep.poseKustom ?? []).map((p) => [p.id, { label: p.nama, dasar: p.dasar }])), (id) => pilihPose(id));
    isiEksKustom(false);
    pilihPose(poseSimpan, true); pilihEkspresi(eksSimpan, true);
    pulihkan(geserSimpan);
    susulkanMini();
  };

  const isiKustom = () => {
    for (const t of tombolKustom) t.b.remove();
    tombolKustom = strip('#strip-pose', Object.fromEntries((resep.poseKustom ?? []).map((p) => [p.id, { label: p.nama, dasar: p.dasar }])), (id) => pilihPose(id));
    for (const t of tombolKustom) { pemutar.gantiEkspresi(POSE[t.d.dasar].ekspresi, true); pemutar.gantiPose(t.id, true); bangku.visible = !!POSE[t.d.dasar].bangku; mini(t.c, 'badan', sudutPose(t.d.dasar)); }
    isiEksKustom();
  };

  const tandai = () => {
    for (const { id, b } of [...tombolPose, ...tombolKustom]) b.setAttribute('aria-pressed', id === kini.pose);
    for (const { id, b } of [...tombolEks, ...eksKustom]) b.setAttribute('aria-pressed', id === kini.ekspresi);
  };
  let panel = null, pustakaUI = null;
  const tandaiKotor = () => { if (!panel) return; if (!kotor) kabar('Belum disimpan'); kotor = true; };
  function pilihPose(id, langsung) { kini.pose = id; pemutar.gantiPose(id, langsung); bangku.visible = !!POSE[pemutar.dasar].bangku; resep.pose = id; tandai(); tandaiKotor(); panel?.gambar(); }
  function pilihEkspresi(id, langsung) { kini.ekspresi = id; pemutar.gantiEkspresi(id, langsung); resep.ekspresi = id; tandai(); tandaiKotor(); if (panel?.tabAktif() === 'Mimik') panel.gambar(); }

  /* rakit ulang tokoh di panggung tanpa mengganggu kamera/pose/ekspresi */
  function rakit() {
    const pose = resep.pose, eks = resep.ekspresi, geser = salin(pemutar.geser), muka = salin(pemutar.muka), dasar = pemutar.dasar, tampak = rangka.visible;
    tokoh.buang(); panggung.adegan.remove(bangku); bangku.geometry.dispose(); bangku.material.dispose();
    tokoh = buatTokoh(resep); panggung.adegan.add(tokoh.akar); panggung.tinggi = tokoh.tinggi; pemutar.tokoh = tokoh;
    bangku = buatBangku(DUDUK(tokoh.ukuran)); bangku.position.z = -0.045; bangku.visible = !!POSE[dasar ?? 'santai']?.bangku; panggung.adegan.add(bangku);
    buatRangka(tampak);
    pemutar.gantiPose(pose, true); pemutar.geser = geser; pemutar.dasar = dasar ?? pemutar.dasar; pemutar.gantiEkspresi(eks, true); pemutar.muka = muka; pemutar.perbarui(0); tokoh.kain.tenang();
    if (window.studio) window.studio.tokoh = tokoh;
  }

  function pakai(jalur, nilai) {
    taruh(resep, jalur, nilai);
    if (jalur.startsWith('kostum.tas') || jalur.startsWith('kostum.pita')) {
      if (!tokoh.warnai(jalur, nilai)) { tokoh.aksesori.atur(resep.kostum); pemutar.perbarui(0); tokoh.kain.tenang(); }
      return false;
    }
    if (jalur.startsWith('tangan.')) return false; // bentuk jari dibaca langsung oleh pose
    if (jalur === 'kostum.propertiKiri' || jalur === 'kostum.propertiKanan') {
      tokoh.properti.aturTangan(resep.kostum);
      return false;
    }
    return !tokoh.warnai(jalur, nilai);
  }

  function ubah(a, nilai, sementara) {
    if (resep.terkunci) { kabar('Desain terkunci. Buka kunci dulu untuk mengubah.'); return; }
    const lama = Array.isArray(a) ? [...a] : [[a, nilai]], gaya = lama.find(([j]) => j === 'rambut.gaya')?.[1];
    if (gaya && resep.rambut.gaya.startsWith('hijab') && !gaya.startsWith('hijab') && !lama.some(([j]) => j === 'rambut.warna')) lama.push(['rambut.warna', '#2b1b14']); // warna kain jangan menjadi warna rambut
    let perlu = false;
    for (const [j, v] of lama) {
      if (ambil(resep, j) !== v || !sementara) {
        const beda = JSON.stringify(ambil(resep, j)) !== JSON.stringify(v);
        const p = pakai(j, v ?? true);
        perlu ||= p && (beda || !sementara);
      }
    }
    if (perlu && !sementara) rakit();
    tandaiKotor();
  }

  function ubahMeta(jalur, nilai) {
    if (resep.terkunci) { kabar('Desain terkunci.'); return; }
    taruh(resep, jalur, nilai);
    perbaruiHeader();
    penyimpanan.simpanTokoh(lengkap());
    pustakaUI?.gambar();
    tandaiKotor();
  }

  function pulihkanMuka(m) { if (Object.keys(m ?? {}).length) { pemutar.muka = salin(m); pemutar.pegas.langsung(ambilEkspresi(pemutar.dasarMuka, pemutar.muka)); pemutar.perbarui(0); } }
  const mukaLepas = () => { const k = resep.ekspresiKustom?.find((p) => p.id === resep.ekspresi); return k && JSON.stringify(k.muka) === JSON.stringify(pemutar.muka) ? {} : { ...pemutar.muka }; }; // geseran mimik yang belum dinamai
  const lengkap = () => ({ ...resep, geser: pemutar.geser, muka: mukaLepas() });
  function pulihkan(g) {
    if (Object.keys(g ?? {}).length) { pemutar.geser = salin(g); pemutar.perbarui(0); tokoh.kain.tenang(); }
  }

  function gantiResep(r, segarkanStrip = false) {
    resep = r;
    penyimpanan.setAktif(r.id);
    const geser = r.geser, muka = r.muka; pemutar.dasar = undefined; pemutar.geser = {}; pemutar.muka = {};
    const pose = r.pose, eks = r.ekspresi;
    Object.assign(pemutar, (tokoh.resep = r, pemutar.uraikan(pose)));
    rakit();
    if (segarkanStrip) {
      potretSemuaStrip();
    } else {
      const px = [panggung.kamera.position.clone(), panggung.kendali.target.clone()];
      panggung.latar('transparan'); isiKustom(); setLatar(latarKini); panggung.ukur();
      panggung.kamera.position.copy(px[0]); panggung.kendali.target.copy(px[1]);
      pilihPose(pose, true); pilihEkspresi(eks, true);
    }
    pulihkan(geser); pulihkanMuka(muka);
    perbaruiHeader();
    panel?.gambar();
    pustakaUI?.gambar();
    kotor = false;
  }

  const pilihTokoh = (id, posePaksa = null, eksPaksa = null) => {
    bicara?.hentikan();
    const t = salin(penyimpanan.ambil(id));
    // pose/ekspresi adegan menggantikan yang sedang tampil; geseran tersimpan milik pose lama tidak ikut
    if (posePaksa && POSE[posePaksa]) { if (t.pose !== posePaksa) t.geser = {}; t.pose = kini.pose = posePaksa; }
    if (eksPaksa && EKSPRESI[eksPaksa]) { if (t.ekspresi !== eksPaksa) t.muka = {}; t.ekspresi = kini.ekspresi = eksPaksa; }
    gantiResep(t, true);
    panggung.bidik();
    kabar(`Memuat ${t.nama} (v${t.versi})`);
    $('#app').classList.remove('pustaka-buka');
    $('#btn-pustaka').setAttribute('aria-expanded', 'false');
  };

  const isiResep = () => JSON.stringify(lengkap(), null, 2);
  function simpan() {
    const ok = penyimpanan.simpanTokoh(lengkap());
    if (ok) { kotor = false; pustakaUI?.gambar(); kabar('Tersimpan di browser ini'); }
    else kabar('Browser menolak menyimpan. Pakai Unduh resep.');
  }
  $('#simpan').onclick = simpan;

  /* Unduh helper */
  async function unduhkan(nama, blob, cadangan) {
    const d = await window.claude?.use?.('downloads'); if (d) { await d.save({ filename: nama, data: blob }); return true; }
    if (window.claude) { await cadangan(); return false; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
  }

  /* Impor JSON (resep tunggal atau koleksi) dengan konfirmasi anti-timpa */
  function konfirmasiTimpa(rBaru, laporan) {
    const lama = document.querySelector('#modal-impor'); if (lama) lama.remove();
    const el = (tag, isi = {}, ...anak) => { const e = document.createElement(tag); for (const k in isi) k in e ? (e[k] = isi[k]) : e.setAttribute(k, isi[k]); e.append(...anak); return e; };
    const m = el('div', { id: 'modal-impor', className: 'modal-latar' },
      el('div', { className: 'modal-kotak' },
        el('h3', {}, `Tokoh "${rBaru.nama}" (${rBaru.id}) sudah ada`),
        el('p', { className: 'petunjuk' }, 'Pilih apakah ingin menyimpan sebagai salinan baru (aman, tidak menimpa) atau mengganti tokoh yang ada.'),
        el('div', { className: 'modal-aksi' },
          el('button', { type: 'button', onclick: () => m.remove() }, 'Batal'),
          el('button', { type: 'button', onclick: () => { m.remove(); penyimpanan.simpanTokoh(rBaru); gantiResep(rBaru, true); kabar('Tokoh diganti dari berkas'); } }, 'Ganti yang lama'),
          el('button', { type: 'button', className: 'utama', onclick: () => { m.remove(); const dup = penyimpanan.duplikat(rBaru, `${rBaru.nama} (Impor)`); gantiResep(dup, true); kabar(`Diimpor sebagai ${dup.nama}`); } }, 'Duplikat sebagai baru')
        )
      )
    );
    document.body.append(m);
  }

  $('#buka').onclick = () => $('#pilih-berkas').click();
  $('#pilih-berkas').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      // Mendukung impor koleksi perpustakaan (array / { koleksi: [...] })
      if (Array.isArray(parsed) || Array.isArray(parsed?.koleksi)) {
        const arr = Array.isArray(parsed) ? parsed : parsed.koleksi;
        let masuk = 0;
        for (const item of arr) {
          try {
            const h = bukaResep(item, penyimpanan.resmiUntuk(item?.id));
            penyimpanan.simpanTokoh(h.resep);
            masuk++;
          } catch {}
        }
        pustakaUI?.gambar();
        kabar(`${masuk} tokoh dari koleksi berhasil dimuat`);
        return;
      }
      const h = bukaResep(parsed, penyimpanan.resmiUntuk(parsed?.id));
      const sudahAda = penyimpanan.daftar().some((t) => t.id === h.resep.id);
      if (sudahAda && !modeUji) {
        konfirmasiTimpa(h.resep, h.laporan);
      } else {
        penyimpanan.simpanTokoh(h.resep);
        gantiResep(h.resep, !modeUji);
        kabar(h.laporan.length ? `Dibuka. ${h.laporan.length} bidang lama dilengkapi: ${h.laporan.slice(0, 3).join(', ')}${h.laporan.length > 3 ? ', …' : ''}` : 'Resep dibuka');
      }
    } catch (x) {
      kabar(x instanceof SyntaxError ? 'Berkas ini bukan JSON yang sah.' : x.message);
    }
  };

  $('#unduh').onclick = async () => {
    const isi = isiResep();
    try {
      if (await unduhkan(`${resep.id}-v${resep.versi}.json`, new Blob([isi], { type: 'application/json' }), async () => { await navigator.clipboard.writeText(isi); kabar('Resep disalin ke papan klip.'); })) kabar('Resep diunduh');
    } catch { kabar('Resep tidak jadi diunduh'); }
  };

  /* Ekspor PNG transparan resolusi tinggi (1440x1800) */
  $('#unduh-png').onclick = async () => {
    const b = $('#unduh-png'); b.disabled = true; kabar('Memotret PNG transparan HD…');
    try {
      await jeda();
      const { r, kamera } = panggung;
      const W = 1440, H = 1800;
      const tampakRangka = rangka.visible;
      if (tampakRangka) { rangka.visible = false; titik.forEach(({ m }) => { m.visible = false; }); }
      panggung.latar('transparan');
      r.setPixelRatio(1); r.setSize(W, H, false); kamera.aspect = W / H; kamera.updateProjectionMatrix();
      tokoh.akar.updateMatrixWorld(true); panggung.render(tokoh);
      const blob = await new Promise((res) => r.domElement.toBlob(res, 'image/png'));
      setLatar(latarKini); panggung.ukur();
      if (tampakRangka) { rangka.visible = true; titik.forEach(({ m }) => { m.visible = true; }); }
      panggung.render(tokoh);
      if (blob && await unduhkan(`${resep.id}-${resep.pose}-${resep.ekspresi}.png`, blob, () => kabar('Unduhan PNG tidak tersedia di pratinjau publik.'))) kabar('PNG transparan HD diunduh');
    } catch (e) { console.warn(e); kabar('PNG gagal dibuat'); }
    finally { b.disabled = false; }
  };

  /* Ekspor GLB: pilih mode, pose bind, nama tulang; hasil pemeriksaan ditampilkan sebelum berkas diunduh */
  let glb = null; const opsiGLB = { mode: 'detail', bind: 'A', nama: 'indonesia' };
  $('#unduh-glb').onclick = async () => {
    document.querySelector('#modal-glb')?.remove(); const { NAMA_TULANG } = await import('./inti/rig.js');
    const el = (tag, isi = {}, ...anak) => { const e = document.createElement(tag); for (const k in isi) k in e ? (e[k] = isi[k]) : e.setAttribute(k, isi[k]); e.append(...anak); return e; };
    const pilih = (k, label, opsi) => { const i = el('select', { id: `glb-${k}`, onchange: () => { opsiGLB[k] = i.value; } }, ...Object.entries(opsi).map(([v, l]) => el('option', { value: v, selected: v === opsiGLB[k] }, l))); return el('div', { className: 'baris datar' }, el('label', { htmlFor: i.id }, label), i); };
    const hasil = el('div', { className: 'hasil-glb', role: 'status' }), mulaiB = el('button', { type: 'button', className: 'utama', id: 'glb-mulai' }, 'Periksa dan unduh');
    const m = el('div', { id: 'modal-glb', className: 'modal-latar' }, el('div', { className: 'modal-kotak' }, el('h3', {}, `Ekspor ${resep.nama}`),
      pilih('mode', 'Mode', { detail: 'Detail / render', game: 'Game / mobile (ringan)' }), pilih('bind', 'Pose dasar', { A: 'A-pose', T: 'T-pose' }), pilih('nama', 'Nama tulang', Object.fromEntries(Object.entries(NAMA_TULANG).map(([k, v]) => [k, v.label]))), hasil,
      el('div', { className: 'modal-aksi' }, el('button', { type: 'button', onclick: () => m.remove() }, 'Tutup'), mulaiB)));
    mulaiB.onclick = async () => {
      mulaiB.disabled = true;
      try {
        const kunci = isiResep() + JSON.stringify(opsiGLB);
        if (glb?.kunci !== kunci) { hasil.textContent = 'Menyusun GLB…'; await jeda(); const { buatGLB } = await import('./inti/ekspor.js'); const buf = await buatGLB(JSON.parse(isiResep()), (k) => { hasil.textContent = `Menyusun GLB… ${Math.round(k * 100)}%`; }, opsiGLB); glb = { kunci, laporan: buatGLB.laporan, blob: new Blob([buf], { type: 'model/gltf-binary' }) }; }
        const L = glb.laporan; hasil.replaceChildren(el('strong', {}, `${L.lulus ? 'Lolos pemeriksaan' : 'Ada masalah'}: ${L.segitiga.toLocaleString('id')} segitiga, ${L.mesh} mesh, ${L.tulang} tulang, ${L.klip} klip`), el('ul', {}, ...L.daftar.map((x) => el('li', { className: x.ok ? 'ok' : 'gagal' }, `${x.ok ? '✓' : '✕'} ${x.nama} (${x.ket})`))));
        const nama = `${resep.id}-v${resep.versi}${opsiGLB.mode === 'game' ? '-game' : ''}${opsiGLB.bind === 'T' ? '-tpose' : ''}${opsiGLB.nama === 'indonesia' ? '' : `-${opsiGLB.nama}`}.glb`, zip = !!window.claude;
        if (await unduhkan(zip ? nama.replace('.glb', '-glb.zip') : nama, zip ? await bungkusZip(nama, glb.blob) : glb.blob, () => kabar('Unduhan tidak tersedia untuk pengunjung tautan publik.'))) kabar(`GLB diunduh${zip ? ' dalam ZIP' : ''}, ${(glb.blob.size / 1048576).toFixed(1).replace('.', ',')} MB`);
      } catch (e) { console.warn(e); hasil.textContent = 'GLB tidak jadi dibuat: ' + e.message; kabar('GLB tidak jadi diunduh'); } finally { mulaiB.disabled = false; }
    };
    document.body.append(m); mulaiB.focus();
  };

  /* Tombol header mobile & Naskah */
  $('#ubah').onclick = () => {
    $('#app').classList.remove('pustaka-buka'); $('#btn-pustaka').setAttribute('aria-expanded', 'false');
    const v = $('#app').classList.toggle('ubah'); $('#ubah').setAttribute('aria-expanded', v);
  };
  $('#btn-pustaka').onclick = () => {
    $('#app').classList.remove('ubah'); $('#ubah').setAttribute('aria-expanded', 'false');
    const v = $('#app').classList.toggle('pustaka-buka'); $('#btn-pustaka').setAttribute('aria-expanded', v);
  };
  $('#naskah').onclick = () => bukaModalNaskah({
    daftarTokoh: () => penyimpanan.daftar(),
    saatTerapkanShot: async (id, pose, eks, dialog) => { await pilihTokoh(id, pose, eks); if (dialog) { bicara.isi(dialog); panel.bukaTab('Bicara'); bicara.putar(); } },
    saatBuatTokohBaru: (nama) => pustakaUI.bukaDialogBaru(nama),
    kabar,
  });

  /* Mode Seret Titik Kuning Sendi 3D langsung di viewport */
  const setModeSeret = (aktif) => {
    modeSeret3D = !!aktif;
    rangka.visible = modeSeret3D;
    titik.forEach(({ m }) => { m.visible = modeSeret3D; });
    $('#kanvas').classList.toggle('seret-sendi', modeSeret3D);
    const btnR = $('#alat button[title="Tampilkan rangka"]');
    if (btnR) btnR.setAttribute('aria-pressed', String(modeSeret3D));
  };

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let seret = null; // { sendi, x0, y0, awal: [x,y,z] }
  const kanvasEl = $('#kanvas');
  const koordinat = (e) => {
    const r = kanvasEl.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };
  kanvasEl.addEventListener('pointerdown', (e) => {
    if (!rangka.visible) return;
    koordinat(e); ray.setFromCamera(ptr, panggung.kamera);
    const kenai = ray.intersectObjects(titik.filter((t) => t.m.userData.sendi).map((t) => t.m), false);
    if (!kenai.length) return;
    const namaSendi = kenai[0].object.userData.sendi;
    seret = { sendi: namaSendi, x0: e.clientX, y0: e.clientY, awal: [...(pemutar.geser[namaSendi] ?? [0, 0, 0])] };
    panggung.kendali.enabled = false;
    kanvasEl.setPointerCapture(e.pointerId);
    panel.pilihSendi(namaSendi);
    kabar(`Mengatur sendi: ${SENDI[namaSendi].label}`);
  });
  kanvasEl.addEventListener('pointermove', (e) => {
    if (!seret) return;
    const d = SENDI[seret.sendi], dx = (e.clientX - seret.x0) * 0.55, dy = (e.clientY - seret.y0) * 0.55;
    const baru = [...seret.awal];
    const jepitS = (idx, delta) => { if (d.s[idx]) baru[idx] = Math.round(Math.min(d.s[idx][2], Math.max(d.s[idx][1], seret.awal[idx] + delta))); };
    // Vertikal -> sumbu X (ayun/tunduk/tekuk), Horizontal -> sumbu Z (buka/miring) atau Y (tengok)
    jepitS(0, dy);
    if (d.s[2]) jepitS(2, seret.sendi.endsWith('_kanan') ? -dx : dx);
    else if (d.s[1]) jepitS(1, dx);
    if (baru.some((x) => x)) pemutar.geser[seret.sendi] = baru; else delete pemutar.geser[seret.sendi];
    tandaiKotor();
    if (!pemutar.main) { pemutar.perbarui(0); tokoh.kain.tenang(); }
    panel.gambar();
  });
  const lepasSeret = (e) => {
    if (!seret) return;
    seret = null; panggung.kendali.enabled = true;
    try { kanvasEl.releasePointerCapture(e.pointerId); } catch {}
  };
  kanvasEl.addEventListener('pointerup', lepasSeret);
  kanvasEl.addEventListener('pointercancel', lepasSeret);

  /* Panel kanan */
  bicara = buatBicara({ resep: () => resep, pemutar, kabar, unduhkan, slugId, saatBerubah: tandaiKotor });
  panel = buatPanel({
    bicara: () => bicara,
    resep: () => resep,
    resmi: () => penyimpanan.resmiUntuk(resep.id),
    ubah, ubahMeta,
    geser: () => pemutar.geser,
    saatGeser(n, v) { if (n === null) pemutar.geser = {}; else if (v.some((x) => x)) pemutar.geser[n] = v; else delete pemutar.geser[n]; tandaiKotor(); if (!pemutar.main) { pemutar.perbarui(0); tokoh.kain.tenang(); } },
    simpanPose(nama) { const id = 'kustom-' + nama.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + (resep.poseKustom.reduce((m, p) => Math.max(m, +(p.id.match(/-(\d+)$/)?.[1] ?? 0)), 0) + 1); resep.poseKustom.push({ id, nama, dasar: pemutar.dasar, geser: salin(pemutar.geser) }); segarkanKustom(id); },
    hapusPose(id) { const d = resep.poseKustom.find((p) => p.id === id); resep.poseKustom = resep.poseKustom.filter((p) => p.id !== id); segarkanKustom(resep.pose === id ? d.dasar : resep.pose); },
    muka: () => pemutar.muka, dasarMuka: () => pemutar.dasarMuka,
    saatMuka(k, v) { if (k === null) pemutar.muka = {}; else if (v) pemutar.muka[k] = v; else delete pemutar.muka[k]; tandaiKotor(); if (!pemutar.main) pemutar.perbarui(0); },
    simpanEkspresi(nama) { const id = 'ekspresi-' + slugId(nama, resep.ekspresiKustom.map((p) => p.id.replace('ekspresi-', ''))); resep.ekspresiKustom.push({ id, nama, dasar: pemutar.dasarMuka, muka: salin(pemutar.muka) }); resep.ekspresi = id; segarkanKustom(resep.pose); },
    hapusEkspresi(id) { const d = resep.ekspresiKustom.find((p) => p.id === id); resep.ekspresiKustom = resep.ekspresiKustom.filter((p) => p.id !== id); if (resep.ekspresi === id) resep.ekspresi = d.dasar; segarkanKustom(resep.pose); },
    angin: () => pemutar.angin, saatAngin(v) { pemutar.angin = v; },
    saatKunci(kunci) {
      resep.terkunci = !!kunci;
      perbaruiHeader();
      simpan();
      kabar(kunci ? `Desain ${resep.nama} dikunci` : `Kunci desain ${resep.nama} dibuka`);
    },
    saatVersiBaru(catatan) {
      const snap = salin({ ...resep, snapshotVersi: [] });
      resep.snapshotVersi = [...(resep.snapshotVersi ?? []).filter((s) => s.versi !== resep.versi), { versi: resep.versi, data: snap }].slice(-8);
      resep.versi = (resep.versi || 1) + 1;
      resep.riwayat = [...(resep.riwayat ?? []), { versi: resep.versi, catatan }];
      perbaruiHeader();
      simpan();
      kabar(`Tersimpan sebagai versi v${resep.versi}`);
    },
    saatBukaSnapshot(snap) {
      const restored = salin(snap.data);
      restored.snapshotVersi = salin(resep.snapshotVersi);
      restored.riwayat = salin(resep.riwayat);
      restored.terkunci = false;
      penyimpanan.simpanTokoh(restored);
      gantiResep(restored, true);
      kabar(`Membuka ulang snapshot v${snap.versi}`);
    },
    saatModeSeret: setModeSeret,
    modeSeret: () => modeSeret3D,
    kabar,
  });

  /* Perpustakaan kiri */
  pustakaUI = buatPerpustakaanUI({
    wadah: $('#pustaka'),
    penyimpanan,
    aktifId: () => resep.id,
    saatPilih: (id) => pilihTokoh(id),
    saatBaru: (baru) => { penyimpanan.simpanTokoh(baru); gantiResep(baru, true); panggung.bidik(); kabar(`Tokoh baru "${baru.nama}" siap dikustomisasi`); },
    saatDuplikat: (id) => { const d = penyimpanan.duplikat(penyimpanan.ambil(id)); gantiResep(d, true); kabar(`Diduplikat menjadi "${d.nama}"`); },
    saatHapus: (id) => {
      if (penyimpanan.hapus(id)) {
        if (resep.id === id) pilihTokoh(BAKU_UTAMA.id);
        else pustakaUI.gambar();
        kabar('Tokoh kustom dihapus');
      }
    },
    saatEksporKoleksi: async () => {
      const isi = JSON.stringify({ skema: 'savosaren.koleksi/1', koleksi: penyimpanan.daftar() }, null, 2);
      if (await unduhkan('koleksi-savosaren.json', new Blob([isi], { type: 'application/json' }), async () => { await navigator.clipboard.writeText(isi); kabar('Koleksi disalin ke papan klip'); })) kabar(`Koleksi (${penyimpanan.daftar().length} tokoh) diunduh`);
    },
  });

  /* kamera + latar */
  for (const [label, s, f] of [['Depan', 0, 'badan'], ['Serong', -35, 'badan'], ['Samping', -90, 'badan'], ['Belakang', 180, 'badan'], ['Wajah', -10, 'wajah']]) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => panggung.bidik(s, f); $('#sudut').append(b);
  }
  const alat = (n, label, f, tekan) => {
    const b = document.createElement('button'); b.type = 'button'; b.innerHTML = svg(n); b.title = b.ariaLabel = label;
    if (tekan) b.setAttribute('aria-pressed', 'false');
    b.onclick = () => { const v = b.getAttribute('aria-pressed') !== 'true'; if (tekan) b.setAttribute('aria-pressed', v); f(v); };
    $('#alat').append(b);
  };
  alat('kamera', 'Reset kamera', () => panggung.bidik());
  alat('putar', 'Putar otomatis', (v) => { panggung.kendali.autoRotate = v; }, true);
  alat('rangka', 'Tampilkan rangka', (v) => { setModeSeret(v); panel.gambar(); }, true);
  const setLatar = (id, warna) => { if (id === 'bebas') warna ??= $('#warna-latar').value; latarKini = id; panggung.latar(id, warna); document.querySelectorAll('#alat .warna').forEach((e) => e.setAttribute('aria-pressed', e.dataset.id === id)); };
  for (const [id, L] of Object.entries(LATAR)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'warna'; b.dataset.id = id; b.title = b.ariaLabel = `Latar ${L.label.toLowerCase()}`; b.style.background = L.css; b.onclick = () => setLatar(id); $('#alat').append(b); }
  { const l = document.createElement('label'); l.className = 'warna'; l.dataset.id = 'bebas'; l.title = 'Latar warna bebas'; const i = document.createElement('input'); i.type = 'color'; i.id = 'warna-latar'; i.value = '#3f7f86'; i.ariaLabel = l.title; i.oninput = () => setLatar('bebas', i.value); l.append(i); $('#alat').append(l); }

  const gambarMain = () => { $('#main').innerHTML = pemutar.main ? svg('jeda') + 'Jeda' : svg('main') + 'Putar'; };
  $('#main').onclick = () => { pemutar.main = !pemutar.main; gambarMain(); }; gambarMain();
  $('#laju').oninput = (e) => { pemutar.kecepatan = +e.target.value; $('#laju-nilai').textContent = String(pemutar.kecepatan).replace('.', ',') + 'x'; };

  function segarkanKustom(id) {
    const eks = resep.ekspresi, px = [panggung.kamera.position.clone(), panggung.kendali.target.clone()];
    panggung.latar('transparan'); isiKustom(); setLatar(latarKini); panggung.ukur();
    panggung.kamera.position.copy(px[0]); panggung.kendali.target.copy(px[1]);
    pilihPose(id, true); pilihEkspresi(eks, true); simpan();
  }

  potretSemuaStrip();
  setLatar('gelap');
  pulihkan(resep.geser); pulihkanMuka(resep.muka);
  panel.gambar();

  const ukur = () => { panggung.ukur(); }; ukur(); panggung.bidik(); let lebar = innerWidth;
  new ResizeObserver(() => { ukur(); if (innerWidth !== lebar) { lebar = innerWidth; panggung.bidik(); } }).observe($('#panggung'));
  let dulu = performance.now();
  const gambar = (dt) => {
    pemutar.perbarui(dt); bicara?.tiapBingkai(); tokoh.akar.updateMatrixWorld(true);
    if (rangka.visible) titik.forEach(({ b, m }) => m.position.setFromMatrixPosition(b.matrixWorld));
    panggung.kendali.update(); panggung.render(tokoh);
  };
  const putaran = (n) => { gambar(Math.min(0.05, Math.max(0, (n - dulu) / 1000))); dulu = n; };
  await shaderSiap;
  gambar(0); $('#muat').classList.add('usai');
  kabar(`${penyimpanan.daftar().length} tokoh siap dipakai`);

  if (modeUji) {
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    window.studio = {
      THREE, POSE, GLTFExporter, buatTokoh, panggung, tokoh, pemutar, pilihPose, pilihEkspresi, gambar, lama, rangka,
      resep: () => resep,
      bukaResep: (r) => gantiResep(bukaResep(r, penyimpanan.resmiUntuk(r?.id)).resep),
      pilihTokoh,
      ambilTokoh: (id) => penyimpanan.ambil(id), susunBicara, VISEME,
      // satu foto tokoh yang sedang dirakit; dipakai server MCP dan pengujian
      potret({ pose = 'santai', ekspresi = 'senang', sudut = -20, tinggi = 4, fokus = 'badan', lebar = 720, tinggiGambar = 900, latar = '#6b4a35', waktu = 0.4, teks = '', detik = 0, kuat = 1, kecepatan = 1, raut = true, frasa = null, viseme = '' } = {}) {
        pemutar.waktu = waktu; pilihEkspresi(ekspresi, true); pilihPose(pose, true); const { r, kamera } = panggung; const kosong = latar === 'transparan' || latar === 'polos'; panggung.latar(kosong ? 'transparan' : latarKini); panggung.adegan.traverse((o) => { if (o.material?.isShadowMaterial) o.visible = latar !== 'polos'; }); r.setPixelRatio(1); r.setSize(lebar, tinggiGambar, false); kamera.aspect = lebar / tinggiGambar; kamera.updateProjectionMatrix(); panggung.bidik(sudut, fokus === 'mulut' ? 'wajah' : fokus, tinggi); if (fokus === 'mulut') { kamera.fov = 11; kamera.updateProjectionMatrix(); }
        if (teks || viseme) { pemutar.bicara(teks || { teks: '', durasi: 1, kunci: [{ t: -1, v: viseme, k: 1 }, { t: 2, v: viseme, k: 1 }], bunyi: [], kata: [], raut: [], tanya: [], seru: [], tekan: [] }, { kuat, kecepatan, raut, frasa, tahan: true }); pemutar.dialog.t = teks ? detik : 0.5; }
        gambar(0); pemutar.diam(); if (fokus === 'mulut') { kamera.fov = 25; kamera.updateProjectionMatrix(); }
        const c = document.createElement('canvas'); c.width = lebar; c.height = tinggiGambar; const x = c.getContext('2d'); if (!kosong) { x.fillStyle = latar; x.fillRect(0, 0, lebar, tinggiGambar); } x.drawImage(r.domElement, 0, 0); return c;
      },
      rakitSaja: (r) => { antreanMini++; resep = bukaResep(r, penyimpanan.resmiUntuk(r.id)).resep; tokoh.resep = resep; Object.assign(pemutar, pemutar.uraikan(resep.pose)); rakit(); }, // uji cepat: tanpa strip dan penyimpanan
      daftarTokoh: () => penyimpanan.daftar().map((t) => t.id),
      buatGLB: async (opsi) => { const { buatGLB } = await import('./inti/ekspor.js'), buf = await buatGLB(JSON.parse(isiResep()), undefined, opsi); window.studio.laporan = buatGLB.laporan; return buf; },
    };
    $('#muat').remove();
  } else {
    panggung.r.setAnimationLoop(putaran);
  }
}
mulai().catch((e) => { console.error(e); $('#muat').textContent = 'Tokoh gagal dimuat: ' + e.message; });
