// Ekspor GLB: satu tokoh, satu rangka, semua pose sebagai klip animasi, semua ekspresi sebagai morph + klip.
// Dirakit dari resep di salinan terpisah, jadi tokoh di layar tidak terganggu.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buatTokoh } from './tokoh.js';
import { POSE, TANGAN, putarJari, Pemutar } from './pose.js';
import { EKSPRESI, ambilEkspresi, kedipPada } from './ekspresi.js';
import { VISEME, BIDANG_MULUT, susunBicara, mulutPada, rautPada } from './bicara.js';
import { TULANG_MUKA } from './muka.js';
import { buatKainRig } from './kainrig.js';
import { petaNama } from './rig.js';
import { ringkasGeo, bindT, rapikanSkala, hematkan, periksaAkhir, MESH_MULUT } from './praterbang.js';

const TAU = Math.PI * 2, FPS = 30;
// panjang klip = kelipatan gerak utamanya; sisanya dibaurkan di ujung supaya berulang mulus
const LAMA = { jalan: TAU / 5.4, lari: TAU / 9.2, melambai: (TAU / 7.5) * 4, berpikir: TAU / 1.3, siapKerja: (TAU / 3.2) * 2, tertawa: (TAU / 7) * 4, tpose: 0.5 };
const nafas = TAU / 1.9, ulang = new Set(['jalan', 'lari', 'tpose']);

function siapkanAksesori(tokoh) { // tas, tali, pita, bros: dijadikan mesh berbobot pada rangka yang sama
  const { akar, rig, aksesori: aks } = tokoh, ik = rig.indeks, H = tokoh.jala.hijab?.geometry.attributes, BI = H?.skinIndex.array, BW = H?.skinWeight.array, inv = new THREE.Matrix4(), M = new THREE.Matrix4();
  akar.updateMatrixWorld(true); inv.copy(akar.matrixWorld).invert();
  const kulit = (asal, nama, bobot) => {
    const g = asal.geometry.clone(); g.deleteAttribute('uv'); M.multiplyMatrices(inv, asal.matrixWorld); g.applyMatrix4(M); const n = g.attributes.position.count, SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) bobot(i, g.attributes.position).forEach(([b, w], c) => { SI[i * 4 + c] = b; SW[i * 4 + c] = w; });
    g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
    const s = new THREE.SkinnedMesh(g, asal.material); s.name = nama; akar.add(s); s.updateMatrixWorld(true); s.bind(rig.kerangka, new THREE.Matrix4()); return s;
  };
  const dariKain = (k) => (!H ? [[ik.dada, 1]] : [0, 1, 2, 3].map((c) => [BI[k * 4 + c], BW[k * 4 + c]]).filter((q) => q[1] > 0));
  const terdekat = (x, y, z) => { if (!aks.kisi) return 0; const { Rs, pos, NR } = aks.kisi; let m = 1e9, b = 0; for (let k = 0; k < NR; k++) { const d = (pos[k * 3] - x) ** 2 + (pos[k * 3 + 1] - y) ** 2 + (pos[k * 3 + 2] - z) ** 2; if (d < m) { m = d; b = k; } } return b; };
  for (const nama of ['tas_selempang', 'pita', 'bros']) {
    const g = akar.getObjectByName(nama); if (!g) continue; if (!g.visible) { g.removeFromParent(); continue; }
    const w = nama === 'tas_selempang' ? [[ik.pinggul, 1]] : dariKain(terdekat(g.position.x, g.position.y, g.position.z)), daftar = []; g.traverse((o) => { if (o.isMesh) daftar.push(o); });
    for (const o of daftar) kulit(o, o.name, () => w); g.removeFromParent();
  }
  const tali = akar.getObjectByName('tali_tas');
  if (tali) {
    if (tali.visible) {
      const { n, bebas } = aks.barisTali(), sel = new Map();
      const campur = (r, p) => { if (sel.has(r)) return sel.get(r); const x = p.getX(r * 6 + 2), y = p.getY(r * 6 + 2), z = p.getZ(r * 6 + 2), d = r < bebas ? bebas - r : r >= n - bebas ? r - (n - bebas) + 1 : 0, o = {}; // d: berapa baris di luar kain
        const kt = H ? Math.max(0, 1 - d / 4) : 0, tas = Math.max(0, (d - bebas + 4) / 4); for (const [b, w] of dariKain(terdekat(x, y, z))) o[b] = (o[b] || 0) + w * kt; const B = rig.pecah(aks.bobotTubuh(x, y, z), x, y, z, false); for (const b in B) o[ik[b]] = (o[ik[b]] || 0) + B[b] * (1 - kt) * (1 - tas); o[ik.pinggul] = (o[ik.pinggul] || 0) + tas;
        const e = Object.entries(o).map(([b, w]) => [+b, w]).sort((a, b) => b[1] - a[1]).slice(0, 4), t = e.reduce((s, q) => s + q[1], 0); e.forEach((q) => { q[1] /= t; }); sel.set(r, e); return e; };
      tali.name = 'tali_asal'; const s = kulit(tali, 'tali_tas', (i, p) => campur(Math.floor(i / 6), p)); s.material = tali.material;
    }
    tali.removeFromParent();
  }
}

