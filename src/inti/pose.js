// Pose & animasi prosedural. Tiap pose adalah fungsi waktu -> spesifikasi; kaki & sebagian lengan memakai IK
// supaya telapak menapak lantai dan tangan benar-benar sampai ke sasaran.
import * as THREE from 'three';
import { ikDuaRuas, lengkapiSendi } from './rig.js';
import { terapkanGeser } from './sendi.js';

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, rad = THREE.MathUtils.degToRad;
// tekukan [pangkal, ujung] jempol, telunjuk, tengah, manis, kelingking; ruas ketiga mengikuti ruas ujung
export const TANGAN = {
  santai: [[8, 10], [16, 22], [22, 28], [26, 32], [30, 34]],
  buka: [[-14, 0], [-4, 2], [-4, 2], [-4, 2], [-4, 4]],
  kepal: [[34, 44], [82, 88], [84, 90], [84, 90], [82, 88]],
  tunjuk: [[34, 44], [0, 2], [80, 90], [84, 90], [82, 88]],
  dagu: [[-6, 8], [20, 30], [66, 82], [72, 84], [74, 84]],
  jempol: [[-26, -8], [80, 88], [84, 90], [84, 90], [82, 88]],
  damai: [[36, 46], [-2, 0], [-2, 0], [80, 88], [80, 88]],
  oke: [[24, 34], [44, 52], [8, 10], [4, 6], [0, 4]],
  genggam: [[26, 34], [58, 66], [60, 68], [60, 68], [58, 66]],
  jepit: [[18, 16], [34, 34], [36, 36], [36, 36], [34, 34]],
  topang: [[-18, 0], [10, 14], [10, 14], [10, 14], [12, 16]],
};
export const LABEL_TANGAN = { auto: 'Ikut pose', santai: 'Santai', buka: 'Terbuka', kepal: 'Mengepal', tunjuk: 'Menunjuk', jempol: 'Jempol', damai: 'Damai', oke: 'Oke', genggam: 'Menggenggam', jepit: 'Memegang tipis', topang: 'Menopang' };
// benda di tangan menentukan bentuk jari
const PEGANG = { 'sendok-sayur': 'genggam', sabit: 'genggam', 'tongkat-kayu': 'genggam', 'tas-belanja': 'genggam', 'kopi-gelas': 'jepit', hp: 'jepit', 'papan-jalan': 'jepit', 'buku-catatan': 'jepit', 'mangkuk-bakso': 'topang' };
const bentukTangan = (r, sisi, pose) => { const pilih = r.tangan?.[sisi]; return TANGAN[pilih] ? pilih : PEGANG[r.kostum?.[sisi === 'kiri' ? 'propertiKiri' : 'propertiKanan']] ?? pose; };
export function putarJari(T, sisi, id) {
  const s = sisi === 'kanan' ? -1 : 1; ['jempol', 'telunjuk', 'tengah', 'manis', 'kelingking'].forEach((n, j) => {
    const [x, y] = TANGAN[id][j], f = [1, 2, 3].map((k) => T[`jari_${n}_${k}_${sisi}`]);
    if (n === 'jempol') { putar(f[0], [x * 0.9, 0, -x * 0.9], s); putar(f[1], [y * 0.5, 0, -y * 0.3], s); putar(f[2], [y * 0.4, 0, -y * 0.25], s); } else { putar(f[0], [0, 0, -x], s); putar(f[1], [0, 0, -y * 0.72], s); putar(f[2], [0, 0, -y * 0.55], s); }
  });
}
const napas = (t) => S(t * 1.9);
// lengan: {atas:[ayunX, putarY, bukaZ], bawah:[..], tangan:[..]} derajat, simetris; atau {ik:[x,y,z], siku:[..], tangan}
const ringan = (t, x = 0) => ({ atas: [4 + x, 0, 17 + napas(t) * 0.8], bawah: [-20 - x * 0.4, 0, 0], tangan: [0, 0, 4] });
const tapak = (dx, z, yaw = 10, pitch = 0, y = 0) => ({ dx, y, z, yaw, pitch });

