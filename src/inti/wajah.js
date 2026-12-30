// Wajah 3D: mata bola dengan kelopak sungguhan, alis, mulut dinamis, tahi lalat, kerutan, kumis/jenggot, kacamata.
// Semua menempel lewat fungsi permukaan kepala (kepala.z), bukan angka kira-kira.
import * as THREE from 'three';
import { campur, jepit, mulus, gradien } from './sdf.js';
import { buatMuka } from './muka.js';

/* ---------- tabung lentur yang titik-titiknya bisa diubah kapan saja ---------- */
class Pita {
  constructor(n, bahan, nama, sisi = 8) {
    this.n = n; this.s = sisi;
    const g = new THREE.BufferGeometry(), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * sisi * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * sisi * 3), 3));
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sisi; j++) { const a = i * sisi + j, b = i * sisi + ((j + 1) % sisi); idx.push(a, b, a + sisi, b, b + sisi, a + sisi); }
    g.setIndex(idx); this.mesh = new THREE.Mesh(g, bahan); this.mesh.name = nama; this.mesh.frustumCulled = false; this.mesh.castShadow = false;
  }
  isi(titik, luar, tebal) {
    const P = this.mesh.geometry.attributes.position, N = this.mesh.geometry.attributes.normal;
    const t = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i < this.n; i++) {
      const p = titik[i], a = titik[Math.max(0, i - 1)], c = titik[Math.min(this.n - 1, i + 1)];
      t.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize(); n.set(...luar[i]);
      b.crossVectors(n, t).normalize(); n.crossVectors(t, b).normalize();
      for (let j = 0; j < this.s; j++) {
        const w = (j / this.s) * Math.PI * 2, cs = Math.cos(w), sn = Math.sin(w), k = i * this.s + j, [tb, tn] = tebal[i];
        P.setXYZ(k, p[0] + b.x * cs * tb + n.x * sn * tn, p[1] + b.y * cs * tb + n.y * sn * tn, p[2] + b.z * cs * tb + n.z * sn * tn);
        const nx = (b.x * cs) / tb + (n.x * sn) / tn, ny = (b.y * cs) / tb + (n.y * sn) / tn, nz = (b.z * cs) / tb + (n.z * sn) / tn, l = Math.hypot(nx, ny, nz) || 1;
        N.setXYZ(k, nx / l, ny / l, nz / l);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
}
/* ---------- lembar yang menempel di permukaan ---------- */
class Lembar {
  constructor(nu, nv, bahan, nama) {
    this.nu = nu; this.nv = nv; const g = new THREE.BufferGeometry(), idx = [], n = nu * nv;
    for (const a of ['position', 'normal', 'color']) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i; idx.push(a, a + 1, a + nu, a + 1, a + nu + 1, a + nu); }
    g.setIndex(idx); this.mesh = new THREE.Mesh(g, bahan); this.mesh.name = nama; this.mesh.frustumCulled = false;
  }
  isi(f) {
    const { position: P, normal: N, color: C } = this.mesh.geometry.attributes;
    for (let j = 0; j < this.nv; j++) for (let i = 0; i < this.nu; i++) {
      const o = f(i / (this.nu - 1), j / (this.nv - 1)), k = j * this.nu + i;
      P.setXYZ(k, o[0], o[1], o[2]); N.setXYZ(k, o[3], o[4], o[5]); C.setXYZ(k, o[6], o[6], o[6]);
    }
    P.needsUpdate = N.needsUpdate = C.needsUpdate = true;
  }
}

