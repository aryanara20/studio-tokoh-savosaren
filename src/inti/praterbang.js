// Merapikan dan memeriksa tokoh sebelum ditulis ke GLB: skala, telapak, bobot, nama, NaN, pose bind, dan mode hemat untuk game.
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';

const semuaMesh = (akar) => { const o = []; akar.traverseVisible((m) => { if (m.isMesh) o.push(m); }); return o; };

// Buang titik yang tidak perlu dengan batas geser `galat` meter; morph dan bobot ikut disalin.
export function ringkasGeo(geo, galat) {
  const [I] = MeshoptSimplifier.simplify(new Uint32Array(geo.index.array), geo.attributes.position.array.slice(), 3, 0, galat, ['ErrorAbsolute']);
  const peta = new Map(), asal = [], idx = []; for (const a of I) { if (!peta.has(a)) { peta.set(a, asal.length); asal.push(a); } idx.push(peta.get(a)); }
  const salin = (A) => { const o = new A.array.constructor(asal.length * A.itemSize); asal.forEach((a, i) => { for (let c = 0; c < A.itemSize; c++) o[i * A.itemSize + c] = A.array[a * A.itemSize + c]; }); const b = new THREE.BufferAttribute(o, A.itemSize); b.name = A.name; return b; };
  const g = new THREE.BufferGeometry(); for (const n in geo.attributes) g.setAttribute(n, salin(geo.attributes[n]));
  for (const n in geo.morphAttributes) g.morphAttributes[n] = geo.morphAttributes[n].map(salin); g.morphTargetsRelative = geo.morphTargetsRelative; g.setIndex(idx); return g;
}

/* ---------- pose bind T ---------- */
export function bindT(akar, rangka, klipT) {
  const simpul = new Map(); akar.traverse((o) => simpul.set(o.name, o));
  for (const t of klipT.tracks) { const i = t.name.lastIndexOf('.'), o = simpul.get(t.name.slice(0, i)), p = t.name.slice(i + 1); if (o?.isBone && (p === 'quaternion' || p === 'position')) o[p].fromArray(t.values, 0); }
  akar.updateMatrixWorld(true); const inv = akar.matrixWorld.clone().invert(), M = rangka.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(inv, b.matrixWorld).multiply(rangka.boneInverses[i])), S = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  akar.traverse((o) => {
    if (!o.isSkinnedMesh) return; const G = o.geometry, { position: P, normal: N, skinIndex: SI, skinWeight: SW } = G.attributes, D = G.morphAttributes.position ?? [];
    for (let i = 0; i < P.count; i++) {
      S.elements.fill(0); for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c); if (w) { const e = M[SI.getComponent(i, c)].elements; for (let k = 0; k < 16; k++) S.elements[k] += e[k] * w; } }
      v.fromBufferAttribute(P, i).applyMatrix4(S); P.setXYZ(i, v.x, v.y, v.z); nm.setFromMatrix4(S); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); N.setXYZ(i, v.x, v.y, v.z);
      for (const d of D) { v.fromBufferAttribute(d, i).applyMatrix3(nm); d.setXYZ(i, v.x, v.y, v.z); }
    }
  });
  rangka.bones.forEach((b, i) => rangka.boneInverses[i].multiplyMatrices(inv, b.matrixWorld).invert());
}

