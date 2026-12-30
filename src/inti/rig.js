// Rig: ukuran tubuh, hierarki tulang bernama (lihat STRUKTUR di bawah), dan IK dua ruas untuk lengan & kaki.
import * as THREE from 'three';
import { TULANG_MUKA } from './muka.js';
import { mulus } from './sdf.js';

export const TUBUH_BAKU = {
  tinggi: 1, lebarBadan: 1, ukuranKepala: 1, panjangTorso: 1,
  panjangLengan: 1, panjangKaki: 1, ukuranTangan: 1, ukuranKaki: 1,
  bahu: 1, pinggul: 1, perut: 1,
};
const SUDUT_LENGAN = 50; // derajat dari vertikal saat bind (A-pose)

// Semua patokan tubuh dihitung dari resep; pakaian, kain & wajah hanya memakai patokan ini.
export function hitungUkuran(tubuh) {
  const t = { ...TUBUH_BAKU, ...tubuh }, K = 0.435 * t.panjangKaki, L = t.lebarBadan;
  const bahuM = t.bahu ?? 1, pinggulM = t.pinggul ?? 1, perutM = t.perut ?? 1;
  const mataKaki = 0.065, pinggulY = mataKaki + K, lututY = mataKaki + K * 0.51;
  const bahuY = pinggulY + 0.35 * t.panjangTorso;
  const bahuX = 0.118 * L * bahuM;
  const pinggulX = 0.07 * L * Math.sqrt(pinggulM);
  const s = Math.sin((SUDUT_LENGAN * Math.PI) / 180), c = Math.cos((SUDUT_LENGAN * Math.PI) / 180);
  const la = 0.165 * t.panjangLengan, lb = 0.15 * t.panjangLengan;
  return {
    t, L, H: t.ukuranKepala, bahuM, pinggulM, perutM,
    mataKaki, lututY, pinggulY, pinggulX, bahuY, bahuX, la, lb,
    arah: [s, -c, 0],
    siku: [bahuX + s * la, bahuY - c * la, 0],
    tangan: [bahuX + s * (la + lb), bahuY - c * (la + lb), 0],
    kepalaY: bahuY + 0.12, // sendi kepala; pusat tengkorak ada di atasnya
    paha: pinggulY - lututY, betis: lututY - mataKaki,
  };
}

const JARI = ['jempol', 'telunjuk', 'tengah', 'manis', 'kelingking'];
// Patokan jari kiri dalam ruang tangan (jari ke -Y, telapak ke -X, jempol ke +Z).
export const PATOKAN_JARI = {
  jempol: [[-0.006, -0.03, 0.026], [-0.012, -0.056, 0.046], [-0.016, -0.078, 0.056], 0.0128],
  telunjuk: [[0, -0.078, 0.0285], [0, -0.103, 0.032], [0, -0.127, 0.035], 0.0108],
  tengah: [[0, -0.083, 0.0095], [0, -0.111, 0.0105], [0, -0.137, 0.0115], 0.0112],
  manis: [[0, -0.081, -0.0100], [0, -0.107, -0.0115], [0, -0.131, -0.0125], 0.0108],
  kelingking: [[0, -0.073, -0.0285], [0, -0.094, -0.0325], [0, -0.113, -0.036], 0.0098],
};