function tudungBola(sudut, r, cincin = 20, sisi = 40) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= cincin; i++) for (let j = 0; j <= sisi; j++) {
    const a = (i / cincin) * sudut, b = (j / sisi) * Math.PI * 2, s = Math.sin(a), x = s * Math.cos(b), y = s * Math.sin(b), z = Math.cos(a);
    P.push(x * r, y * r, z * r); N.push(x, y, z); U.push(0.5 + (Math.cos(b) * i) / cincin / 2, 0.5 + (Math.sin(b) * i) / cincin / 2);
    if (i < cincin && j < sisi) { const k = i * (sisi + 1) + j; I.push(k, k + sisi + 1, k + 1, k + 1, k + sisi + 1, k + sisi + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.userData.lebarkan = (p) => { const A = g.attributes.position; for (let i = 0; i <= cincin; i++) for (let j = 0; j <= sisi; j++) { const a = (i / cincin) * sudut * p, b = (j / sisi) * Math.PI * 2, k = i * (sisi + 1) + j; A.setXYZ(k, Math.sin(a) * Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r, Math.cos(a) * r); } A.needsUpdate = true; };
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
function teksturIris(warna) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const dasar = new THREE.Color(warna), h = (k, l) => '#' + dasar.clone().offsetHSL(0, k, l).getHexString();
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, h(-0.05, -0.13)); g.addColorStop(0.5, h(0, 0)); g.addColorStop(1, h(0.12, 0.2));
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.globalAlpha = 0.16; x.strokeStyle = h(0.1, 0.32); x.lineWidth = 2;
  for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2 + Math.sin(i * 7) * 0.04; x.beginPath(); x.moveTo(128 + Math.cos(a) * 62, 128 + Math.sin(a) * 62); x.lineTo(128 + Math.cos(a) * (96 + 14 * Math.sin(i * 5)), 128 + Math.sin(a) * (96 + 14 * Math.sin(i * 5))); x.stroke(); }
  x.globalAlpha = 1;
  const r = x.createRadialGradient(128, 128, 92, 128, 128, 128); r.addColorStop(0, 'rgba(20,9,5,0)'); r.addColorStop(0.75, 'rgba(20,9,5,.85)'); r.addColorStop(1, 'rgba(20,9,5,1)');
  x.fillStyle = r; x.fillRect(0, 0, 256, 256);
  const p = x.createRadialGradient(128, 124, 50, 128, 124, 66); p.addColorStop(0, '#0d0605'); p.addColorStop(1, 'rgba(13,6,5,0)'); x.fillStyle = p; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function buatWajah(resep, kepala, bahan, tulang, H) {
  const muka = buatMuka(tulang, H), ikutan = []; // benda kecil yang menempel di kulit (tahi lalat, kacamata)
  const w = resep.wajah, grup = new THREE.Group(); grup.name = 'wajah';
  const std = (color, roughness = 0.6, x = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...x });
  const titik = (x, y, o = 0) => { const z = kepala.z(x, y), n = gradien(kepala, x, y, z, 0.006), l = Math.hypot(...n); return [x + (n[0] / l) * o, y + (n[1] / l) * o, z + (n[2] / l) * o, n[0] / l, n[1] / l, n[2] / l]; };
  const kulitDi = (x, y, o) => muka.ikut(titik(x, y, o)); // titik kulit sesudah otot bergerak

  /* ----- mata ----- */
  const [sx, sy, naikKelopak, miringMata] = { almond: [1.1, 0.9, -5, 6], sipit: [1.12, 0.74, -9, 4], sayu: [1.05, 0.92, -11, -8], besar: [1.08, 1.12, 5, 0] }[w.mata.bentuk] ?? [1, 1, 0, 0];
  const um = w.mata.ukuran ?? 1, mx = w.mata.jarak ?? 0.083, my = 0.205, RX = 0.042 * um * sx, RY = 0.053 * um * sy, RZ = 0.034 * um;
  const bola = new THREE.SphereGeometry(1, 40, 28), gIris = tudungBola(0.82, 1.012), gKilau = tudungBola(1, 1), kubah = new THREE.SphereGeometry(1.085, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const mPutih = std('#fbf6ee', 0.22), mIris = new THREE.MeshStandardMaterial({ map: teksturIris(w.mata.warna), roughness: 0.12 }), mKilau = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const mKelopak = bahan.kulit.clone(); mKelopak.vertexColors = false; mKelopak.side = THREE.DoubleSide; mKelopak.name = 'kulit_kelopak';
  mKelopak.color.multiply(new THREE.Color(0.95, 0.86, 0.83));
  const mKelopakB = mKelopak.clone(); mKelopakB.color.copy(bahan.kulit.color).multiply(new THREE.Color(1, 0.94, 0.92));
  const mBulu = std('#2a1510', 0.6), lentik = w.buluMata === false ? 0 : 1;
  const mata = [1, -1].map((s) => {
    const sisi = s > 0 ? 'kiri' : 'kanan', g = new THREE.Group(); g.name = `mata_${sisi}`;
    const p = titik(s * mx, my); g.position.set(p[0], p[1], p[2] - RZ * 0.5); g.rotation.set(-0.06, s * 0.3, 0); g.scale.set(RX, RY, RZ);
    const putih = new THREE.Mesh(bola, mPutih); putih.name = `bola_mata_${sisi}`;
    const pandang = new THREE.Group(); pandang.name = `pandangan_${sisi}`;
    const ir = new THREE.Mesh(gIris, mIris); ir.name = `iris_${sisi}`; pandang.add(ir);
    const kil = (x, y, r) => { const m = new THREE.Mesh(gKilau, mKilau); m.name = `kilau_${sisi}`; const d = new THREE.Vector3(x, y, Math.sqrt(1 - x * x - y * y)); m.position.copy(d).multiplyScalar(0.985); m.scale.set(r, r * 0.86, 0.06); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); m.scale.z = 0.03; return m; };
    pandang.add(kil(-0.24, 0.36, 0.2), kil(0.26, -0.3, 0.095));
    const kel = (atas) => {
      const a = new THREE.Group(); a.name = `kelopak_${atas ? 'atas' : 'bawah'}_${sisi}`;
      const k = new THREE.Mesh(kubah, mKelopak); if (!atas) { k.rotation.z = Math.PI; k.scale.setScalar(0.948); k.material = mKelopakB; } a.add(k);
      const bulu = new Pita(23, mBulu, `bulu_${sisi}`), T = [], L = [], B = [];
      for (let i = 0; i < 23; i++) { const h = (i / 22) * 2 - 1, th = h * 1.42, luar = jepit(h * s), r = atas ? 1.1 : 1.03; const x = Math.sin(th) * r * (1 + (atas ? 0.13 * lentik * luar ** 6 : 0)), z = Math.cos(th) * r; T.push([x, atas ? 0.16 * lentik * luar ** 5 : 0, z]); L.push([Math.sin(th), 0, Math.cos(th)]); const q = Math.sqrt(Math.max(0.02, 1 - h ** 6)); B.push(atas ? [(lentik ? 0.075 : 0.046) * q * (0.75 + 0.45 * luar * lentik), (lentik ? 0.07 : 0.045) * q] : [0.018 * q, 0.02 * q]); }
      bulu.isi(T, L, B); a.add(bulu.mesh); return a;
    };
    const atas = kel(true), bawah = kel(false), kelopak = new THREE.Group(); kelopak.name = `kelopak_${sisi}`; kelopak.add(atas, bawah);
    g.add(putih, pandang, kelopak); grup.add(g); return { s, g, atas, bawah, kelopak, pandang };
  });

  /* ----- alis ----- */
  const mAlis = std(w.alis.warna, 0.85), NA = 15;
  const alis = [1, -1].map((s) => { const p = new Pita(NA, mAlis, `alis_${s > 0 ? 'kiri' : 'kanan'}`); grup.add(p.mesh); return { s, p }; });

  /* ----- mulut ----- */
  const NB = 41, mBibir = std(w.mulut.warnaBibir, 0.45), mRongga = std('#5a1a1c', 0.7, { vertexColors: true }), mGigi = std('#fffaf0', 0.3, { vertexColors: true }), mLidah = std('#d9666a', 0.45, { vertexColors: true });
  const bibirA = new Pita(NB, mBibir, 'bibir_atas'), bibirB = new Pita(NB, mBibir, 'bibir_bawah');
  const rongga = new Lembar(33, 9, mRongga, 'rongga_mulut'), gigi = new Lembar(33, 5, mGigi, 'gigi'), lidah = new Lembar(25, 7, mLidah, 'lidah');
  const gigiB = new Lembar(25, 4, mGigi, 'gigi_bawah');
  grup.add(rongga.mesh, gigi.mesh, gigiB.mesh, lidah.mesh, bibirA.mesh, bibirB.mesh);


  /* ----- tanda lahir ----- */
  for (const [i, t] of (w.tahiLalat || []).entries()) {
    const p = titik(t.x, t.y), m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), std('#4a2618', 0.6)); m.name = `tahi_lalat_${i + 1}`;
    m.position.set(p[0], p[1], p[2]); m.scale.set(t.r, t.r, t.r * 0.45); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(p[3], p[4], p[5])); grup.add(m);
    ikutan.push([m, () => { const q = muka.ikut(p.slice()); m.position.set(q[0], q[1], q[2]); }]);
  }

  /* ----- kerutan halus (untuk tokoh senior) ----- */
  const garisKulit = []; // [mesh, isi(e)]: digambar ulang tiap ekspresi supaya ikut otot muka
  let mKerut = null;
  if (w.kerutan > 0.1) {
    mKerut = bahan.kulit.clone(); mKerut.vertexColors = false; mKerut.color.multiplyScalar(0.76); mKerut.name = 'kerutan';
    const kuat = jepit(w.kerutan, 0, 1);
    const pasangGaris = (nama, pts, r) => {
      const p = new Pita(pts.length, mKerut, nama, 6);
      grup.add(p.mesh); garisKulit.push([p.mesh, () => {
        const T = [], L = [], B = [];
        for (let i = 0; i < pts.length; i++) {
          const q = kulitDi(pts[i][0], pts[i][1], 0.0004), s = Math.sin((i / (pts.length - 1)) * Math.PI);
          T.push(q.slice(0, 3)); L.push(q.slice(3)); B.push([r * (0.3 + 0.7 * s) * kuat, r * 0.45 * kuat]);
        }
        p.isi(T, L, B);
      }]);
    };
    // Dua garis dahi halus + garis senyum pipi
    for (const [idx, yD] of [[1, 0.308], [2, 0.326]]) {
      pasangGaris(`kerut_dahi_${idx}`, Array.from({ length: 9 }, (_, i) => [campur(-0.075, 0.075, i / 8), yD + 0.004 * Math.cos((i / 8 - 0.5) * 3)]), 0.0022);
    }
    for (const s of [1, -1]) {
      pasangGaris(`kerut_pipi_${s > 0 ? 'kiri' : 'kanan'}`, Array.from({ length: 7 }, (_, i) => [s * campur(0.056, 0.088, i / 6), campur(0.142, 0.086, i / 6)]), 0.0025);
    }
  }

  /* ----- kumis & jenggot (menempel tepat ke permukaan SDF wajah) ----- */
  let mKumis = null, jenggot = null;
  const km = w.kumis;
  if (km && km.gaya && km.gaya !== 'tanpa') {
    mKumis = std(km.warna || w.alis.warna, 0.85); mKumis.name = 'bahan_kumis';
    const pasangKumis = (tebal, lebar, turun) => {
      const N = 27, p = new Pita(N, mKumis, 'kumis', 10); grup.add(p.mesh);
      garisKulit.push([p.mesh, (e) => {
        const T = [], L = [], B = [];
        for (let i = 0; i < N; i++) {
          const t = (i / (N - 1)) * 2 - 1, q = kulitDi(t * lebar, 0.1265 - turun * Math.abs(t) ** 1.6 + 0.003 * (1 - t * t) + e.senyum * 0.004 * Math.abs(t), 0.003);
          const taper = Math.sqrt(Math.max(0.03, 1 - t * t)) * campur(0.72, 1, mulus(0, 0.16, Math.abs(t))); // cekungan tipis di bawah hidung
          T.push(q.slice(0, 3)); L.push(q.slice(3)); B.push([tebal * taper, tebal * 0.72 * taper]);
        }
        p.isi(T, L, B);
      }]);
    };
    if (km.gaya === 'tipis') pasangKumis(0.0068, 0.052, 0.011);
    else if (km.gaya === 'tebal') pasangKumis(0.0125, 0.064, 0.018);
    else if (km.gaya === 'jenggot-rapi' || km.gaya === 'jenggot-kakek') {
      pasangKumis(km.gaya === 'jenggot-kakek' ? 0.0135 : 0.0095, 0.062, 0.016);
      jenggot = km.gaya === 'jenggot-kakek' ? 'dagu' : 'penuh'; // bentuknya dibuat di tokoh.js, menempel di kulit rahang
    }
  }

  /* ----- kacamata: 4 bentuk (bulat, kotak, oval, hitam/sunglasses) ----- */
  let mBingkai = null;
  if (w.kacamata && w.kacamata.aktif !== false) {
    const k = w.kacamata, kg = new THREE.Group(); kg.name = 'kacamata';
    const bentuk = k.bentuk || 'bulat';
    mBingkai = std(k.warna, 0.28, { metalness: k.logam ? 0.85 : 0 }); mBingkai.name = 'bingkai_kacamata';
    const gelap = bentuk === 'hitam';
    const mL = new THREE.MeshPhysicalMaterial({
      color: gelap ? '#161b22' : '#ffffff',
      transparent: true, opacity: gelap ? 0.72 : 0.1,
      roughness: 0.04, clearcoat: 1, depthWrite: false,
    }); mL.name = 'lensa';
    const R = 0.0655 * (k.ukuran ?? 1), yk = my - 0.004, zk = kepala.z(mx, yk) + 0.03, yaw = 0.17, tb = k.tebal ?? 0.0052;
    const jejak = (a, nama) => { const c = new THREE.CatmullRomCurve3(a.map((p) => new THREE.Vector3(...p))), m = new THREE.Mesh(new THREE.TubeGeometry(c, 24, tb * 0.86, 10), mB); m.name = nama; kg.add(m); };
    const mB = mBingkai;
    const buatFrameKotak = (rw, rh, corner) => {
      const pts = [];
      const steps = 6;
      const sudut = [[rw - corner, rh - corner, 0], [-(rw - corner), rh - corner, Math.PI / 2], [-(rw - corner), -(rh - corner), Math.PI], [rw - corner, -(rh - corner), Math.PI * 1.5]];
      for (const [cx, cy, a0] of sudut) for (let i = 0; i <= steps; i++) {
        const a = a0 + (i / steps) * (Math.PI / 2);
        pts.push(new THREE.Vector3(cx + Math.cos(a) * corner, cy + Math.sin(a) * corner, 0));
      }
      const kurva = new THREE.CatmullRomCurve3(pts, true);
      const geoBingkai = new THREE.TubeGeometry(kurva, 56, tb, 12, true);
      const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y)));
      const geoLensa = new THREE.ShapeGeometry(sh);
      return [geoBingkai, geoLensa];
    };
    const [gKotak, gLensaKotak] = (bentuk === 'kotak' || bentuk === 'hitam') ? buatFrameKotak(R * 1.04, R * 0.76, R * 0.24) : [null, null];

    for (const s of [1, -1]) {
      const sisi = s > 0 ? 'kiri' : 'kanan';
      let r, l;
      if (bentuk === 'kotak' || bentuk === 'hitam') {
        r = new THREE.Mesh(gKotak, mB);
        l = new THREE.Mesh(gLensaKotak, mL);
      } else {
        r = new THREE.Mesh(new THREE.TorusGeometry(R, tb, 14, 64), mB);
        l = new THREE.Mesh(new THREE.CircleGeometry(R, 48), mL);
        if (bentuk === 'oval') { r.scale.set(1.06, 0.82, 1); l.scale.set(1.06, 0.82, 1); }
      }
      r.name = `bingkai_${sisi}`; r.position.set(s * (mx + 0.002), yk, zk); r.rotation.y = s * yaw; kg.add(r);
      l.name = `lensa_${sisi}`; l.position.copy(r.position); l.rotation.copy(r.rotation); kg.add(l);
      const ex = mx + 0.002 + R * Math.cos(yaw), ez = zk - R * Math.sin(yaw);
      jejak([[s * ex, yk + 0.012, ez], [s * (ex + 0.02), yk + 0.014, ez - 0.03], [s * (ex + 0.045), yk + 0.014, ez - 0.13]], `gagang_${sisi}`);
    }
    const ix = mx + 0.002 - R * Math.cos(yaw), iz = zk + R * Math.sin(yaw);
    jejak([[-ix, yk + 0.006, iz], [-ix * 0.4, yk + 0.017, iz + 0.005], [ix * 0.4, yk + 0.017, iz + 0.005], [ix, yk + 0.006, iz]], 'jembatan_kacamata');
    grup.add(kg); ikutan.push([kg, (e, pipi) => { kg.position.y = 0.0022 * pipi + 0.0015 * e.hidung; kg.rotation.x = -0.012 * pipi; }]);
  }

  /* ----- garis halus yang muncul bersama otot: lipatan pipi saat senyum, kerut antaralis saat marah ----- */
  const mLipat = std('#' + bahan.kulit.color.clone().multiply(new THREE.Color(0.72, 0.52, 0.44)).getHexString(), 0.7); mLipat.name = 'lipatan_kulit';
  const lipatPipi = [1, -1].map((s) => { const p = new Pita(13, mLipat, `lipat_pipi_${s > 0 ? 'kiri' : 'kanan'}`, 6); grup.add(p.mesh); return { s, p }; }), kerut = [1, -1].map((s) => { const p = new Pita(9, mLipat, `kerut_alis_${s > 0 ? 'kiri' : 'kanan'}`, 6); grup.add(p.mesh); return { s, p }; });

  const my0 = 0.091, rad = THREE.MathUtils.degToRad;
  let lama = '', pupil = 1;
  function terapkan(e, kedip = 0, paksa = false) {
    const pipi = muka.gerakkan(e); for (const [, f] of ikutan) f(e, pipi);
    for (const m of mata) {
      const at = campur(e.kelopakAtas + naikKelopak, -14, kedip), bw = campur(e.kelopakBawah + pipi * 5, -16, kedip);
      m.atas.rotation.x = -rad(Math.max(at, bw - 2)); m.bawah.rotation.x = -rad(bw);
      m.kelopak.rotation.z = m.s * rad(e.kelopakMiring + miringMata);
      m.pandang.rotation.set(-rad(e.pandangY), rad(e.pandangX) - m.s * 0.12, 0); m.g.scale.set(RX * (1 + e.belalak * 0.05), RY * (1 + e.belalak * 0.14), RZ);
    }
    if (Math.abs(pupil - e.pupil) > 1e-3) { pupil = e.pupil; gIris.userData.lebarkan(pupil); }
    const kunci = [e.pipi, e.hidung, e.asim, e.alisNaik, e.alisMiring, e.alisLengkung, e.alisBeda, e.lebar, e.senyum, e.buka, e.bulat, e.miring, e.gigi, e.gigiBawah, e.lidah, e.gigit, e.rapat, e.bibirAtas].map((v) => v.toFixed(4)).join(); // hitung ulang hanya bila berubah
    if (paksa === 'simpul') { lama = ''; return; } if (kunci === lama && !paksa) return; lama = kunci;
    for (const a of alis) {
      const T = [], L = [], B = [], tb = w.alis.tebal ?? 1;
      for (let i = 0; i < NA; i++) {
        const t = i / (NA - 1), x = a.s * campur(0.042, 0.128, t);
        const y = 0.285 + e.alisNaik * 0.012 + (a.s > 0 ? e.alisBeda : 0) * 0.014 + (t - 0.45) * -e.alisMiring * 0.022 + (1 - (2 * t - 0.9) ** 2) * 0.013 * e.alisLengkung;
        const p = kulitDi(x, y, 0.002); T.push(p.slice(0, 3)); L.push(p.slice(3)); const q = Math.sqrt(Math.max(0.03, 1 - (2 * t - 1) ** 4)) * campur(1.1, 0.62, t); B.push([0.0088 * q * tb, 0.0055 * q]);
      }
      a.p.isi(T, L, B);
    }
    const W = 0.052 * e.lebar, bt = (t) => campur(1 - t * t, Math.sqrt(Math.max(0, 1 - t * t)), jepit(0.35 + e.bulat));
    const garis = (t) => my0 + e.senyum * (1 + e.asim * Math.sign(t) * Math.abs(t)) * 0.021 * (Math.abs(t) ** 1.8 - 0.42) + e.miring * 0.012 * t;
    const atas = (t) => garis(t) + (e.buka * 0.02 * campur(0.35, 1, e.bulat) + e.bibirAtas * 0.0055) * bt(t) + e.rapat * 0.0019 * bt(t), bawah = (t) => campur(garis(t) - e.buka * 0.044 * bt(t) * campur(1, 0.72, e.bulat) - e.rapat * 0.0026 * bt(t), atas(t) - 0.0088 * bt(t), e.gigit), maju = e.bulat * 0.004, tipis = 1 - e.rapat * 0.12;
    for (const [pita, f, tbl] of [[bibirA, atas, 0.0034 * (w.mulut.tebal ?? 1)], [bibirB, bawah, 0.0044 * (w.mulut.tebal ?? 1)]]) {
      const T = [], L = [], B = [];
      for (let i = 0; i < NB; i++) { const t = Math.sin(((i / (NB - 1)) * 2 - 1) * Math.PI / 2), p = kulitDi(W * t, f(t), 0.0014 + e.bulat * 0.005 * campur(1, 0.7, t * t) - (f === bawah ? e.gigit * 0.001 : 0)); T.push(p.slice(0, 3)); L.push(p.slice(3)); const q = campur(0.55, 1, Math.sqrt(1 - t * t)); B.push([tbl * q * (1 + e.bulat * 0.35) * tipis, 0.0042 * q * (1 + e.bulat * 0.3)]); }
      pita.isi(T, L, B);
    }
    for (const [, f] of garisKulit) f(e);
    for (const { s, p } of lipatPipi) { const kuat = mulus(0.25, 1, pipi * (1 + s * e.asim)), T = [], L = [], B = []; for (let i = 0; i < 13; i++) { const t = i / 12, q = kulitDi(s * (0.037 + 0.036 * t + 0.010 * Math.sin(t * Math.PI)), 0.148 - 0.052 * t, campur(-0.004, 0.0002, jepit(kuat * 5))); T.push(q.slice(0, 3)); L.push(q.slice(3)); const r = 0.0001 + 0.0011 * kuat * Math.sin(Math.PI * campur(0.12, 0.95, t)); B.push([r, r * 0.55]); } p.isi(T, L, B); }
    for (const { s, p } of kerut) { const kuat = mulus(0.35, 1.1, -e.alisMiring), T = [], L = [], B = []; for (let i = 0; i < 9; i++) { const t = i / 8, q = kulitDi(s * (0.0125 + 0.004 * (t - 0.5) ** 2 * 4), 0.262 + 0.03 * t, campur(-0.004, 0.0002, jepit(kuat * 5))); T.push(q.slice(0, 3)); L.push(q.slice(3)); const r = 0.0001 + 0.0011 * kuat * Math.sin(Math.PI * campur(0.1, 0.92, t)); B.push([r, r * 0.55]); } p.isi(T, L, B); }
    const terbuka = e.buka > 0.04 || paksa; rongga.mesh.visible = terbuka; gigi.mesh.visible = terbuka && e.gigi > 0.05; gigiB.mesh.visible = terbuka && (e.gigiBawah > 0.05 || !!paksa); lidah.mesh.visible = e.buka > 0.25 || e.lidah * e.buka > 0.1;
    if (!terbuka) return;
    const lembar = (l, x, y, o, sh) => l.isi((a, b) => { const p = kulitDi(x(a, b), y(a, b), o); p.push(sh(a, b)); return p; });
    const T = (a) => Math.sin((a * 2 - 1) * Math.PI / 2);
    lembar(rongga, (a) => W * T(a), (a, b) => campur(bawah(T(a)), atas(T(a)), b), 0.0009 + maju, (a, b) => campur(1, 0.45, b));
    lembar(gigi, (a) => W * T(a) * 0.96, (a, b) => { const t = T(a) * 0.96, at = atas(t); return campur(Math.max(bawah(t), at - 0.0155 * e.gigi), at, b); }, 0.0017 + maju, () => 1);
    lembar(gigiB, (a) => W * T(a) * 0.88, (a, b) => { const t = T(a) * 0.88, bw = bawah(t), tin = Math.min(0.0105 * e.gigiBawah, Math.max(0, atas(t) - bw - 0.0165 * e.gigi)); return bw + tin * b; }, 0.0016 + maju, (a, b) => campur(0.72, 0.94, b));
    lembar(lidah, (a) => W * 0.62 * T(a), (a, b) => { const t = T(a), bw = bawah(t * 0.62), tin = (atas(0) - bawah(0)) * campur(0.42, 0.86, e.lidah) * Math.sqrt(Math.max(0, 1 - t * t)); return bw + tin * b; }, campur(0.0013, 0.0024, jepit((e.lidah - 0.6) * 5)) + maju, (a, b) => campur(0.8, 1.05, b));
  }
  return {
    grup, terapkan, mata, jenggot, tulangMuka: muka.tulang, ikutan: ikutan.map((q) => q[0]),
    berubah: [...alis.map((a) => a.p.mesh), bibirA.mesh, bibirB.mesh, rongga.mesh, gigi.mesh, gigiB.mesh, lidah.mesh, ...lipatPipi.map((q) => q.p.mesh), ...kerut.map((q) => q.p.mesh), ...garisKulit.map((q) => q[0])],
    bahan: { alis: mAlis, bibir: mBibir, lipat: mLipat, kelopak: [mKelopak, mKelopakB], ...(mKerut && { kerut: mKerut }), ...(mKumis && { kumis: mKumis }), ...(mBingkai && { kacamata: mBingkai }) },
  };
}