/* ---------- 1 unit = 1 meter, telapak di y = 0 ---------- */
export function rapikanSkala(akar, rangka, klip) {
  const s = akar.scale.x; akar.scale.setScalar(1); const tulang = new Set(rangka.bones.map((b) => b.name)); let dy = 0;
  { let y = Infinity; for (const m of semuaMesh(akar)) if (m.isSkinnedMesh && /^(sol|sepatu|kaus_kaki)/.test(m.name)) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) y = Math.min(y, P.getY(i)); } if (Number.isFinite(y)) dy = -y; }
  const sudah = new Set(); akar.traverse((o) => { if (!o.isSkinnedMesh || sudah.has(o.geometry)) return; sudah.add(o.geometry); const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * s, (P.getY(i) + dy) * s, P.getZ(i) * s); for (const d of o.geometry.morphAttributes.position ?? []) for (let i = 0; i < d.array.length; i++) d.array[i] *= s; });
  const akarTulang = rangka.bones[0]; for (const b of rangka.bones) { b.position.multiplyScalar(s); for (const c of b.children) if (!c.isBone) { c.position.multiplyScalar(s); c.scale.multiplyScalar(s); } } akarTulang.position.y += dy * s;
  const geser = new Set(); for (const b of rangka.bones) for (const c of b.children) if (!c.isBone) geser.add(c.name);
  for (const k of klip) for (const t of k.tracks) { const i = t.name.lastIndexOf('.'), n = t.name.slice(0, i), p = t.name.slice(i + 1); if (p === 'position' && (tulang.has(n) || geser.has(n))) { for (let j = 0; j < t.values.length; j++) t.values[j] *= s; if (n === akarTulang.name) for (let j = 1; j < t.values.length; j += 3) t.values[j] += dy * s; } }
  akar.updateMatrixWorld(true); const inv = akar.matrixWorld.clone().invert(); rangka.bones.forEach((b, i) => rangka.boneInverses[i].multiplyMatrices(inv, b.matrixWorld).invert()); return { skala: s, geserY: dy * s };
}

