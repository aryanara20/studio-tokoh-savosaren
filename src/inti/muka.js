// Rig muka: tulang di bawah sendi kepala. Kulit wajah, bibir, alis, tahi lalat, kacamata, dan tepi hijab
// memakai bobot yang sama, jadi semuanya bergerak bersama saat berekspresi.
import * as THREE from 'three';
import { mulus, jepit } from './sdf.js';

// [posisi (satuan kepala), jari-jari pengaruh, kekuatan]
const T = {
  pipi: [[0.104, 0.118, 0.165], 0.088, 0.95], sudut_mulut: [[0.052, 0.09, 0.19], 0.05, 0.85],
  bibir_atas: [[0.03, 0.103, 0.198], 0.03, 0.55], bibir_bawah: [[0.029, 0.066, 0.193], 0.03, 0.5], pipi_bawah: [[0.104, 0.058, 0.145], 0.06, 0.7],
  cuping_hidung: [[0.026, 0.153, 0.204], 0.026, 0.55], bawah_mata: [[0.08, 0.178, 0.185], 0.042, 0.55], alis_tengah: [[0.086, 0.288, 0.178], 0.045, 0.55],
  alis_dalam: [[0.05, 0.285, 0.195], 0.062, 0.9], alis_luar: [[0.118, 0.28, 0.155], 0.066, 0.9],
};
const TENGAH = { hidung: [[0, 0.158, 0.214], 0.036, 0.7], bibir_atas: [[0, 0.106, 0.2], 0.036, 0.7], bibir_bawah: [[0, 0.062, 0.195], 0.036, 0.6], dagu: [[0, 0.022, 0.172], 0.05, 0.6] };
export const TULANG_MUKA = { rahang: [[0, 0.135, 0.02], 0, 1] };
for (const k in TENGAH) TULANG_MUKA[k] = TENGAH[k];
for (const k in T) for (const [s, n] of [[1, 'kiri'], [-1, 'kanan']]) TULANG_MUKA[`${k}_${n}`] = [[T[k][0][0] * s, T[k][0][1], T[k][0][2]], T[k][1], T[k][2]];

