// Rambut & penutup kepala natural berbasis SDF (bukan bola bertumpuk!) + dinamika pegas untuk rambut terjuntai.
// Semua dibangun di ruang lokal sendi `kepala` dan mengikuti ukuran kepala H secara proporsional.
import * as THREE from 'three';
import { bentukMesh, ringkas, elips, kapsul, gabung, iris, gabungSemua, mulus, jepit } from './sdf.js';
import { bentukRambut } from './bentukrambut.js';

export const GAYA_RAMBUT = {
  'hijab-segiempat': { label: 'Hijab segiempat', kain: true },
  'hijab-pashmina': { label: 'Hijab pashmina', kain: true },
  pendek: { label: 'Pendek rapi', kain: false },
  'belah-samping': { label: 'Belah samping', kain: false },
  keriting: { label: 'Keriting alami', kain: false },
  kuncir: { label: 'Kuncir belakang', kain: false },
  'kuncir-dua': { label: 'Kuncir dua', kain: false },
  sebahu: { label: 'Sebahu', kain: false },
  panjang: { label: 'Panjang terurai', kain: false },
  sanggul: { label: 'Sanggul Jawa', kain: false },
  botak: { label: 'Botak / tipis samping', kain: false },
  peci: { label: 'Peci / Songkok', kain: false },
  blangkon: { label: 'Blangkon Jawa', kain: false },
  caping: { label: 'Caping petani', kain: false },
  helm: { label: 'Helm ojol / kurir', kain: false },
  topi: { label: 'Topi', kain: false },
  'topi-koki': { label: 'Topi koki', kain: false },
};

export const pakaiKainHijab = (gaya) => !!GAYA_RAMBUT[gaya]?.kain;

function teksturRambut() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const x = c.getContext('2d'), d = x.createImageData(256, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    // Alur helai rambut vertikal halus untuk normalMap
    const u = i / 256, v = j / 256;
    const h = Math.sin(u * Math.PI * 52 + Math.sin(v * Math.PI * 4) * 1.4) * 0.55 + Math.sin(u * Math.PI * 116) * 0.25;
    const h2 = Math.sin((u + 1 / 256) * Math.PI * 52 + Math.sin(v * Math.PI * 4) * 1.4) * 0.55 + Math.sin((u + 1 / 256) * Math.PI * 116) * 0.25;
    const dx = (h2 - h) * 3.2, l = Math.hypot(dx, 1);
    const k = (j * 256 + i) * 4;
    d.data[k] = 128 - (dx / l) * 110; d.data[k + 1] = 128; d.data[k + 2] = 128 + (1 / l) * 127; d.data[k + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); t.anisotropy = 4;
  return t;
}

function teksturBatikParang(dasar, motif) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = dasar; x.fillRect(0, 0, 512, 512);
  x.save(); x.translate(256, 256); x.rotate(-Math.PI / 4);
  for (let r = -460; r <= 460; r += 52) {
    x.strokeStyle = '#2d160b'; x.lineWidth = 4;
    x.beginPath(); x.moveTo(-480, r); x.lineTo(480, r); x.stroke();
    for (let u = -460; u <= 460; u += 58) {
      x.strokeStyle = motif; x.lineWidth = 10; x.lineCap = 'round';
      x.beginPath(); x.moveTo(u, r + 14); x.bezierCurveTo(u + 16, r + 8, u + 28, r + 38, u + 44, r + 32); x.stroke();
      x.fillStyle = '#2d160b'; x.beginPath(); x.arc(u + 22, r + 23, 5, 0, 7); x.fill();
    }
  }
  x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.anisotropy = 4;
  return t;
}

function teksturAnyaman(dasar, gelap) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = dasar; x.fillRect(0, 0, 256, 256);
  const s = 16;
  for (let y = 0; y < 256; y += s) for (let u = 0; u < 256; u += s) {
    const p = ((u / s) + (y / s)) % 2 === 0;
    x.fillStyle = p ? gelap : '#f5dfa8'; x.globalAlpha = p ? 0.3 : 0.18;
    x.fillRect(u + 1, y + 1, s - 2, s - 2);
  }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 3); t.anisotropy = 4;
  return t;
}

