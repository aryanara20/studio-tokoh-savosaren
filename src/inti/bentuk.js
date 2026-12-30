// Definisi bentuk (SDF) + bobot tulang untuk tubuh & pakaian multi-tokoh (multi-gender, multi-siluet),
// dihitung dari patokan ukuran. Bu Ratmi tetap 100% identik dengan fungsi dasar.
import { elips, kapsul, gabung, iris, gabungSemua, jepit, campur, mulus, bobotRuas, campurBobot, tukarSisi } from './sdf.js';
import { PATOKAN_JARI } from './rig.js';

const cerminX = (f) => (x, y, z) => f(Math.abs(x), y, z);

/* ===== KEPALA (ruang lokal sendi kepala, belum diskala) ===== */
export function sdfKepalaLokal(w = {}, pakaiTelinga = false) {
  const pipi = w.pipi ?? 1, dagu = w.dagu ?? 1, hid = w.hidung ?? 1, tel = w.telinga ?? 1, bentuk = w.bentuk ?? 'bulat';
  let rx = 0.222, ry = 0.216, rz = 0.212, jawW = 0.182, chinW = 0.075, chinY = 0.05;
  if (bentuk === 'oval') { rx = 0.212; ry = 0.225; jawW = 0.172; chinW = 0.068; chinY = 0.044; }
  else if (bentuk === 'tirus') { rx = 0.208; ry = 0.222; jawW = 0.162; chinW = 0.058; chinY = 0.042; }
  else if (bentuk === 'tegas') { rx = 0.226; ry = 0.218; jawW = 0.194; chinW = 0.092; chinY = 0.046; }
  else if (bentuk === 'kotak') { rx = 0.227; ry = 0.214; jawW = 0.203; chinW = 0.112; chinY = 0.05; }
  else if (bentuk === 'hati') { rx = 0.23; ry = 0.216; jawW = 0.166; chinW = 0.052; chinY = 0.038; }
  else if (bentuk === 'panjang') { rx = 0.207; ry = 0.232; jawW = 0.166; chinW = 0.074; chinY = 0.03; }

  const dasar = gabungSemua(0.075,
    elips(0, 0.238, -0.004, rx, ry, rz),
    elips(0, 0.142, 0.03, jawW * (0.9 + 0.1 * pipi), 0.142, 0.17),
    elips(0, chinY, 0.105, chinW * dagu, 0.05, 0.07));
  const tembem = cerminX(elips(0.098, 0.118, 0.122, 0.072 * pipi, 0.066 * pipi, 0.07));
  const [hl, ht, hz] = { mancung: [0.86, 1.05, 1.42], lebar: [1.42, 1.02, 0.98], pesek: [1.16, 0.82, 0.72], kecil: [0.72, 0.76, 0.8] }[w.bentukHidung] ?? [1, 1, 1];
  const bagianHidung = [elips(0, 0.158, 0.213, 0.021 * hid * hl, 0.017 * hid * ht, 0.021 * hid * hz), cerminX(elips(0.015 * hid * hl, 0.153, 0.205, 0.012 * Math.sqrt(hl), 0.011, 0.012 * Math.sqrt(hz)))];
  if (w.bentukHidung === 'mancung') bagianHidung.push(kapsul([0, 0.215, 0.202], [0, 0.166, 0.222], 0.008, 0.013)); // batang hidung
  const hidung = gabungSemua(0.012, ...bagianHidung);

  // Telinga organik halus (muncul bila tokoh tidak mengenakan hijab/helm tertutup)
  const telingaLuar = cerminX(elips(rx - 0.006 + 0.012 * (tel - 1), 0.178, -0.008, 0.036 * tel, 0.052 * tel, 0.026));
  const telingaCekung = cerminX(elips(rx + 0.008 + 0.03 * (tel - 1), 0.176, 0.004, 0.018 * tel, 0.028 * tel, 0.016));
  const telinga = (x, y, z) => iris(telingaLuar(x, y, z), -telingaCekung(x, y, z), 0.006);

  const wajahSaja = (x, y, z) => gabung(gabung(dasar(x, y, z), tembem(x, y, z), 0.05), hidung(x, y, z), 0.022);
  const f = pakaiTelinga
    ? (x, y, z) => gabung(wajahSaja(x, y, z), telinga(x, y, z), 0.018)
    : wajahSaja;

  // kedalaman permukaan wajah pada (x,y): dipakai alis, mulut, tahi lalat, kumis, kacamata
  f.z = (x, y) => { let z = 0.34; for (let i = 0; i < 26; i++) { const d = wajahSaja(x, y, z); if (d < 1e-4) break; z -= d * 0.92; if (z < -0.1) break; } return z; };
  f.polos = wajahSaja; // tanpa telinga: dasar rambut & penutup kepala
  f.rx = rx; f.ry = ry; f.rz = rz;
  return f;
}
export function sdfLeher(u) {
  return kapsul([0, u.bahuY - 0.04, 0], [0, u.kepalaY + 0.04, 0], 0.058 * u.L * Math.sqrt(u.bahuM));
}

