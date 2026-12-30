// Aksesori yang bergerak bersama tokoh: tas (selempang, ransel, kurir) dan pita.
// Mendukung tokoh berhijab (menempel kain hijab PBD) maupun non-hijab (menempel badan SDF langsung) tanpa tembus lengan.
import * as THREE from 'three';
import { bentukMesh, ringkas, gabungSemua, gabung, iris, elips, kapsul, mulus, jepit } from './sdf.js';

const HW = 0.062, HH = 0.053, HD = 0.025, LEBAR = 0.0115, JARAK = 0.005;
const V = () => new THREE.Vector3();

function meshSdf(f, kotak, res, mat, nama) {
  const m = bentukMesh(f, kotak, res), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.N, 3)); g.setIndex(m.I);
  const o = new THREE.Mesh(g, mat); o.name = nama; o.castShadow = o.receiveShadow = true; return o;
}
const kotakBulat = (hx, hy, hz, r, cy = 0, cz = 0) => (x, y, z) => { const a = Math.abs(x) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };

export function buatAksesori({ akar, rig, u, P, J, jala, bahanKain }) {
  const K = J?.kisi ?? null, { tulang: T } = rig;
  const mTas = bahanKain('#e0a02f', 'kain_tas'), mTali = bahanKain('#8a4526', 'tali_tas'), mPita = bahanKain('#a5402f', 'kain_pita');
  for (const m of [mTas, mTali, mPita]) m.vertexColors = false;
  mTali.side = THREE.DoubleSide;

  /* ===== bentuk tas selempang (z ke luar) ===== */
  const tas = new THREE.Group(); tas.name = 'tas_selempang';
  {
    const badan = kotakBulat(HW - 0.002, HH - 0.002, HD - 0.004, 0.017, 0, -0.003);
    const tutup = (x, y, z) => iris(Math.abs(badan(x, y, z) - 0.0025) - 0.0022, Math.max(kotakBulat(HW + 0.01, 0.055, 1, 0.022, 0.038)(x, y, 0), -z - 0.018), 0.003);
    const B = [-HW - 0.01, -HH - 0.009, -0.035, HW + 0.01, HH + 0.013, 0.035];
    tas.add(meshSdf(badan, B, 0.0045, mTas, 'badan_tas'), meshSdf(tutup, B, 0.0032, mTas, 'tutup_tas'));
    const gesper = kotakBulat(0.0068, 0.0165, 0.0042, 0.004, -0.0155, HD - 0.0035);
    const cincin = (x, y, z) => kotakBulat(0.0065, 0.0125, 0.0085, 0.004, HH - 0.006, -0.002)(Math.abs(x) - HW + 0.002, y, z);
    tas.add(meshSdf(gesper, [-0.012, -0.038, 0.01, 0.012, 0.006, 0.032], 0.0026, mTali, 'gesper_tas'), meshSdf(cincin, [-HW - 0.014, HH - 0.023, -0.016, HW + 0.014, HH + 0.013, 0.012], 0.003, mTali, 'cincin_tas'));
  }

  /* ===== bentuk tas ransel / kurir (menempel rapi di punggung torso!) ===== */
  const ransel = new THREE.Group(); ransel.name = 'tas_ransel';
  {
    // letak dihitung dari punggung asli; tali dibentuk mengikuti permukaan baju
    const yTengah = u.bahuY - 0.14, TY = rig.dadaY; let zP = -0.4; for (const dy of [-0.1, 0, 0.1]) { let z = -0.36; for (let i = 0; i < 60; i++) { const d = P.permukaan(0, yTengah + dy, z); if (d < 4e-4) break; z += d * 0.8; } zP = dy === -0.1 ? z : Math.min(zP, z); }
    const zPunggung = zP - 0.058 - (J ? 0.02 : 0.004);
    ransel.position.set(0, yTengah - TY, zPunggung);
    const badanR = kotakBulat(0.115 * u.L, 0.145, 0.056, 0.032, 0, 0);
    const sakuR = kotakBulat(0.088 * u.L, 0.062, 0.024, 0.018, -0.055, -0.052);
    ransel.add(
      meshSdf(badanR, [-0.14 * u.L, -0.17, -0.08, 0.14 * u.L, 0.17, 0.08], 0.008, mTas, 'badan_ransel'),
      meshSdf(sakuR, [-0.11 * u.L, -0.14, -0.09, 0.11 * u.L, 0.02, -0.01], 0.006, mTali, 'saku_ransel')
    );
    // Dua tali bahu: naik dari depan rusuk, melewati bahu, turun ke punggung
    const X0 = 0.082 * u.L * Math.sqrt(u.bahuM), yB = u.bahuY - 0.2, D = P.permukaan;
    const tali = (x, y, z) => { const ax = Math.abs(x), d = D(x, y, z), kain = Math.max(d - 0.0095, -(d + 0.006)); const tegak = Math.max(Math.abs(ax - X0 - 0.10 * Math.max(0, u.bahuY - 0.05 - y) * (z > 0 ? 1 : 0)) - 0.0135, yB - y, z > 0 ? -1 : -(y - yB)), datar = Math.max(Math.abs(y - yB - 0.004) - 0.0105, X0 - 0.01 - ax); return iris(kain, Math.min(tegak, datar), 0.004); };
    const mR = ringkas(bentukMesh(tali, [-0.24 * u.L, yB - 0.03, -0.24, 0.24 * u.L, u.bahuY + 0.13, 0.26], 0.0056), 0.0003), gR = new THREE.BufferGeometry();
    for (let i = 0; i < mR.P.length; i += 3) { mR.P[i + 1] -= yTengah; mR.P[i + 2] -= zPunggung; } gR.setAttribute('position', new THREE.BufferAttribute(mR.P, 3)); gR.setAttribute('normal', new THREE.BufferAttribute(mR.N, 3)); gR.setIndex(mR.I);
    const tMesh = new THREE.Mesh(gR, mTali); tMesh.name = 'tali_ransel'; tMesh.castShadow = tMesh.receiveShadow = true; ransel.add(tMesh);
    T.dada.add(ransel);
    ransel.visible = false;
  }

  /* ===== bentuk pita ===== */
  const pita = new THREE.Group(); pita.name = 'pita'; const ekor = [];
  {
    const cx = (f) => (x, y, z) => f(Math.abs(x), y, z);
    const simpul = elips(0, 0, 0.0095, 0.0095, 0.0105, 0.0085);
    const kuping = cx((x, y, z) => {
      const t = jepit((x - 0.004) / 0.042), c = Math.cos(0.2), s = Math.sin(0.2), X = x * c + y * s, Y = y * c - x * s, h = 0.0075 + 0.0145 * mulus(0, 0.85, t);
      let d = iris((Math.hypot(Y / h, (z - 0.0095) / 0.0082) - 1) * 0.0075, X - 0.047, 0.006);
      d = Math.max(d, -X); return iris(d, -((Math.hypot((X - 0.05) / 0.021, Y / (h * 0.6), (z - 0.0095) / 0.0045) - 1) * 0.0045), 0.002);
    });
    pita.add(meshSdf((x, y, z) => gabung(simpul(x, y, z), kuping(x, y, z), 0.003), [-0.056, -0.03, -0.002, 0.056, 0.034, 0.022], 0.0027, mPita, 'simpul_pita'));
    for (const s of [1, -1]) {
      const g = new THREE.Group(); g.position.set(s * 0.003, -0.004, 0.0055); g.rotation.z = s * 0.3;
      const f = (x, y, z) => { const t = jepit(-y / 0.056), w = 0.0052 + 0.0068 * t; return iris(kotakBulat(w, 0.031, 0.0021, 0.002, -0.028)(x, y, z - 0.0012 * Math.sin(t * 5)), -(y + 0.059 - 0.75 * (w - Math.abs(x))) * 0.8, 0.0015); };
      g.add(meshSdf(f, [-0.017, -0.064, -0.006, 0.017, 0.006, 0.007], 0.0024, mPita, s > 0 ? 'ekor_pita_kiri' : 'ekor_pita_kanan')); pita.add(g); ekor.push(g);
    }
  }
  akar.add(tas, pita);

  /* ===== jangkar pada kain (bila hijab ada) ===== */
  const cari = (x, y, z) => {
    if (!K) return null;
    let m = 1e9, b = 0; for (let k = 0; k < K.NR; k++) { const d = (K.Rs[k * 3] - x) ** 2 + (K.Rs[k * 3 + 1] - y) ** 2 + (K.Rs[k * 3 + 2] - z) ** 2; if (d < m) { m = d; b = k; } }
    const r = Math.floor(b / K.RU), i = b % K.RU, o = []; let t = 0;
    for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const R = r + a; if (R < 0 || R >= K.RV) continue; const k = R * K.RU + ((i + c + K.RU) % K.RU), w = Math.exp(-((K.Rs[k * 3] - x) ** 2 + (K.Rs[k * 3 + 1] - y) ** 2 + (K.Rs[k * 3 + 2] - z) ** 2) / 7e-5); o.push([k * 3, w]); t += w; }
    for (const q of o) q[1] /= t; return o;
  };
  const baca = (a, p, n) => { p.set(0, 0, 0); n?.set(0, 0, 0); for (const [k, w] of a) { p.x += K.pos[k] * w; p.y += K.pos[k + 1] * w; p.z += K.pos[k + 2] * w; if (n) { n.x += K.nor[k] * w; n.y += K.nor[k + 1] * w; n.z += K.nor[k + 2] * w; } } n?.normalize(); };

  /* ===== jalur tali ===== */
  const NB = 12; let jalur = [], sisi = 1, opsi = {}, tali = null;
  const X = V(), N = V(), A = V(), B = V(), I = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const Mt = new THREE.Matrix4(), Mi = new THREE.Matrix4();

  function susunTali() {
    const tx = -sisi * 0.128 * u.L * u.bahuM, ty = u.bahuY + 0.03, bx = sisi * 0.165 * u.L, by = u.pinggulY + 0.03;
    const l = Math.hypot(bx - tx, by - ty), ex = (bx - tx) / l, ey = (by - ty) / l, cx = (tx + bx) / 2, cy = (ty + by) / 2;
    const alasFn = K ? K.alas : P.alas;
    const titik = (f, w) => { const c = Math.cos(f), s = Math.sin(f), ox = cx - ey * w * sisi, oy = cy + ex * w * sisi; let r = 0.02; for (let i = 0; i < 80; i++) { const d = alasFn(ox + ex * c * r, oy + ey * c * r, s * r); if (d > -4e-4) break; r -= d * 0.8; } return [ox + ex * c * r, oy + ey * c * r, s * r]; };
    jalur = []; const n = 72;
    for (let i = 0; i <= n; i++) {
      const f = 0.3 + (i / n) * (Math.PI * 2 - 0.6), p = [-1, 0, 1].map((w) => titik(f, w * LEBAR));
      if (K) {
        if (p.every((q) => q[1] > K.tinggiTepi(Math.atan2(q[0], q[2])) + 0.014)) jalur.push({ a: p.map((q) => cari(...q)), p: [V(), V(), V()], n: V(), k: 0 });
      } else {
        if (p.every((q) => q[1] > u.pinggulY + 0.05)) {
          const e = 0.005, c = p[1], d0 = alasFn(c[0], c[1], c[2]);
          const nr = V().set(alasFn(c[0] + e, c[1], c[2]) - d0, alasFn(c[0], c[1] + e, c[2]) - d0, alasFn(c[0], c[1], c[2] + e) - d0).normalize();
          jalur.push({ rest: p.map((q) => V().set(...q)), restN: nr, p: [V(), V(), V()], n: V(), k: 0 });
        }
      }
    }
    if (K) for (const j of jalur) j.k = j.a[1].reduce((a, b) => (b[1] > a[1] ? b : a))[0] / 3;
    const M = jalur.length + 2 * NB, g = new THREE.BufferGeometry(), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 6 * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(M * 6 * 3), 3));
    for (let i = 0; i < M - 1; i++) for (let j = 0; j < 5; j++) { const a = i * 6 + j; idx.push(a, a + 6, a + 1, a + 1, a + 6, a + 7); }
    g.setIndex(idx); if (tali) { tali.geometry.dispose(); tali.geometry = g; } else { tali = new THREE.Mesh(g, mTali); tali.name = 'tali_tas'; tali.frustumCulled = false; tali.castShadow = tali.receiveShadow = true; akar.add(tali); }
  }

  /* ===== titik permukaan asli di sekitar pinggul dan lengan ===== */
  let tBadan = [], tLengan = [];
  function susunSampel() {
    tBadan = []; tLengan = []; const ik = rig.indeks;
    const ambil = (nama, wadah, uji, jarak) => { const m = jala[nama]; if (!m) return; const p = m.geometry.attributes.position, ada = new Set(); for (let i = 0; i < p.count; i++) { if (!uji(p.getX(i) * sisi, p.getY(i), m, i)) continue; const kunci = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v / jarak)).join(); if (ada.has(kunci)) continue; ada.add(kunci); wadah.push([m, i, V()]); } };
    const lengan = (m, i) => { const S = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight; let t = 0; for (let c = 0; c < 4; c++) { const b = S.getComponent(i, c); if (b === ik.lengan_bawah_kiri || b === ik.lengan_bawah_kanan || b === ik.lengan_atas_kiri || b === ik.lengan_atas_kanan) t += W.getComponent(i, c); } return t > 0.5; };
    const y0 = u.pinggulY - 0.29, y1 = u.pinggulY + 0.17;
    for (const n of ['blus', 'luaran', 'celemek', 'rok', 'celana', 'tali_celemek', 'pita_celemek', 'saku', 'list_celemek']) ambil(n, tBadan, (x, y, m, i) => x > -0.08 && y > y0 && y < y1 && !((n === 'blus' || n === 'luaran') && lengan(m, i)), 0.017);
    const sd = sisi > 0 ? 'kiri' : 'kanan';
    for (const n of ['blus', 'luaran']) ambil(n, tLengan, (x, y, m, i) => x > 0 && lengan(m, i), 0.02); ambil(`tangan_kulit_${sd}`, tLengan, () => true, 0.012); ambil(`list_lengan_${sd}`, tLengan, () => true, 0.016);
  }

  /* ===== letak tas selempang ===== */
  const memori = new Float32Array(14);
  const st = { th: 0.8, y: 0, r: 0.2, ayun: 0, va: 0, ek: 0, ve: 0, lp: null, ln: null }, arah = V(), kanan = V(), pusat = V();
  const kerangka = (th) => { arah.set(Math.sin(th) * sisi, 0, Math.cos(th)).applyQuaternion(Q); arah.y = 0; arah.normalize(); kanan.set(arah.z, 0, -arah.x); };
  const jauhBadan = (y) => { let r = 0.1; for (const [, , p] of tBadan) { const dy = p.y - y; if (Math.abs(dy) > HH + 0.012) continue; const a = (p.x - pusat.x) * kanan.x + (p.z - pusat.z) * kanan.z; if (Math.abs(a) > HW + 0.012) continue; r = Math.max(r, (p.x - pusat.x) * arah.x + (p.z - pusat.z) * arah.z); } return r + HD + JARAK; };
  const sentuhLengan = (y, r) => { let d = 0; for (const [, , p] of tLengan) { const a = HW + 0.007 - Math.abs((p.x - pusat.x) * kanan.x + (p.z - pusat.z) * kanan.z), b = HH + 0.007 - Math.abs(p.y - y), c = HD + 0.007 - Math.abs((p.x - pusat.x) * arah.x + (p.z - pusat.z) * arah.z - r); const m = Math.min(a, b, c); if (m > d) d = m; } return d; };
  function letakTas(dt) {
    akar.updateMatrixWorld(true);
    for (const w of [tBadan, tLengan]) for (const [m, i, p] of w) m.getVertexPosition(i, p);
    pusat.copy(T.pinggul.position); Q.copy(T.pinggul.quaternion);
    let baik = 1e9, th = st.th, y = st.y;
    if (!(dt > 0)) memori.fill(0); for (let g = 0; g < 14; g++) for (const dy of [-0.05, -0.015, 0.02]) {
      const t = 0.42 + g * 0.14; kerangka(t); const Y = pusat.y + dy, r = jauhBadan(Y), ingat = (memori[g] = Math.max(sentuhLengan(Y, r), dt > 0 && dy > -0.04 ? memori[g] : (dt > 0 ? memori[g] : 0) * Math.exp(-dt / 1.6))), biaya = ingat * 60 + Math.abs(t - 0.84) * 0.22 + Math.abs(dy + 0.05) * 1.6 + Math.max(0, r - 0.215) * 7 + (dt > 0 ? Math.abs(t - st.th) * 0.12 : 0);
      if (biaya < baik) { baik = biaya; th = t; y = dy; }
    }
    kerangka(st.th); const k = dt > 0 ? 1 - Math.exp(-dt * (sentuhLengan(pusat.y + st.y, st.r) > 0 ? 40 : 11)) : 1; st.th += (th - st.th) * k; st.y += (y - st.y) * k; kerangka(st.th); st.r = jauhBadan(pusat.y + st.y);
    tas.position.set(pusat.x + arah.x * st.r, pusat.y + st.y, pusat.z + arah.z * st.r); I.makeBasis(kanan, A.set(0, 1, 0), arah); tas.quaternion.setFromRotationMatrix(I);
    if (dt > 0 && st.lp) { const v = Math.hypot(tas.position.x - st.lp.x, tas.position.y - st.lp.y, tas.position.z - st.lp.z) / dt; st.va += ((Math.min(0.16, v * 0.13) - st.ayun) * 90 - st.va * 9) * dt; st.ayun = jepit(st.ayun + st.va * dt, 0, 0.2); } else st.ayun = st.va = 0;
    st.lp = (st.lp ?? V()).copy(tas.position);
    tas.rotateX(-st.ayun); tas.position.addScaledVector(arah, Math.sin(st.ayun) * HH);
  }

  /* ===== tali per frame ===== */
  const aman = (x, y, z) => { const a = Math.abs(Math.atan2(x, z)) * 0.158 * u.L, w = P.pinggangY; return Math.max(0.0065, z < 0 ? 0.042 * mulus(0.105, 0.075, Math.abs(x)) * mulus(w + 0.065, w + 0.04, y) * mulus(w - 0.14, w - 0.11, y) : 0, 0.0185 * mulus(0.026, 0.012, Math.abs(y - w)), 0.0135 * mulus(0.02, 0, a - (y > w ? 0.082 : 0.15) * u.L)); };
  const ruas = []; for (const [sd, s] of [['kiri', 1], ['kanan', -1]]) { const c = (f) => (x, y, z) => f(x * s, y, z), t = u.tangan, r = u.arah; ruas.push([`lengan_atas_${sd}`, c(P.lenganA)], [`lengan_bawah_${sd}`, c(kapsul(u.siku, t, 0.047, 0.055))], [`tangan_${sd}`, c(kapsul(t, [t[0] + r[0] * 0.1, t[1] + r[1] * 0.1, 0], 0.036, 0.034))]); }
  const dorongLengan = (p) => { for (const [n, f] of ruas) { Mt.copy(akar.matrixWorld).invert().multiply(T[n].matrixWorld).multiply(Mi.copy(rig.bind[n]).invert()); Mi.copy(Mt).invert(); A.copy(p).applyMatrix4(Mi); const d = f(A.x, A.y, A.z); if (d >= 0.004) continue; const e = 0.004; B.set(f(A.x + e, A.y, A.z) - d, f(A.x, A.y + e, A.z) - d, f(A.x, A.y, A.z + e) - d).normalize(); p.copy(A.addScaledVector(B, 0.004 - d).applyMatrix4(Mt)); } };
  const dorong = (p) => { for (const n of ['pinggul', 'torso', 'dada']) { Mt.copy(akar.matrixWorld).invert().multiply(T[n].matrixWorld).multiply(Mi.copy(rig.bind[n]).invert()); Mi.copy(Mt).invert(); A.copy(p).applyMatrix4(Mi); if (A.y > u.bahuY - 0.06 || A.y < u.pinggulY - 0.12) continue; const f = P.alas, d = f(A.x, A.y, A.z); const min = aman(A.x, A.y, A.z); if (d >= min) continue; const e = 0.004; B.set(f(A.x + e, A.y, A.z) - d, f(A.x, A.y + e, A.z) - d, f(A.x, A.y, A.z + e) - d).normalize(); A.addScaledVector(B, min - d); p.copy(A.applyMatrix4(Mt)); } };
  const bebasA = Array.from({ length: NB }, () => ({ p: [V(), V(), V()], n: V() })), bebasB = Array.from({ length: NB }, () => ({ p: [V(), V(), V()], n: V() })), C = V(), D = V(), E = V();
  function susunBebas(w, ujung, tetangga, x) {
    C.set(x, HH - 0.002, -0.002).applyQuaternion(tas.quaternion).add(tas.position); D.copy(ujung.p[1]).sub(tetangga.p[1]).normalize().multiplyScalar(ujung.p[1].distanceTo(C) * 0.3);
    for (let i = 0; i < NB; i++) {
      const t = (i + 1) / NB, q = 1 - t, c = w[i].p[1]; for (const k of ['x', 'y', 'z']) c[k] = q ** 3 * ujung.p[1][k] + 3 * q * q * t * (ujung.p[1][k] + D[k]) + 3 * q * t * t * (C[k] + (k === 'y' ? 0.03 : 0)) + t ** 3 * C[k];
      if (i < NB - 1) for (let l = 0; l < 3; l++) { dorongLengan(c); dorong(c); }
      E.set(c.x - pusat.x, 0, c.z - pusat.z).normalize(); w[i].n.copy(ujung.n).lerp(E, mulus(0, 0.6, t)).normalize();
    }
    for (let i = 0; i < NB; i++) {
      const a = i ? w[i - 1].p[1] : ujung.p[1], b = i < NB - 1 ? w[i + 1].p[1] : w[i].p[1]; X.subVectors(b, a).normalize(); N.crossVectors(w[i].n, X).normalize(); if (N.dot(D.subVectors(ujung.p[2], ujung.p[0])) < 0) N.negate();
      const t = (i + 1) / NB; N.lerp(D.normalize(), Math.max(0, 0.6 - t)).normalize(); w[i].p[0].copy(w[i].p[1]).addScaledVector(N, -LEBAR); w[i].p[2].copy(w[i].p[1]).addScaledVector(N, LEBAR); if (i < NB - 2) for (const e of [0, 2]) { dorongLengan(w[i].p[e]); dorong(w[i].p[e]); }
    }
  }
  const barisTepi = K ? (K.RV - 26) * K.RU : 0;
  const atasKain = (j) => { if (!K) return; let h = 0; for (let k = barisTepi; k < K.NR; k++) { const x = K.pos[k * 3] - j.p[1].x, y = K.pos[k * 3 + 1] - j.p[1].y, z = K.pos[k * 3 + 2] - j.p[1].z, d2 = x * x + y * y + z * z; if (d2 > 9e-4) continue; const n = x * j.n.x + y * j.n.y + z * j.n.z; if (n > h && d2 - n * n < 3.2e-4) h = n; } if (h > 0) for (const p of j.p) p.addScaledVector(j.n, h + 0.0005); };
  const atasPita = (j) => { let h = 0; for (const [m, , p] of tBadan) { if (m !== jala.pita_celemek) continue; X.subVectors(p, j.p[1]); const d2 = X.lengthSq(), n = X.dot(j.n); if (d2 < 1.6e-3 && n > h && d2 - n * n < 6e-4) h = n; } if (h > 0) for (const p of j.p) p.addScaledVector(j.n, h + 0.003); };
  let urut = [];
  function gambarTali() {
    if (!jalur.length) return;
    if (K) {
      for (const j of jalur) { for (let c = 0; c < 3; c++) baca(j.a[c], j.p[c], c === 1 ? j.n : null); }
      for (let it = 0; it < 6; it++) for (let i = 1; i < jalur.length - 1; i++) {
        const j = jalur[i]; X.copy(jalur[i - 1].p[1]).add(jalur[i + 1].p[1]).multiplyScalar(0.5).sub(j.p[1]); const h = X.dot(j.n); if (h > 0) for (const p of j.p) p.addScaledVector(j.n, h * 0.7);
      }
      for (const j of jalur) {
        const r0 = Math.floor(j.k / K.RU), c0 = j.k % K.RU; let h = 0;
        for (let a = -7; a <= 7; a++) { const r = r0 + a; if (r < 0 || r >= K.RV) continue; for (let b = -5; b <= 5; b++) { const k = (r * K.RU + ((c0 + b + K.RU) % K.RU)) * 3, x = K.pos[k] - j.p[1].x, y = K.pos[k + 1] - j.p[1].y, z = K.pos[k + 2] - j.p[1].z, n = x * j.n.x + y * j.n.y + z * j.n.z, d = x * x + y * y + z * z; if (n > h && n < 0.02 && d - n * n < 1.7e-4) h = n; } }
        if (h > 0.003) for (const p of j.p) p.addScaledVector(j.n, h - 0.003);
      }
    } else {
      Mt.copy(akar.matrixWorld).invert().multiply(T.dada.matrixWorld).multiply(Mi.copy(rig.bind.dada).invert());
      const rot = new THREE.Matrix3().setFromMatrix4(Mt);
      for (const j of jalur) {
        j.n.copy(j.restN).applyMatrix3(rot).normalize();
        for (let c = 0; c < 3; c++) j.p[c].copy(j.rest[c]).applyMatrix4(Mt).addScaledVector(j.n, 0.011);
      }
    }
    const n = jalur.length; susunBebas(bebasA, jalur[0], jalur[1], sisi > 0 ? -HW + 0.002 : HW - 0.002); susunBebas(bebasB, jalur[n - 1], jalur[n - 2], sisi > 0 ? HW - 0.002 : -HW + 0.002);
    for (const w of [bebasA, bebasB]) for (let i = 0; i < NB - 1; i++) { atasPita(w[i]); atasKain(w[i]); }
    if (K) for (let i = 0; i < Math.min(14, n); i++) { atasKain(jalur[i]); atasKain(jalur[n - 1 - i]); }
    urut = [...[...bebasA].reverse(), ...jalur, ...bebasB];
    const a = tali.geometry.attributes.position, bentuk = [[0, 0.0005], [0, 0.0045], [0.25, 0.0062], [0.75, 0.0062], [1, 0.0045], [1, 0.0005]];
    urut.forEach((j, i) => bentuk.forEach(([t, h], k) => { X.copy(t < 0.5 ? j.p[0] : j.p[1]).lerp(t < 0.5 ? j.p[1] : j.p[2], t < 0.5 ? t * 2 : t * 2 - 1).addScaledVector(j.n, h); a.setXYZ(i * 6 + k, X.x, X.y, X.z); }));
    a.needsUpdate = true; tali.geometry.computeVertexNormals();
  }

  /* ===== pita: duduk di atas kain hijab atau dada baju ===== */
  let jPita = null, sekitar = [], restPita = null;
  function susunPita() {
    const y = opsi.pita.letak === 'kerudung' ? u.kepalaY - 0.045 : u.bahuY - 0.012;
    const alasFn = K ? K.alas : P.alas;
    let z = 0.02; for (let i = 0; i < 80; i++) { const d = alasFn(0, y, z); if (d > -4e-4) break; z -= d * 0.8; }
    if (K) {
      jPita = { a: cari(0, y, z), atas: cari(0, y + 0.018, z), bawah: cari(0, y - 0.018, z) };
      sekitar = []; for (let k = 0; k < K.NR; k++) if (Math.abs(K.Rs[k * 3]) < 0.056 && K.Rs[k * 3 + 1] > y - 0.072 && K.Rs[k * 3 + 1] < y + 0.034 && K.Rs[k * 3 + 2] > 0.02) sekitar.push(k * 3);
    } else {
      restPita = V().set(0, y, z + 0.011);
    }
  }
  const G = V(), F = V();
  function gambarPita(dt) {
    const dulu = pita.position.clone();
    if (K && jPita) {
      baca(jPita.a, F, N); baca(jPita.atas, A); baca(jPita.bawah, B); st.ln = st.ln && dt > 0 ? st.ln.lerp(N, 0.35) : N.clone(); N.copy(st.ln).normalize();
      X.subVectors(A, B).normalize(); G.crossVectors(X, N).normalize(); X.crossVectors(N, G); I.makeBasis(G, X, N); let naik = 0;
      for (const k of sekitar) { const x = K.pos[k] - F.x, y = K.pos[k + 1] - F.y, z = K.pos[k + 2] - F.z, a = x * G.x + y * G.y + z * G.z, b = x * X.x + y * X.y + z * X.z, c = x * N.x + y * N.y + z * N.z; const kuping = Math.abs(a) < 0.052 && Math.abs(b) < 0.03, ek = Math.abs(a) < 0.036 && b < 0 && b > -0.068; if (kuping) naik = Math.max(naik, c - 0.001 - 0.05 * Math.abs(a)); else if (ek) naik = Math.max(naik, c - 0.003); }
      if (opsi.tas.aktif && (opsi.tas.jenis ?? 'selempang') !== 'ransel') for (const j of jalur) { const x = j.p[1].x - F.x, y = j.p[1].y - F.y, z = j.p[1].z - F.z, a = x * G.x + y * G.y + z * G.z, b = x * X.x + y * X.y + z * X.z; if (Math.abs(a) < 0.052 && b < 0.034 && b > -0.07) naik = Math.max(naik, x * N.x + y * N.y + z * N.z + 0.005); }
      naik = Math.min(naik, 0.024) + 0.0015; pita.quaternion.setFromRotationMatrix(I); pita.position.copy(F).addScaledVector(N, naik);
    } else if (restPita) {
      Mt.copy(akar.matrixWorld).invert().multiply(T.dada.matrixWorld).multiply(Mi.copy(rig.bind.dada).invert());
      pita.position.copy(restPita).applyMatrix4(Mt);
      pita.quaternion.setFromRotationMatrix(Mt);
    }
    if (dt > 0) { const v = (pita.position.x - dulu.x) / dt; st.ve += ((jepit(-v * 0.35, -0.3, 0.3) - st.ek) * 120 - st.ve * 8) * dt; st.ek = jepit(st.ek + st.ve * dt, -0.35, 0.35); } else st.ek = st.ve = 0;
    ekor[0].rotation.z = 0.3 + st.ek; ekor[1].rotation.z = -0.3 + st.ek;
  }

  const isRansel = () => (opsi.tas?.jenis ?? 'selempang') === 'ransel';
  const api = {
    kisi: K, bobotTubuh: P.bobotTubuh, barisTali: () => ({ n: urut.length, bebas: NB }),
    bukaan: (sd) => (opsi.tas?.aktif && !isRansel() && (sd === 'kiri') === sisi > 0 ? 6 : 0),
    warna: { 'kostum.tas.warna': [mTas], 'kostum.tas.warnaTali': [mTali], 'kostum.pita.warna': [mPita] },
    atur(kostum) {
      opsi = kostum;
      const s = kostum.tas.sisi === 'kanan' ? -1 : 1;
      if (s !== sisi || !tali) { sisi = s; susunTali(); susunSampel(); }
      susunPita();
      const pakaiRansel = !!kostum.tas.aktif && isRansel();
      const pakaiSelempang = !!kostum.tas.aktif && !isRansel();
      tas.visible = tali.visible = pakaiSelempang;
      ransel.visible = pakaiRansel;
      pita.visible = !!kostum.pita.aktif;
      st.ln = null;
      api.maju(0);
    },
    maju(dt) {
      if (opsi.tas?.aktif && !isRansel()) { letakTas(dt); gambarTali(); }
      if (opsi.pita?.aktif) gambarPita(dt);
    },
    periksa() {
      akar.updateMatrixWorld(true); const awan = [], v = V(), o = { tas: 0, tali: 0, pita: 0 };
      for (const n in jala) { if (n === 'hijab') continue; const m = jala[n], p = m.geometry.attributes.position, nn = m.geometry.attributes.normal, mo = m.geometry.morphAttributes.position?.[0], e = m.morphTargetInfluences?.[0] ?? 0; for (let i = 0; i < p.count; i++) { m.getVertexPosition(i, v); D.fromBufferAttribute(p, i); if (mo) D.addScaledVector(E.fromBufferAttribute(mo, i), e); m.applyBoneTransform(i, D.addScaledVector(E.fromBufferAttribute(nn, i), 0.004)); D.sub(v).normalize(); awan.push([v.x, v.y, v.z, n, D.x, D.y, D.z]); } }
      const kain = []; if (K) for (let k = 0; k < K.NR; k++) kain.push([K.pos[k * 3], K.pos[k * 3 + 1], K.pos[k * 3 + 2], 'hijab']);
      const catat = (k, d, n) => { if (d > o[k]) { o[k] = d; o[k + '_oleh'] = n; } };
      if (opsi.tas.aktif && !isRansel()) {
        const inv = tas.matrix.compose(tas.position, tas.quaternion, tas.scale).clone().invert(), f = kotakBulat(HW - 0.002, HH - 0.002, HD - 0.004, 0.017, 0, -0.003);
        for (const q of [...awan, ...kain]) { v.set(q[0], q[1], q[2]).applyMatrix4(inv); catat('tas', -f(v.x, v.y, v.z), q[3]); }
        for (let i = 1; i < urut.length - 2; i++) { const j = urut[i]; X.subVectors(urut[i + 1].p[1], urut[i - 1].p[1]).normalize(); N.crossVectors(j.n, X).normalize(); for (const c of [0, 1, 2]) { D.copy(j.p[c]).addScaledVector(j.n, 0.0055); let m = 6e-4, b = null; for (const q of awan) { const d = (q[0] - D.x) ** 2 + (q[1] - D.y) ** 2 + (q[2] - D.z) ** 2; if (d < m) { m = d; b = q; } } if (b) catat('tali', -((D.x - b[0]) * b[4] + (D.y - b[1]) * b[5] + (D.z - b[2]) * b[6]), b[3]); } for (const q of kain) { const x = q[0] - j.p[1].x, y = q[1] - j.p[1].y, z = q[2] - j.p[1].z; if (x * x + y * y + z * z > 2.2e-4) continue; if (Math.abs(x * X.x + y * X.y + z * X.z) > 0.005 || Math.abs(x * N.x + y * N.y + z * N.z) > LEBAR * 0.8) continue; catat('tali', x * j.n.x + y * j.n.y + z * j.n.z - 0.006, 'hijab'); } }
      }
      if (opsi.pita.aktif) { const inv = pita.matrix.compose(pita.position, pita.quaternion, pita.scale).clone().invert(), f = gabungSemua(0.003, elips(0, 0, 0.0095, 0.0095, 0.0105, 0.0085), kapsul([-0.034, 0.007, 0.0095], [0.034, 0.007, 0.0095], 0.008)); for (const q of [...awan, ...kain]) { v.set(q[0], q[1], q[2]).applyMatrix4(inv); catat('pita', -f(v.x, v.y, v.z), q[3]); } }
      for (const k of ['tas', 'tali', 'pita']) o[k] = +(o[k] * 1000).toFixed(1); return o;
    },
  };
  return api;
}