function jadiMeshLokal(f, kotak, res, mat, nama, kepalaAO, uvMode = 'bola') {
  const m = ringkas(bentukMesh(f, kotak, res), 0.0005);
  const n = m.P.length / 3, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.N, 3));
  g.setIndex(m.I);
  const U = new Float32Array(n * 2), C = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const px = m.P[i * 3], py = m.P[i * 3 + 1], pz = m.P[i * 3 + 2];
    const nx = m.N[i * 3], ny = m.N[i * 3 + 1], nz = m.N[i * 3 + 2];
    U[i * 2] = Math.abs(Math.atan2(px, pz)) / (Math.PI * 2) + 0.5; // cermin kiri-kanan: tidak ada sambungan motif di belakang
    U[i * 2 + 1] = uvMode === 'kerucut' ? Math.hypot(px, pz) * 2.5 : (py - 0.05) * 2.2;
    let ao = 1;
    if (kepalaAO) {
      let s = 0;
      for (const [h, w] of [[0.014, 1.0], [0.036, 0.7]]) {
        const d = Math.min(f(px + nx * h, py + ny * h, pz + nz * h), kepalaAO(px + nx * h, py + ny * h, pz + nz * h));
        s += (Math.max(0, h - d) / h) * w;
      }
      ao = 1 - 0.55 * jepit(s / 1.7);
    }
    C[i * 3] = ao; C[i * 3 + 1] = Math.pow(ao, 1.08); C[i * 3 + 2] = Math.pow(ao, 1.15);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = nama; mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// Bangun rambut / penutup kepala non-hijab (dipasang di sendi `kepala`, sudah diskala H).
