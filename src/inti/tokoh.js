// Perakit tokoh multi-karakter: resep JSON -> SkinnedMesh berlapis di atas satu rig (38 tulang tubuh + 12 tulang muka).
// Resep sama = tokoh sama persis (deterministik). Mendukung semua gender, proporsi, hijab PBD & rambut SDF.
import * as THREE from 'three';
import { bentukMesh, cermin, uvSilinder, jadikanGeometri, ringkas, elips, kapsul, gabungSemua, iris, gabung, mulus, tukarSisi } from './sdf.js';
import { hitungUkuran, buatRig } from './rig.js';
import { sdfKepalaLokal, sdfLeher, sdfTangan, bentukPakaian } from './bentuk.js';
import { buatHijab, teksturHijab } from './kain.js';
import { buatRambut, pakaiKainHijab } from './rambut.js';
import { buatAksesori } from './aksesori.js';
import { buatProperti } from './properti.js';
import { buatWajah } from './wajah.js';
import { bobotMuka } from './muka.js';
import { bentukJenggot } from './bentukrambut.js';

function kain(warna, nama, x = {}) {
  const c = new THREE.Color(warna);
  const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.82, sheen: 0.55, sheenRoughness: 0.45, sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), 0.45), vertexColors: true, ...x });
  m.name = nama; return m;
}

// Motif kawung tradisional dengan pita tumpal di tepi bawah.
function teksturBatik({ warna, warnaMotif, warnaAksen }) {
  const W = 2048, H = 768, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = warna; x.fillRect(0, 0, W, H);
  const s = W / 20;
  for (let j = -1; j * s < H; j++) for (let i = 0; i <= 20; i++) {
    const cx = i * s, cy = j * s + s / 2;
    for (let k = 0; k < 4; k++) {
      x.save(); x.translate(cx, cy); x.rotate(Math.PI / 4 + (k * Math.PI) / 2);
      x.fillStyle = warnaMotif; x.beginPath(); x.ellipse(s * 0.345, 0, s * 0.275, s * 0.155, 0, 0, 7); x.fill();
      x.fillStyle = warnaAksen; x.beginPath(); x.ellipse(s * 0.345, 0, s * 0.185, s * 0.082, 0, 0, 7); x.fill();
      x.fillStyle = warna; x.beginPath(); x.ellipse(s * 0.345, 0, s * 0.10, s * 0.026, 0, 0, 7); x.fill(); x.restore();
    }
    x.fillStyle = warnaMotif; for (const [a, b] of [[0, 0], [s / 2, s / 2]]) { x.beginPath(); x.arc(cx + a, cy + b, s * 0.045, 0, 7); x.fill(); }
  }
  const t = 120; x.fillStyle = warnaAksen; x.fillRect(0, H - t, W, t); x.fillStyle = warnaMotif; x.fillRect(0, H - t, W, 9);
  for (let i = 0; i < 32; i++) { const a = (i * W) / 32, w = W / 32; x.fillStyle = warna; x.beginPath(); x.moveTo(a + 5, H); x.lineTo(a + w / 2, H - t + 22); x.lineTo(a + w - 5, H); x.fill(); x.fillStyle = warnaMotif; x.beginPath(); x.arc(a + w / 2, H - 30, 9, 0, 7); x.fill(); }
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.wrapS = THREE.RepeatWrapping; T.anisotropy = 8; return T;
}

// Motif sarung tenun kotak-kotak khas Indonesia.
function teksturSarung({ warna, warnaMotif, warnaAksen }) {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = warna; x.fillRect(0, 0, W, H);
  const s = 64;
  for (let i = 0; i < W; i += s) {
    x.fillStyle = warnaMotif; x.globalAlpha = 0.42; x.fillRect(i, 0, 14, H);
    x.fillStyle = warnaAksen; x.globalAlpha = 0.55; x.fillRect(i + 26, 0, 6, H);
  }
  for (let j = 0; j < H; j += s) {
    x.fillStyle = warnaMotif; x.globalAlpha = 0.38; x.fillRect(0, j, W, 12);
    x.fillStyle = warnaAksen; x.globalAlpha = 0.5; x.fillRect(0, j + 24, W, 5);
  }
  x.globalAlpha = 1;
  // Tumpal vertikal halus di bagian belakang/samping
  x.fillStyle = warnaAksen; x.fillRect(0, H - 48, W, 48);
  x.fillStyle = warnaMotif; x.fillRect(0, H - 48, W, 6);
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.wrapS = THREE.RepeatWrapping; T.anisotropy = 8; return T;
}