export const POSE = {
  santai: { label: 'Santai', ekspresi: 'senang', gerak: true, f: (t) => ({ pinggul: { p: [0.006, napas(t) * 0.0022, 0], r: [0, 0, 1.2] }, torso: [napas(t) * 0.9, 0, -1.6], kepala: [-napas(t) * 0.7, S(t * 0.6) * 4, 2.2], lengan: { kiri: ringan(t), kanan: ringan(t, 3) }, jari: ['santai', 'santai'], kaki: { kiri: tapak(0.004, 0.012, 14), kanan: tapak(0.002, -0.004, 10) } }) },
  melambai: { label: 'Melambai', ekspresi: 'senang', gerak: true, f: (t) => { const w = S(t * 7.5); return { pinggul: { p: [0.012, napas(t) * 0.002, 0], r: [0, 0, 2] }, torso: [0, -3, 3 + w * 0.6], kepala: [0, -5, 7 + w * 1.2], lengan: { kiri: ringan(t), kanan: { ik: [0.305 + w * 0.03, 0.385 - w * 0.008, 0.085], siku: [0.55, -0.85, -0.1], tangan: [w * 13, 0, 0] } }, jari: ['santai', 'buka'], kaki: { kiri: tapak(0.004, 0.01, 14), kanan: tapak(0.004, 0, 10) } }; } },
  jalan: { label: 'Jalan', ekspresi: 'senang', gerak: true, f: (t) => langkah(t * 5.4, { L: 0.088, angkat: 0.045, bob: 0.009, lengan: 26, siku: 26, condong: 3, putar: 6 }) },
  lari: { label: 'Lari', ekspresi: 'kaget', gerak: true, f: (t) => langkah(t * 9.2, { L: 0.128, angkat: 0.105, bob: 0.024, lengan: 46, siku: 84, condong: 12, putar: 10, kepal: true, terbang: 0.022 }) },
  duduk: { label: 'Duduk', ekspresi: 'senang', gerak: true, bangku: true, f: (t, u) => ({ pinggul: { mutlakY: DUDUK(u) + 0.088, p: [0, 0, -0.03], r: [-2, 0, 0] }, torso: [3 + napas(t) * 0.8, 0, 0], kepala: [0, S(t * 0.6) * 5, 3], lengan: { kiri: { ik: [0.088, 0.142, 0.118], siku: [0.8, 0, -0.6], tangan: [-14, 0, 0], dunia: 1 }, kanan: { ik: [0.088, 0.142, 0.118], siku: [0.8, 0, -0.6], tangan: [-14, 0, 0], dunia: 1 } }, jari: ['santai', 'santai'], kaki: { kiri: tapak(0.006, 0.205, 8), kanan: tapak(0.006, 0.205, 8) } }) },
  menunjuk: { label: 'Menunjuk', ekspresi: 'percayaDiri', gerak: true, f: (t) => ({ pinggul: { p: [-0.01, napas(t) * 0.002, 0], r: [0, -8, -1.5] }, torso: [1, -8, -1], kepala: [0, 22, -2], lengan: { kiri: { atas: [-62, 0, 62], bawah: [-6 + napas(t), 0, 0], tangan: [0, 0, 0] }, kanan: { ik: [0.150, 0.035, 0.035], siku: [1, 0.05, -0.55], tangan: [10, 0, -30] } }, jari: ['tunjuk', 'kepal'], kaki: { kiri: tapak(0.008, 0.02, 20), kanan: tapak(0.008, -0.012, 12) } }) },
  berpikir: { label: 'Berpikir', ekspresi: 'bingung', gerak: true, f: (t) => { const g = S(t * 1.3); return { pinggul: { p: [0.01, napas(t) * 0.002, 0], r: [0, 0, 2] }, torso: [2, 4, 1], kepala: [-3 + g * 1.5, 7, -6 + g * 2], lengan: { kanan: { ik: [0.07, 0.362 + g * 0.002, 0.212], siku: [0.75, -0.65, 0.1], tangan: [-4, 0, 22] }, kiri: { ik: [-0.075, 0.168, 0.178], siku: [0.75, -0.4, -0.45], tangan: [0, 0, 0] } }, jari: ['santai', 'dagu'], kaki: { kiri: tapak(0.004, 0.014, 14), kanan: tapak(0.004, 0, 10) } }; } },
  kaget: { label: 'Kaget', ekspresi: 'kaget', gerak: true, f: (t) => { const g = S(t * 16) * 0.5; return { pinggul: { p: [0, -0.012, -0.012], r: [-3, 0, 0] }, torso: [-6, 0, g * 0.6], kepala: [-3, 0, g], lengan: { kiri: { atas: [-22, 52, 46], bawah: [-122 + g * 2, 0, 0], tangan: [0, 0, 0] }, kanan: { atas: [-22, 52, 46], bawah: [-122 - g * 2, 0, 0], tangan: [0, 0, 0] } }, jari: ['buka', 'buka'], kaki: { kiri: tapak(0.02, 0.016, 16), kanan: tapak(0.02, -0.01, 16) } }; } },
  percayaDiri: { label: 'Percaya diri', ekspresi: 'percayaDiri', gerak: true, f: (t) => ({ pinggul: { p: [0.008, napas(t) * 0.002, 0], r: [0, 0, 1.5] }, torso: [-4 + napas(t) * 0.8, 0, -1.5], kepala: [-5, S(t * 0.7) * 5, 2], lengan: { kiri: { ik: [0.156, 0.03, 0.03], siku: [1, 0.05, -0.5], tangan: [10, 0, -30] }, kanan: { ik: [0.156, 0.03, 0.03], siku: [1, 0.05, -0.5], tangan: [10, 0, -30] } }, jari: ['kepal', 'kepal'], kaki: { kiri: tapak(0.022, 0.01, 20), kanan: tapak(0.022, 0, 20) } }) },
  siapKerja: { label: 'Siap kerja', ekspresi: 'senang', gerak: true, f: (t) => { const g = S(t * 3.2); return { pinggul: { p: [-0.006, -0.008 + napas(t) * 0.002, 0], r: [0, 4, 0] }, torso: [3, 4, -2], kepala: [-3, -6, 3 + g], lengan: { kanan: { ik: [0.262, 0.335 + g * 0.007, 0.105], siku: [0.7, -0.8, -0.15], tangan: [0, 0, 0] }, kiri: { atas: [22, 0, 30], bawah: [-62, 0, 0], tangan: [0, 0, 0] } }, jari: ['kepal', 'kepal'], kaki: { kiri: tapak(0.016, 0.035, 16), kanan: tapak(0.016, -0.02, 14) } }; } },
  tertawa: { label: 'Tertawa', ekspresi: 'tertawa', gerak: true, f: (t) => { const g = Math.abs(S(t * 7)), a = S(t * 1.1); return { pinggul: { p: [0, -0.01 - g * 0.004, -0.006], r: [-3, 0, a * 1.5] }, torso: [-7 + g * 2.5, 0, a * 2], kepala: [-9 + g * 4, 0, a * 5], lengan: { kanan: { ik: [0.03, 0.098 + g * 0.004, 0.182], siku: [0.85, -0.25, -0.45], tangan: [0, 0, 0] }, kiri: { atas: [-18, 40, 40], bawah: [-100 + g * 5, 0, 0], tangan: [0, 0, 0] } }, jari: ['buka', 'santai'], kaki: { kiri: tapak(0.012, 0.012, 16), kanan: tapak(0.012, -0.004, 14) } }; } },
  sedih: { label: 'Sedih', ekspresi: 'sedih', gerak: true, f: (t) => ({ pinggul: { p: [0, -0.006 + napas(t * 0.7) * 0.002, 0], r: [2, 0, 0] }, torso: [9 + napas(t * 0.7) * 1.2, 0, 0], kepala: [15, S(t * 0.5) * 3, 4], lengan: { kiri: { atas: [-14, 0, 9], bawah: [-14, 0, 0], tangan: [0, 0, 0] }, kanan: { atas: [-14, 0, 9], bawah: [-14, 0, 0], tangan: [0, 0, 0] } }, jari: ['santai', 'santai'], kaki: { kiri: tapak(-0.008, 0.004, 4), kanan: tapak(-0.008, 0, 4) } }) },
  tpose: { label: 'T-pose', ekspresi: 'datar', gerak: false, f: () => ({ pinggul: { p: [0, 0, 0], r: [0, 0, 0] }, torso: [0, 0, 0], kepala: [0, 0, 0], lengan: { kiri: { atas: [0, 0, 90], bawah: [0, 0, 0], tangan: [0, 0, 0] }, kanan: { atas: [0, 0, 90], bawah: [0, 0, 0], tangan: [0, 0, 0] } }, jari: ['buka', 'buka'], kaki: { kiri: tapak(0, 0, 0), kanan: tapak(0, 0, 0) } }) },
};
export const DUDUK = (u) => u.lututY - 0.012; // tinggi dudukan bangku mengikuti panjang betis

