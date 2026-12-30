// Mesin bentuk: semua bagian tubuh & pakaian ditulis sebagai fungsi jarak (SDF),
// lalu diubah menjadi mesh mulus dengan "surface nets". Tidak ada kotak/silinder bertumpuk.
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';

export const siapkanMesin = () => MeshoptSimplifier.ready;

export const jepit = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const campur = (a, b, t) => a + (b - a) * t;
export const mulus = (a, b, v) => { const t = jepit((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- primitif ---------- */
export const elips = (cx, cy, cz, rx, ry, rz) => (x, y, z) => {
  const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz;
  const k0 = Math.sqrt(px * px + py * py + pz * pz);
  const qx = px / rx, qy = py / ry, qz = pz / rz;
  const k1 = Math.sqrt(qx * qx + qy * qy + qz * qz);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
export const kapsul = (a, b, ra, rb = ra) => {
  const [ax, ay, az] = a, dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az, dd = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az;
    const h = jepit((px * dx + py * dy + pz * dz) / dd);
    return Math.hypot(px - dx * h, py - dy * h, pz - dz * h) - (ra + (rb - ra) * h);
  };
};

/* ---------- operasi ---------- */
export const gabung = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const iris = (a, b, k) => -gabung(-a, -b, k);
export const gabungSemua = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = gabung(d, f[i](x, y, z), k); return d; };

/* ---------- mesh dari SDF ---------- */
// kotak: [x0,y0,z0,x1,y1,z1]; res: ukuran sel (meter)
export function bentukMesh(f, kotak, res) {
  const [x0, y0, z0, x1, y1, z1] = kotak;
  const nx = Math.ceil((x1 - x0) / res) + 1, ny = Math.ceil((y1 - y0) / res) + 1, nz = Math.ceil((z1 - z0) / res) + 1;
  const sx = 1, sy = nx, sz = nx * ny;
  const g = new Float32Array(nx * ny * nz);
  // Lewati blok yang jauh dari permukaan supaya cepat.
  const B = 6, jauh = (B * res * Math.sqrt(3)) / 2 * 1.7 + res;
  for (let kz = 0; kz < nz; kz += B) for (let ky = 0; ky < ny; ky += B) for (let kx = 0; kx < nx; kx += B) {
    const ex = Math.min(kx + B, nx), ey = Math.min(ky + B, ny), ez = Math.min(kz + B, nz);
    const d = f(x0 + (kx + B / 2) * res, y0 + (ky + B / 2) * res, z0 + (kz + B / 2) * res);
    const isi = Math.abs(d) > jauh;
    for (let k = kz; k < ez; k++) for (let j = ky; j < ey; j++) for (let i = kx; i < ex; i++)
      g[i + j * sy + k * sz] = isi ? d : f(x0 + i * res, y0 + j * res, z0 + k * res);
  }
  const indeksSel = new Int32Array(g.length).fill(-1), pos = [], idx = [];
  const sudut = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
  const rusuk = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = i + j * sy + k * sz;
    let m = 0; for (let s = 0; s < 8; s++) if (g[c + sudut[s]] < 0) m |= 1 << s;
    if (m === 0 || m === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of rusuk) {
      if (((m >> a) & 1) === ((m >> b) & 1)) continue;
      const da = g[c + sudut[a]], db = g[c + sudut[b]], t = da / (da - db);
      px += campur(a & 1, b & 1, t); py += campur((a >> 1) & 1, (b >> 1) & 1, t); pz += campur(a >> 2, b >> 2, t); n++;
    }
    indeksSel[c] = pos.length / 3;
    pos.push(x0 + (i + px / n) * res, y0 + (j + py / n) * res, z0 + (k + pz / n) * res);
  }
  const segi = (a, b, c, d, balik) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; balik ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const c = i + j * sy + k * sz, dalam = g[c] < 0;
    if (dalam !== g[c + sx] < 0) segi(indeksSel[c - sy - sz], indeksSel[c - sz], indeksSel[c], indeksSel[c - sy], !dalam);
    if (dalam !== g[c + sy] < 0) segi(indeksSel[c - sx - sz], indeksSel[c - sx], indeksSel[c], indeksSel[c - sz], !dalam);
    if (dalam !== g[c + sz] < 0) segi(indeksSel[c - sx - sy], indeksSel[c - sy], indeksSel[c], indeksSel[c - sx], !dalam);
  }
  // Tarik titik tepat ke permukaan, lalu ambil normal dari gradien (halus tanpa faset).
  const P = new Float32Array(pos), N = new Float32Array(pos.length), e = res * 0.45, w = [0, 0, 0];
  for (let i = 0; i < P.length; i += 3) {
    for (let l = 0; l < 2; l++) {
      gradien(f, P[i], P[i + 1], P[i + 2], e, w);
      const g2 = w[0] * w[0] + w[1] * w[1] + w[2] * w[2]; if (g2 < 0.04) break;
      const s = jepit(f(P[i], P[i + 1], P[i + 2]) / g2, -res * 0.7, res * 0.7);
      P[i] -= w[0] * s; P[i + 1] -= w[1] * s; P[i + 2] -= w[2] * s;
    }
    gradien(f, P[i], P[i + 1], P[i + 2], e, w);
    const l = Math.hypot(w[0], w[1], w[2]) || 1; N[i] = w[0] / l; N[i + 1] = w[1] / l; N[i + 2] = w[2] / l;
  }
  return { P, N, I: idx };
}
export function gradien(f, x, y, z, e, o = [0, 0, 0]) {
  o[0] = (f(x + e, y, z) - f(x - e, y, z)) / (2 * e);
  o[1] = (f(x, y + e, z) - f(x, y - e, z)) / (2 * e);
  o[2] = (f(x, y, z + e) - f(x, y, z - e)) / (2 * e);
  return o;
}