// Motif kemeja batik modern (parang / geometris lembut).
function teksturKemejaBatik({ warna, warnaList }) {
  const W = 1024, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = warna; x.fillRect(0, 0, W, H);
  const s = 64;
  for (let j = 0; j < H; j += s) for (let i = 0; i < W; i += s) {
    const cx = i + s / 2, cy = j + s / 2;
    x.strokeStyle = warnaList; x.lineWidth = 3; x.globalAlpha = 0.72;
    x.beginPath(); x.moveTo(cx, j + 6); x.lineTo(i + s - 6, cy); x.lineTo(cx, j + s - 6); x.lineTo(i + 6, cy); x.closePath(); x.stroke();
    x.fillStyle = warnaList; x.globalAlpha = 0.55;
    x.beginPath(); x.arc(cx, cy, 7, 0, 7); x.fill();
    x.beginPath(); x.arc(i, j, 5, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.wrapS = T.wrapT = THREE.RepeatWrapping; T.repeat.set(2, 2); T.anisotropy = 4; return T;
}

export function buatTokoh(resep) {
  const u = hitungUkuran(resep.tubuh), rig = buatRig(u), { L } = u, H = u.H;
  const akar = new THREE.Group(); akar.name = resep.id; akar.scale.setScalar(u.t.tinggi); akar.add(rig.tulang.pinggul);
  const K = resep.kostum;
  const gayaRambut = resep.rambut?.gaya ?? 'hijab-segiempat';
  const adaHijab = pakaiKainHijab(gayaRambut);
  const pakaiTelinga = !adaHijab && gayaRambut !== 'helm';
  const kepalaL = sdfKepalaLokal(resep.wajah, pakaiTelinga);
  const P = bentukPakaian(u, resep, !adaHijab);
  const J = adaHijab ? buatHijab({ u, P: { ...P, badan: (x, y, z) => P.badan(x, y, z) - P.tebalLuar, lenganA: (x, y, z) => P.lenganA(x, y, z) - P.tebalLuar }, kepala: kepalaL, rig, gaya: gayaRambut }) : null;

  const kulit = new THREE.MeshPhysicalMaterial({ color: resep.wajah.kulit, roughness: 0.56, sheen: 0.5, sheenRoughness: 0.55, sheenColor: new THREE.Color('#e8875a'), vertexColors: true }); kulit.name = 'kulit';
  const bahan = { kulit };

  /* --- permukaan gabungan untuk bayangan celah (AO) --- */
  const kepalaD = (x, y, z) => kepalaL(x / H, (y - u.kepalaY) / H, z / H) * H, leherD = sdfLeher(u);
  const ao = (x, y, z) => {
    let d = J ? Math.min(kepalaD(x, y, z), J.bayang(x, y, z)) : kepalaD(x, y, z);
    if (y < u.kepalaY + 0.02) {
      d = Math.min(d, P.blus(x, y, z), P.isRok ? P.rok(x, y, z) : P.gamis ? 1 : P.celana(x, y, z));
      if (P.luaranJ === 'celemek') d = Math.min(d, P.celemek(x, y, z));
    }
    if (y < u.lututY) d = Math.min(d, P.sepatu(Math.abs(x), y, z), P.kausKaki(Math.abs(x), y, z), P.sol(Math.abs(x), y, z));
    return d;
  };

  const jala = {}, lipatan = [];
  function pasang(nama, m, bobot, mat, opsi = {}) {
    if (opsi.dalam) {
      const q = (a) => opsi.dalam(m.P[a * 3], m.P[a * 3 + 1], m.P[a * 3 + 2]) < -0.007, I = [];
      for (let i = 0; i < m.I.length; i += 3) if (!(q(m.I[i]) && q(m.I[i + 1]) && q(m.I[i + 2]))) I.push(m.I[i], m.I[i + 1], m.I[i + 2]);
      m = { ...m, I };
    }
    m = ringkas(m, opsi.galat);
    const anggota = !/^(rok|celemek|list_celemek|saku|list_saku|tali_celemek|pita_celemek|buku_catatan|pensil)/.test(nama);
    const geo = jadikanGeometri(m, { bobot: (x, y, z) => rig.pecah(bobot(x, y, z), x, y, z, anggota), indeks: rig.indeks, ao: opsi.ao === undefined ? ao : opsi.ao, warna: opsi.warna });
    const s = new THREE.SkinnedMesh(geo, mat); s.name = nama; s.bind(rig.kerangka, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = s.receiveShadow = true;
    if (opsi.lipat) {
      const D = new Float32Array(m.P.length);
      for (let i = 0; i < D.length; i += 3) { const p = opsi.pusat ?? m.P.subarray(i, i + 3), a = mulus(u.pinggulY + 0.06, u.pinggulY - 0.07, p[1]); D[i + 2] = -p[2] * a * (p[2] > 0 ? opsi.lipat : 0.4); }
      geo.morphAttributes.position = [new THREE.BufferAttribute(D, 3)]; geo.morphTargetsRelative = true; s.updateMorphTargets(); s.morphTargetDictionary = { duduk: 0 }; lipatan.push(s);
    }
    akar.add(s); jala[nama] = s; return s;
  }
  const pasangKembar = (nama, m, bobot, mat, o) => {
    pasang(`${nama}_kiri`, m, bobot, mat, o);
    pasang(`${nama}_kanan`, cermin(m), (x, y, z) => tukarSisi(bobot(-x, y, z)), mat, o);
  };
  const tetap = (t) => () => ({ [t]: 1 });

  /* ----- kepala + leher ----- */
  const rona = resep.wajah.rona ?? 0;
  const kepalaLeher = (x, y, z) => gabungSemua(0.03, kepalaD, leherD)(x, y, z);
  const bxK = (pakaiTelinga ? 0.285 : 0.25) * H;
  pasang('kepala_kulit', bentukMesh(kepalaLeher, [-bxK, u.bahuY - 0.01, -0.24 * H, bxK, u.kepalaY + 0.48 * H, 0.27 * H], 0.0088),
    (x, y, z) => { const t = mulus(u.kepalaY - 0.05, u.kepalaY + 0.02, y), o = bobotMuka(x / H, (y - u.kepalaY) / H, z / H); let n = 0; for (const k in o) { o[k] *= t; n += o[k]; } o.leher = 1 - t; o.kepala = t - n; return o; }, kulit, {
      ao: (x, y, z) => J ? Math.min(J.bayang(x, y, z), kepalaD(x, y, z) + 0.004) : kepalaD(x, y, z) + 0.004,
      warna: (x, y, z, c) => {
        const X = x / H, Y = (y - u.kepalaY) / H, a = Math.abs(X) - 0.118, b = Y - 0.12, r = rona * Math.exp(-(a * a) / 0.0013 - (b * b) / 0.00075) * (z > 0 ? 1 : 0);
        const h = 0.35 * Math.exp(-((X * X) / 0.0006 + (Y - 0.157) ** 2 / 0.0005)) * (z > 0 ? 1 : 0), t = r + h;
        c[1] = 1 - 0.42 * t; c[2] = 1 - 0.40 * t;
      }, galat: 0.00025,
    });
  const wajah = buatWajah(resep, kepalaL, bahan, rig.tulang, H); wajah.grup.scale.setScalar(H); rig.tulang.kepala.add(wajah.grup);

  /* ----- rambut / penutup kepala: hijab PBD ATAU rambut SDF berdinamika ----- */
  let krem = null, emas = null, bros = null, rambutObj = null;
  if (adaHijab) {
    const T = teksturHijab();
    krem = kain(resep.rambut.warna, 'kain_hijab', { roughness: 0.88, map: T.peta, normalMap: T.normal, normalScale: new THREE.Vector2(0.35, 0.35), sheen: 0.4 });
    const hijabRig = new THREE.SkinnedMesh(J.geometriRig(), krem); hijabRig.name = 'hijab'; hijabRig.bind(rig.kerangka, new THREE.Matrix4()); hijabRig.visible = false; akar.add(hijabRig); jala.hijab = hijabRig;
    const hijab = new THREE.Mesh(J.geo, krem); hijab.name = 'hijab_kain'; hijab.frustumCulled = false; hijab.castShadow = hijab.receiveShadow = true; akar.add(hijab);
    emas = new THREE.MeshStandardMaterial({ color: resep.rambut.bros, metalness: 0.85, roughness: 0.28 }); emas.name = 'emas';
    bros = new THREE.Group(); bros.name = 'bros'; akar.add(bros);
    const kel = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 + 0.3; return elips(Math.cos(a) * 0.0125, Math.sin(a) * 0.0125, 0.003, 0.0095, 0.0095, 0.006); });
    const m = bentukMesh(gabungSemua(0.004, ...kel, elips(0, 0, 0.006, 0.0075, 0.0075, 0.007)), [-0.032, -0.032, -0.012, 0.032, 0.032, 0.022], 0.0026), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.N, 3)); g.setIndex(m.I); const o = new THREE.Mesh(g, emas); o.name = 'bros_bunga'; o.castShadow = true; bros.add(o);
  } else {
    rambutObj = buatRambut(resep, kepalaL);
    rambutObj.grup.scale.setScalar(H);
    rig.tulang.kepala.add(rambutObj.grup);
  }
  if (wajah.jenggot && !adaHijab) {
    const f = bentukJenggot(kepalaL.polos, wajah.jenggot), kotak = [-0.24 * H, u.kepalaY - 0.1 * H, -0.02 * H, 0.24 * H, u.kepalaY + 0.2 * H, 0.26 * H];
    wajah.bahan.kumis.vertexColors = false;
    pasang('jenggot', bentukMesh((x, y, z) => f(x / H, (y - u.kepalaY) / H, z / H) * H, kotak, 0.0085), (x, y, z) => { const o = bobotMuka(x / H, (y - u.kepalaY) / H, z / H); let n = 0; for (const k in o) n += o[k]; o.kepala = 1 - n; return o; }, wajah.bahan.kumis, { ao: null, galat: 0.0004 });
  }

  let mMasker = null;
  if (K.muka?.jenis === 'masker') { // masker kain: kulit wajah bagian bawah ditebalkan, ikut rahang
    const k = kepalaL.polos, f = (x, y, z) => { const d = k(x, y, z), kain = Math.max(d - 0.0145, -0.004 - d), tepi = Math.max(0.018 - y + 0.4 * x * x, y - 0.168 + 1.1 * x * x, Math.abs(x) - 0.158, 0.02 - z); const tali = Math.max(Math.abs(d - 0.004) - 0.0085, Math.min(Math.abs(y - 0.142), Math.abs(y - 0.075 - (0.16 - z) * 0.12)) - 0.0078, z - 0.18, -0.012 - z, 0.12 - Math.abs(x)); return Math.min(iris(kain, tepi, 0.008) + 0.0012 * Math.sin(y * 210) * mulus(0.13, 0.05, Math.abs(x)), tali); };
    mMasker = kain(K.muka.warna, 'kain_masker'); pasang('masker', bentukMesh((x, y, z) => f(x / H, (y - u.kepalaY) / H, z / H) * H, [-0.26 * H, u.kepalaY - 0.02 * H, -0.02 * H, 0.26 * H, u.kepalaY + 0.2 * H, 0.29 * H], 0.0066), (x, y, z) => { const o = bobotMuka(x / H, (y - u.kepalaY) / H, z / H); delete o.hidung; let n = 0; for (const q in o) { o[q] *= 0.55; n += o[q]; } o.kepala = 1 - n; return o; }, mMasker, { ao: null, galat: 0.0003 });
  }
  let aks = null, prop = null;
  const kainHijab = {
    adaHijab, angin: J ? J.angin : { x: 0, y: 0, z: 0 },
    // uji: seberapa jauh (mm) lengan baju menyembul di atas kain yang seharusnya menutupinya
    lengan() { if (!J) return [0, 0]; akar.updateMatrixWorld(true); const m = jala.luaran ?? jala.blus, G = m.geometry.attributes, { pos, nor, NR, RU, RV } = J.kisi, v = new THREE.Vector3(), la = rig.indeks.lengan_atas_kiri, lb = rig.indeks.lengan_atas_kanan; let maks = 0, n = 0; for (let i = 0; i < G.position.count; i++) { let w = 0; for (let c = 0; c < 4; c++) { const b = G.skinIndex.getComponent(i, c); if (b === la || b === lb) w += G.skinWeight.getComponent(i, c); } if (w < 0.35) continue; m.getVertexPosition(i, v); let d = 6e-4, k = -1; for (let q = 0; q < NR; q++) { const e = (pos[q * 3] - v.x) ** 2 + (pos[q * 3 + 1] - v.y) ** 2 + (pos[q * 3 + 2] - v.z) ** 2; if (e < d) { d = e; k = q; } } if (k < 0 || J.sisaR[k] < 0.012) continue; const h = (v.x - pos[k * 3]) * nor[k * 3] + (v.y - pos[k * 3 + 1]) * nor[k * 3 + 1] + (v.z - pos[k * 3 + 2]) * nor[k * 3 + 2]; if (h > 0.0005) { n++; maks = Math.max(maks, h); } } return [+(maks * 1000).toFixed(1), n]; },
    segar() { if (J) { J.segar(akar); J.pasangBros(bros); } rambutObj?.maju(0); aks?.maju(0); prop?.maju(0); },
    tenang(n) {
      if (J) { J.tenang(akar, n); J.pasangBros(bros); }
      rambutObj?.maju(0);
      aks?.maju(0);
      prop?.maju(0);
    },
    maju(dt) {
      if (J) { J.maju(akar, dt); J.pasangBros(bros); }
      rambutObj?.maju(dt);
      aks?.maju(dt);
      prop?.maju(dt);
    },
    periksa: () => (J ? J.periksa(akar) : { tembus_mm: 0, regang_rata: 0, regang_maks: 0 }),
    ukurBiaya: () => (J ? J.ukurBiaya(akar) : { sasaran: 0, simulasi: 0, tabrak: 0, gambar: 0 }),
  };

  /* ----- tangan & lengan kulit terbuka ----- */
  {
    const T = sdfTangan(u.t.ukuranTangan), s = u.t.ukuranTangan, m = bentukMesh(T.f, [-0.045 * s, -0.155 * s, -0.056 * s, 0.035 * s, 0.05, 0.075 * s], 0.0047), M = rig.bind.tangan_kiri;
    const v = new THREE.Vector3();
    for (let i = 0; i < m.P.length; i += 3) {
      v.fromArray(m.P, i).applyMatrix4(M).toArray(m.P, i); v.fromArray(m.N, i).transformDirection(M).toArray(m.N, i);
    }
    const Mi = M.clone().invert(), bobot = (x, y, z) => { v.set(x, y, z).applyMatrix4(Mi); return T.bobot(v.x, v.y, v.z); };
    pasangKembar('tangan_kulit', m, bobot, kulit, { ao: P.lengan, galat: 0.0003 });
  }
  if (P.lenganPendek || P.lenganTigaPerempat) {
    const xT = u.tangan[0] + 0.05, yB = u.tangan[1] - 0.05;
    pasangKembar('lengan_kulit', bentukMesh(P.lenganKulit, [u.bahuX - 0.04, yB, -0.08, xT, u.bahuY + 0.04, 0.08], 0.0075), P.bobotLenganKulit, kulit, { galat: 0.0004 });
  }

  /* ----- baju atasan ----- */
  const xT = u.tangan[0] + 0.08, Lmax = L * Math.max(u.bahuM, u.pinggulM, u.perutM);
  const list = kain(K.baju.warnaList, 'list_baju');
  const matBaju = P.bajuJ === 'kemeja-batik'
    ? kain('#ffffff', 'kain_baju', { map: teksturKemejaBatik(K.baju), sheenColor: new THREE.Color(K.baju.warna) })
    : kain(K.baju.warna, 'kain_baju');
  const mBlus = bentukMesh(P.luaranLengan ? P.badan : P.blus, [-xT, P.blusBawah - 0.025, -0.24 * Lmax, xT, u.bahuY + 0.09, 0.24 * Lmax], 0.0108);
  const adaLuaran = !['tanpa', 'celemek'].includes(P.luaranJ); // lengan jaket menggantikan lengan baju
  pasang('blus', P.bajuJ === 'kemeja-batik' ? uvSilinder(mBlus, P.blusBawah, u.bahuY + 0.08) : mBlus, P.bobotBlus, matBaju, { lipat: P.isRok ? 0.45 : 0.22, galat: 0.0005 });

  if (!P.luaranLengan) {
    const x = u.bahuX + u.arah[0] * P.ujungLenganBaju, y = u.bahuY + u.arah[1] * P.ujungLenganBaju;
    pasangKembar('list_lengan', bentukMesh(P.listLengan, [x - 0.095, y - 0.085, -0.085, x + 0.085, y + 0.095, 0.085], 0.0036), P.bobotBlus, list);
  }
  if (!adaHijab) {
    const lipat = ['kemeja-kantor', 'kemeja-batik', 'jas-dokter', 'seragam-pelajar', 'polo'].includes(P.bajuJ), tegak = ['baju-koki', 'koko'].includes(P.bajuJ) || ['jaket-ojol', 'jas-hujan', 'jaket-bomber'].includes(P.luaranJ), rK = 0.13 * Lmax;
    pasang('kerah_baju', bentukMesh(tegak ? P.kerahLipat(true) : lipat ? P.kerahLipat(false) : P.kerahKaos, [-rK, P.yKerah - 0.075, -rK, rK, P.yKerah + 0.045, rK], tegak || lipat ? 0.0048 : 0.0052), (x, y) => { const t = mulus(P.yKerah - 0.02, P.yKerah + 0.03, y) * 0.3; return { torso: 1 - t, leher: t }; }, tegak && adaLuaran ? kain(K.luaran.warna, 'kerah_luaran') : lipat ? (P.bajuJ === 'kemeja-batik' ? list : kain(K.baju.warna, 'kerah')) : list, { galat: 0.0002 });
  }
  if (!adaLuaran || ['blazer', 'rompi', 'kardigan'].includes(P.luaranJ)) {
    const berkancing = ['kemeja-kantor', 'kemeja-batik', 'jas-dokter', 'baju-koki', 'seragam-pelajar', 'baju-petani', 'koko', 'kebaya', 'polo'].includes(P.bajuJ), batasKancing = P.bajuJ === 'polo' ? u.bahuY - 0.07 : P.bajuJ === 'koko' ? u.bahuY - 0.17 : P.blusBawah + 0.03;
    if (berkancing) {
      const tit = []; for (let y = P.yKerah - 0.055; y > batasKancing; y -= P.bajuJ === 'polo' ? 0.032 : 0.055) tit.push([y, P.depanBaju(y) + 0.0022]);
      pasang('kancing', bentukMesh((x, y, z) => { let d = 1; for (const [a, b] of tit) d = Math.min(d, elips(P.bajuJ === 'baju-koki' ? 0.026 : 0.0085, a, b, 0.0062, 0.0062, 0.0036)(P.bajuJ === 'baju-koki' ? Math.abs(x) : x, y, z)); return d; }, [-0.036, P.blusBawah, 0.03, 0.036, P.yKerah, 0.26 * Lmax], 0.0027), P.bobotBlus, list, { ao: null, lipat: P.isRok ? 0.45 : 0.22 });
    }
  }

  if (P.bajuJ === 'hoodie' && !adaHijab && !P.luaranLengan) pasang('tudung', bentukMesh(P.tudung, [-0.2 * Lmax, P.yKerah - 0.13, -0.24 * Lmax, 0.2 * Lmax, P.yKerah + 0.05, 0.15 * Lmax], 0.0072), () => ({ torso: 0.92, leher: 0.08 }), matBaju, { galat: 0.0003 });
  if (P.bajuJ === 'hoodie' && !adaLuaran && P.luaranJ !== 'celemek') pasang('saku_kanguru', bentukMesh(P.sakuKanguru, [-0.11, u.pinggulY - 0.02, 0, 0.11, u.pinggulY + 0.11, 0.24 * Lmax], 0.0058), P.bobotBlus, matBaju, { lipat: P.isRok ? 0.45 : 0.22, galat: 0.0002 });

  /* ----- luaran: celemek (Bu Ratmi / penjual bakso), jaket-ojol, jas-hujan, blazer, rompi, atau tanpa ----- */
  const listC = kain(K.luaran.warnaList, 'list_celemek'), cel = kain(K.luaran.warna, 'kain_celemek');
  if (P.luaranJ === 'celemek') {
    const kotakC = [-0.22 * Lmax, u.lututY - 0.07, -0.22 * Lmax, 0.22 * Lmax, u.bahuY - 0.01, 0.22 * Lmax];
    pasang('celemek', bentukMesh(P.celemek, kotakC, 0.0095), P.bobotTubuh, cel, { lipat: 0.29, galat: 0.00006, dalam: P.alas });
    pasang('list_celemek', bentukMesh(P.listCelemek, kotakC, 0.0044), P.bobotTubuh, listC, { lipat: 0.285, galat: 0.0004 });
    pasang('tali_celemek', bentukMesh(P.sabuk, [-0.21 * Lmax, P.pinggangY - 0.03, -0.21 * Lmax, 0.21 * Lmax, P.pinggangY + 0.03, 0.21 * Lmax], 0.007), P.bobotTubuh, listC, { dalam: P.alas });
    pasang('pita_celemek', bentukMesh(P.pita, [-0.1, P.pinggangY - 0.115, P.pitaZ - 0.065, 0.1, P.pinggangY + 0.06, P.pitaZ + 0.04], 0.005), P.bobotTubuh, listC);
    pasang('saku', bentukMesh(P.saku, [-0.09 * Lmax, P.sakuY - 0.06, 0.05, 0.09 * Lmax, P.sakuY + 0.06, 0.24 * Lmax], 0.0065), P.bobotTubuh, cel, { lipat: 0.29, galat: 0.00006, dalam: P.alas });
    pasang('list_saku', bentukMesh(P.listSaku, [-0.09 * Lmax, P.sakuY + 0.015, 0.05, 0.09 * Lmax, P.sakuY + 0.05, 0.24 * Lmax], 0.0036), P.bobotTubuh, listC, { lipat: 0.285, galat: 0.0004 });
    // Buku catatan + pensil di saku celemek
    const by = P.sakuY + 0.04, cari = (x) => { let z = 0.32; for (let i = 0; i < 60; i++) { const d = P.alas(x, by, z) - 0.0135; if (d < 3e-4) break; z -= d * 0.8; } return z; };
    const zb = cari(-0.02), zp = cari(0.035), w1 = P.bobotTubuh(-0.02, by, zb), w2 = P.bobotTubuh(0.035, by, zp);
    const buku = (x, y, z) => { const c = 0.985, s = 0.17, X = (x + 0.02) * c + (y - by) * s, Y = (y - by) * c - (x + 0.02) * s, q = [Math.abs(X) - 0.021, Math.abs(Y) - 0.032, Math.abs(z - zb) - 0.001]; return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(...q), 0) - 0.0042; };
    pasang('buku_catatan', bentukMesh(buku, [-0.06, by - 0.05, zb - 0.015, 0.02, by + 0.05, zb + 0.015], 0.003), () => w1, kain('#f6efe0', 'kertas', { sheen: 0 }), { lipat: 0.28, pusat: [-0.02, by, zb] });
    pasang('pensil', bentukMesh(kapsul([0.031, by - 0.03, zp + 0.001], [0.043, by + 0.04, zp + 0.002], 0.0052, 0.0052), [0.015, by - 0.045, zp - 0.012, 0.06, by + 0.055, zp + 0.014], 0.0028), () => w2, kain('#c23b2a', 'pensil', { sheen: 0, roughness: 0.4 }), { lipat: 0.28, pusat: [0.035, by, zp] });
  } else if (adaLuaran) {
    const mL = bentukMesh(P.luaranBadan, [-xT, u.pinggulY - 0.15, -0.24 * Lmax, xT, u.bahuY + 0.1, 0.24 * Lmax], 0.0108);
    const matL = P.luaranJ === 'jas-hujan'
      ? kain(K.luaran.warna, 'kain_luaran', { roughness: 0.35, clearcoat: 0.45, sheen: 0.15 })
      : cel;
    pasang('luaran', mL, P.bobotBlus, matL, { lipat: P.isRok ? 0.45 : 0.22, galat: 0.0004 });
    if (['jaket-ojol', 'jas-hujan', 'jaket-bomber'].includes(P.luaranJ)) {
      const mS = bentukMesh(P.stripLuaran, [-0.22 * Lmax, u.pinggulY - 0.08, -0.23 * Lmax, 0.22 * Lmax, u.bahuY - 0.05, 0.23 * Lmax], 0.0065);
      if (mS.I.length) pasang('strip_luaran', mS, P.bobotTubuh, listC, { galat: 0.0004 });
    }
  }

  /* ----- bawahan: rok batik, rok plisket, sarung kotak, celana panjang, celana pendek ----- */
  const B = K.bawahan;
  let matBawahan = null;
  if (P.isRok) {
    const m = uvSilinder(bentukMesh(P.rok, [-0.24 * Lmax, P.rokBawah - 0.015, -0.22 * Lmax, 0.24 * Lmax, P.rokAtas + 0.015, 0.22 * Lmax], 0.0115), P.rokBawah, P.rokAtas);
    if (P.bawahanJ === 'rok-batik-kawung') {
      matBawahan = kain('#ffffff', 'kain_rok', { map: teksturBatik(B), sheenColor: new THREE.Color(B.warna), side: THREE.DoubleSide });
    } else if (P.bawahanJ === 'sarung-kotak') {
      matBawahan = kain('#ffffff', 'kain_rok', { map: teksturSarung(B), sheenColor: new THREE.Color(B.warna), side: THREE.DoubleSide });
    } else {
      matBawahan = kain(B.warna, 'kain_rok', { side: THREE.DoubleSide });
    }
    pasang('rok', m, P.bobotTubuh, matBawahan, { lipat: 0.5, galat: 0.0003 });
    if (P.rokMini) { const kx = u.pinggulX, r = Math.sqrt(L * u.pinggulM); pasangKembar('kaki_kulit', bentukMesh(kapsul([kx, u.lututY - 0.115, 0], [kx, u.pinggulY - 0.05, 0], 0.0345 * r, 0.056 * r), [kx - 0.085, u.lututY - 0.18, -0.08, kx + 0.085, u.pinggulY + 0.02, 0.08], 0.0095), (x, y) => { const t = mulus(u.lututY + 0.035, u.lututY - 0.035, y); return { paha_kiri: 1 - t, betis_kiri: t }; }, kulit); }
  } else if (P.gamis) matBawahan = kain(B.warna, 'kain_dalaman'); // gamis menutup sampai mata kaki
  else {
    matBawahan = kain(B.warna, 'kain_celana', { roughness: 0.86, sheen: 0.32 });
    const y0C = P.isCelanaPendek ? u.lututY - 0.02 : u.mataKaki + 0.02;
    const mC = bentukMesh(P.celana, [-0.22 * Lmax, y0C, -0.18 * Lmax, 0.22 * Lmax, u.pinggulY + 0.11, 0.18 * Lmax], 0.0102);
    pasang('celana', mC, P.bobotCelana, matBawahan, { galat: 0.0004 });
  }

  /* ----- kaki, sepatu, sol, kaus kaki / betis kulit ----- */
  const kx = u.pinggulX, uk = u.t.ukuranKaki;
  const k0 = [kx - 0.075 * uk, -0.004, -0.095 * uk, kx + 0.075 * uk, P.sepatuJ === 'sepatu-bot' ? 0.21 * uk : 0.13, 0.145 * uk];
  pasangKembar('sepatu', bentukMesh(P.sepatu, k0, 0.0054), ['sepatu-bot', 'boots'].includes(P.sepatuJ) ? P.bobotKaki : tetap('kaki_kiri'), kain(K.sepatu.warna, 'sepatu', { roughness: P.sepatuJ === 'pantofel' ? 0.24 : 0.42, sheen: 0 }), { galat: 0.0003 });
  pasangKembar('sol', bentukMesh(P.sol, k0, 0.0065), tetap('kaki_kiri'), kain(K.sepatu.warnaSol, 'sol', { roughness: 0.7, sheen: 0 }));
  const pakaiKulitKaki = ['sandal-jepit', 'selop'].includes(P.sepatuJ) || P.isCelanaPendek;
  const matKaus = pakaiKulitKaki ? kulit : kain(K.sepatu.warnaKausKaki, 'kaus_kaki');
  pasangKembar('kaus_kaki', bentukMesh(P.kausKaki, [kx - 0.065, 0.005, -0.078, kx + 0.065, u.lututY + (P.isCelanaPendek ? 0.06 : 0.03), 0.12], 0.0078), P.bobotKaki, matKaus);

  /* ----- aksesori (tas, pita) & properti (leher, tangan) ----- */
  aks = buatAksesori({ akar, rig, u, P, J, jala, bahanKain: kain }); aks.atur(K);
  prop = buatProperti({ kepala: kepalaL, adaHijab, rig, u, P, resep, bahanKain: kain });

  /* ----- ganti warna instan tanpa rakit ulang ----- */
  const kulitLama = kulit.color.clone();
  const W = {
    'wajah.kulit': [kulit],
    'wajah.alis.warna': [wajah.bahan.alis],
    'wajah.mulut.warnaBibir': [wajah.bahan.bibir],
    ...(wajah.bahan.kumis ? { 'wajah.kumis.warna': [wajah.bahan.kumis] } : {}),
    ...(wajah.bahan.kacamata ? { 'wajah.kacamata.warna': [wajah.bahan.kacamata] } : {}),
    ...(adaHijab ? { 'rambut.warna': [krem], 'rambut.bros': [emas] } : rambutObj.warna),
    ...(P.bajuJ !== 'kemeja-batik' ? { 'kostum.baju.warna': [matBaju] } : {}),
    'kostum.baju.warnaList': [list],
    'kostum.luaran.warna': [cel],
    'kostum.luaran.warnaList': [listC],
    ...(!['rok-batik-kawung', 'sarung-kotak'].includes(P.bawahanJ) ? { 'kostum.bawahan.warna': [matBawahan] } : {}),
    'kostum.sepatu.warna': [jala.sepatu_kiri.material],
    'kostum.sepatu.warnaSol': [jala.sol_kiri.material],
    ...(!pakaiKulitKaki ? { 'kostum.sepatu.warnaKausKaki': [jala.kaus_kaki_kiri.material] } : {}),
    ...(mMasker ? { 'kostum.muka.warna': [mMasker] } : {}),
    ...aks.warna,
    ...prop.warna,
  };
  const warnai = (jalur, nilai) => {
    if (!W[jalur]) return false;
    for (const m of W[jalur]) {
      if (m.map && (jalur === 'rambut.warna' || jalur === 'kostum.baju.warna')) return false;
      m.color.set(nilai);
      if (jalur !== 'wajah.kulit' && m.sheenColor) m.sheenColor.copy(m.color).lerp(new THREE.Color('#ffffff'), 0.45);
    }
    if (jalur === 'wajah.kulit') {
      // rasio dicatat sekali dari warna awal, supaya warna sangat gelap tidak merusak kelopak dan kerutan
      for (const m of [...wajah.bahan.kelopak, wajah.bahan.lipat, wajah.bahan.kerut].filter(Boolean)) { const f = m.userData.rasioKulit ??= ['r', 'g', 'b'].map((c) => m.color[c] / Math.max(kulitLama[c], 1e-3)); m.color.setRGB(kulit.color.r * f[0], kulit.color.g * f[1], kulit.color.b * f[2]); }
      kulitLama.copy(kulit.color);
    }
    return true;
  };
  for (const j in aks.warna) { const [, a, b] = j.split('.'); if (K[a]?.[b]) warnai(j, K[a][b]); }

  const tinggiTotal = (u.kepalaY + 0.485 * H) * u.t.tinggi;
  let segitiga = 0; akar.traverse((o) => { if (o.isMesh && o.visible) segitiga += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (globalThis.location?.search.includes('uji')) console.info(Object.entries(jala).map(([n, m]) => n + ':' + m.geometry.index.count / 3).join(' '));
  return {
    resep, akar, rig, lipatan, ukuran: u, wajah, jala, kain: kainHijab, hijab: J, adaHijab, aksesori: aks, properti: prop, majuPegas(dt) { rambutObj?.maju(dt); prop.maju(dt); }, pegas: () => [...(rambutObj?.pegas ?? []), ...prop.pegas()], warnai, tinggi: tinggiTotal, segitiga,
    buang() {
      akar.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.normalMap?.dispose(); o.material.dispose(); } });
      akar.removeFromParent();
    },
  };
}