function langkah(f, o) {
  const kaki = (p) => { // p: 0..TAU. Separuh menapak (mundur), separuh melayang (maju)
    const a = ((p % TAU) + TAU) % TAU;
    if (a < Math.PI) { const k = a / Math.PI; return tapak(-0.018, o.L * (1 - 2 * k), 4, k > 0.72 ? ((k - 0.72) / 0.28) * 32 : k < 0.14 ? -(1 - k / 0.14) * 14 : 0, k > 0.72 ? ((k - 0.72) / 0.28) * 0.026 : 0); }
    const k = (a - Math.PI) / Math.PI, e = k * k * (3 - 2 * k);
    return tapak(-0.018, o.L * (-1 + 2 * e), 4, k < 0.55 ? 32 + S((k / 0.55) * Math.PI) * o.angkat * 300 - (k / 0.55) * 32 : -((k - 0.55) / 0.45) * 14, 0.026 * (1 - k) + S(k * Math.PI) * o.angkat);
  };
  const a = C(f), ln = (s) => ({ atas: [4 + s * o.lengan, 0, 15], bawah: [-o.siku - (s < 0 ? -s : 0) * 10, 0, 0], tangan: [0, 0, 0] });
  return {
    pinggul: { p: [S(f) * 0.006, C(f * 2) * -o.bob - 0.004 + (o.terbang || 0) * Math.max(0, -C(f * 2 + 0.6)), 0], r: [o.condong * 0.35, -a * o.putar, S(f) * -1.8] },
    torso: [o.condong * 0.65, a * o.putar * 1.7, S(f) * 1.6], kepala: [-o.condong * 0.7, -a * o.putar * 0.6, 0],
    lengan: { kiri: ln(a), kanan: ln(-a) }, jari: o.kepal ? ['kepal', 'kepal'] : ['santai', 'santai'], kaki: { kiri: kaki(f), kanan: kaki(f + Math.PI) },
  };
}

