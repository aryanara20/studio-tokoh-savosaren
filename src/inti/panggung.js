// Panggung: renderer, cahaya studio, lantai, kamera.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { bentukMesh, gabungSemua, iris, kapsul } from './sdf.js';

export const LATAR = {
  gelap: { label: 'Studio gelap', css: 'radial-gradient(ellipse 75% 62% at 50% 44%, #6b4a35 0%, #3d281d 46%, #1f1410 100%)', lantai: '#8a6044', bayang: 0.5 },
  terang: { label: 'Studio terang', css: 'radial-gradient(ellipse 80% 70% at 50% 40%, #fffaf0 0%, #efe3cf 60%, #d8c6a8 100%)', lantai: '#ffffff', bayang: 0.26 },
  transparan: { label: 'Transparan', css: 'repeating-conic-gradient(#cfc6ba 0 25%, #efe9e0 0 50%) 0 0/22px 22px', lantai: null, bayang: 0.26 },
};

export function buatPanggung(kanvas) {
  const r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.06; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setClearAlpha(0);
  const adegan = new THREE.Scene();

  // Ruang cahaya buatan sendiri: tiga softbox, memberi kilau lembut di mata, sepatu, dan kacamata.
  {
    const e = new THREE.Scene(); e.background = new THREE.Color(0.34, 0.31, 0.29);
    const kotak = (w, h, x, y, z, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    kotak(5, 5, -5, 5, 4, '#fff1dc', 6); kotak(3, 6, 6, 2, 2, '#dfe9ff', 2.6); kotak(8, 3, 0, 4, -6, '#ffd9a0', 3.2); kotak(12, 12, 0, -5, 0, '#b98a66', 0.5);
    const pm = new THREE.PMREMGenerator(r); adegan.environment = pm.fromScene(e, 0.05).texture; adegan.environmentIntensity = 0.62; pm.dispose();
  }
  const utama = new THREE.DirectionalLight('#fff0dc', 2.15); utama.position.set(-2.1, 3.3, 2.3); utama.target.position.set(0, 0.6, 0); utama.castShadow = true;
  utama.shadow.mapSize.set(2048, 2048); Object.assign(utama.shadow.camera, { left: -1.1, right: 1.1, top: 1.2, bottom: -1.1, near: 0.5, far: 8 }); utama.shadow.bias = -0.0004; utama.shadow.normalBias = 0.012; utama.shadow.radius = 5;
  const tepiA = new THREE.DirectionalLight('#ffc98a', 1.7); tepiA.position.set(2.4, 1.9, -2.2);
  const tepiB = new THREE.DirectionalLight('#cfe0ff', 0.9); tepiB.position.set(-2.4, 1.4, -2);
  const isi = new THREE.DirectionalLight('#fff4e6', 0.55); isi.position.set(1.2, 0.9, 3);
  adegan.add(utama, isi, utama.target, tepiA, tepiB, new THREE.HemisphereLight('#fff3e2', '#8a5a3e', 0.55));

  const gradien = (stop) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); stop.forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); };
  const datar = (geo, mat, y, urut) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = urut; adegan.add(m); return m; };
  const lantai = datar(new THREE.CircleGeometry(1.5, 64), new THREE.MeshBasicMaterial({ map: gradien([[0, 0.55], [0.35, 0.38], [0.75, 0.08], [1, 0]]), transparent: true, depthWrite: false, toneMapped: false }), -0.003, -3);
  const bayang = datar(new THREE.CircleGeometry(3, 48), new THREE.ShadowMaterial({ opacity: 0.4, color: '#1a0c06', depthWrite: false }), -0.002, -2); bayang.receiveShadow = true;
  const kontak = [0, 1].map(() => datar(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#170a05', map: gradien([[0, 0.75], [0.4, 0.42], [1, 0]]), transparent: true, depthWrite: false, toneMapped: false }), -0.001, -1));

  const kamera = new THREE.PerspectiveCamera(25, 1, 0.1, 30), kendali = new OrbitControls(kamera, kanvas);
  Object.assign(kendali, { enableDamping: true, dampingFactor: 0.08, minDistance: 0.7, maxDistance: 8, maxPolarAngle: Math.PI * 0.56, autoRotateSpeed: 1.6, zoomSpeed: 0.8 });

  const api = {
    r, adegan, kamera, kendali, utama, tinggi: 1.46, rombongan: null, luar: new THREE.Vector3(),
    latar(id, warna) { const L = LATAR[id]; kanvas.parentElement.style.background = L ? L.css : warna; lantai.visible = !!L?.lantai; if (L?.lantai) lantai.material.color.set(L.lantai); bayang.material.opacity = L ? L.bayang : 0.32; },
    ukur() { const { clientWidth: w, clientHeight: h } = kanvas.parentElement; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); },
    // beberapa tokoh sekaligus: bayangan dan jarak kamera menyesuaikan lebar barisan
    jajar(rombongan) { api.rombongan = rombongan; const s = Math.max(1.1, (rombongan?.lebar ?? 0) / 2 + 0.7), c = rombongan?.tengah ?? 0, k = utama.shadow.camera; Object.assign(k, { left: -s, right: s }); k.updateProjectionMatrix(); utama.position.x = c - 2.1; utama.target.position.x = c; lantai.position.x = bayang.position.x = c; lantai.scale.x = Math.max(1, s / 1.1); bayang.scale.x = lantai.scale.x; kendali.maxDistance = rombongan ? 26 : 8; },
    // sudut: derajat mengitari tokoh; bidik 'badan' atau 'wajah'
    bidik(sudut = -14, fokus = 'badan', elev = 4) {
      const H = api.tinggi, h = r.domElement.height / r.getPixelRatio(), tf = Math.tan((kamera.fov * Math.PI) / 360), wajah = fokus === 'wajah', sisa = wajah || h < 200 ? 0 : 58 / h, rentang = (1.12 * H) / (1 - sisa), t = wajah ? H * 0.795 : H * 0.505 - (rentang * sisa) / 2; // sisakan ruang untuk tombol sudut
      const jarak = Math.max((wajah ? 0.30 * H : rentang / 2) / tf, (wajah ? 0.27 * H : api.rombongan ? api.rombongan.lebar / 2 : 0.36 * H) / (tf * kamera.aspect)), a = (sudut * Math.PI) / 180, e = (elev * Math.PI) / 180;
      const cx = !wajah && api.rombongan ? api.rombongan.tengah : 0; kendali.target.set(cx, t, 0); kamera.position.set(cx + Math.sin(a) * Math.cos(e) * jarak, t + Math.sin(e) * jarak, Math.cos(a) * Math.cos(e) * jarak); kendali.update();
    },
    render(tokoh) {
      if (tokoh) for (const [i, s] of ['kiri', 'kanan'].entries()) { // bayangan kontak mengikuti telapak
        const p = api.luar.setFromMatrixPosition(tokoh.rig.tulang[`kaki_${s}`].matrixWorld), k = kontak[i], n = Math.max(0, p.y - 0.065); k.position.x = p.x; k.position.z = p.z + 0.02; k.scale.set(0.2 + n, 0.29 + n, 1); k.material.opacity = Math.max(0.1, 1 - n * 7) * bayang.material.opacity * 1.9;
      }
      r.render(adegan, kamera);
    },
  };
  return api;
}

export function buatBangku(tinggi) { // bangku plastik warung
  const h = tinggi, kaki = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) kaki.push(kapsul([x * 0.098, h - 0.02, z * 0.098], [x * 0.13, 0.012, z * 0.13], 0.017, 0.0125));
  const bulat = (hw, r) => (x, z) => { const a = Math.max(Math.abs(x) - hw + r, 0), b = Math.max(Math.abs(z) - hw + r, 0); return Math.hypot(a, b) - r; };
  const b1 = bulat(0.128, 0.045), b2 = bulat(0.116, 0.04);
  const atas = (x, y, z) => iris(b1(x, z), Math.abs(y - (h - 0.011)) - 0.011, 0.012), rok = (x, y, z) => iris(Math.abs(b2(x, z)) - 0.004, Math.abs(y - (h - 0.032)) - 0.026, 0.004);
  const m = bentukMesh(gabungSemua(0.014, atas, rok, ...kaki), [-0.16, -0.01, -0.16, 0.16, h + 0.015, 0.16], 0.0072);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.N, 3)); g.setIndex(m.I);
  const s = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#b8392c', roughness: 0.36 })); s.name = 'bangku_plastik'; s.castShadow = s.receiveShadow = true; return s;
}