/* ===== TANGAN KIRI (ruang lokal tangan) ===== */
export function sdfTangan(s) {
  const ruas = [['tangan', elips(0, -0.045, 0.001, 0.0225, 0.046, 0.04)]];
  for (const [n, [a, b, c, r]] of Object.entries(PATOKAN_JARI)) {
    ruas.push([`jari_${n}_1`, kapsul(a, b, r * 1.06, r)], [`jari_${n}_2`, kapsul(b, c, r, r * 0.92)]);
  }
  const jari = Object.keys(PATOKAN_JARI).map((_, i) => gabungSemua(0.004, ruas[1 + i * 2][1], ruas[2 + i * 2][1]));
  const pergelangan = kapsul([0, 0.05, 0], [0, -0.02, 0], 0.025, 0.026);
  const f = (x, y, z) => {
    let antar = jari[1](x, y, z); for (let i = 2; i < 5; i++) antar = gabung(antar, jari[i](x, y, z), 0.0035);
    let d = gabung(ruas[0][1](x, y, z), pergelangan(x, y, z), 0.03);
    d = gabung(d, antar, 0.014); return gabung(d, jari[0](x, y, z), 0.02);
  };
  const b = bobotRuas(ruas.map(([n, g]) => [n + '_kiri', g]), 0.0042);
  return { f: (x, y, z) => f(x / s, y / s, z / s) * s, bobot: (x, y, z) => b(x / s, y / s, z / s) };
}