export function buatRambut(resep, kepalaTelinga) {
  const kepalaL = kepalaTelinga.polos ?? kepalaTelinga; // rambut dan topi memeluk tengkorak, bukan telinga
  const rm = resep.rambut, gaya = rm.gaya || 'pendek';
  const grup = new THREE.Group(); grup.name = 'rambut_grup';
  const normalRambut = teksturRambut();

  const buatMatRambut = (warna, nama = 'bahan_rambut') => {
    const c = new THREE.Color(warna);
    const m = new THREE.MeshPhysicalMaterial({
      color: c, roughness: 0.48, metalness: 0.04,
      sheen: 0.72, sheenRoughness: 0.36, sheenColor: c.clone().lerp(new THREE.Color('#fff2de'), 0.42),
      normalMap: normalRambut, normalScale: new THREE.Vector2(0.1, 0.1),
      vertexColors: true,
    });
    m.name = nama; return m;
  };
  const mRambut = buatMatRambut(rm.warna || '#241a15');
  const mAksen = new THREE.MeshStandardMaterial({ color: rm.bros || '#d8a23a', roughness: 0.3, metalness: 0.72 });
  mAksen.name = 'aksen_rambut';
  const warnaMap = { 'rambut.warna': [mRambut], 'rambut.bros': [mAksen] };
  const dinamika = []; // item dengan pegas (mis. kuncir belakang)

  // Batok dasar rambut yang memeluk tengkorak SDF dengan rapi & memotong area wajah
  const cangkangRambut = (tebal = 0.022, belakangTurun = 0.08, alurAmp = 0.0055) => (x, y, z) => {
    const th = Math.atan2(x, z);
    const k = kepalaL(x, y, z);
    // Garis rambut natural: tinggi di dahi (melengkung lembut), turun di pelipis (cambang) & tengkuk belakang
    const sisi = Math.abs(x);
    const garisDahi = 0.305 - 0.045 * mulus(0.06, 0.17, sisi) + 0.012 * Math.sin(x * 16);
    const batasDepan = z > 0.03 ? (garisDahi - y) : -1;
    const batasTelinga = (sisi > 0.14 && Math.abs(z + 0.005) < 0.052) ? (0.215 - y) : -1;
    const batasBawah = belakangTurun - y;
    const alur = alurAmp * (Math.sin(th * 16 + y * 9) * 0.65 + Math.sin(th * 28 - y * 14) * 0.35) * mulus(0.38, 0.22, y);
    let d = Math.max(k - tebal - alur, -(k + 0.016));
    d = iris(d, Math.max(batasDepan, batasTelinga, batasBawah), 0.016);
    return d;
  };

  // Untaian poni / helai sculpted (kapsul meruncing melengkung di ruang kepala)
  const helai = (pts, r0, r1) => {
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1);
      segs.push(kapsul(pts[i], pts[i + 1], r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1));
    }
    return segs.length === 1 ? segs[0] : gabungSemua(0.012, ...segs);
  };

  // potongan bentuk: { nama, f, kotak, res, bahan } -> mesh
  const pasang = (bagian, bahan) => { for (const b of bagian) grup.add(jadiMeshLokal(b.f, b.kotak, b.res, bahan[b.bahan] ?? mRambut, b.nama, kepalaL, b.nama === 'caping' ? 'kerucut' : 'bola')); };
  const rambutDalam = () => buatMatRambut(resep.wajah.alis?.warna ?? '#231b16', 'rambut_bawah_tutup'); // rambut di bawah penutup mengikuti warna alis

  if (gaya === 'pendek' || gaya === 'belah-samping' || gaya === 'keriting') {
    pasang(bentukRambut(kepalaL, gaya, 'tanpa'), {});
  } else if (gaya === 'kuncir') {
    pasang(bentukRambut(kepalaL, 'kuncir', 'tanpa').filter((b) => b.nama === 'rambut'), {});

    // Ikat rambut di belakang kepala
    const ikat = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.013, 12, 24), mAksen);
    ikat.name = 'ikat_kuncir'; ikat.position.set(0, 0.255, -0.235); ikat.rotation.x = 0.3;
    grup.add(ikat);

    // Ekor kuncir terjuntai berpegas (bereaksi alami terhadap gerak kepala & lari/jalan!)
    const pivotKuncir = new THREE.Group();
    pivotKuncir.name = 'kuncir_ayun';
    pivotKuncir.position.set(0, 0.252, -0.245);
    const bagianEkor = bentukRambut(kepalaL, 'kuncir', 'tanpa').find((b) => b.nama === 'ekor_kuncir'), [ex, ey, ez] = [0, 0.33, -0.235], [k0, k1, k2, k3, k4, k5] = bagianEkor.kotak;
    pivotKuncir.position.set(ex, ey, ez); ikat.position.set(0, 0.322, -0.253); ikat.rotation.x = 0.72; ikat.scale.setScalar(0.86);
    pivotKuncir.add(jadiMeshLokal((x, y, z) => bagianEkor.f(x + ex, y + ey, z + ez), [k0 - ex, k1 - ey, k2 - ez, k3 - ex, k4 - ey, k5 - ez], 0.0085, mRambut, 'rambut_ekor_kuncir', null));
    grup.add(pivotKuncir);
    dinamika.push({ obj: pivotKuncir, ax: 0, az: 0, vx: 0, vz: 0, lama: null, kaku: 38, redam: 6.5, batasX: [-0.45, 0.75], batasZ: [-0.55, 0.55] });
  } else if (gaya === 'kuncir-dua') {
    const b = bentukRambut(kepalaL, 'kuncir-dua', 'tanpa'); pasang(b.filter((q) => q.nama !== 'ekor_kuncir'), { ikat: mAksen });
    const ekor = b.find((q) => q.nama === 'ekor_kuncir'), [, k1, k2, k3, k4, k5] = ekor.kotak;
    for (const [sisi, q] of [['kiri', 1], ['kanan', -1]]) { // tiap ekor berayun sendiri dari ikatannya
      const pv = new THREE.Group(), P0 = [0.262 * q, 0.27, -0.071]; pv.name = `kuncir_ayun_${sisi}`; pv.position.set(...P0);
      pv.add(jadiMeshLokal((x, y, z) => Math.max(ekor.f(x + P0[0], y + P0[1], z + P0[2]), -(x + P0[0]) * q), [(q > 0 ? 0.02 : -k3) - P0[0], k1 - P0[1], k2 - P0[2], (q > 0 ? k3 : -0.02) - P0[0], k4 - P0[1], k5 - P0[2]], 0.0085, mRambut, `rambut_ekor_${sisi}`, null));
      grup.add(pv); dinamika.push({ obj: pv, ax: 0, az: 0, vx: 0, vz: 0, lama: null, kaku: 42, redam: 6.5, batasX: [-0.5, 0.6], batasZ: q > 0 ? [-0.12, 0.5] : [-0.5, 0.12] });
    }
  } else if (gaya === 'sebahu') {
    pasang(bentukRambut(kepalaL, 'sebahu', 'tanpa'), {});
  } else if (gaya === 'panjang') {
    pasang(bentukRambut(kepalaL, 'sebahu', 'tanpa'), {});
    const pv = new THREE.Group(), P0 = [0, 0.12, -0.14]; pv.name = 'rambut_ayun'; pv.position.set(...P0);
    const f = (x, y, z) => { const t = mulus(0.16, -0.24, y), lebar = 0.185 - 0.075 * t * t, d = (Math.hypot(x / lebar, (z + 0.17 + 0.05 * t) / (0.062 - 0.028 * t)) - 1) * 0.05; return iris(d - 0.0045 * Math.sin(x * 105 + Math.sin(y * 18) * 0.8), Math.max(y - 0.19, -0.24 - y - 0.012 * Math.sin(x * 60)), 0.02); };
    pv.add(jadiMeshLokal((x, y, z) => f(x + P0[0], y + P0[1], z + P0[2]), [-0.24, -0.42, -0.2, 0.24, 0.12, 0.1], 0.0095, mRambut, 'rambut_terurai', null));
    grup.add(pv); dinamika.push({ obj: pv, ax: 0, az: 0, vx: 0, vz: 0, lama: null, kaku: 34, redam: 7, batasX: [0, 0.5], batasZ: [-0.18, 0.18] });
  } else if (gaya === 'topi' || gaya === 'topi-koki') {
    const mTopi = new THREE.MeshPhysicalMaterial({ color: rm.warna || '#b23a2c', roughness: 0.84, sheen: 0.4, vertexColors: true, side: THREE.DoubleSide }); mTopi.name = 'bahan_topi'; warnaMap['rambut.warna'] = [mTopi];
    const mParuh = new THREE.MeshStandardMaterial({ color: rm.bros || '#7c2a20', roughness: 0.8, vertexColors: true }); mParuh.name = 'paruh_topi'; warnaMap['rambut.bros'] = [mParuh];
    pasang(bentukRambut(kepalaL, 'pendek', gaya), { rambut: rambutDalam(), tutup: mTopi, list: mParuh });
  } else if (gaya === 'sanggul') {
    pasang(bentukRambut(kepalaL, 'sanggul', 'tanpa'), {});
    // Tusuk konde emas
    const tusuk = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.003, 0.26, 10), mAksen);
    tusuk.name = 'tusuk_konde'; tusuk.position.set(0, 0.21, -0.255); tusuk.rotation.z = 1.28;
    const permata = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 12), mAksen);
    permata.position.set(0.125, 0.248, -0.255);
    grup.add(tusuk, permata);
  } else if (gaya === 'botak') {
    // Rumbai rambut halus di samping & belakang untuk tokoh senior / kakek
    const f = (x, y, z) => {
      const k = kepalaL(x, y, z);
      let d = Math.max(k - 0.024, -(k + 0.015));
      const atas = y - (0.245 - 0.04 * mulus(0.02, 0.14, z));
      const bawah = 0.085 - y;
      const depan = z - 0.045;
      return iris(d, Math.max(atas, bawah, depan), 0.015);
    };
    grup.add(jadiMeshLokal(f, [-0.27, 0.06, -0.26, 0.27, 0.30, 0.12], 0.010, mRambut, 'rambut_samping', kepalaL));
  } else if (gaya === 'peci') {
    const mPeci = new THREE.MeshPhysicalMaterial({ color: rm.warna || '#1c1d22', roughness: 0.92, sheen: 0.4, sheenRoughness: 0.7, vertexColors: true });
    mPeci.name = 'bahan_peci'; warnaMap['rambut.warna'] = [mPeci];
    pasang(bentukRambut(kepalaL, 'pendek', 'peci'), { rambut: rambutDalam(), tutup: mPeci, list: mAksen });
  } else if (gaya === 'blangkon') {
    const tex = teksturBatikParang(rm.warna || '#5e341c', rm.bros || '#e2bd78');
    const mBlangkon = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.76, sheen: 0.3, vertexColors: true });
    mBlangkon.name = 'bahan_blangkon'; warnaMap['rambut.warna'] = [mBlangkon];
    const fBlangkon = (x, y, z) => {
      const k = kepalaL(x, y, z);
      const tutup = iris(Math.max(k - 0.026, -(k + 0.014)), 0.315 + 0.06 * z - y, 0.014);
      const ikatDepan = Math.hypot((Math.hypot(x / 0.226, (z + 0.004) / 0.222) - 1) * 0.22, (y - 0.318 - z * 0.06) * 0.8) - 0.021;
      const mondolan = elips(0, 0.268, -0.262, 0.066, 0.056, 0.054)(x, y, z);
      return gabung(gabung(tutup, ikatDepan, 0.018), mondolan, 0.018);
    };
    pasang(bentukRambut(kepalaL, 'pendek', 'topi').filter((b) => b.nama === 'rambut'), { rambut: rambutDalam() });
    grup.add(jadiMeshLokal(fBlangkon, [-0.27, 0.14, -0.36, 0.27, 0.49, 0.27], 0.0098, mBlangkon, 'blangkon', kepalaL));
  } else if (gaya === 'caping') {
    // Caping anyaman bambu kerucut melengkung halus
    const tex = teksturAnyaman(rm.warna || '#cfa968', rm.bros || '#7d5628');
    const mCaping = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide });
    mCaping.name = 'bahan_caping'; warnaMap['rambut.warna'] = [mCaping];
    const mTepi = new THREE.MeshStandardMaterial({ color: rm.bros || '#7d5628', roughness: 0.82 }); mTepi.name = 'tepi_caping'; warnaMap['rambut.bros'] = [mTepi];
    mCaping.vertexColors = mTepi.vertexColors = true;
    pasang(bentukRambut(kepalaL, 'pendek', 'caping'), { rambut: rambutDalam(), tutup: mCaping, list: mTepi });
  } else if (gaya === 'helm') {
    // Helm half-face ojol/kurir mengilap orisinal (tanpa logo merek nyata) dengan visor terangkat
    const mHelm = new THREE.MeshPhysicalMaterial({
      color: rm.warna || '#1d7d4b', roughness: 0.2, metalness: 0.12, clearcoat: 0.9, clearcoatRoughness: 0.14, vertexColors: true,
    });
    mHelm.name = 'bahan_helm'; warnaMap['rambut.warna'] = [mHelm];
    const mTrim = new THREE.MeshStandardMaterial({ color: rm.bros || '#1f242b', roughness: 0.45, metalness: 0.2 });
    mTrim.name = 'trim_helm'; warnaMap['rambut.bros'] = [mTrim];

    const mKaca = new THREE.MeshPhysicalMaterial({ color: '#1b222c', transparent: true, opacity: 0.6, roughness: 0.08, clearcoat: 1 }); mKaca.name = 'kaca_helm'; mTrim.vertexColors = true; mHelm.side = THREE.DoubleSide;
    pasang(bentukRambut(kepalaL, 'pendek', 'helm'), { rambut: rambutDalam(), tutup: mHelm, list: mTrim, kaca: mKaca });
  }

  // Update dinamika pegas (untuk kuncir belakang yang berayun alami mengikuti gerak tubuh!)
  const tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
  const maju = (dt) => {
    if (!dinamika.length) return;
    for (const d of dinamika) {
      d.obj.parent?.updateWorldMatrix(true, false);
      d.obj.getWorldPosition(tmpP);
      if (dt > 0 && d.lama) {
        const vx = (tmpP.x - d.lama.x) / dt, vz = (tmpP.z - d.lama.z) / dt, vy = (tmpP.y - d.lama.y) / dt;
        // Konversi percepatan/kecepatan ke ruang lokal kepala
        d.obj.parent.getWorldQuaternion(tmpQ).invert();
        const vel = new THREE.Vector3(vx, vy, vz).applyQuaternion(tmpQ);
        const targetX = jepit(vel.z * 0.38 - Math.max(0, -vel.y) * 0.22, ...d.batasX);
        const targetZ = jepit(-vel.x * 0.45, ...d.batasZ);
        d.vx += ((targetX - d.ax) * d.kaku - d.vx * d.redam) * dt;
        d.vz += ((targetZ - d.az) * d.kaku - d.vz * d.redam) * dt;
        d.ax = jepit(d.ax + d.vx * dt, ...d.batasX);
        d.az = jepit(d.az + d.vz * dt, ...d.batasZ);
      } else {
        d.ax = d.az = d.vx = d.vz = 0;
      }
      d.lama = (d.lama ?? new THREE.Vector3()).copy(tmpP);
      d.obj.rotation.set(d.ax, 0, d.az);
    }
  };

  return { grup, warna: warnaMap, maju, pegas: dinamika.map((d) => d.obj) };
}