const lokal = Object.entries(TULANG_MUKA).filter(([, t]) => t[1] > 0);
// bobot titik kulit (satuan kepala). Sisanya milik tulang kepala.
export function bobotMuka(x, y, z) {
  const o = {}; if (z < 0.01) return o;
  const depan = mulus(0.01, 0.09, z), a = [];
  const r = mulus(0.098, 0.05, y) * mulus(0.0, 0.1, z) * mulus(0.2, 0.12, Math.abs(x)); if (r > 0.01) a.push(['rahang', r]);
  for (const [n, [p, jari, kuat]] of lokal) { const d = ((x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2) / (jari * jari); if (d < 1) { const w = (1 - d) ** 2 * kuat * depan; if (w > 0.008) a.push([n, w]); } }
  a.sort((p, q) => q[1] - p[1]); if (a.length > 3) { const s = a[3][1]; a.length = 3; for (const q of a) q[1] -= s; } // GPU & GLB: 4 pengaruh, satu untuk kepala; dikurangi yang keempat supaya batasnya tetap mulus
  let t = 0; for (const q of a) t += q[1]; const s = t > 0.97 ? 0.97 / t : 1; for (const [n, w] of a) o[n] = w * s; return o;
}

export function buatMuka(tulang, H) {
  const nama = Object.keys(TULANG_MUKA), P = Object.fromEntries(nama.map((n) => [n, { c: TULANG_MUKA[n][0], g: [0, 0, 0], r: 0 }])), rad = Math.PI / 180;
  // angka ekspresi -> gerak otot
  function gerakkan(e) {
    const s = e.senyum, b = e.buka, bul = e.bulat, naik = Math.max(0, s), turun = Math.max(0, -s), pipi = jepit(naik * (0.62 + 0.3 * b) + (e.pipi ?? 0), 0, 1.5);
    const set = (n, x, y, z, r = 0) => { const p = P[n]; p.g[0] = x; p.g[1] = y; p.g[2] = z; p.r = r; };
    set('rahang', e.miring * 0.002, -b * 0.003, 0, b * (6.5 + 4 * bul));
    const gg = e.gigit ?? 0, rp = e.rapat ?? 0, ba = e.bibirAtas ?? 0;
    set('dagu', 0, turun * 0.0025 + rp * 0.0022 + gg * 0.002 - b * 0.001, turun * 0.002 + rp * 0.0012);
    set('hidung', 0, naik * 0.0025 + (e.hidung ?? 0) * 0.003, naik * 0.0008);
    set('bibir_atas', 0, b * 0.002 + naik * 0.001 + ba * 0.003, bul * (0.006 + b * 0.004) - naik * 0.0015 - rp * 0.0012); set('bibir_bawah', 0, turun * 0.0035 + gg * 0.003, bul * (0.0055 + b * 0.004) + turun * 0.0045 - gg * 0.0035 - rp * 0.0012);
    for (const [k, q] of [['kiri', 1], ['kanan', -1]]) {
      const as = 1 + q * (e.asim ?? 0), sisi = Math.max(0, q * e.miring) * 0.4, beda = q > 0 ? e.alisBeda : 0, geram = Math.max(0, -e.alisMiring);
      set(`sudut_mulut_${k}`, q * (s * 0.0055 * as + (e.lebar - 0.85) * 0.012 - bul * 0.004), s * 0.0085 * as + sisi * 0.006, -Math.abs(s) * 0.003);
      const pp = pipi * as + sisi * 0.5; set(`pipi_${k}`, q * pp * 0.004, pp * 0.0145 - turun * 0.005 - b * 0.0035, pp * 0.0075, -pp * 9);
      set(`bibir_atas_${k}`, -q * bul * 0.003, b * 0.0016 + naik * 0.0014 * as + ba * 0.0032, bul * 0.0045 - naik * 0.0012 - rp * 0.001);
      set(`bibir_bawah_${k}`, -q * bul * 0.003, turun * 0.0025 + s * 0.0012 * as + gg * 0.0025, bul * 0.004 + turun * 0.003 - gg * 0.003 - rp * 0.001);
      set(`pipi_bawah_${k}`, q * (rp * 0.0012 - bul * 0.0045 - b * 0.0035), pp * 0.003 - b * 0.0045 - turun * 0.002, rp * 0.002 - bul * 0.003 - b * 0.001);
      set(`cuping_hidung_${k}`, q * ((e.hidung ?? 0) * 0.0018 + naik * 0.0012 + b * 0.0004), (e.hidung ?? 0) * 0.0032 + naik * 0.0014, 0);
      set(`bawah_mata_${k}`, 0, pp * 0.0055 + geram * 0.002, pp * 0.0028);
      const alisD = e.alisNaik * 0.0085 + e.alisMiring * 0.0095 + beda * 0.009, alisL = e.alisNaik * 0.009 - e.alisMiring * 0.0045 + beda * 0.01;
      set(`alis_tengah_${k}`, -q * geram * 0.002, (alisD + alisL) / 2 + ((e.alisLengkung ?? 1) - 1) * 0.003, geram * 0.001);
      set(`alis_dalam_${k}`, -q * geram * 0.0055, e.alisNaik * 0.0085 + e.alisMiring * 0.0095 + beda * 0.009, geram * 0.0035);
      set(`alis_luar_${k}`, 0, e.alisNaik * 0.009 - e.alisMiring * 0.0045 + beda * 0.01, 0);
    }
    for (const n of nama) { const p = P[n], t = tulang[n]; t.position.set((p.c[0] + p.g[0]) * H, (p.c[1] + p.g[1]) * H, (p.c[2] + p.g[2]) * H); t.rotation.set(p.r * rad, 0, 0); }
    return pipi;
  }
  // titik istirahat -> titik setelah otot bergerak (rumus sama dengan skinning di GPU)
  function ikut(p) {
    const w = bobotMuka(p[0], p[1], p[2]); let x = p[0], y = p[1], z = p[2], ny = p[4], nz = p[5];
    for (const n in w) { const q = P[n], a = q.r * rad, c = Math.cos(a), s = Math.sin(a), dy = p[1] - q.c[1], dz = p[2] - q.c[2]; x += w[n] * q.g[0]; y += w[n] * (dy * c - dz * s + q.c[1] + q.g[1] - p[1]); z += w[n] * (dy * s + dz * c + q.c[2] + q.g[2] - p[2]); if (a) { ny += w[n] * (p[4] * c - p[5] * s - p[4]); nz += w[n] * (p[4] * s + p[5] * c - p[5]); } }
    p[0] = x; p[1] = y; p[2] = z; p[4] = ny; p[5] = nz; return p;
  }
  return { gerakkan, ikut, tulang: nama.map((n) => tulang[n]) };
}
export const posisiMuka = (n, H) => new THREE.Vector3(...TULANG_MUKA[n][0]).multiplyScalar(H);