const namaKlip = (r, id) => r.ekspresiKustom.find((p) => p.id === id)?.nama ?? id, nilai = (r, id) => { const k = r.ekspresiKustom.find((p) => p.id === id); return k ? ambilEkspresi(k.dasar, k.muka) : ambilEkspresi(id); };
// Morph muka: semua ekspresi, semua bentuk mulut (viseme_*), dan tiga aksen untuk bicara. Dasar = datar.
const AKSEN = { aksen_alis: { alisNaik: 1 }, mulut_senyum: { senyum: 1 }, mulut_cemberut: { senyum: -1 } }, mulutBersih = Object.fromEntries(BIDANG_MULUT.map((k) => [k, 0]));
const angkaMuka = (r, id) => { if (AKSEN[id]) { const e = ambilEkspresi('datar'); for (const k in AKSEN[id]) e[k] += AKSEN[id][k]; return e; } if (id.startsWith('viseme_')) { const { label, ...v } = VISEME[id.slice(7)]; return { ...ambilEkspresi('datar'), ...mulutBersih, ...v }; } return nilai(r, id); };
function siapkanWajah(wajah, r) {
  const nama = [...Object.keys(EKSPRESI).filter((e) => e !== 'datar'), ...r.ekspresiKustom.map((p) => p.id)], semua = [...nama, ...Object.keys(VISEME).map((v) => `viseme_${v}`), ...Object.keys(AKSEN)], tulang = {}, simpul = [...wajah.tulangMuka, ...wajah.ikutan];
  const potret = (id) => { wajah.terapkan(angkaMuka(r, id), 0, true); tulang[id] = simpul.map((o) => [o.position.clone(), o.quaternion.clone()]); return wajah.berubah.map((m) => [m.geometry.attributes.position.array.slice(), m.geometry.attributes.normal.array.slice()]); };
  const D = potret('datar'), E = semua.map(potret); potret('datar');
  wajah.berubah.forEach((m, i) => {
    const s = (j) => E.map((e, t) => { const a = new Float32Array(D[i][j].length); for (let k = 0; k < a.length; k++) a[k] = e[i][j][k] - D[i][j][k]; const b = new THREE.BufferAttribute(a, 3); b.name = semua[t]; return b; });
    m.geometry.morphAttributes.position = s(0); m.geometry.morphAttributes.normal = s(1); m.geometry.morphTargetsRelative = true; m.updateMorphTargets(); m.visible = true;
  });
  return { ekspresi: nama, semua, tulang, simpul };
}