export function buatRig(u) {
  const tulang = {}, daftar = [];
  const tambah = (nama, induk, p, rz = 0) => {
    const b = new THREE.Bone(); b.name = nama; b.position.set(...p); b.rotation.z = rz;
    if (induk) tulang[induk].add(b); tulang[nama] = b; daftar.push(b); return b;
  };
  const torsoY = u.pinggulY + 0.045, leherY = u.bahuY + 0.035;
  tambah('pinggul', null, [0, u.pinggulY, 0]);
  tambah('torso', 'pinggul', [0, torsoY - u.pinggulY, 0]);
  const dadaY = torsoY + 0.125 * u.t.panjangTorso;
  tambah('dada', 'torso', [0, dadaY - torsoY, 0]); // ruas punggung atas; torso = ruas pinggang
  tambah('leher', 'dada', [0, leherY - dadaY, 0]);
  tambah('kepala', 'leher', [0, u.kepalaY - leherY, 0]);
  for (const [sisi, s] of [['kiri', 1], ['kanan', -1]]) {
    const r = (s * SUDUT_LENGAN * Math.PI) / 180, uT = u.t.ukuranTangan;
    tambah(`bahu_${sisi}`, 'dada', [s * 0.035, u.bahuY - dadaY, 0]);
    tambah(`lengan_atas_${sisi}`, `bahu_${sisi}`, [s * (u.bahuX - 0.035), 0, 0], r);
    tambah(`lengan_bawah_${sisi}`, `lengan_atas_${sisi}`, [0, -u.la, 0]);
    tambah(`tangan_${sisi}`, `lengan_bawah_${sisi}`, [0, -u.lb, 0]);
    tambah(`siku_${sisi}`, `lengan_atas_${sisi}`, [0, -u.la, 0]); // penyangga: berputar separuh tekukan supaya siku tidak kempis
    tambah(`pilin_lengan_${sisi}`, `lengan_bawah_${sisi}`, [0, -u.lb * 0.55, 0]); // meneruskan separuh putaran pergelangan
    for (const j of JARI) {
      const [a, b, c] = PATOKAN_JARI[j];
      tambah(`jari_${j}_1_${sisi}`, `tangan_${sisi}`, [s * a[0] * uT, a[1] * uT, a[2] * uT]);
      tambah(`jari_${j}_2_${sisi}`, `jari_${j}_1_${sisi}`, [s * (b[0] - a[0]) * uT, (b[1] - a[1]) * uT, (b[2] - a[2]) * uT]);
      tambah(`jari_${j}_3_${sisi}`, `jari_${j}_2_${sisi}`, [0, 1, 2].map((k) => (c[k] - b[k]) * 0.52 * uT * (k ? 1 : s)));
    }
    tambah(`paha_${sisi}`, 'pinggul', [s * u.pinggulX, 0, 0]);
    tambah(`betis_${sisi}`, `paha_${sisi}`, [0, -u.paha, 0]);
    tambah(`lutut_${sisi}`, `paha_${sisi}`, [0, -u.paha, 0]); // penyangga lutut
    tambah(`kaki_${sisi}`, `betis_${sisi}`, [0, -u.betis, 0]);
    tambah(`jari_kaki_${sisi}`, `kaki_${sisi}`, [0, 0.016 - u.mataKaki, 0.062 * u.t.ukuranKaki]);
  }
  for (const n in TULANG_MUKA) tambah(n, 'kepala', TULANG_MUKA[n][0].map((v) => v * u.H)); // rig muka
  const indeks = Object.fromEntries(daftar.map((b, i) => [b.name, i]));
  tulang.pinggul.updateMatrixWorld(true);
  const bind = Object.fromEntries(daftar.map((b) => [b.name, b.matrixWorld.clone()]));
  return { tulang, daftar, indeks, bind, torsoY, dadaY, leherY, pecah: pembagiBobot(u, bind, dadaY), kerangka: new THREE.Skeleton(daftar) };
}

/* ---------- bobot tulang rinci: bentuk cukup menyebut tulang besar, pembagian ke ruas kecil dihitung di sini ---------- */
function pembagiBobot(u, bind, dadaY) {
  const inv = Object.fromEntries(Object.entries(bind).map(([n, m]) => [n, m.clone().invert().elements])), uT = u.t.ukuranTangan, uk = u.t.ukuranKaki;
  const ly = (n, x, y, z) => { const e = inv[n]; return e[1] * x + e[5] * y + e[9] * z + e[13]; }, lz = (n, x, y, z) => { const e = inv[n]; return e[2] * x + e[6] * y + e[10] * z + e[14]; };
  // anggota: true untuk kulit, lengan baju, dan celana. Rok dan celemek tidak memakai penyangga lutut.
  return (o, x, y, z, anggota) => {
    const r = {}, beri = (n, w) => { if (w > 0) r[n] = (r[n] ?? 0) + w; };
    for (const n in o) {
      const w = o[n]; if (!(w > 0)) continue; const i = n.lastIndexOf('_'), sisi = n.slice(i + 1), t0 = n.slice(0, i); let t = 0, ke = null;
      if (n === 'torso') { ke = 'dada'; t = mulus(dadaY - 0.055, dadaY + 0.055, y); }
      else if (t0 === 'lengan_bawah') { ke = `pilin_lengan_${sisi}`; t = mulus(-0.3 * u.lb, -0.9 * u.lb, ly(n, x, y, z)); }
      else if (t0 === 'kaki') { ke = `jari_kaki_${sisi}`; t = mulus(-0.012 * uk, 0.016 * uk, lz(ke, x, y, z)); }
      else if (t0.startsWith('jari_') && t0.endsWith('_2')) { ke = `${t0.slice(0, -1)}3_${sisi}`; t = mulus(0.004 * uT, -0.004 * uT, ly(ke, x, y, z)); }
      beri(n, w * (1 - t)); if (ke) beri(ke, w * t);
    }
    if (anggota) for (const s of ['kiri', 'kanan']) for (const [a, b, c, k, lebar] of [['lengan_atas', 'lengan_bawah', 'pilin_lengan', 'siku', 0.03], ['paha', 'betis', null, 'lutut', 0.034]]) {
      const A = `${a}_${s}`, B = `${b}_${s}`, C = c && `${c}_${s}`, j = (r[A] ?? 0) + (r[B] ?? 0) + (C ? r[C] ?? 0 : 0); if (j < 0.05) continue;
      const g = 0.72 * Math.exp(-((ly(B, x, y, z) / lebar) ** 2)); if (g < 0.02) continue; for (const n of [A, B, C]) if (n && r[n]) r[n] *= 1 - g; beri(`${k}_${s}`, j * g);
    }
    return r;
  };
}
// Sesudah pose terpasang: tulang turunan mengikuti sendi utamanya.
const qI = new THREE.Quaternion(), qP = new THREE.Quaternion();
export function lengkapiSendi(T) {
  for (const s of ['kiri', 'kanan']) {
    T[`siku_${s}`].quaternion.copy(qI).slerp(T[`lengan_bawah_${s}`].quaternion, 0.5); T[`lutut_${s}`].quaternion.copy(qI).slerp(T[`betis_${s}`].quaternion, 0.5);
    const q = T[`tangan_${s}`].quaternion, l = Math.hypot(q.y, q.w) || 1; qP.set(0, q.y / l, 0, q.w / l); T[`pilin_lengan_${s}`].quaternion.copy(qI).slerp(qP, 0.5); // hanya komponen pilin
  }
}