const E = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), m4 = new THREE.Matrix4();
const putar = (b, r = [0, 0, 0], s = 1) => b.quaternion.setFromEuler(E.set(rad(r[0]), rad(r[1]) * s, rad(r[2]) * s));

export function terapkanPose(tokoh, id, t) {
  const { rig: { tulang: T, torsoY, dadaY }, ukuran: u, akar } = tokoh, p = POSE[id].f(t, u);
  // duduk sambil memegang benda: tangan di atas paha masing-masing, bukan bertumpuk di tengah
  if (id === 'duduk') { const K = tokoh.resep.kostum, kosong = (q) => !q || q === 'tanpa'; if (!(kosong(K.propertiKiri) && kosong(K.propertiKanan))) for (const s of ['kiri', 'kanan']) p.lengan[s] = { ...p.lengan[s], ik: [0.165, 0.15, 0.135], siku: [0.9, 0, -0.45] }; }
  const pg = p.pinggul; T.pinggul.position.set(pg.p[0], (pg.mutlakY ?? u.pinggulY) + pg.p[1], pg.p[2]); putar(T.pinggul, pg.r);
  putar(T.torso, p.torso.map((x) => x * 0.62)); putar(T.dada, p.torso.map((x) => x * 0.38)); putar(T.leher, p.kepala.map((x) => x * 0.35)); putar(T.kepala, p.kepala.map((x) => x * 0.65));

  // Saat telapak miring, ujung jari/tumit tidak boleh masuk lantai: angkat mata kaki seperlunya.
  for (const k of [p.kaki.kiri, p.kaki.kanan]) {
    const c = C(rad(k.pitch)), n = S(rad(k.pitch)), uk = u.t.ukuranKaki, ujung = Math.min(-u.mataKaki * c - 0.072 * uk * n, -u.mataKaki * c + 0.07 * uk * n);
    k.y = Math.max(k.y, -ujung - u.mataKaki);
  }
  // Turunkan panggul secukupnya bila langkah terlalu lebar, supaya kedua telapak tetap sampai lantai.
  if (pg.mutlakY === undefined) {
    let maks = Infinity; const R = (u.paha + u.betis) * 0.996;
    for (const [s, k] of [[1, p.kaki.kiri], [-1, p.kaki.kanan]]) { const dx = s * (u.pinggulX + k.dx) - (T.pinggul.position.x + s * u.pinggulX), dz = k.z - T.pinggul.position.z; maks = Math.min(maks, u.mataKaki + k.y + Math.sqrt(Math.max(0, R * R - dx * dx - dz * dz))); }
    T.pinggul.position.y = Math.min(T.pinggul.position.y, maks);
  }
  akar.updateMatrixWorld(true); const inv = akar.matrixWorld.clone().invert();
  ['kiri', 'kanan'].forEach((sisi, i) => {
    const s = i ? -1 : 1, a = p.lengan[sisi], atas = T[`lengan_atas_${sisi}`], bawah = T[`lengan_bawah_${sisi}`], bahu = T[`bahu_${sisi}`];
    if (a.ik) {
      putar(bahu); const g = m4.multiplyMatrices(inv, T.dada.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(0, torsoY - dadaY, 0)).clone(), ruang = a.dunia ? m4.multiplyMatrices(inv, T.pinggul.matrixWorld).clone() : g;
      const target = v.set(a.ik[0] * s, a.ik[1], a.ik[2]).applyMatrix4(ruang).clone(), kutub = new THREE.Vector3(a.siku[0] * s, a.siku[1], a.siku[2]).transformDirection(ruang);
      ikDuaRuas(akar, atas, bawah, u.la, u.lb, target, kutub, -1);
    } else { if (id !== 'tpose' && a.atas[2] < 35) a.atas[2] += tokoh.aksesori?.bukaan(sisi) ?? 0; putar(bahu, [0, 0, Math.max(0, a.atas[2] - 55) * 0.22], s); putar(atas, [a.atas[0], a.atas[1], a.atas[2] - Math.max(0, a.atas[2] - 55) * 0.22], s); putar(bawah, a.bawah, s); }
    putar(T[`tangan_${sisi}`], a.tangan, s);
    putarJari(T, sisi, bentukTangan(tokoh.resep, sisi, p.jari[i]));
    const k = p.kaki[sisi], paha = T[`paha_${sisi}`], betis = T[`betis_${sisi}`], kaki = T[`kaki_${sisi}`];
    const { qBawah } = ikDuaRuas(akar, paha, betis, u.paha, u.betis, v.set(s * (u.pinggulX + k.dx), u.mataKaki + k.y, k.z).clone(), new THREE.Vector3(s * S(rad(k.yaw)), 0, C(rad(k.yaw))), 1);
    kaki.quaternion.copy(qBawah.invert().multiply(q.setFromEuler(E.set(rad(k.pitch), rad(k.yaw) * s, 0, 'YXZ')))); E.order = 'XYZ';
    putar(T[`jari_kaki_${sisi}`], [k.pitch > 0 ? -k.pitch * 0.85 : 0, 0, 0]); // jari kaki tetap menapak saat tumit terangkat
  });
}