export function cermin({ P, N, I }) { // kiri -> kanan
  const p = P.slice(), n = N.slice(), i = new Array(I.length);
  for (let k = 0; k < p.length; k += 3) { p[k] = -p[k]; n[k] = -n[k]; }
  for (let k = 0; k < I.length; k += 3) { i[k] = I[k]; i[k + 1] = I[k + 2]; i[k + 2] = I[k + 1]; }
  return { P: p, N: n, I: i };
}

/* ---------- UV silinder dengan jahitan di punggung ---------- */
export function uvSilinder(m, y0, y1) {
  const n = m.P.length / 3, U = [], P = Array.from(m.P), N = Array.from(m.N), I = m.I.slice(), kembar = new Map();
  for (let i = 0; i < n; i++) U.push(Math.atan2(P[i * 3], P[i * 3 + 2]) / (2 * Math.PI) + 0.5, (P[i * 3 + 1] - y0) / (y1 - y0));
  for (let t = 0; t < I.length; t += 3) {
    const u = [0, 1, 2].map((k) => U[I[t + k] * 2]);
    if (Math.max(...u) - Math.min(...u) < 0.5) continue;
    for (let k = 0; k < 3; k++) if (u[k] < 0.5) {
      const a = I[t + k];
      if (!kembar.has(a)) { kembar.set(a, P.length / 3); P.push(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]); N.push(N[a * 3], N[a * 3 + 1], N[a * 3 + 2]); U.push(U[a * 2] + 1, U[a * 2 + 1]); }
      I[t + k] = kembar.get(a);
    }
  }
  return { P: new Float32Array(P), N: new Float32Array(N), I, U: new Float32Array(U) };
}

// Kurangi segitiga di area datar (galat maksimum `galat` meter), lalu buang titik yang tak terpakai.
export function ringkas(m, galat = 0.0007) {
  const [I] = MeshoptSimplifier.simplify(new Uint32Array(m.I), m.P, 3, 0, galat, ['ErrorAbsolute']);
  const peta = new Map(), baru = [], idx = new Array(I.length);
  I.forEach((a, i) => { if (!peta.has(a)) { peta.set(a, baru.length); baru.push(a); } idx[i] = peta.get(a); });
  const ambil = (A, n) => { const o = new Float32Array(baru.length * n); baru.forEach((a, i) => { for (let k = 0; k < n; k++) o[i * n + k] = A[a * n + k]; }); return o; };
  return { P: ambil(m.P, 3), N: ambil(m.N, 3), I: idx, ...(m.U && { U: ambil(m.U, 2) }) };
}

/* ---------- jadi BufferGeometry + bobot tulang + bayangan celah (AO) ---------- */
// bobot(x,y,z) -> { namaTulang: berat }, indeks: { namaTulang: nomor }
export function jadikanGeometri(m, { bobot, indeks, ao, warna }) {
  const n = m.P.length / 3, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(m.P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(m.N, 3));
  if (m.U) geo.setAttribute('uv', new THREE.BufferAttribute(m.U, 2));
  geo.setIndex(m.I);
  const C = new Float32Array(n * 3), c = [1, 1, 1];
  const SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2];
    c[0] = c[1] = c[2] = 1; warna?.(x, y, z, c);
    let g = 1;
    if (ao) {
      let s = 0;
      for (const [h, b] of [[0.012, 1.0], [0.03, 0.75], [0.065, 0.5]]) s += (Math.max(0, h - ao(x + m.N[i * 3] * h, y + m.N[i * 3 + 1] * h, z + m.N[i * 3 + 2] * h)) / h) * b;
      g = 1 - 0.62 * jepit(s / 2.0);
    }
    C[i * 3] = c[0] * g; C[i * 3 + 1] = c[1] * Math.pow(g, 1.18); C[i * 3 + 2] = c[2] * Math.pow(g, 1.22); // celah sedikit hangat
    const e = Object.entries(bobot(x, y, z)).filter((q) => q[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const t = e.reduce((s, q) => s + q[1], 0);
    e.forEach(([nama, b], k) => { SI[i * 4 + k] = indeks[nama]; SW[i * 4 + k] = b / t; });
  }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  return geo;
}
// Bobot otomatis: makin dekat ke sebuah ruas tulang, makin ikut ruas itu.
export const bobotRuas = (ruas, k) => (x, y, z) => {
  const d = ruas.map((r) => r[1](x, y, z)), m = Math.min(...d), o = {};
  ruas.forEach((r, i) => { o[r[0]] = (o[r[0]] || 0) + Math.exp(-(d[i] - m) / k); });
  let t = 0; for (const b in o) t += o[b]; for (const b in o) o[b] /= t;
  return o;
};
export const campurBobot = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k] * (1 - t); for (const k in b) o[k] = (o[k] || 0) + b[k] * t; return o; };
export const tukarSisi = (o) => { const r = {}; for (const k in o) r[k.endsWith('_kiri') ? k.replace('_kiri', '_kanan') : k.replace('_kanan', '_kiri')] = o[k]; return r; };