/* Klip dialog: mulut mengikuti teks, alis dan mata mengikuti raut kalimat. Hanya menggerakkan muka, jadi bisa ditumpuk di atas klip pose. */
const TULANG_MULUT = /^(rahang|dagu|bibir_|sudut_mulut|pipi_bawah)/;
function klipBicara(wajah, d, r, M) {
  const J = susunBicara(d.teks, d), K = [], dasarId = d.ekspresi && (EKSPRESI[d.ekspresi] || r.ekspresiKustom.some((p) => p.id === d.ekspresi)) ? d.ekspresi : r.ekspresi, n = Math.ceil(J.durasi * 24);
  for (let i = 0; i <= n; i++) K.push((i / n) * J.durasi); for (const k of J.kunci) if (k.t > 0 && k.t < J.durasi) K.push(k.t);
  const T = K.sort((a, b) => a - b).filter((t, i) => !i || t - K[i - 1] > 0.004), grup = [wajah.berubah.filter((m) => MESH_MULUT.includes(m.name)), wajah.berubah.filter((m) => !MESH_MULUT.includes(m.name))], W = [[], []], B = M.simpul.map(() => [[], []]), mata = wajah.mata.flatMap((m) => [[m.atas, 'q'], [m.bawah, 'q'], [m.kelopak, 'q'], [m.pandang, 'q'], [m.g, 's']]), isi = mata.map(() => []), tr = [];
  const raut = (t) => { const o = {}; for (let i = 0; i < 5; i++) { const id = rautPada(J, t + (i - 2) * 0.06) || dasarId; o[id] = (o[id] ?? 0) + 0.2; } return o; }, v = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3(), diamT = 0.18;
  for (const t of T) {
    const m = mulutPada(J, t), x = raut(t), bobot = [{}, {}]; let senyum = 0; const e = {};
    for (const id in x) { const a = nilai(r, id); senyum += x[id] * a.senyum; for (const k in a) e[k] = (e[k] ?? 0) + x[id] * a[k]; if (id === 'datar') continue; bobot[0][id] = x[id] * m.diam; bobot[1][id] = x[id]; }
    for (const id in m.w) for (const b of bobot) b[`viseme_${id}`] = m.w[id] * (id === 'MBP' || id === 'FV' ? 1 : Math.min(1.15, d.kuat ?? 1));
    bobot[0][senyum > 0 ? 'mulut_senyum' : 'mulut_cemberut'] = Math.abs(senyum) * 0.5 * (1 - m.diam); bobot[1].aksen_alis = m.alis * 0.45;
    bobot.forEach((b, i) => W[i].push(...M.semua.map((s) => b[s] ?? 0)));
    M.simpul.forEach((o, i) => { // tulang muka memakai campuran linear yang sama dengan morph, jadi bibir dan kulit tetap menyatu
      const b = bobot[TULANG_MULUT.test(o.name) ? 0 : 1], [p0, q0] = M.tulang.datar[i]; v.copy(p0); q.copy(q0);
      for (const id in b) { const [p1, q1] = M.tulang[id][i]; v.addScaledVector(p.subVectors(p1, p0), b[id]); q.x += (q1.x - q0.x) * b[id]; q.y += (q1.y - q0.y) * b[id]; q.z += (q1.z - q0.z) * b[id]; q.w += (q1.w - q0.w) * b[id]; }
      q.normalize(); B[i][0].push(v.x, v.y, v.z); B[i][1].push(q.x, q.y, q.z, q.w);
    });
    e.alisNaik += m.alis * 0.45; const buka = e.kelopakAtas > 15 && e.kelopakBawah < 0; wajah.terapkan(e, buka ? kedipPada(t + diamT) : 0, 'simpul'); mata.forEach(([o, j], i) => (j === 'q' ? o.quaternion : o.scale).toArray(isi[i], isi[i].length));
  }
  grup.forEach((g, i) => { for (const m of g) tr.push(new THREE.NumberKeyframeTrack(`${m.name}.morphTargetInfluences`, T, W[i])); });
  M.simpul.forEach((o, i) => tr.push(new THREE.VectorKeyframeTrack(`${o.name}.position`, T, B[i][0]), new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, T, B[i][1])));
  mata.forEach(([o, j], i) => tr.push(j === 'q' ? new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, T, isi[i]) : new THREE.VectorKeyframeTrack(`${o.name}.scale`, T, isi[i])));
  return new THREE.AnimationClip(`bicara_${d.nama}`, J.durasi, tr);
}
// Satu klip pendek per bentuk mulut, untuk game yang menyusun dialognya sendiri dari jadwal JSON.
const klipMulut = (wajah, v, M) => { const id = `viseme_${v}`, T = [0, 0.1], W = M.semua.map((n) => (n === id ? 1 : 0)); return new THREE.AnimationClip(`mulut_${v}`, 0.1, [...wajah.berubah.filter((m) => MESH_MULUT.includes(m.name)).map((m) => new THREE.NumberKeyframeTrack(`${m.name}.morphTargetInfluences`, T, [...W, ...W])), ...M.simpul.flatMap((o, i) => (TULANG_MULUT.test(o.name) ? [new THREE.VectorKeyframeTrack(`${o.name}.position`, T, [...M.tulang[id][i][0].toArray(), ...M.tulang[id][i][0].toArray()]), new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, T, [...M.tulang[id][i][1].toArray(), ...M.tulang[id][i][1].toArray()])] : []))]); };