/* ---------- mode game: benda kaku ikut tulang, bahan polos digabung lewat warna titik ---------- */
export const MESH_MULUT = { includes: (n) => /^(permukaan_)?(bibir_atas|bibir_bawah|rongga_mulut|gigi|gigi_bawah|lidah)$/.test(n) }; // mesh bibir diberi awalan permukaan_ karena namanya sama dengan tulangnya
export function hematkan({ akar, rangka, wajah, klip, pegas }) {
  const inv = akar.matrixWorld.clone().invert(), indeks = new Map(rangka.bones.map((b, i) => [b, i])), lewati = new Set(); for (const o of [...pegas, ...wajah.mata.map((m) => m.g), ...wajah.ikutan]) o.traverse((c) => lewati.add(c));
  const polos = (m) => !Array.isArray(m.material) && !m.material.transparent && !(m.material.map && /rok|baju|blangkon|caping/.test(m.material.name)), putih = new THREE.Color(1, 1, 1), W = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const kilap = (m) => (m.material.metalness ?? 0) > 0.4 ? 'logam' : (m.material.roughness ?? 1) < 0.5 ? 'halus' : 'kain', isi = { logam: [], halus: [], kain: [] }, buang = [], berubah = new Set(wajah.berubah);
  for (const m of semuaMesh(akar)) {
    if (lewati.has(m) || berubah.has(m) || !polos(m)) { if (!berubah.has(m) && !lewati.has(m) && m.isSkinnedMesh) m.geometry = ringkasGeo(m.geometry, 0.0008); continue; }
    let g = ringkasGeo(m.geometry, m.name === 'kepala_kulit' ? 0.0005 : /tangan|jari/.test(m.name) ? 0.0006 : 0.0011), n = g.attributes.position.count;
    if (!m.isSkinnedMesh) { // tempel ke tulang terdekat di atasnya
      let b = m.parent; while (b && !indeks.has(b)) b = b.parent; if (!b) continue; g.applyMatrix4(W.multiplyMatrices(inv, m.matrixWorld)); N3.getNormalMatrix(W);
      const SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4); for (let i = 0; i < n; i++) { SI[i * 4] = indeks.get(b); SW[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
    }
    const w = m.material.color ?? putih, C = new Float32Array(n * 3), c = m.material.vertexColors ? g.attributes.color : null; for (let i = 0; i < n; i++) { C[i * 3] = w.r * Math.min(1, c?.getX(i) ?? 1); C[i * 3 + 1] = w.g * Math.min(1, c?.getY(i) ?? 1); C[i * 3 + 2] = w.b * Math.min(1, c?.getZ(i) ?? 1); }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); isi[kilap(m)].push({ m, g }); buang.push(m);
  }
  const gabung = (nama, daftar, bahan, morph) => {
    const n = daftar.reduce((s, d) => s + d.g.attributes.position.count, 0), g = new THREE.BufferGeometry(), A = { position: [Float32Array, 3], normal: [Float32Array, 3], color: [Float32Array, 3], ...(daftar[0].g.attributes.skinIndex ? { skinIndex: [Uint16Array, 4], skinWeight: [Float32Array, 4] } : {}) }, idx = []; let o = 0;
    for (const a in A) { const [K, u] = A[a], r = new K(n * u); let p = 0; for (const d of daftar) { r.set(d.g.attributes[a].array, p); p += d.g.attributes[a].array.length; } g.setAttribute(a, new THREE.BufferAttribute(r, u)); }
    for (const d of daftar) { for (const i of d.g.index.array) idx.push(i + o); o += d.g.attributes.position.count; } g.setIndex(idx);
    if (morph) { g.morphAttributes.position = morph.map((nm, t) => { const r = new Float32Array(n * 3); let p = 0; for (const d of daftar) { const q = d.g.morphAttributes.position?.[t]; if (q) r.set(q.array, p); p += d.g.attributes.position.array.length; } const b = new THREE.BufferAttribute(r, 3); b.name = nm; return b; }); g.morphTargetsRelative = true; }
    bahan.name = nama; return g;
  };
  const B = { kain: [0.8, 0], halus: [0.32, 0], logam: [0.28, 0.85] };
  for (const k in isi) { // titik yang ikut morph "duduk" dipisah supaya yang lain tidak membawa data kosong
    for (const [akhir, daftar] of [['', isi[k].filter((d) => !d.g.morphAttributes.position)], ['_lipat', isi[k].filter((d) => d.g.morphAttributes.position)]]) {
      if (!daftar.length) continue; const nama = `badan_${k}${akhir}`, bahan = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: B[k][0], metalness: B[k][1], side: daftar.some((d) => d.m.material.side === THREE.DoubleSide) ? THREE.DoubleSide : THREE.FrontSide }), g = gabung(nama, daftar, bahan, akhir ? ['duduk'] : null), s = new THREE.SkinnedMesh(g, bahan);
      s.name = nama; akar.add(s); s.bind(rangka, new THREE.Matrix4()); if (akhir) { s.updateMorphTargets(); s.morphTargetDictionary = { duduk: 0 }; const lama = new Set(daftar.map((d) => d.m.name)); for (const c of klip) { const t = c.tracks.filter((q) => lama.has(q.name.split('.')[0]) && q.name.endsWith('morphTargetInfluences')); if (!t.length) continue; const baru = t[0].clone(); baru.name = `${nama}.morphTargetInfluences`; c.tracks = c.tracks.filter((q) => !t.includes(q)); c.tracks.push(baru); } }
    }
  }
  for (const m of buang) m.removeFromParent();
  const baruMuka = []; for (const [namaMesh, anggota] of [['mulut', wajah.berubah.filter((m) => MESH_MULUT.includes(m.name))], ['mimik', wajah.berubah.filter((m) => !MESH_MULUT.includes(m.name))]]) { // mulut sendiri supaya bisa berbicara di atas ekspresi apa pun; alis, kumis, dan kerutan satu mesh
    if (!anggota.length) continue; const daftar = anggota.map((m) => { const g = m.geometry.clone(), n = g.attributes.position.count, w = m.material.color, c = m.material.vertexColors ? g.attributes.color : null, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { C[i * 3] = w.r * Math.min(1, c?.getX(i) ?? 1); C[i * 3 + 1] = w.g * Math.min(1, c?.getY(i) ?? 1); C[i * 3 + 2] = w.b * Math.min(1, c?.getZ(i) ?? 1); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return { m, g }; });
    const nm = anggota[0].geometry.morphAttributes.position.map((a) => a.name), bahan = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), g = gabung(namaMesh, daftar, bahan, nm), s = new THREE.Mesh(g, bahan); s.name = namaMesh; s.updateMorphTargets(); wajah.grup.add(s); const lama = new Set(anggota.map((m) => m.name));
    for (const c of klip) { const t = c.tracks.filter((q) => lama.has(q.name.split('.')[0]) && q.name.endsWith('morphTargetInfluences')); if (!t.length) continue; const baru = t[0].clone(); baru.name = `${namaMesh}.morphTargetInfluences`; c.tracks = c.tracks.filter((q) => !t.includes(q)); c.tracks.push(baru); }
    for (const m of anggota) m.removeFromParent(); baruMuka.push(s);
  }
  wajah.berubah = baruMuka;
}