/* ---------- pemutar: transisi halus antarpose dan antarekspresi ---------- */
import { ambilEkspresi, jepitEkspresi, EKSPRESI, PegasMuka, kedipPada, lirikPada } from './ekspresi.js';
import { susunBicara, mulutPada, rautPada, campurMulut, BIDANG_MULUT } from './bicara.js';
const halus = (t) => t * t * t * (t * (t * 6 - 15) + 10);
export class Pemutar {
  constructor(tokoh) { this.tokoh = tokoh; this.waktu = 0; this.kecepatan = 1; this.main = true; this.pose = tokoh.resep.pose; this.ekspresi = tokoh.resep.ekspresi; this.tp = 1; this.jam = 0; this.geser = {}; this.muka = {}; this.angin = 0.5; this.hidup = true; Object.assign(this, this.uraikanMuka(this.ekspresi)); this.pegas = new PegasMuka(ambilEkspresi(this.dasarMuka, this.muka)); }
  // id bisa pose bawaan atau pose kustom {dasar, geser} dari resep
  uraikan(id) { const k = this.tokoh.resep.poseKustom?.find((p) => p.id === id); return k ? { dasar: k.dasar, geser: JSON.parse(JSON.stringify(k.geser)) } : { dasar: id, geser: {} }; }
  uraikanMuka(id) { const k = this.tokoh.resep.ekspresiKustom?.find((p) => p.id === id); return k ? { dasarMuka: k.dasar, muka: { ...k.muka } } : { dasarMuka: id, muka: {} }; }
  potret() { return this.tokoh.rig.daftar.map((b) => b.quaternion.clone()); }
  gantiPose(id, langsung) { this.lama = this.potret(); this.lamaP = this.tokoh.rig.tulang.pinggul.position.clone(); this.pose = id; Object.assign(this, this.uraikan(id)); this.tp = langsung ? 1 : 0; if (langsung) { this.perbarui(0); this.tokoh.kain.tenang(); } }
  gantiEkspresi(id, langsung) { this.ekspresi = id; Object.assign(this, this.uraikanMuka(id)); if (langsung) { this.pegas.langsung(ambilEkspresi(this.dasarMuka, this.muka)); this.perbarui(0); this.tokoh.kain.segar(); } }
  // Bicara: jadwal berjalan memakai jamnya sendiri, atau jam suara bila `jam` diisi (fungsi -> detik)
  bicara(teks, opsi = {}) { this.dialog = { jadwal: typeof teks === 'string' ? susunBicara(teks, opsi) : teks, t: 0, kuat: opsi.kuat ?? 1, jam: opsi.jam ?? null, tahan: opsi.tahan ?? false }; return this.dialog.jadwal; }
  diam() { this.dialog = null; }
  perbarui(dt) {
    if (this.dialog) { const D = this.dialog; if (D.jam) D.t = D.jam(); else if (!D.tahan) D.t += dt; if (D.t > D.jadwal.durasi && !D.tahan) { this.dialog = null; this.selesaiBicara?.(); } }
    this.jam += dt; if (this.main) this.waktu += dt * this.kecepatan;
    const T = this.tokoh.rig.tulang, t = this.waktu;
    this.tp = Math.min(1, this.tp + dt / 0.55);
    terapkanPose(this.tokoh, this.dasar ?? 'santai', t); terapkanGeser(this.tokoh, this.geser); lengkapiSendi(T);
    if (this.tp < 1 && this.lama) { const k = halus(this.tp); this.tokoh.rig.daftar.forEach((b, i) => b.quaternion.copy(this.lama[i].clone().slerp(b.quaternion, k))); const P = T.pinggul.position; P.copy(this.lamaP.clone().lerp(P, k)); }
    const a = v.set(0, 1, 0), tekuk = ['kiri', 'kanan'].reduce((s, k) => s + a.set(0, 1, 0).applyQuaternion(T[`paha_${k}`].quaternion).y, 0) / 2; // 1 = paha lurus, 0 = tertekuk 90 derajat
    for (const j of this.tokoh.lipatan) j.morphTargetInfluences[0] = Math.min(1, Math.max(0, (0.88 - tekuk) / 0.6));
    this.perbaruiMuka(dt, t, T);
    { // angin dari serong depan + aliran udara karena tokoh bergerak maju
      const laju = { jalan: 1.3, lari: 3.6 }[this.dasar] ?? 0, a = this.tokoh.kain.angin; a.x = this.angin * 0.8; a.z = -this.angin * 0.6 - (this.main ? laju * this.kecepatan : 0);
    }
    if (dt > 0) this.tokoh.kain.maju(dt);
  }
  perbaruiMuka(dt, t, T) {
    const D = this.dialog, raut = D && rautPada(D.jadwal, D.t), dasar = raut || this.dasarMuka, ke = ambilEkspresi(dasar, raut ? {} : this.muka), m = D && mulutPada(D.jadwal, D.t); if (dt > 0) this.pegas.maju(ke, dt); else if (!this.main || D?.tahan) this.pegas.langsung(ke);
    const e = { ...this.pegas.x }; let kedip = 0;
    if (this.hidup) {
      const h = EKSPRESI[dasar]?.hidup?.(t); for (const k in h) if (!m || !BIDANG_MULUT.includes(k)) e[k] += h[k];
      if (m) e.kepalaX += m.tekan * 1.6; // anggukan kecil di suku kata yang ditekan
      // ekspresi ikut menggerakkan kepala
      T.kepala.quaternion.multiply(q.setFromEuler(E.set(rad(e.kepalaX), rad(e.kepalaY), rad(e.kepalaZ), 'XYZ')));
      const [lx, ly] = lirikPada(t); e.pandangX += lx * 0.55; e.pandangY += ly * 0.55;
      // mata menahan arah pandang saat kepala bergerak
      this.tokoh.akar.updateMatrixWorld(true); const f = v.set(0, 0, 1).transformDirection(T.kepala.matrixWorld);
      e.pandangX -= THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(Math.atan2(f.x, f.z)) * 0.55, -15, 15); e.pandangY -= THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(Math.asin(f.y)) * 0.5, -10, 10);
      kedip = e.kelopakAtas > 15 && e.kelopakBawah < 0 && this.main ? kedipPada(t) : 0;
      e.kelopakAtas += e.pandangY * 0.55; e.alisNaik -= kedip * 0.1; e.pipi += kedip * 0.08; jepitEkspresi(e);
    }
    if (m) campurMulut(e, m, D.kuat); this.kini = e; this.mulut = m; this.tokoh.wajah.terapkan(e, kedip);
  }
}