function klipEkspresi(wajah, id, nama, r) {
  const e = nilai(r, id), bisaKedip = e.kelopakAtas > 15 && e.kelopakBawah < 0, T = bisaKedip ? [0, 3.95, 4.05, 4.15, 4.3] : [0, 1], K = bisaKedip ? [0, 0, 1, 0, 0] : [0, 0], tr = [];
  for (const m of wajah.berubah) tr.push(new THREE.NumberKeyframeTrack(`${m.name}.morphTargetInfluences`, [0, T.at(-1)], [0, 1].flatMap(() => nama.map((n) => (n === id ? 1 : 0)))));
  const simpul = wajah.mata.flatMap((m) => [[m.atas, 'q'], [m.bawah, 'q'], [m.kelopak, 'q'], [m.pandang, 'q'], [m.g, 's']]), isi = simpul.map(() => []);
  for (const k of K) { wajah.terapkan(e, k, true); simpul.forEach(([o, j], i) => (j === 'q' ? o.quaternion : o.scale).toArray(isi[i], isi[i].length)); }
  simpul.forEach(([o, j], i) => tr.push(j === 'q' ? new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, T, isi[i]) : new THREE.VectorKeyframeTrack(`${o.name}.scale`, T, isi[i])));
  // rig muka: tulang pipi, rahang, alis, hidung, bibir ikut bergerak; kacamata dan tahi lalat menempel di kulit
  for (const o of [...wajah.tulangMuka, ...wajah.ikutan]) { tr.push(new THREE.VectorKeyframeTrack(`${o.name}.position`, [0, T.at(-1)], [...o.position.toArray(), ...o.position.toArray()]), new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, [0, T.at(-1)], [...o.quaternion.toArray(), ...o.quaternion.toArray()])); }
  return new THREE.AnimationClip(`ekspresi_${namaKlip(r, id)}`, T.at(-1), tr);
}