/* ===== PAKAIAN MULTI-TOKOH ===== */
export function bentukPakaian(u, resep = null, tanpaHijab = false) {
  const { L, bahuY, pinggulY, lututY, bahuM, pinggulM, perutM } = u;
  const torsoY = pinggulY + 0.045;
  const K = resep?.kostum ?? {};
  const bajuJ = K.baju?.jenis ?? 'blus-panjang';
  const luaranJ = K.luaran?.jenis ?? 'celemek';
  const bawahanJ = K.bawahan?.jenis ?? 'rok-batik-kawung';
  const sepatuJ = K.sepatu?.jenis ?? 'flat';
  const gamis = bajuJ === 'gamis', rokMini = bawahanJ === 'rok-pendek', isRok = !gamis && (bawahanJ.startsWith('rok') || bawahanJ === 'sarung-kotak');
  const isCelanaPendek = bawahanJ === 'celana-pendek';
  const BERLENGAN = ['jaket-ojol', 'jas-hujan', 'blazer', 'kardigan', 'jaket-bomber'], lenganPendek = ['kaos', 'seragam-pelajar', 'polo'].includes(bajuJ) && !BERLENGAN.includes(luaranJ);
  const lenganTigaPerempat = bajuJ === 'baju-petani' && !BERLENGAN.includes(luaranJ);
  const pakaiCelemek = luaranJ === 'celemek';
  const luaranLengan = BERLENGAN.includes(luaranJ), tebalLuar = pakaiCelemek || luaranJ === 'tanpa' ? 0 : 0.01;

  const rokAtas = pinggulY + 0.09, rokBawah = rokMini ? lututY - 0.03 : bawahanJ === 'rok-plisket' ? 0.165 : 0.125;

  /* --- bobot bagian bawah --- */
  const bobotBawah = (x, y, z) => {
    const s = mulus(-0.085, 0.085, x), a = mulus(pinggulY + 0.035, pinggulY - 0.12, y), b = mulus(lututY + 0.06, lututY - 0.075, y) * 0.9;
    return { pinggul: 1 - a, paha_kiri: a * (1 - b) * s, betis_kiri: a * b * s, paha_kanan: a * (1 - b) * (1 - s), betis_kanan: a * b * (1 - s) };
  };
  const bobotTubuh = (x, y, z) => campurBobot(bobotBawah(x, y, z), { torso: 1 }, mulus(torsoY - 0.05, torsoY + 0.075, y));

  /* --- rok / sarung / pinggul --- */
  const jariRok = (y) => {
    const t = jepit((rokAtas - y) / (rokAtas - rokBawah));
    const a = mulus(0, 0.28, t);
    const lebarH = L * pinggulM;
    if (gamis) { const q = jepit((rokAtas - y) / (rokAtas - 0.1)); return [lebarH * (0.124 + 0.03 * mulus(0, 0.28, q) + 0.052 * q), L * perutM * (0.106 + 0.026 * mulus(0, 0.28, q) + 0.05 * q), q]; }
    if (!isRok) return [lebarH * (0.134 + 0.018 * a), L * perutM * (0.113 + 0.014 * a), t]; // celana: baju dan celemek jatuh lurus
    const mekar = bawahanJ === 'sarung-kotak' ? 0.012 : bawahanJ === 'rok-plisket' ? 0.042 : rokMini ? 0.034 : 0.024;
    return [lebarH * (0.122 + 0.045 * a + mekar * t), L * perutM * (0.104 + 0.036 * a + mekar * t), t];
  };
  const kerucut = (x, y, z, tebal = 0) => { const [rx, rz] = jariRok(y); return (Math.hypot(x / (rx + tebal), z / (rz + tebal)) - 1) * Math.min(rx, rz); };

  const dada = elips(0, bahuY - 0.082, 0.004, 0.124 * L * bahuM, 0.112, 0.097 * L * Math.sqrt(perutM));
  const perut = elips(0, pinggulY + 0.14, 0.014 * perutM, 0.128 * L * Math.sqrt(perutM * pinggulM), 0.135, 0.11 * L * perutM);
  const blusBawah = gamis ? 0.095 : bajuJ === 'jas-dokter' ? lututY + 0.02 : bajuJ === 'koko' ? pinggulY - 0.1 : bajuJ === 'kebaya' ? pinggulY - 0.07 : (bajuJ === 'blus-panjang' ? pinggulY - 0.085 : pinggulY - 0.045);

  const cBawah = lututY - 0.045, cPinggang = pinggulY + 0.085, cAtas = bahuY - 0.04;
  const busur = (x, z) => Math.atan2(x, z) * 0.158 * L;
  const kotakBulat = (a, b, hw, hh, r) => { const px = Math.abs(a) - hw + r, py = Math.abs(b) - hh + r; return Math.hypot(Math.max(px, 0), Math.max(py, 0)) + Math.min(Math.max(px, py), 0) - r; };
  const daerahCelemek = (x, y, z) => {
    if (z < -0.02 && Math.abs(x) < 0.05) return 0.1;
    const s = busur(x, z);
    return gabung(kotakBulat(s, y - (cPinggang + cBawah) / 2, 0.148 * L, (cPinggang - cBawah) / 2, 0.06), kotakBulat(s, y - (cAtas + cPinggang - 0.05) / 2, 0.082 * L, (cAtas - cPinggang + 0.05) / 2, 0.02), 0.03);
  };

  /* --- rok & sarung --- */
  const rok = (x, y, z) => {
    const sembunyi = pakaiCelemek ? 0.02 * mulus(-0.004, -0.034, daerahCelemek(x, y, z)) : 0;
    const t = jariRok(y)[2], th = Math.atan2(x, z);
    let lipit = 0;
    if (bawahanJ === 'rok-plisket') lipit = 0.009 * mulus(0.08, 1, t) * Math.sin(th * 20);
    else if (bawahanJ === 'sarung-kotak') lipit = 0.004 * mulus(0.2, 1, t) * Math.sin(th * 7 + 0.3);
    else lipit = 0.0085 * mulus(0.25, 1, t) * (Math.sin(th * 9 + 0.6) * 0.65 + Math.sin(th * 5 - 1.1) * 0.5);
    const pas = pakaiCelemek ? 0 : 0.02 * mulus(rokAtas - 0.075, rokAtas - 0.03, y); // menyempit di balik baju
    let d = kerucut(x, y, z) - lipit + sembunyi + pas;
    d = iris(d, Math.max(rokBawah - y, y - rokAtas), 0.012);
    return iris(d, -Math.max(kerucut(x, y, z) - lipit * (pakaiCelemek ? 1 : 0.4) + sembunyi + (pakaiCelemek ? 0.013 : 0.021) + 0.05 * mulus(rokBawah + 0.035, rokBawah + 0.115, y), y - (rokBawah + 0.12)), 0.006);
  };

  /* --- celana panjang & pendek (SDF 2 kaki sungguhan) --- */
  const kx = u.pinggulX;
  const kulot = bawahanJ === 'kulot', jogger = bawahanJ === 'jogger', kargo = bawahanJ === 'kargo', longgar = kargo ? 1.07 : 1;
  const rPaha = 0.066 * Math.sqrt(L * pinggulM) * longgar, rBetis = 0.051 * Math.sqrt(L * pinggulM) * longgar * (kulot ? 1.22 : 1);
  const batasCelana = isCelanaPendek ? lututY + 0.025 : u.mataKaki + 0.042;
  const panggulCel = elips(0, pinggulY + 0.02, 0.004, 0.128 * L * pinggulM, 0.102, 0.106 * L * perutM);
  const pipaPahaKiri = kapsul([kx, pinggulY + 0.01, 0], [kx * 1.02, lututY, 0.002], rPaha, rBetis * 1.12);
  const pipaBetisKiri = kapsul([kx * 1.02, lututY, 0.002], [kx, batasCelana, -0.004], rBetis * 1.10, isCelanaPendek ? rBetis * 1.15 : rBetis * (kulot ? 1.12 : jogger ? 0.82 : 0.96));
  const celana = (x, y, z) => {
    const ax = Math.abs(x);
    const kaki = isCelanaPendek
      ? iris(pipaPahaKiri(ax, y, z), batasCelana - y, 0.008)
      : gabung(pipaPahaKiri(ax, y, z), pipaBetisKiri(ax, y, z), 0.035);
    let d = gabung(panggulCel(x, y, z), kaki, 0.036);
    if (jogger) d = gabung(d, Math.max(kaki - 0.003, Math.abs(y - batasCelana - 0.016) - 0.016), 0.004) + 0.0016 * Math.sin(Math.atan2(ax - kx, z) * 26) * mulus(batasCelana + 0.034, batasCelana + 0.026, y); // manset karet
    if (kargo) { const px = ax - kx - rPaha * 0.86, py = y - (lututY + 0.075), k = Math.max(Math.abs(px) - 0.016, kotakBulat(z - 0.002, py, 0.04, 0.042, 0.01)); d = gabung(d, k, 0.004); d = gabung(d, Math.max(Math.abs(px) - 0.02, kotakBulat(z - 0.002, py - 0.032, 0.043, 0.012, 0.005)), 0.003); }
    d = iris(d, Math.max(batasCelana - y, y - (pinggulY + 0.095)), 0.01);
    return d + 0.014 * mulus(blusBawah + 0.005, blusBawah + 0.04, y); // mengecil di balik baju
  };
  const bobotCelana = (x, y, z) => {
    const kiri = x >= 0 ? 'kiri' : 'kanan';
    const ax = Math.abs(x);
    const wPinggul = mulus(pinggulY - 0.06, pinggulY + 0.05, y);
    const wLutut = mulus(lututY + 0.055, lututY - 0.055, y);
    const sisi = mulus(-0.028, 0.028, x); // pemisahan tajam di selangkangan kiri-kanan!
    const pKiri = (1 - wPinggul) * (1 - wLutut) * sisi;
    const bKiri = (1 - wPinggul) * wLutut * sisi;
    const pKanan = (1 - wPinggul) * (1 - wLutut) * (1 - sisi);
    const bKanan = (1 - wPinggul) * wLutut * (1 - sisi);
    return { pinggul: wPinggul, paha_kiri: pKiri, betis_kiri: bKiri, paha_kanan: pKanan, betis_kanan: bKanan };
  };

  /* --- blus / baju atasan --- */
  const kepak = (x, y, z) => {
    const th = Math.atan2(x, z), t = mulus(blusBawah + 0.15, blusBawah, y);
    const lebarKepak = bajuJ === 'blus-panjang' ? (0.013 + 0.012 * t) : (bajuJ === 'jas-dokter' ? (0.014 + 0.03 * t) : (0.008 + 0.004 * t));
    const ombak = bajuJ === 'blus-panjang' ? 0.004 * t * Math.sin(th * 8 + 2) : 0;
    let d = kerucut(x, y, z, lebarKepak) - ombak;
    if (gamis) d -= 0.006 * mulus(pinggulY, 0.12, y) * (Math.sin(th * 9 + 0.6) * 0.6 + Math.sin(th * 5 - 1.1) * 0.5);
    d = iris(d, Math.max(blusBawah - y, y - (pinggulY + 0.07)), 0.009);
    if (gamis) return iris(d, -Math.max(kerucut(x, y, z, lebarKepak) + 0.024, y - 0.2), 0.006); // berongga di bawah supaya kaki terlihat melangkah
    return d;
  };
  const pundak = kapsul([0, bahuY + 0.022, -0.002], [u.bahuX * 0.86, bahuY + 0.004, 0], 0.062 * L, 0.05); // bahu landai dari leher, terlihat tanpa hijab
  const badan = (x, y, z) => { const d = gabung(gabung(dada(x, y, z), perut(x, y, z), 0.07), kepak(x, y, z), 0.045); return tanpaHijab ? gabung(d, pundak(Math.abs(x), y, z), 0.03) : d; };

  const S = [u.bahuX, bahuY - 0.004, 0], E = u.siku, W = u.tangan, A = u.arah;
  const rLA = 0.057 * Math.pow(L, 0.45), rLB = 0.047 * Math.pow(L, 0.45);
  const lenganA = kapsul(S, E, rLA, rLB);
  const lenganB = kapsul(E, [W[0] + A[0] * 0.03, W[1] + A[1] * 0.03, 0], rLB * 0.98, rLB * 1.12);
  const sepanjang = (x, y) => (x - S[0]) * A[0] + (y - S[1]) * A[1];
  const ujungPenuh = u.la + u.lb + 0.004;
  const ujungLenganBaju = lenganPendek ? u.la * 0.72 : (lenganTigaPerempat ? u.la + u.lb * 0.48 : ujungPenuh);

  const lengan = (x, y, z) => {
    x = Math.abs(x);
    const s = sepanjang(x, y);
    const kerut = lenganPendek || lenganTigaPerempat ? 0 : 0.0028 * (Math.sin(s * 210 + z * 30) * Math.exp(-(((s - u.la) / 0.035) ** 2)) + Math.sin(s * 260 - z * 40) * Math.exp(-(((s - ujungLenganBaju + 0.045) / 0.022) ** 2)));
    let d = gabung(lenganA(x, y, z), lenganB(x, y, z), 0.03) - kerut;
    d = iris(d, s - ujungLenganBaju, 0.008);
    return iris(d, -Math.max((lenganPendek || lenganTigaPerempat ? gabung(lenganA(x, y, z), lenganB(x, y, z), 0.03) : lenganB(x, y, z)) + 0.0135, ujungLenganBaju - 0.024 - s), 0.004);
  };
  const blus = (x, y, z) => gabung(badan(x, y, z), lengan(x, y, z), 0.045);

  // Lengan kulit terbuka bila baju berlengan pendek atau 3/4
  const lenganKulitA = kapsul(S, E, rLA * 0.76, rLB * 0.78);
  const lenganKulitB = kapsul(E, [W[0] + A[0] * 0.02, W[1] + A[1] * 0.02, 0], rLB * 0.78, rLB * 0.66);
  const lenganKulit = (x, y, z) => {
    const s = sepanjang(x, y);
    let d = gabung(lenganKulitA(x, y, z), lenganKulitB(x, y, z), 0.024);
    d = iris(d, Math.max((ujungLenganBaju - 0.04) - s, s - (ujungPenuh + 0.006)), 0.006);
    return d;
  };

  const bLengan = bobotRuas([['badan', badan], ['lengan_atas_kiri', lenganA], ['lengan_bawah_kiri', lenganB]], 0.014);
  const bobotBlus = (x, y, z) => {
    if (x < 0) return tukarSisi(bobotBlus(-x, y, z));
    const w = bLengan(x, y, z), t = w.badan || 0, o = bobotTubuh(x, y, z);
    const s = mulus(0.045, 0.125, x) * mulus(bahuY - 0.09, bahuY + 0.01, y) * 0.75;
    const r = {}; for (const k in o) r[k] = o[k] * t * (1 - s);
    r.bahu_kiri = t * s; r.lengan_atas_kiri = w.lengan_atas_kiri; r.lengan_bawah_kiri = w.lengan_bawah_kiri; return r;
  };
  const bobotLenganKulit = bobotRuas([['lengan_atas_kiri', lenganKulitA], ['lengan_bawah_kiri', lenganKulitB]], 0.012);

  const listLengan = (x, y, z) => {
    x = Math.abs(x);
    const ref = lenganPendek || lenganTigaPerempat ? gabung(lenganA(x, y, z), lenganB(x, y, z), 0.03) : lenganB(x, y, z);
    return Math.hypot(sepanjang(x, y) - ujungLenganBaju + (lenganPendek ? 0.009 : 0.017), ref - 0.001) - 0.0052;
  };

  /* --- kerah: lipat (kemeja), tegak (koki, jaket), bulat (kaos) --- */
  const yKerah = bahuY + 0.066;
  const kerahLipat = (tegak) => (x, y, z) => {
    const r = Math.hypot(x, z * 1.04 - 0.002), rr = 0.066 * L * Math.sqrt(bahuM) + (tegak ? 0.004 : (yKerah - y) * 0.62 + 0.006) + tebalLuar, buka = z > 0 ? Math.abs(x) - (tegak ? 0.006 : 0.004 + Math.max(0, yKerah + 0.012 - y) * 0.55) : 1;
    const bawah = yKerah - (tegak ? 0.028 : 0.034 + (z > 0 ? 0.016 * mulus(0.075, 0.03, Math.abs(x)) : 0));
    return iris(iris(Math.abs(r - rr) - 0.0088, Math.max(bawah - y, y - yKerah - 0.012), 0.006), -buka, 0.005);
  };
  const kerahKaos = (() => {
    const R = 0.063 * L * Math.sqrt(bahuM), Y = [[0, 1], [1, 0], [0, -1]].map(([a, b]) => { let y = yKerah + 0.05; while (badan(a * (R + 0.003), y, b * (R + 0.003)) - tebalLuar > 0 && y > yKerah - 0.08) y -= 0.001; return y + 0.001; });
    return (x, y, z) => { const a = Math.abs(Math.atan2(x, z)) / Math.PI, t = a < 0.5 ? campur(Y[0], Y[1], mulus(0, 0.5, a)) : campur(Y[1], Y[2], mulus(0.5, 1, a)); return Math.hypot(Math.hypot(x, z) - R, (y - t) * 0.85) - 0.0092; };
  })();
  const plaket = (x, y, z) => iris(Math.hypot(Math.max(0, Math.abs(x) - 0.009), badan(x, y, z) - 0.0006) - 0.0046, Math.max(blusBawah + 0.004 - y, y - yKerah + 0.02, -z), 0.003);
  const depanBaju = (y) => { let z = 0.3; for (let i = 0; i < 60; i++) { const d = badan(0, y, z); if (d < 3e-4) break; z -= d * 0.8; } return z; };

  // tudung hoodie/jaket yang terlipat di punggung + saku kanguru
  const tudung = (x, y, z) => { const a = Math.atan2(x, z), b = mulus(0.35, 2.4, Math.abs(a)), R = 0.082 * L * Math.sqrt(bahuM) + 0.03 * b, cy = yKerah - 0.012 - 0.035 * b; return iris(Math.hypot((Math.hypot(x, z + 0.012) - R) / (0.55 + 0.75 * b), (y - cy) / (0.62 + 0.85 * b)) * 0.62 - 0.0165, 0.016 - Math.abs(x) - Math.max(0, -z) * 9, 0.008); };
  const sakuKanguru = (x, y, z) => { const py = y - (pinggulY + 0.045); return z < 0 ? 0.1 : iris(Math.max(badan(x, y, z) - 0.0085, -(badan(x, y, z) + 0.006)), Math.max(Math.abs(py) - 0.042, Math.abs(x) - 0.088 + Math.max(0, py + 0.005) * 0.75), 0.005); };

  /* --- alas permukaan tubuh + celemek / luaran --- */
  const kerucutC = (x, y, z) => {
    const t = mulus(blusBawah + 0.15, blusBawah, y);
    let d = kerucut(x, y, z, 0.013 + 0.014 * t);
    return iris(d, y - (pinggulY + 0.07), 0.009);
  };
  const alas = (x, y, z) => { const d = gabung(gabung(dada(x, y, z), perut(x, y, z), 0.07), kerucutC(x, y, z), 0.045) - tebalLuar; return tanpaHijab ? gabung(d, pundak(Math.abs(x), y, z) - tebalLuar, 0.03) : d; };
  const lapis = (d, luar) => Math.max(d - luar, -(d + 0.014));
  const celemek = (x, y, z) => iris(lapis(alas(x, y, z), 0.011), daerahCelemek(x, y, z), 0.005);
  const listCelemek = (x, y, z) => Math.hypot(alas(x, y, z) - 0.0095, daerahCelemek(x, y, z) + 0.002) - 0.0046;
  const sabuk = (x, y, z) => iris(lapis(alas(x, y, z), 0.0165), Math.abs(y - cPinggang) - 0.0125, 0.006);
  const kY = pinggulY - 0.065;
  const daerahSaku = (x, y, z) => (z < 0 ? 0.1 : kotakBulat(busur(x, z), y - kY, 0.066 * L, 0.042, 0.018));
  const saku = (x, y, z) => iris(lapis(alas(x, y, z), 0.0195), daerahSaku(x, y, z), 0.004);
  const listSaku = (x, y, z) => Math.max(Math.hypot(alas(x, y, z) - 0.0185, y - (kY + 0.032)) - 0.0042, daerahSaku(x, y, z) + 0.002);
  const pz = -(jariRok(cPinggang)[1] + 0.024);
  const pita = cerminX(gabungSemua(0.012, elips(0, cPinggang, pz, 0.017, 0.016, 0.013), kapsul([0.012, cPinggang + 0.002, pz], [0.058, cPinggang + 0.02, pz - 0.006], 0.008, 0.021), kapsul([0.008, cPinggang - 0.008, pz], [0.036, cPinggang - 0.085, pz - 0.03], 0.007, 0.0115)));

  // Luaran: jaket, jas hujan, dan blazer punya lengan sendiri (baju dalam tanpa lengan), jadi dua kain tidak berebut tempat.
  const luaranBadan = (x, y, z) => {
    const T = { 'jaket-ojol': [0.05, 0.034], 'jas-hujan': [0.13, 0.036], blazer: [0.075, 0.03], rompi: [0.06, 0.012], kardigan: [0.17, 0.03], 'jaket-bomber': [0.045, 0.034] }[luaranJ]; if (!T) return 1;
    let d = (luaranLengan ? blus(x, y, z) : badan(x, y, z)) - tebalLuar; const ax = Math.abs(x);
    const atas = luaranLengan ? bahuY + 0.07 : bahuY + 0.07; d = iris(d, Math.max(ax < 0.13 * L ? pinggulY - T[0] - y : -1, y - atas), 0.006);
    if (!luaranLengan) d = iris(d, ax - (u.bahuX - 0.012) - Math.max(0, bahuY - 0.1 - y) * 2, 0.008); // rompi: lubang lengan
    if (z > 0 && ['blazer', 'rompi', 'kardigan'].includes(luaranJ)) d = iris(d, (luaranJ === 'kardigan' ? 0.034 : 0.012) + (luaranJ === 'kardigan' ? 0.03 : 0.052) * mulus(pinggulY + 0.05, bahuY + 0.03, y) - ax, 0.006); // bukaan depan V
    return Math.max(d, -(badan(x, y, z) + 0.012)); // berongga: baju dalam tetap terlihat di bukaan
  };
  // permukaan terluar badan (untuk handuk, dasi, stetoskop, tali ransel)
  const permukaan = (x, y, z) => { let d = Math.min(blus(x, y, z), luaranJ === 'tanpa' || pakaiCelemek ? 1 : luaranBadan(x, y, z)); if (pakaiCelemek) d = Math.min(d, celemek(x, y, z)); return d; };
  const stripLuaran = (x, y, z) => {
    if (luaranJ === 'jaket-bomber') return iris(lapis(alas(x, y, z), 0.004), Math.abs(y - (pinggulY - 0.032)) - 0.014, 0.005) + 0.0014 * Math.sin(Math.atan2(x, z) * 60); // rib bawah
    // Strip reflektif dada/punggung untuk jaket-ojol & jas-hujan
    if (luaranJ !== 'jaket-ojol' && luaranJ !== 'jas-hujan') return 1;
    const yStrip = luaranJ === 'jas-hujan' ? pinggulY - 0.04 : pinggulY + 0.175;
    return iris(lapis(alas(x, y, z), 0.006), Math.abs(y - yStrip) - 0.013, 0.004);
  };

  /* --- sepatu, sandal, bot, kaus kaki / betis kulit (kiri) --- */
  const uk = u.t.ukuranKaki, sp = (f) => (x, y, z) => f((x - kx) / uk, y / uk, z / uk) * uk;
  const badanSepatu = gabungSemua(0.035, elips(0, 0.036, 0.048, 0.047, 0.036, 0.066), elips(0, 0.045, -0.022, 0.037, 0.043, 0.046));
  const sepatu = sp((x, y, z) => {
    if (sepatuJ === 'sandal-jepit') {
      // Tali V sandal jepit
      const t1 = kapsul([-0.038, 0.016, 0.022], [0, 0.048, 0.078], 0.0075, 0.0075);
      const t2 = kapsul([0.038, 0.016, 0.022], [0, 0.048, 0.078], 0.0075, 0.0075);
      return gabung(t1(x, y, z), t2(x, y, z), 0.006);
    }
    if (sepatuJ === 'sepatu-bot' || sepatuJ === 'boots') {
      const tinggi = sepatuJ === 'boots' ? 0.122 : 0.195, bot = gabung(badanSepatu(x, y, z), kapsul([0, 0.045, -0.012], [0, 0.185, -0.006], 0.045, 0.050)(x, y, z), 0.022);
      return iris(bot, Math.max(0.014 - y, y - tinggi), 0.008);
    }
    if (sepatuJ === 'selop') return iris(iris(badanSepatu(x, y, z), 0.012 - y, 0.006), Math.max(0.012 - z, -(elips(0, 0.03, 0.03, 0.036, 0.03, 0.05)(x, y, z))), 0.008);
    let d = badanSepatu(x, y, z);
    if (sepatuJ === 'sneakers') d = gabung(d, elips(0, 0.056, 0.025, 0.044, 0.038, 0.054)(x, y, z), 0.02);
    d = iris(d, 0.012 - y, 0.006);
    const potong = sepatuJ === 'flat' ? elips(0, 0.092, 0.002, 0.031, 0.05, 0.052) : elips(0, 0.102, -0.005, 0.031, 0.045, 0.045);
    return iris(d, -potong(x, y, z), 0.008);
  });
  const telapak2 = (x, z) => (Math.hypot(x / campur(0.043, 0.051, mulus(-0.05, 0.05, z)), (z - 0.022) / 0.098) - 1) * 0.045;
  const solTebal = ['sneakers', 'sepatu-bot', 'boots'].includes(sepatuJ) ? 0.012 : 0.0085;
  const sol = sp((x, y, z) => iris(telapak2(x, z), Math.abs(y - solTebal) - solTebal, 0.006));
  const kausKaki = (x, y, z) => gabung(
    sp(gabungSemua(0.03, elips(0, 0.036, 0.04, 0.04, 0.029, 0.058), elips(0, 0.045, -0.02, 0.031, 0.036, 0.038)))(x, y, z),
    kapsul([kx, 0.06, -0.012], [kx, lututY + (isCelanaPendek ? 0.04 : -0.02), 0], 0.031, 0.043)(x, y, z),
    0.03
  );
  const bobotKaki = (x, y, z) => { const a = mulus(0.05, 0.115, y); return { kaki_kiri: 1 - a, betis_kiri: a }; };

  return {
    alas, badan, blus, kerahLipat, kerahKaos, yKerah, plaket, depanBaju, luaranLengan, tebalLuar, tudung, sakuKanguru, permukaan, sepanjang, bobotBlus, lengan, lenganKulit, bobotLenganKulit, listLengan,
    lenganPendek, lenganTigaPerempat, ujungLenganBaju,
    rok, rokAtas, rokBawah, celana, bobotCelana, isRok, rokMini, gamis, isCelanaPendek,
    bobotTubuh, bobotBawah,
    celemek, listCelemek, sabuk, saku, listSaku, sakuY: kY, pita, pitaZ: pz, pinggangY: cPinggang,
    luaranBadan, stripLuaran, luaranJ, bajuJ, bawahanJ, sepatuJ,
    perut, sepatu, sol, kausKaki, bobotKaki, dada, lenganA, blusBawah,
  };
}