/* ---------- nama tulang untuk engine lain ---------- */
const JARI_EN = { jempol: 'Thumb', telunjuk: 'Index', tengah: 'Middle', manis: 'Ring', kelingking: 'Little' };
export const NAMA_TULANG = { indonesia: { label: 'Indonesia (asli)' }, godot: { label: 'Godot / Unity humanoid' }, mixamo: { label: 'Mixamo' }, vrm: { label: 'VRM 1.0' } };
export function petaNama(gaya) { // nama Indonesia -> nama standar; tulang tanpa padanan tetap memakai nama asli
  if (!NAMA_TULANG[gaya] || gaya === 'indonesia') return {};
  const o = {}, G = gaya === 'godot', X = gaya === 'mixamo', kecil = (s) => s[0].toLowerCase() + s.slice(1), pas = (id, god, mix) => { o[id] = G ? god : X ? `mixamorig:${mix}` : kecil(god); };
  pas('pinggul', 'Hips', 'Hips'); pas('torso', 'Spine', 'Spine'); pas('dada', 'Chest', 'Spine1'); pas('leher', 'Neck', 'Neck'); pas('kepala', 'Head', 'Head'); if (!X) o.rahang = G ? 'Jaw' : 'jaw';
  for (const [s, S] of [['kiri', 'Left'], ['kanan', 'Right']]) {
    for (const [i, g, m] of [['bahu', 'Shoulder', 'Shoulder'], ['lengan_atas', 'UpperArm', 'Arm'], ['lengan_bawah', 'LowerArm', 'ForeArm'], ['tangan', 'Hand', 'Hand'], ['paha', 'UpperLeg', 'UpLeg'], ['betis', 'LowerLeg', 'Leg'], ['kaki', 'Foot', 'Foot'], ['jari_kaki', 'Toes', 'ToeBase']]) pas(`${i}_${s}`, S + g, S + m);
    for (const j in JARI_EN) for (const n of [1, 2, 3]) pas(`jari_${j}_${n}_${s}`, `${S}${JARI_EN[j]}${(j === 'jempol' ? ['Metacarpal', 'Proximal', 'Distal'] : ['Proximal', 'Intermediate', 'Distal'])[n - 1]}`, `${S}Hand${j === 'kelingking' ? 'Pinky' : JARI_EN[j]}${n}`);
  }
  return o;
}

/* ---------- IK dua ruas ---------- */
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), mt = new THREE.Matrix4();
// Arahkan `atas`+`bawah` agar ujungnya sampai `target` (ruang akar). kutub = arah tekukan. tekuk: -1 siku, +1 lutut.
export function ikDuaRuas(akar, atas, bawah, a, b, target, kutub, tekuk) {
  akar.updateWorldMatrix(true, true);
  const inv = akar.matrixWorld.clone().invert(), S = v().setFromMatrixPosition(atas.matrixWorld).applyMatrix4(inv);
  const d = v().subVectors(target, S), D = THREE.MathUtils.clamp(d.length(), Math.abs(a - b) + 0.03, (a + b) * 0.999);
  d.normalize();
  const sumbuX = v().crossVectors(kutub, d).multiplyScalar(tekuk).normalize();
  const tegak = v().crossVectors(d, sumbuX).multiplyScalar(tekuk).normalize();
  const cosA = THREE.MathUtils.clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  if (tegak.dot(kutub) < 0) tegak.negate();
  const siku = S.clone().addScaledVector(d, a * cosA).addScaledVector(tegak, a * sinA), ujung = S.clone().addScaledVector(d, D);
  const qAtas = basis(sumbuX, v().subVectors(siku, S)), qBawah = basis(sumbuX, v().subVectors(ujung, siku));
  const qInduk = q().setFromRotationMatrix(mt.multiplyMatrices(inv, atas.parent.matrixWorld).extractRotation(mt.clone()));
  atas.quaternion.copy(qInduk.invert().multiply(qAtas));
  bawah.quaternion.copy(qAtas.clone().invert().multiply(qBawah));
  return { qBawah };
}
function basis(x, arah) {
  const y = arah.clone().normalize().negate(), z = v().crossVectors(x, y).normalize(), xx = v().crossVectors(y, z);
  return q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, y, z));
}