function klipPose(tokoh, pemutar, id, nama, kr) {
  const dasar = pemutar.uraikan(id).dasar, L = LAMA[dasar] ?? nafas, n = Math.max(2, Math.round(L * FPS)), B = tokoh.rig.daftar.filter((b) => !TULANG_MUKA[b.name]), X = ulang.has(dasar) ? 0 : 0.7, T = [];
  const Q = B.map(() => []), P = [], F = [], a = new THREE.Quaternion(), pinggul = tokoh.rig.tulang.pinggul;
  const ambil = (t) => { pemutar.waktu = t; pemutar.perbarui(0); return { q: B.map((b) => b.quaternion.clone()), p: pinggul.position.clone(), f: tokoh.lipatan[0]?.morphTargetInfluences[0] ?? 0 }; };
  pemutar.gantiPose(id); pemutar.tp = 1;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * L, s = ambil(t), k = X ? THREE.MathUtils.smoothstep(t, L - X, L) : 0;
    if (k > 0) { const w = ambil(t - L); s.q.forEach((q, j) => q.slerp(w.q[j], k)); s.p.lerp(w.p, k); s.f += (w.f - s.f) * k; }
    T.push(t); B.forEach((_, j) => { a.copy(s.q[j]); const v = Q[j], l = v.length; if (l && a.x * v[l - 4] + a.y * v[l - 3] + a.z * v[l - 2] + a.w * v[l - 1] < 0) a.set(-a.x, -a.y, -a.z, -a.w); a.toArray(v, l); }); s.p.toArray(P, P.length); F.push(s.f);
  }
  const tetap = (v, u) => { for (let i = u; i < v.length; i++) if (Math.abs(v[i] - v[i % u]) > 1e-5) return false; return true; }, tr = [];
  const lacak = (K, jalur, v, u) => (tetap(v, u) ? new K(jalur, [0, L], [...v.slice(0, u), ...v.slice(0, u)]) : new K(jalur, T, v));
  B.forEach((b, j) => tr.push(lacak(THREE.QuaternionKeyframeTrack, `${b.name}.quaternion`, Q[j], 4)));
  tr.push(lacak(THREE.VectorKeyframeTrack, 'pinggul.position', P, 3)); for (const m of tokoh.lipatan) tr.push(lacak(THREE.NumberKeyframeTrack, `${m.name}.morphTargetInfluences`, F, 1));
  const pegas = tokoh.pegas();
  if (kr || pegas.length) { // putar ulang klip ini sambil menjalankan simulasi kain dan pegas, lalu catat hasilnya
    const pasang = (i) => { B.forEach((b, j) => b.quaternion.fromArray(Q[j], i * 4)); pinggul.position.fromArray(P, i * 3); for (const m of tokoh.lipatan) m.morphTargetInfluences[0] = F[i]; tokoh.akar.updateMatrixWorld(true); }, h = kr && tokoh.hijab, dt = L / n, nK = kr ? kr.bantu.length * 3 : 0;
    const baca = () => { const o = new Float32Array(nK + pegas.length * 4); if (kr) o.set(kr.baca()); pegas.forEach((b, k) => b.quaternion.toArray(o, nK + k * 4)); return o; };
    const pra = Math.min(n * Math.ceil(24 / n), 48), N = 10, G = [], Z = []; pasang(((-pra % n) + n) % n); h?.tenang(tokoh.akar, 72); tokoh.majuPegas(0);
    const maju = (i) => { pasang(i); for (let s = dt; s > 1e-4; s -= 1 / 30) { h?.maju(tokoh.akar, Math.min(s, 1 / 30), true); tokoh.majuPegas(Math.min(s, 1 / 30)); } };
    for (let i = -pra + 1; i <= 0; i++) { maju(((i % n) + n) % n); if (i > -N) Z.push(baca()); } // Z: bingkai menjelang awal klip, dipakai menyambung ujungnya
    for (let i = 0; i <= n; i++) { if (i) maju(i); const o = baca(), s = i - (n - N + 1); if (n > N && s >= 0) { const k = THREE.MathUtils.smoothstep(s, 0, N - 1); for (let c = 0; c < o.length; c++) o[c] += (Z[s][c] - o[c]) * k; } G.push(o); }
    if (n <= N) G[n] = G[0];
    kr?.bantu.forEach((b, h2) => { const v = []; for (const o of G) v.push(o[h2 * 3], o[h2 * 3 + 1], o[h2 * 3 + 2]); tr.push(lacak(THREE.VectorKeyframeTrack, `${b.name}.position`, v, 3)); });
    pegas.forEach((b, k) => { const v = [], q = new THREE.Quaternion(), l = new THREE.Quaternion(); G.forEach((o, i) => { q.fromArray(o, nK + k * 4).normalize(); if (i && q.dot(l) < 0) q.set(-q.x, -q.y, -q.z, -q.w); l.copy(q); q.toArray(v, i * 4); }); tr.push(lacak(THREE.QuaternionKeyframeTrack, `${b.name}.quaternion`, v, 4)); });
  }
  return new THREE.AnimationClip(nama, L, tr);
}

