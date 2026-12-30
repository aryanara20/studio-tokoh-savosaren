// Hijab sebagai selembar kain sungguhan: satu lembar menyambung dari tepi wajah, menutup kepala, lalu jatuh ke
// bahu, dada, dan punggung. Bentuk awalnya dijahit mengikuti tubuh, lalu disimulasikan (gravitasi, regangan,
// tekukan, tabrakan dengan kepala, badan, dan lengan) sehingga ikut menyesuaikan tiap pose.
import * as THREE from 'three';
import { bobotMuka } from './muka.js';
import { elips, kapsul, gabung, gabungSemua, jepit, campur, mulus, gradien, campurBobot } from './sdf.js';

const NU = 96, NV = 50, KU = 2, KV = 2; // kisi simulasi, dan kelipatan kisi gambar
const RU = NU * KU, RV = (NV - 1) * KV + 1;
const LAYAR = 0.012; // jarak dasar kain dari tubuh

export function buatHijab({ u, P, kepala, rig, gaya = 'hijab-segiempat' }) {
  const H = u.H, Y0 = u.kepalaY, { bahuY, bahuX, L } = u;
  const pashmina = gaya === 'hijab-pashmina';
  const cx = (f) => (x, y, z) => f(Math.abs(x), y, z);

  /* ===== 1. permukaan yang dibungkus: kepala + cepol + leher + badan + lengan atas ===== */
  const tengkorak = gabungSemua(0.09, elips(0, 0.236, -0.012, 0.234, 0.234, 0.224), elips(0, 0.13, 0.0, 0.2, 0.17, 0.178), elips(0, 0.185, -0.15, 0.13, 0.14, 0.1));
  const kepalaD = (x, y, z) => { const X = x / H, Y = (y - Y0) / H, Z = z / H; return gabung(tengkorak(X, Y, Z), kepala(X, Y, Z), 0.02) * H; };
  const bahu = kapsul([-bahuX, bahuY - 0.004, 0], [bahuX, bahuY - 0.004, 0], 0.06);
  const badan = gabungSemua(0.11, P.badan, bahu, cx(P.lenganA));
  const leher = kapsul([0, bahuY - 0.03, 0.002], [0, Y0 + 0.05 * H, 0.004], 0.12 * L, 0.158 * H);
  const alas = (x, y, z) => { let d = kepalaD(x, y, z); if (y < Y0 + 0.2) d = gabung(d, gabung(badan(x, y, z), leher(x, y, z), 0.12), 0.1); return d; };

  /* ===== 2. pola kain: tepi wajah (v=0) sampai tepi bawah (v=1) ===== */
  // a: 0 = dagu/dada, ±pi = ubun-ubun/punggung
  const tepiWajah = (a) => { const x = Math.sin(a) * campur(0.187, 0.168, mulus(-0.2, 1, Math.cos(a))), y = 0.189 - Math.cos(a) * 0.181; return [x * H, Y0 + y * H, kepala.z(x, y) * H]; };
  const tinggiTepi = (th) => {
    const c = Math.cos(th), s = bahuY - 0.088;
    if (pashmina) {
      // Pashmina: jatuh lebih panjang & asimetris manis ke sisi bahu kiri depan
      const asim = Math.max(0, Math.sin(th)) * Math.max(0, c) ** 0.7 * 0.1; // hanya di depan: tepi samping berhenti di lengan atas supaya kain tidak terjepit lengan
      return (c > 0 ? campur(s, P.pinggangY + 0.04, c ** 1.08) : campur(s, bahuY - 0.225, (-c) ** 1.05)) - asim;
    }
    return c > 0 ? campur(s, P.pinggangY + 0.052, c ** 1.12) : campur(s, bahuY - 0.205, (-c) ** 1.1);
  };
  const tepiBawah = (th) => { const y = tinggiTepi(th), sx = Math.sin(th), cz = Math.cos(th); let r = 0.5; for (let i = 0; i < 60; i++) { const d = alas(sx * r, y, cz * r); if (d < 4e-4) break; r -= d * 0.7; } return [sx * r, y, cz * r]; };
  const N = NU * NV, S = new Float32Array(N * 3), w3 = [0, 0, 0];
  const tempel = (A, k, e = 0.004) => { for (let l = 0; l < 2; l++) { const x = A[k], y = A[k + 1], z = A[k + 2], d = alas(x, y, z); gradien(alas, x, y, z, e, w3); const g = w3[0] ** 2 + w3[1] ** 2 + w3[2] ** 2; if (g < 0.05) return; const s = jepit(d / g, -0.05, 0.05); A[k] -= w3[0] * s; A[k + 1] -= w3[1] * s; A[k + 2] -= w3[2] * s; } };
  const sudut = (i) => (i / NU) * Math.PI * 2 - Math.PI;
  for (let i = 0; i < NU; i++) {
    const a = sudut(i), O = tepiWajah(a), E = tepiBawah(a), w = (1 - Math.cos(a)) / 2;
    const c1 = [O[0] + Math.sin(a) * 0.07, O[1] - Math.cos(a) * campur(0.05, 0.13, w), O[2] - 0.3 * w * w], c2 = [E[0] * campur(1, 1.05, w), E[1] + campur(0.1, 0.5, w * w), E[2] - 0.06 * w];
    for (let j = 0; j < NV; j++) { const t = j / (NV - 1), q = 1 - t, k = (j * NU + i) * 3; for (let c = 0; c < 3; c++) S[k + c] = q * q * q * O[c] + 3 * q * q * t * c1[c] + 3 * q * t * t * c2[c] + t * t * t * E[c]; }
  }
  // ratakan jarak antarbenang sambil terus menempel di permukaan
  for (let it = 0; it < 64; it++) {
    for (let j = 1; j < NV - 1; j++) for (let i = 0; i < NU; i++) { const k = (j * NU + i) * 3, l = (j * NU + ((i + NU - 1) % NU)) * 3, r = (j * NU + ((i + 1) % NU)) * 3, a = k - NU * 3, b = k + NU * 3; for (let c = 0; c < 3; c++) S[k + c] = S[k + c] * 0.1 + (S[l + c] + S[r + c] + S[a + c] + S[b + c]) * 0.225; }
    if (it % 8 === 7) for (let k = NU * 3; k < (N - NU) * 3; k += 3) tempel(S, k);
  }
  // bagi ulang tiap jalur: rapat di tepi wajah supaya gulungan tepinya halus
  const jarak = new Float32Array(N), sisa = new Float32Array(N), rapat = [0, 0.0025, 0.0075, 0.0145, 0.0235];
  for (let i = 0; i < NU; i++) {
    const p = [], s = [0]; for (let j = 0; j < NV; j++) { const k = (j * NU + i) * 3; p.push([S[k], S[k + 1], S[k + 2]]); if (j) s.push(s[j - 1] + Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1], p[j][2] - p[j - 1][2])); }
    const T = s[NV - 1]; let m = 0;
    for (let j = 0; j < NV; j++) { const d = j < 5 ? rapat[j] : campur(rapat[4], T, (j - 4) / (NV - 5)); while (m < NV - 2 && s[m + 1] < d) m++; const t = jepit((d - s[m]) / (s[m + 1] - s[m] || 1)), k = j * NU + i; for (let c = 0; c < 3; c++) S[k * 3 + c] = campur(p[m][c], p[m + 1][c], t); jarak[k] = d; sisa[k] = T - d; }
  }

  /* ===== 3. lipatan: sedikit, lebar, dan searah tarikan kain ===== */
  const bentukan = new Float32Array(N), Sasar = new Float32Array(N * 3);
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const k = j * NU + i, a = sudut(i), x = S[k * 3], y = S[k * 3 + 1], z = S[k * 3 + 2], d = jarak[k], e = sisa[k];
    const muka = mulus(1.75, 0.75, Math.abs(a)), belakang = 1 - mulus(2.5, 1.4, Math.abs(a)) , gulung = d < 0.0235 ? Math.sqrt(Math.max(0, 1 - (1 - d / 0.0235) ** 2)) : 1;
    const dd = d - 0.30 * x; // lilitan bawah dagu, miring ke bahu kiri
    const gulungan = (c, atas, bawah) => Math.exp(-(((dd - c) / (dd < c ? atas : bawah)) ** 2)); // landai di atas, menukik di bawah seperti kain terlipat
    const lilit = 0.026 * gulungan(0.05, 0.026, 0.013) + 0.017 * gulungan(0.112, 0.028, 0.014) + 0.011 * gulungan(0.176 - 0.12 * x, 0.028, 0.016);
    const bawahKepala = mulus(Y0 + 0.06 * H, Y0 - 0.06 * H, y);
    const samping = 0.006 * Math.sin((z * 0.8 - y * 0.55) * 74 + Math.abs(a)) * mulus(0.5, 1.2, Math.abs(a)) * mulus(2.6, 1.9, Math.abs(a)) * mulus(Y0 + 0.2, Y0 + 0.02, y) * mulus(0.02, 0.06, d);
    const jumbai = (0.0105 * Math.sin(a * 7 + 0.7) + 0.0065 * Math.sin(a * 12.0 - 1.2)) * mulus(0.24, 0.0, e) * mulus(0.45, 1.1, Math.abs(a));
    const px = x + 0.125, py = Y0 - 0.05 - y, fk = Math.atan2(px, py) * 9 - 0.6, kipas = 0.0105 * (Math.sin(fk) + 0.35 * Math.sin(2 * fk + 0.9)) * mulus(0.05, 0.15, Math.hypot(px, py)) * muka * mulus(0.10, 0.17, d); // tarikan menyebar dari leher kanan
    const punggung = 0.0085 * Math.sin(a * 9 + 2) * belakang * bawahKepala;
    bentukan[k] = lilit * muka * mulus(0.0, 0.03, d) + samping + jumbai + kipas + punggung + 0.008 * mulus(0.16, 0, e) * (1 - muka * 0.6);
    gradien(alas, x, y, z, 0.006, w3); const g = Math.hypot(...w3) || 1, m = LAYAR * gulung * (d < 1e-5 ? 0 : 1) + bentukan[k] + (d < 1e-5 ? -0.003 : 0);
    for (let c = 0; c < 3; c++) Sasar[k * 3 + c] = S[k * 3 + c] + (w3[c] / g) * m;
  }

  /* ===== 4. ikatan ke tulang + kekakuan ===== */
  const nama = rig.daftar.map((b) => b.name), BI = new Uint8Array(N * 4), BW = new Float32Array(N * 4), kaku = new Float32Array(N), longgar = new Float32Array(N);
  const bobot = (x, y, z) => {
    const naik = mulus(Y0 - 0.075 * H, Y0 + 0.07 * H, y); if (naik > 0.999) return { kepala: 1 };
    const w = P.bobotBlus(x, y, z), o = { dada: 0 };
    for (const k in w) { if (k.startsWith('lengan')) { const g = 0.96; o[k] = w[k] * g; o.dada += w[k] * (1 - g); } else if (k.startsWith('bahu')) o[k] = w[k]; else o.dada += w[k]; }
    return campurBobot(campurBobot(o, { leher: 1 }, mulus(bahuY + 0.03, Y0, y) * 0.5), { kepala: 1 }, naik);
  };
  for (let k = 0; k < N; k++) {
    const w = bobot(S[k * 3], S[k * 3 + 1], S[k * 3 + 2]);
    if (w.kepala > 0.3) { const r = (bobotMuka(S[k * 3] / H, (S[k * 3 + 1] - Y0) / H, S[k * 3 + 2] / H).rahang ?? 0) * mulus(0.06, 0.0, jarak[k]) * w.kepala; if (r > 0.01) { w.rahang = r; w.kepala -= r; } } // tepi kain di dagu ikut rahang
    const e = Object.entries(w).filter((q) => q[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), t = e.reduce((s, q) => s + q[1], 0);
    e.forEach(([n, b], c) => { BI[k * 4 + c] = nama.indexOf(n); BW[k * 4 + c] = b / t; });
    const kp = (w.kepala || 0) + (w.rahang || 0), turun = mulus(0.05, 0.75, kp);
    kaku[k] = jarak[k] < 0.03 ? 1 : kp > 0.985 ? 1 : campur(0.0035, 0.6, turun * turun); // di bawah bahu kain nyaris bebas: gravitasi, gerak badan, dan angin yang menentukan
    longgar[k] = LAYAR * 0.9 + Math.max(0, bentukan[k]) * 0.8;
  }

  /* ===== 5. simulasi (PBD, urutan tetap sehingga hasilnya dapat diulang) ===== */
  const X = new Float32Array(N * 3), X0 = new Float32Array(N * 3), G = new Float32Array(N * 3), pegas = [];
  const tambah = (a, b, tarik, tekan) => { if (kaku[a] === 1 && kaku[b] === 1) return; pegas.push(a, b, Math.hypot(Sasar[a * 3] - Sasar[b * 3], Sasar[a * 3 + 1] - Sasar[b * 3 + 1], Sasar[a * 3 + 2] - Sasar[b * 3 + 2]), tarik, tekan); };
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const k = j * NU + i, r = j * NU + ((i + 1) % NU), r2 = j * NU + ((i + 2) % NU);
    tambah(k, r, 0.85, 0.35); if (j < NV - 1) { tambah(k, k + NU, 0.95, 0.5); tambah(k, r + NU, 0.35, 0.12); tambah(r, k + NU, 0.35, 0.12); }
    tambah(k, r2, 0.15, 0.32); if (j < NV - 2) tambah(k, k + 2 * NU, 0.15, 0.32);
  }
  const NP = pegas.length / 5, PA = new Int32Array(NP), PB = new Int32Array(NP), PL = new Float32Array(NP), PT = new Float32Array(NP), PK = new Float32Array(NP), MA = new Float32Array(NP), MB = new Float32Array(NP);
  for (let s = 0; s < NP; s++) { // massa: titik yang kaku ikut tulang, titik bebas menyerap koreksi
    const [a, b, l, t, k] = pegas.slice(s * 5, s * 5 + 5), wa = kaku[a] === 1 ? 0 : 1 - kaku[a] * 0.8, wb = kaku[b] === 1 ? 0 : 1 - kaku[b] * 0.8;
    PA[s] = a * 3; PB[s] = b * 3; PL[s] = l; PT[s] = t; PK[s] = k; MA[s] = wa / (wa + wb); MB[s] = wb / (wa + wb);
  }
  const PG = new Float32Array(pegas), bebas = Array.from({ length: N }, (_, k) => k).filter((k) => kaku[k] < 1);
  // tali kekang: kain tidak boleh melar lebih jauh daripada panjang aslinya dari titik yang menempel di kepala
  const KA = new Int32Array(bebas.length), KL = new Float32Array(bebas.length);
  bebas.forEach((k, n) => { const i = k % NU; let j = (k / NU) | 0; while (j > 0 && kaku[j * NU + i] < 0.5) j--; KA[n] = (j * NU + i) * 3; KL[n] = (jarak[k] - jarak[j * NU + i]) * 1.015 + 0.002; });
  // penghalang: tiap ruas tubuh ikut tulangnya
  const kir = (f) => (x, y, z) => f(-x, y, z), tg = u.tangan, ar = u.arah;
  const sikuBulat = elips(u.siku[0], u.siku[1], u.siku[2], 0.0565, 0.0565, 0.0565), lenganB0 = kapsul(u.siku, tg, 0.05, 0.055), lenganB = (x, y, z) => gabung(lenganB0(x, y, z), sikuBulat(x, y, z), 0.02), lenganA = (x, y, z) => gabung(P.lenganA(x, y, z), sikuBulat(x, y, z), 0.02), tapak = kapsul(tg, [tg[0] + ar[0] * 0.11, tg[1] + ar[1] * 0.11, 0], 0.036, 0.034);
  const penghalang = [
    ['dada', gabungSemua(0.07, P.dada, elips(0, u.pinggulY + 0.14, 0.02, 0.132 * L, 0.15, 0.122 * L), bahu, kapsul([0, bahuY - 0.02, 0], [0, bahuY + 0.07, 0], 0.085, 0.07))],
    ['pinggul', elips(0, u.pinggulY + 0.02, 0.004, 0.176 * L, 0.115, 0.158 * L)],
    ['kepala', elips(0, Y0 + 0.13 * H, 0.004, 0.196 * H, 0.165 * H, 0.176 * H)],
    ['lengan_atas_kiri', lenganA], ['lengan_atas_kanan', kir(lenganA)], ['lengan_bawah_kiri', lenganB], ['lengan_bawah_kanan', kir(lenganB)], ['tangan_kiri', tapak], ['tangan_kanan', kir(tapak)],
  ].map(([n, f]) => ({ f, b: nama.indexOf(n), M: new THREE.Matrix4(), L: new THREE.Matrix4(), I: new THREE.Matrix4(), c: new THREE.Vector3(), w: new THREE.Vector3(), r: 0 }));
  for (const p of penghalang) { // bola pembungkus, supaya titik yang jauh dilewati tanpa hitungan
    const a = [9, 9, 9], b = [-9, -9, -9]; for (let x = -0.6; x < 0.6; x += 0.02) for (let y = 0.2; y < 1.5; y += 0.02) for (let z = -0.3; z < 0.3; z += 0.02) if (p.f(x, y, z) < 0.02) [x, y, z].forEach((v, i) => { a[i] = Math.min(a[i], v); b[i] = Math.max(b[i], v); });
    p.c.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); p.r = (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 + 0.02) ** 2;
  }
  const lenganSaja = penghalang.filter((p) => /lengan|tangan/.test(nama[p.b]));
  const bindInv = rig.daftar.map((b) => rig.bind[b.name].clone().invert()), MT = rig.daftar.map(() => new THREE.Matrix4()), inv = new THREE.Matrix4();
  const e3 = 0.0035, gr = [0, 0, 0];

  function sasaran(akar) { // posisi kain bila sekadar ikut tulang
    akar.updateMatrixWorld(true); inv.copy(akar.matrixWorld).invert();
    rig.daftar.forEach((b, i) => MT[i].multiplyMatrices(inv, b.matrixWorld).multiply(bindInv[i]));
    for (const p of penghalang) { p.L.copy(p.M); p.M.copy(MT[p.b]); p.I.copy(p.M).invert(); p.w.copy(p.c).applyMatrix4(p.M); }
    for (let k = 0; k < N; k++) {
      const x = Sasar[k * 3], y = Sasar[k * 3 + 1], z = Sasar[k * 3 + 2]; let a = 0, b = 0, c = 0;
      for (let q = 0; q < 4; q++) { const w = BW[k * 4 + q]; if (!w) break; const m = MT[BI[k * 4 + q]].elements; a += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); b += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); c += w * (m[2] * x + m[6] * y + m[10] * z + m[14]); }
      G[k * 3] = a; G[k * 3 + 1] = b; G[k * 3 + 2] = c;
    }
  }
  function tabrak(gesek) {
    for (const k of bebas) {
      const i = k * 3, m = longgar[k];
      for (const p of penghalang) {
        const x = X[i], y = X[i + 1], z = X[i + 2]; if ((x - p.w.x) ** 2 + (y - p.w.y) ** 2 + (z - p.w.z) ** 2 > p.r) continue; const I = p.I.elements, bx = I[0] * x + I[4] * y + I[8] * z + I[12], by = I[1] * x + I[5] * y + I[9] * z + I[13], bz = I[2] * x + I[6] * y + I[10] * z + I[14];
        const d = p.f(bx, by, bz); if (d >= m) continue;
        gr[0] = p.f(bx + e3, by, bz) - d; gr[1] = p.f(bx, by + e3, bz) - d; gr[2] = p.f(bx, by, bz + e3) - d;
        const l = Math.hypot(gr[0], gr[1], gr[2]); if (l < 1e-7) continue; const s = Math.min(m - d, 0.03) / l, M = p.M.elements, nx = gr[0] * s, ny = gr[1] * s, nz = gr[2] * s;
        X[i] += M[0] * nx + M[4] * ny + M[8] * nz; X[i + 1] += M[1] * nx + M[5] * ny + M[9] * nz; X[i + 2] += M[2] * nx + M[6] * ny + M[10] * nz;
        if (gesek) { // gesekan: geser kecil terhadap permukaan ditahan penuh (kain menempel di lengan), geser besar diredam separuh
          const A = p.L.elements, tx = X[i] - X0[i] - (M[0] - A[0]) * bx - (M[4] - A[4]) * by - (M[8] - A[8]) * bz - M[12] + A[12], ty = X[i + 1] - X0[i + 1] - (M[1] - A[1]) * bx - (M[5] - A[5]) * by - (M[9] - A[9]) * bz - M[13] + A[13], tz = X[i + 2] - X0[i + 2] - (M[2] - A[2]) * bx - (M[6] - A[6]) * by - (M[10] - A[10]) * bz - M[14] + A[14];
          const wx = (M[0] * gr[0] + M[4] * gr[1] + M[8] * gr[2]) / l, wy = (M[1] * gr[0] + M[5] * gr[1] + M[9] * gr[2]) / l, wz = (M[2] * gr[0] + M[6] * gr[1] + M[10] * gr[2]) / l, n = tx * wx + ty * wy + tz * wz, sx = tx - n * wx, sy = ty - n * wy, sz = tz - n * wz, q = Math.sqrt(sx * sx + sy * sy + sz * sz), f = q < 0.0026 ? 1 : 0.5;
          X[i] -= sx * f; X[i + 1] -= sy * f; X[i + 2] -= sz * f;
        }
      }
    }
  }
  /* angin: m/s di ruang tokoh. Gaya hanya bekerja pada muka kain yang menghadap aliran, jadi kain menggembung lalu berkibar. */
  const angin = { x: 0, y: 0, z: 0 }; let jam = 0;
  function hembus() {
    const kuat = Math.hypot(angin.x, angin.y, angin.z); jam += 1 / 60;
    const embus = 0.72 + 0.28 * Math.sin(jam * 1.9) * Math.sin(jam * 0.83 + 1);
    for (const k of bebas) {
      const j = (k / NU) | 0, i = k % NU, l = (j * NU + ((i + NU - 1) % NU)) * 3, r = (j * NU + ((i + 1) % NU)) * 3, a = (k - NU) * 3, b = (j < NV - 1 ? k + NU : k) * 3, q = k * 3;
      const ux = X[r] - X[l], uy = X[r + 1] - X[l + 1], uz = X[r + 2] - X[l + 2], vx = X[b] - X[a], vy = X[b + 1] - X[a + 1], vz = X[b + 2] - X[a + 2];
      let nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux; const n = Math.hypot(nx, ny, nz) || 1; nx /= n; ny /= n; nz /= n;
      const f = kuat ? embus * (1 + 0.55 * Math.sin(jam * 8.3 + X[q] * 15 - X[q + 1] * 19) + 0.3 * Math.sin(jam * 14.9 - X[q + 2] * 23 + X[q + 1] * 11)) / 60 : 0, naik = kuat * 0.12 * Math.sin(jam * 5.1 + X[q] * 9 + X[q + 2] * 7) / 60;
      const d = ((angin.x * f - X[q] + X0[q]) * nx + (angin.y * f + naik - X[q + 1] + X0[q + 1]) * ny + (angin.z * f - X[q + 2] + X0[q + 2]) * nz) * 0.055;
      X0[q] -= d * nx; X0[q + 1] -= d * ny; X0[q + 2] -= d * nz;
    }
  }
  function langkah(redam, ulang, tanpaAngin) {
    const gravitasi = -9.8 / 3600 * 0.6; if (!tanpaAngin) hembus();
    for (let k = 0; k < N; k++) {
      const i = k * 3, g = kaku[k];
      if (g === 1) { X[i] = X0[i] = G[i]; X[i + 1] = X0[i + 1] = G[i + 1]; X[i + 2] = X0[i + 2] = G[i + 2]; continue; }
      for (let c = 0; c < 3; c++) { const x = X[i + c]; let n = x + jepit((x - X0[i + c]) * redam, -0.03, 0.03) + (c === 1 ? gravitasi : 0); X0[i + c] = x; X[i + c] = n + (G[i + c] - n) * g; }
    }
    for (let it = 0; it < ulang; it++) {
      for (let s = 0; s < NP; s++) {
        const a = PA[s], b = PB[s], r = PL[s], wa = MA[s], wb = MB[s];
        const dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, f = ((d - r) / d) * (d > r ? PT[s] : PK[s]);
        X[a] += dx * f * wa; X[a + 1] += dy * f * wa; X[a + 2] += dz * f * wa; X[b] -= dx * f * wb; X[b + 1] -= dy * f * wb; X[b + 2] -= dz * f * wb;
      }
      if (it === ulang - 2) for (let n = 0; n < bebas.length; n++) { const i = bebas[n] * 3, a = KA[n], dx = X[i] - X[a], dy = X[i + 1] - X[a + 1], dz = X[i + 2] - X[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > KL[n]) { const f = 1 - KL[n] / d; X[i] -= dx * f; X[i + 1] -= dy * f; X[i + 2] -= dz * f; } }
      if (it === ulang - 3 || it === ulang - 1) tabrak(it === ulang - 1);
    }
  }

  /* ===== 6. mesh gambar: kisi lebih rapat, tebal, tepi membulat ===== */
  const NR = RU * RV, dalamMulai = Math.floor(RV * 0.3), barisDalam = RV - dalamMulai, NT = RU * (RV + 1 + barisDalam);
  const pos = new Float32Array(NT * 3), nor = new Float32Array(NT * 3), col = new Float32Array(NT * 3).fill(1), uv = new Float32Array((NT + RV + 1 + barisDalam) * 2), idx = [];
  const bs = (t) => [((1 - t) ** 3) / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6], WU = Array.from({ length: KU }, (_, q) => bs(q / KU)), WV = Array.from({ length: KV }, (_, q) => bs(q / KV));
  const tmp = new Float32Array(RU * NV * 3), rinci = new Float32Array(NR);
  const upsample = (A, O) => {
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = (j * NU + ((i + NU - 1) % NU)) * 3, b = (j * NU + i) * 3, c = (j * NU + ((i + 1) % NU)) * 3, d = (j * NU + ((i + 2) % NU)) * 3; for (let q = 0; q < KU; q++) { const w = WU[q], o = (j * RU + i * KU + q) * 3; for (let m = 0; m < 3; m++) tmp[o + m] = A[a + m] * w[0] + A[b + m] * w[1] + A[c + m] * w[2] + A[d + m] * w[3]; } }
    for (let r = 0; r < RV; r++) { const j = Math.min(NV - 1, Math.floor(r / KV)), w = WV[r % KV], ja = Math.max(0, j - 1) * RU, jb = j * RU, jc = Math.min(NV - 1, j + 1) * RU, jd = Math.min(NV - 1, j + 2) * RU, ujung = j === 0 || j >= NV - 2;
      for (let i = 0; i < RU; i++) for (let m = 0; m < 3; m++) { const b = tmp[(jb + i) * 3 + m], c = tmp[(jc + i) * 3 + m]; O[(r * RU + i) * 3 + m] = ujung ? campur(b, c, (r % KV) / KV) : tmp[(ja + i) * 3 + m] * w[0] + b * w[1] + c * w[2] + tmp[(jd + i) * 3 + m] * w[3]; } }
  };
  const hitungNormal = () => {
    for (let r = 0; r < RV; r++) for (let i = 0; i < RU; i++) {
      const k = (r * RU + i) * 3, l = (r * RU + ((i + RU - 1) % RU)) * 3, q = (r * RU + ((i + 1) % RU)) * 3, a = r ? k - RU * 3 : k, b = r < RV - 1 ? k + RU * 3 : k;
      const ux = pos[q] - pos[l], uy = pos[q + 1] - pos[l + 1], uz = pos[q + 2] - pos[l + 2], vx = pos[b] - pos[a], vy = pos[b + 1] - pos[a + 1], vz = pos[b + 2] - pos[a + 2];
      let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; const n = Math.hypot(x, y, z) || 1; nor[k] = x / n; nor[k + 1] = y / n; nor[k + 2] = z / n;
    }
  };
  // lapis kain yang menyilang di dada (dari leher kanan ke pinggang kiri), jarak ke tepi bawah untuk jahitan
  const Rs = new Float32Array(NR * 3), sisaR = new Float32Array(NR); upsample(S, Rs);
  for (let i = 0; i < RU; i++) { let s = 0; for (let r = RV - 2; r >= 0; r--) { const k = (r * RU + i) * 3, b = k + RU * 3; s += Math.hypot(Rs[k] - Rs[b], Rs[k + 1] - Rs[b + 1], Rs[k + 2] - Rs[b + 2]); sisaR[r * RU + i] = s; } }
  for (let k = 0; k < NR; k++) { const x = Rs[k * 3], y = Rs[k * 3 + 1], z = Rs[k * 3 + 2], s = (x + 0.135) * 0.80 + (y - (Y0 - 0.03)) * 0.60 - 0.9 * (x + 0.135) * Math.max(0, 0.15 - x) - 0.004; rinci[k] = 0.0105 * mulus(-0.009, 0.011, s) * mulus(0.0, 0.06, z) * mulus(Y0 + 0.03, Y0 - 0.045, y); }
  const segi = (a, b, c, d) => idx.push(a, b, c, b, d, c);
  for (let r = 0; r < RV; r++) for (let i = 0; i < RU; i++) if (r < RV - 1) { const a = r * RU + i, b = r * RU + ((i + 1) % RU); segi(a, a + RU, b, b + RU); }
  const OR = NR, OD = NR + RU; // baris pinggir, lapisan dalam
  for (let i = 0; i < RU; i++) { const n = (i + 1) % RU, a = (RV - 1) * RU; segi(a + i, OR + i, a + n, OR + n); const d = OD + (barisDalam - 1) * RU; segi(OR + i, d + i, OR + n, d + n); }
  for (let r = 0; r < barisDalam - 1; r++) for (let i = 0; i < RU; i++) { const n = (i + 1) % RU, a = OD + r * RU; segi(a + i, a + n, a + RU + i, a + RU + n); }
  // UV: x keliling (cermin di punggung supaya tanpa jahitan), y jarak nyata ke tepi bawah
  const UVx = (i) => { const t = (i / RU) * 2; return t > 1 ? 2 - t : t; };
  for (let r = 0; r < RV; r++) for (let i = 0; i < RU; i++) { const k = r * RU + i; uv[k * 2] = UVx(i); uv[k * 2 + 1] = sisaR[k] * 2; }
  for (let i = 0; i < RU; i++) uv[(OR + i) * 2] = UVx(i);
  for (let r = 0; r < barisDalam; r++) for (let i = 0; i < RU; i++) { const k = OD + r * RU + i, s = (dalamMulai + r) * RU + i; uv[k * 2] = UVx(i); uv[k * 2 + 1] = sisaR[s] * 2; }
  const geo = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(pos, 3), aN = new THREE.BufferAttribute(nor, 3), aC = new THREE.BufferAttribute(col, 3);
  for (const a of [aP, aN, aC]) a.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', aP); geo.setAttribute('normal', aN); geo.setAttribute('color', aC); geo.setAttribute('uv', new THREE.BufferAttribute(uv.slice(0, NT * 2), 2)); geo.setIndex(idx);

  const Hx = new Float32Array(N * 3), By = new Float32Array(N * 3);
  const haluskan = (A) => { // redam kerut kecil seukuran sel, lipatan lebar tetap
    By.set(A);
    for (let l = 0; l < 2; l++) { Hx.set(By); for (const k of bebas) { const j = (k / NU) | 0, i = k % NU, a = (k - NU) * 3, b = (j < NV - 1 ? k + NU : k) * 3, p = (j * NU + ((i + NU - 1) % NU)) * 3, q = (j * NU + ((i + 1) % NU)) * 3; for (let c = 0; c < 3; c++) { const s = Hx[k * 3 + c], h = (Hx[p + c] + Hx[q + c]) * 0.5; By[k * 3 + c] = j < NV - 1 ? s * 0.5 + h * 0.25 + (Hx[a + c] + Hx[b + c]) * 0.125 : s * 0.5 + h * 0.5; } } }
    return By;
  };
  function gambar(A = X) {
    upsample(A === X ? haluskan(A) : A, pos); hitungNormal();
    for (let k = 0; k < NR; k++) { const d = rinci[k]; if (d) for (let c = 0; c < 3; c++) pos[k * 3 + c] += nor[k * 3 + c] * d; }
    if (A === X) for (let k = dalamMulai * RU; k < NR; k++) { // penghalusan bisa menyusutkan kain di siku: dorong titik gambar keluar lagi dari lengan
      const i = k * 3; for (const p of lenganSaja) {
        const x = pos[i], y = pos[i + 1], z = pos[i + 2]; if ((x - p.w.x) ** 2 + (y - p.w.y) ** 2 + (z - p.w.z) ** 2 > p.r) continue; const I = p.I.elements, bx = I[0] * x + I[4] * y + I[8] * z + I[12], by = I[1] * x + I[5] * y + I[9] * z + I[13], bz = I[2] * x + I[6] * y + I[10] * z + I[14];
        const d = p.f(bx, by, bz); if (d >= 0.0095) continue; const gx = p.f(bx + e3, by, bz) - d, gy = p.f(bx, by + e3, bz) - d, gz = p.f(bx, by, bz + e3) - d, l = Math.hypot(gx, gy, gz); if (l < 1e-7) continue; const s = Math.min(0.0095 - d, 0.02) / l, M = p.M.elements;
        pos[i] += (M[0] * gx + M[4] * gy + M[8] * gz) * s; pos[i + 1] += (M[1] * gx + M[5] * gy + M[9] * gz) * s; pos[i + 2] += (M[2] * gx + M[6] * gy + M[10] * gz) * s;
      }
    }
    hitungNormal();
    // cekungan lipatan sedikit lebih gelap
    const J = 3;
    for (let r = 0; r < RV; r++) for (let i = 0; i < RU; i++) {
      const k = r * RU + i, a = Math.max(0, r - J) * RU + i, b = Math.min(RV - 1, r + J) * RU + i, l = r * RU + ((i + RU - J) % RU), q = r * RU + ((i + J) % RU); let s = 0;
      for (let c = 0; c < 3; c++) s += ((r >= J && r < RV - J ? (pos[a * 3 + c] + pos[b * 3 + c]) / 2 - pos[k * 3 + c] : 0) + (pos[l * 3 + c] + pos[q * 3 + c]) / 2 - pos[k * 3 + c]) * nor[k * 3 + c];
      const g = 1 - 0.5 * jepit(s * 95 - 0.03) - (r < 3 ? 0.4 - r * 0.13 : 0); col[k * 3] = g; col[k * 3 + 1] = g ** 1.15; col[k * 3 + 2] = g ** 1.35;
    }
    for (let i = 0; i < RU; i++) { // pinggir membulat + sisi dalam
      const k = ((RV - 1) * RU + i) * 3, a = k - RU * 3, o = (OR + i) * 3, l = Math.hypot(pos[k] - pos[a], pos[k + 1] - pos[a + 1], pos[k + 2] - pos[a + 2]) || 1;
      for (let c = 0; c < 3; c++) { const t = (pos[k + c] - pos[a + c]) / l; pos[o + c] = pos[k + c] + t * 0.003 - nor[k + c] * 0.0032; nor[o + c] = t; col[o + c] = 0.95; }
    }
    for (let r = 0; r < barisDalam; r++) for (let i = 0; i < RU; i++) { const s = ((dalamMulai + r) * RU + i) * 3, o = (OD + r * RU + i) * 3; for (let c = 0; c < 3; c++) { pos[o + c] = pos[s + c] - nor[s + c] * 0.0062; nor[o + c] = -nor[s + c]; col[o + c] = 0.62; } }
    aP.needsUpdate = aN.needsUpdate = aC.needsUpdate = true;
  }

  /* ----- jangkar bros: titik kain terdekat dari dada kiri ----- */
  let jangkar = 0; { let m = 1e9; for (let k = 0; k < NR; k++) { const d = (Rs[k * 3] - 0.072) ** 2 + (Rs[k * 3 + 1] - (bahuY - 0.03)) ** 2 + (Rs[k * 3 + 2] < 0 ? 1 : 0); if (d < m) { m = d; jangkar = k; } } }
  const vN = new THREE.Vector3(), vZ = new THREE.Vector3(0, 0, 1);

  // bentuk kasar untuk bayangan celah di wajah dan baju
  const bayang = (x, y, z) => { const X = x / H, Y = (y - Y0) / H, th = Math.atan2(x, z); let d = alas(x, y, z) - 0.016; if (z > 0.02) d = Math.max(d, -((Math.hypot(X / 0.183, (Y - 0.189) / 0.178) - 1) * 0.17 * H)); return Math.max(d, tinggiTepi(th) - y); };
  const asalQ = rig.daftar.map((b) => b.quaternion.clone());
  let sisaWaktu = 0, biaya = 0, giliran = 0;
  return {
    angin, sisaR, geo, bayang, kisi: { pos, nor, Rs, RU, RV, NR, alas, tinggiTepi }, titik: N, ukurBiaya(akar) { const o = {}, uk = (n, f) => { const t = performance.now(); for (let i = 0; i < 60; i++) f(); o[n] = +((performance.now() - t) / 60).toFixed(2); }; uk('sasaran', () => sasaran(akar)); uk('simulasi', () => langkah(0.93, 5)); uk('tabrak', () => tabrak(false)); uk('gambar', () => gambar()); return o; }, segitiga: idx.length / 3,
    // langsung=true: mulai dari pose lalu tenangkan sampai kain jatuh (untuk potret & pergantian seketika)
    tenang(akar, n = 72) { // tubuh digerakkan dari pose pola (A) ke pose tujuan, jadi kain selalu berada di sisi luar lengan
      const ke = rig.daftar.map((b) => b.quaternion.clone()), jalan = Math.floor(n * 0.5);
      for (let i = 0; i < n; i++) { if (i <= jalan) { const t = i / jalan; rig.daftar.forEach((b, k) => b.quaternion.copy(asalQ[k]).slerp(ke[k], t)); sasaran(akar); if (!i) { X.set(G); X0.set(G); } } if (!i || i > jalan) for (const p of penghalang) p.L.copy(p.M); langkah(i < n * 0.8 ? 0.85 : 0.5, 5, true); }
      rig.daftar.forEach((b, k) => b.quaternion.copy(ke[k])); sasaran(akar); gambar();
    },
    segar(akar) { sasaran(akar); for (const p of penghalang) p.L.copy(p.M); for (let i = 0; i < 10; i++) langkah(0.6, 5, true); gambar(); }, // kepala bergeser sedikit tanpa animasi
    maju(akar, dt, paksa) { // paksa: untuk ekspor, tidak ada bingkai yang dilewati
      sisaWaktu = Math.min(sisaWaktu + dt, 2 / 60); if (sisaWaktu < 1 / 90) return;
      if (!paksa && biaya > 12 && giliran++ % 2) return; // perangkat lambat: kain dihitung tiap dua frame
      const t0 = performance.now(); sasaran(akar); let n = 0; while (sisaWaktu > 1 / 90 && n < 2) { if (n) for (const p of penghalang) p.L.copy(p.M); langkah(0.975, 5); sisaWaktu -= 1 / 60; n++; } gambar(); biaya += (performance.now() - t0 - biaya) * 0.05;
    },
    pasangBros(o) { const k = jangkar * 3; vN.set(nor[k], nor[k + 1], nor[k + 2]); o.position.set(pos[k], pos[k + 1], pos[k + 2]); o.quaternion.setFromUnitVectors(vZ, vN); },
    // angka untuk uji: titik kain terdalam di dalam tubuh (mm), regangan rata-rata & maksimum (%)
    periksa(akar) {
      sasaran(akar); const v = new THREE.Vector3(); let dalam = 0, reg = 0, n = 0, maks = 0;
      for (const k of bebas) for (const p of penghalang) { v.fromArray(X, k * 3).applyMatrix4(p.I); dalam = Math.max(dalam, -p.f(v.x, v.y, v.z)); }
      for (let s = 0; s < PG.length; s += 5) if (PG[s + 3] > 0.8) { const a = PG[s] * 3, b = PG[s + 1] * 3, r = Math.hypot(X[a] - X[b], X[a + 1] - X[b + 1], X[a + 2] - X[b + 2]) / PG[s + 2] - 1; reg += Math.abs(r); n++; maks = Math.max(maks, r); }
      return { tembus_mm: +(dalam * 1000).toFixed(1), regang_rata: +((reg / n) * 100).toFixed(1), regang_maks: +(maks * 100).toFixed(0) };
    },
    // geometri berbobot tulang untuk ekspor GLB (bentuk jahitan, tanpa simulasi)
    geometriRig() {
      gambar(Sasar); const g = geo.clone(), SI = new Uint16Array(NT * 4), SW = new Float32Array(NT * 4);
      const asal = (k) => { const s = k < NR ? k : k < OD ? (RV - 1) * RU + (k - OR) : dalamMulai * RU + (k - OD), r = Math.floor(s / RU), i = s % RU; return Math.min(NV - 1, Math.round(r / KV)) * NU + (Math.round(i / KU) % NU); };
      for (let k = 0; k < NT; k++) { const s = asal(k); for (let c = 0; c < 4; c++) { SI[k * 4 + c] = BI[s * 4 + c]; SW[k * 4 + c] = BW[s * 4 + c]; } }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); return g;
    },
  };
}