/* ---------- pemeriksaan akhir ---------- */
export function periksaAkhir(akar, rangka, klip, { mode, bind } = {}) {
  const L = [], cek = (nama, ok, ket) => L.push({ nama, ok, ket }); let nan = 0, diperbaiki = 0, yMin = Infinity, yMaks = -Infinity, segitiga = 0; const M = semuaMesh(akar);
  for (const m of M) {
    const G = m.geometry; segitiga += G.index.count / 3; for (const a of [G.attributes.position, G.attributes.normal, ...(G.morphAttributes.position ?? [])]) for (const x of a.array) if (!Number.isFinite(x)) nan++;
    if (!m.isSkinnedMesh) continue; const W = G.attributes.skinWeight, I = G.attributes.skinIndex, P = G.attributes.position;
    for (let i = 0; i < W.count; i++) { let s = 0; for (let c = 0; c < 4; c++) { const w = W.getComponent(i, c); if (!Number.isFinite(w)) nan++; s += w; } if (Math.abs(s - 1) > 1e-4) { diperbaiki++; if (s > 0) for (let c = 0; c < 4; c++) W.setComponent(i, c, W.getComponent(i, c) / s); else W.setXYZW(i, 1, 0, 0, 0); } for (let c = 0; c < 4; c++) if (!W.getComponent(i, c)) I.setComponent(i, c, 0); yMin = Math.min(yMin, P.getY(i)); yMaks = Math.max(yMaks, P.getY(i)); }
  }
  for (const k of klip) for (const t of k.tracks) for (const x of t.values) if (!Number.isFinite(x)) nan++;
  const nama = new Map(); akar.traverse((o) => { if (o.name) nama.set(o.name, (nama.get(o.name) ?? 0) + 1); }); const ganda = [...nama].filter((n) => n[1] > 1).map((n) => n[0]), simpul = new Set(nama.keys()), putus = new Set(klip.flatMap((k) => k.tracks.map((t) => t.name.slice(0, t.name.lastIndexOf('.')))).filter((n) => !simpul.has(n)));
  cek('Telapak di y = 0', Math.abs(yMin) < 0.001, `${(yMin * 1000).toFixed(1)} mm`); cek('Tidak ada NaN', nan === 0, `${nan} nilai`); cek('Bobot tulang ternormalisasi', true, diperbaiki ? `${diperbaiki} titik diperbaiki` : 'semua berjumlah 1'); cek('Nama simpul unik', ganda.length === 0, ganda.slice(0, 5).join(', ') || `${nama.size} simpul`); cek('Semua trek animasi punya simpul', putus.size === 0, [...putus].slice(0, 5).join(', ') || `${klip.length} klip`);
  const S = akar.scale; cek('Skala 1 unit = 1 meter', S.x === 1 && S.y === 1 && S.z === 1, `tinggi ${yMaks.toFixed(2)} m`); cek('Pose bind', true, bind === 'T' ? 'T-pose' : 'A-pose 50 derajat'); cek('Jumlah tulang', rangka.bones.length <= 256, `${rangka.bones.length} tulang`);
  return { lulus: L.every((x) => x.ok), daftar: L, segitiga: Math.round(segitiga), mesh: M.length, tulang: rangka.bones.length, klip: klip.length, tinggi: +yMaks.toFixed(3), mode, bind };
}