// Semua mesh memakai rangka yang sama: cukup satu skin di berkas.
function satukanSkin(buf, peta = {}) {
  const v = new DataView(buf), n = v.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), sisa = new Uint8Array(buf, 20 + n);
  if (j.skins?.length > 1 && j.skins.every((s) => s.joints.join() === j.skins[0].joints.join())) { j.skins = [{ ...j.skins[0], name: 'rangka' }]; for (const o of j.nodes) if (o.skin !== undefined) o.skin = 0; }
  for (const o of j.nodes) if (peta[o.name]) o.name = peta[o.name]; // nama tulang standar
  let t = new TextEncoder().encode(JSON.stringify(j)); const p = (4 - (t.length % 4)) % 4, L = t.length + p, out = new Uint8Array(20 + L + sisa.length), d = new DataView(out.buffer);
  d.setUint32(0, 0x46546c67, true); d.setUint32(4, 2, true); d.setUint32(8, out.length, true); d.setUint32(12, L, true); d.setUint32(16, 0x4e4f534a, true); out.fill(32, 20 + t.length, 20 + L); out.set(t, 20); out.set(sisa, 20 + L); return out;
}

// opsi: { mode: 'detail'|'game', bind: 'A'|'T', nama: 'indonesia'|'godot'|'mixamo'|'vrm' }. Laporan pemeriksaan ada di buatGLB.laporan.
export const OPSI_BAKU = { mode: 'detail', bind: 'A', nama: 'indonesia' };
export async function buatGLB(resep, lapor = () => {}, opsi = {}) {
  opsi = { ...OPSI_BAKU, ...opsi };
  const r = structuredClone(resep), tokoh = buatTokoh(r), { akar, rig, wajah } = tokoh, pemutar = new Pemutar(tokoh);
  try {
    // pose bind (A-pose): bentuk kain & aksesori diambil di sini
    const keBind = () => { for (const b of rig.daftar) { if (TULANG_MUKA[b.name]) continue; const M = rig.bind[b.name].clone(); if (b.parent?.isBone) M.premultiply(rig.bind[b.parent.name].clone().invert()); M.decompose(b.position, b.quaternion, b.scale); } for (const m of tokoh.lipatan) m.morphTargetInfluences[0] = 0; akar.updateMatrixWorld(true); };
    keBind(); tokoh.kain.tenang(120);
    pemutar.hidup = false; let kr = null; const hijab = tokoh.jala.hijab, jatuh = akar.getObjectByName('hijab_kain')?.geometry;
    if (hijab) kr = buatKainRig({ tokoh, akar, rig, hijab: tokoh.hijab });
    if (hijab) { // kain bawah dilonggarkan sedikit: tulang bantu tidak menangkap lipatan terkecil
      const { RU, RV } = tokoh.aksesori.kisi, p = jatuh.attributes.position.array, n = jatuh.attributes.normal.array, y0 = tokoh.ukuran.kepalaY - 0.02;
      for (let k = 0; k < p.length / 3; k++) { const g = 0.004 * THREE.MathUtils.smoothstep(y0 - p[k * 3 + 1], 0, 0.08) * (k >= RU * (RV + 1) ? -1 : 1); for (let c = 0; c < 3; c++) p[k * 3 + c] += n[k * 3 + c] * g; }
      akar.getObjectByName('bros')?.translateZ(0.004); tokoh.aksesori.maju(0);
    }
    if (hijab) for (const n of ['position', 'normal', 'color']) hijab.geometry.attributes[n].array.set(jatuh.attributes[n].array); // kain yang sudah jatuh alami
    siapkanAksesori(tokoh); if (hijab) { hijab.geometry = ringkasGeo(hijab.geometry, 0.0004); hijab.visible = true; akar.getObjectByName('hijab_kain').removeFromParent(); }
    const pakai = new Map(); akar.traverse((o) => { if (!o.isMesh) return; if (rig.tulang[o.name]) o.name = `permukaan_${o.name}`; const k = pakai.get(o.name) ?? 0; pakai.set(o.name, k + 1); if (k) o.name += `_${k + 1}`; if (o.geometry.attributes.uv && !o.material.map) { o.geometry = o.geometry.clone(); o.geometry.deleteAttribute('uv'); } });
    const M = siapkanWajah(wajah, r), target = M.ekspresi, klip = [];
    tokoh.kain.maju = tokoh.kain.tenang = tokoh.kain.segar = () => {}; const asli = wajah.terapkan; wajah.terapkan = () => {};
    // pose yang sedang dipakai ditaruh paling depan, karena itulah yang diputar penampil GLB
    const daftar = [...Object.keys(POSE).map((id) => [id, id]), ...r.poseKustom.map((p) => [p.id, p.nama])].sort((a, b) => (b[0] === r.pose) - (a[0] === r.pose));
    for (const [i, [id, n]] of daftar.entries()) { lapor(i / daftar.length); await new Promise((s) => setTimeout(s)); klip.push(klipPose(tokoh, pemutar, id, n, kr)); } kr?.kembali(); if (kr) buatGLB.galatKain = kr.galat();
    wajah.terapkan = asli; for (const id of ['datar', ...target]) klip.push(klipEkspresi(wajah, id, M.semua, r));
    for (const v in VISEME) klip.push(klipMulut(wajah, v, M)); for (const d of r.dialog ?? []) klip.push(klipBicara(wajah, d, r, M));
    keBind(); wajah.terapkan(ambilEkspresi('datar'), 0, true); wajah.terapkan(nilai(r, r.ekspresi), 0, 'simpul');
    for (const id in TANGAN) { // bentuk tangan sebagai klip terpisah, hanya menggerakkan jari
      for (const s of ['kiri', 'kanan']) putarJari(rig.tulang, s, id); klip.push(new THREE.AnimationClip(`tangan_${id}`, 0.5, rig.daftar.filter((b) => /^jari_(?!kaki)/.test(b.name)).map((b) => new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, [0, 0.5], [...b.quaternion.toArray(), ...b.quaternion.toArray()]))));
    }
    keBind(); for (const b of tokoh.pegas()) if (!b.userData.tegak) b.rotation.set(0, 0, 0);
    if (opsi.bind === 'T') bindT(akar, rig.kerangka, klip.find((k) => k.name === 'tpose'));
    if (opsi.mode === 'game') { akar.updateMatrixWorld(true); hematkan({ akar, rangka: rig.kerangka, wajah, klip, pegas: tokoh.pegas() }); }
    rapikanSkala(akar, rig.kerangka, klip);
    for (const m of wajah.berubah) m.visible = true;
    akar.traverse((o) => { // UV datar untuk mesh polos (Godot membuat tangen), warna titik dibatasi 0-1
      if (!o.isMesh) return; const G = o.geometry, p = G.attributes.position, c = G.attributes.color; if (c) c.array.forEach((v, i, a) => { if (v > 1) a[i] = 1; });
      if (!G.attributes.uv) { const u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = p.getX(i) + p.getZ(i) * 0.5; u[i * 2 + 1] = p.getY(i); } G.setAttribute('uv', new THREE.BufferAttribute(u, 2)); }
    });
    akar.traverse((o) => { if (!o.isSkinnedMesh) return; const I = o.geometry.attributes.skinIndex.array, W = o.geometry.attributes.skinWeight.array; for (let i = 0; i < I.length; i++) if (!W[i]) I[i] = 0; });
    for (const m of wajah.berubah) M.semua.forEach((n, i) => { m.morphTargetInfluences[i] = n === r.ekspresi ? 1 : 0; });
    { // nama grup dan mesh harus unik supaya trek animasi tidak salah sasaran
      const ada = new Set(); akar.traverse((o) => { if (!o.name) o.name = o.isMesh ? 'mesh' : 'simpul'; if (!ada.has(o.name)) { ada.add(o.name); return; } let k = 2; while (ada.has(`${o.name}_${k}`)) k++; o.name += `_${k}`; ada.add(o.name); });
    }
    buatGLB.laporan = periksaAkhir(akar, rig.kerangka, klip, opsi);
    akar.userData = { nama: r.nama, peran: r.peran, versi: r.versi, skema: r.skema }; akar.updateMatrixWorld(true);
    const buf = await new GLTFExporter().parseAsync(akar, { binary: true, animations: klip, onlyVisible: true, maxTextureSize: opsi.mode === 'game' ? 1024 : 2048 });
    const hasil = satukanSkin(buf, petaNama(opsi.nama)); Object.assign(buatGLB.laporan, { nama: opsi.nama, byte: hasil.byteLength }); return hasil;
  } finally { tokoh.buang(); }
}