/* ===== tekstur: anyaman halus dan jahitan tepi ===== */
export function teksturHijab() {
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n), t = 8;
  const tinggi = (a, b) => { const p = Math.floor(a / t) + Math.floor(b / t), u = ((a % t) + t) % t / t, v = ((b % t) + t) % t / t; return p % 2 ? Math.sin(u * Math.PI) * (0.6 + 0.4 * Math.sin(v * Math.PI)) : Math.sin(v * Math.PI) * (0.6 + 0.4 * Math.sin(u * Math.PI)); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = tinggi(i + 1, j) - tinggi(i - 1, j), dy = tinggi(i, j + 1) - tinggi(i, j - 1), k = (j * n + i) * 4, l = Math.hypot(dx, dy, 1); d.data[k] = 128 - (dx / l) * 127; d.data[k + 1] = 128 + (dy / l) * 127; d.data[k + 2] = 128 + 127 / l; d.data[k + 3] = 255; }
  x.putImageData(d, 0, 0); const normal = new THREE.CanvasTexture(c); normal.wrapS = normal.wrapT = THREE.RepeatWrapping; normal.repeat.set(38, 34); normal.anisotropy = 8;
  const j = document.createElement('canvas'); j.width = 2048; j.height = 1024; const y = j.getContext('2d'); y.fillStyle = '#fff'; y.fillRect(0, 0, 2048, 1024);
  y.strokeStyle = 'rgba(120,84,48,.62)'; y.lineWidth = 3.2; y.lineCap = 'round'; y.setLineDash([17, 12]); y.beginPath(); y.moveTo(0, 1024 - 20); y.lineTo(2048, 1024 - 20); y.stroke();
  const peta = new THREE.CanvasTexture(j); peta.colorSpace = THREE.SRGBColorSpace; peta.anisotropy = 8; return { normal, peta };
}
