// Memanggang kain hijab ke tulang bantu, supaya di GLB kain tetap bergerak seperti hasil simulasi.
// Tiap titik kain bawah mengikuti empat tulang bantu; posisi tulang dicari per bingkai dengan kuadrat terkecil.
import * as THREE from 'three';

const KOL = 20, BAR = 5;
export function buatKainRig({ tokoh, akar, rig, hijab }) {
  const { RU, RV, NR, pos } = hijab.kisi, g = tokoh.jala.hijab.geometry, SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, NT = SI.length / 4;
  const rA = Math.floor(RV * 0.3), barisDalam = RV - rA, yA = tokoh.ukuran.kepalaY + 0.03, nB = rig.daftar.length, nH = KOL * BAR, R0 = pos.slice(), C = new Float32Array(nH * 3);
  for (let r = 0; r < BAR; r++) for (let c = 0; c < KOL; c++) { const k = (Math.round(rA + (r / (BAR - 1)) * (RV - 1 - rA)) * RU + Math.round((c / KOL) * RU)) * 3; C.set([R0[k], R0[k + 1], R0[k + 2]], (r * KOL + c) * 3); }
  // bobot: kepala tetap ikut tulang asli, kain di bawah dagu berpindah ke tulang bantu
  const asal = (k) => (k < NR ? k : k < NR + RU ? (RV - 1) * RU + (k - NR) : rA * RU + (k - NR - RU));
  const bobot = (s) => {
    const r = Math.floor(s / RU), i = s % RU, b = THREE.MathUtils.smoothstep(yA - R0[s * 3 + 1], 0, 0.1) * THREE.MathUtils.smoothstep(r, rA, rA + 6), o = new Map(); for (let c = 0; c < 4; c++) { const w = SW[s * 4 + c] * (1 - b); if (w > 0) o.set(SI[s * 4 + c], (o.get(SI[s * 4 + c]) ?? 0) + w); }
    if (b > 0) { const v = Math.min(BAR - 1.0001, Math.max(0, ((r - rA) / (RV - 1 - rA)) * (BAR - 1))), u = (i / RU) * KOL, a = Math.floor(v), q = Math.floor(u), fv = v - a, fu = u - q; for (const [da, dq, w] of [[0, 0, (1 - fv) * (1 - fu)], [0, 1, (1 - fv) * fu], [1, 0, fv * (1 - fu)], [1, 1, fv * fu]]) { const n = nB + (a + da) * KOL + ((q + dq) % KOL); o.set(n, (o.get(n) ?? 0) + w * b); } }
    const e = [...o].filter((x) => x[1] > 1e-4).sort((x, y) => y[1] - x[1]).slice(0, 4), t = e.reduce((m, x) => m + x[1], 0); return e.map(([n, w]) => [n, w / t]);
  };
  const B = Array.from({ length: NR }, (_, s) => bobot(s)), I2 = new Uint16Array(NT * 4), W2 = new Float32Array(NT * 4); for (let k = 0; k < NT; k++) B[asal(k)].forEach(([n, w], c) => { I2[k * 4 + c] = n; W2[k * 4 + c] = w; });
  g.setAttribute('skinIndex', new THREE.BufferAttribute(I2, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W2, 4));

  // tulang bantu menempel di torso; rangka baru dipakai semua mesh
  const torso = rig.tulang.dada, invT = rig.bind.dada.clone().invert(), v = new THREE.Vector3(), rehat = new Float32Array(nH * 3), balikRot = new THREE.Quaternion().setFromRotationMatrix(invT), bantu = [];
  for (let h = 0; h < nH; h++) { const b = new THREE.Bone(); b.name = `kain_${Math.floor(h / KOL) + 1}_${(h % KOL) + 1}`; v.fromArray(C, h * 3).applyMatrix4(invT); v.toArray(rehat, h * 3); b.position.copy(v); b.quaternion.copy(balikRot); torso.add(b); bantu.push(b); }
  const lama = rig.kerangka, balik = [...lama.boneInverses, ...bantu.map((_, h) => new THREE.Matrix4().makeTranslation(-C[h * 3], -C[h * 3 + 1], -C[h * 3 + 2]))], baru = new THREE.Skeleton([...lama.bones, ...bantu], balik); rig.kerangka = baru; akar.traverse((o) => { if (o.isSkinnedMesh) o.skeleton = baru; });

  // matriks normal kuadrat terkecil, sekali saja
  const pilih = []; for (let r = rA; r < RV; r += 2) for (let i = r % 4 ? 1 : 0; i < RU; i += 2) { const s = r * RU + i; if (B[s].some(([n]) => n >= nB)) pilih.push(s); }
  const A = Array.from({ length: nH }, () => new Float64Array(nH * 2)); for (const s of pilih) { const e = B[s].filter(([n]) => n >= nB); for (const [a, w] of e) for (const [b, q] of e) A[a - nB][b - nB] += w * q; } for (let i = 0; i < nH; i++) { A[i][i] += 0.02; A[i][nH + i] = 1; }
  for (let i = 0; i < nH; i++) { const p = A[i][i]; for (let j = i; j < nH * 2; j++) A[i][j] /= p; for (let k = 0; k < nH; k++) if (k !== i) { const f = A[k][i]; if (f) for (let j = i; j < nH * 2; j++) A[k][j] -= f * A[i][j]; } }
  const inv = new THREE.Matrix4(), M = rig.daftar.map(() => new THREE.Matrix4()), bindInv = rig.daftar.map((b) => rig.bind[b.name].clone().invert()), iT = rig.daftar.indexOf(torso), b3 = new Float64Array(nH * 3);
  let galat = 0;
  return {
    bantu, rehat, galat: () => +(galat * 1000).toFixed(1),
    // posisi lokal tulang bantu untuk keadaan kain sekarang
    baca() {
      akar.updateMatrixWorld(true); inv.copy(akar.matrixWorld).invert(); rig.daftar.forEach((b, i) => M[i].multiplyMatrices(inv, b.matrixWorld).multiply(bindInv[i])); b3.fill(0); const sisa = new Float32Array(pilih.length * 3);
      pilih.forEach((s, z) => { const x = R0[s * 3], y = R0[s * 3 + 1], q = R0[s * 3 + 2]; let a = pos[s * 3], b = pos[s * 3 + 1], c = pos[s * 3 + 2]; for (const [n, w] of B[s]) { const m = M[n >= nB ? iT : n].elements; a -= w * (m[0] * x + m[4] * y + m[8] * q + m[12]); b -= w * (m[1] * x + m[5] * y + m[9] * q + m[13]); c -= w * (m[2] * x + m[6] * y + m[10] * q + m[14]); } sisa.set([a, b, c], z * 3); for (const [n, w] of B[s]) if (n >= nB) { const h = (n - nB) * 3; b3[h] += w * a; b3[h + 1] += w * b; b3[h + 2] += w * c; } });
      const D = new Float32Array(nH * 3), o = new Float32Array(nH * 3), Q = new THREE.Quaternion().setFromRotationMatrix(M[iT]).invert(), Q2 = new THREE.Quaternion().setFromRotationMatrix(invT);
      for (let h = 0; h < nH; h++) { for (let c = 0; c < 3; c++) { let s = 0; for (let k = 0; k < nH; k++) s += A[h][nH + k] * b3[k * 3 + c]; D[h * 3 + c] = s; } v.fromArray(D, h * 3).applyQuaternion(Q).applyQuaternion(Q2); for (let c = 0; c < 3; c++) o[h * 3 + c] = rehat[h * 3 + c] + v.getComponent(c); }
      let e = 0; pilih.forEach((s, z) => { let a = sisa[z * 3], b = sisa[z * 3 + 1], c = sisa[z * 3 + 2]; for (const [n, w] of B[s]) if (n >= nB) { const h = (n - nB) * 3; a -= w * D[h]; b -= w * D[h + 1]; c -= w * D[h + 2]; } e += a * a + b * b + c * c; }); galat = Math.max(galat, Math.sqrt(e / pilih.length)); return o;
    },
    kembali() { bantu.forEach((b, h) => b.position.fromArray(rehat, h * 3)); },
  };
}
