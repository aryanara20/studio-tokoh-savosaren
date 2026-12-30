// Properti & aksesori sekunder: aksesori leher berpegas (handuk, syal, dasi, stetoskop) + properti tangan kiri/kanan.
// Semua bereaksi alami terhadap gerak tubuh (spring physics untuk kain/tali menggantung) dan ikut terbawa ke GLB.
import * as THREE from 'three';
import { jepit, bentukMesh, ringkas, gabung, iris, mulus } from './sdf.js';

export const LEHER_JENIS = {
  tanpa: 'Tanpa aksesori leher',
  handuk: 'Handuk leher',
  stetoskop: 'Stetoskop dokter',
  syal: 'Syal kain',
  dasi: 'Dasi kantor',
  kalung: 'Kalung',
  'kalung-id': 'Kartu identitas (lanyard)',
};

export const PROPERTI_TANGAN = {
  tanpa: 'Tangan kosong',
  'sendok-sayur': 'Centong kuah',
  'mangkuk-bakso': 'Mangkuk bakso',
  hp: 'Ponsel (HP)',
  'buku-catatan': 'Buku catatan',
  'papan-jalan': 'Papan jalan (Clipboard)',
  'tas-belanja': 'Tas belanja',
  'kopi-gelas': 'Gelas kopi / teh',
  sabit: 'Alat tani (Sabit kayu)',
  'tongkat-kayu': 'Tongkat kayu',
};

function buatPropertiTangan(jenis, sisi, panjang = 0.5) {
  const g = new THREE.Group(); g.name = `properti_${sisi}_${jenis}`;
  const std = (color, roughness = 0.55, metalness = 0.05) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

  if (jenis === 'sendok-sayur') {
    const gagang = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.0085, 0.30, 12), std('#c5cbd1', 0.25, 0.85));
    gagang.position.set(0, 0.02, 0.08); gagang.rotation.x = Math.PI / 2;
    const pegangan = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.09, 12), std('#7c3a1f', 0.65));
    pegangan.position.set(0, 0.02, -0.04); pegangan.rotation.x = Math.PI / 2;
    const mangkuk = new THREE.Mesh(new THREE.SphereGeometry(0.042, 18, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), std('#d4dade', 0.2, 0.88));
    mangkuk.material.side = THREE.DoubleSide;
    mangkuk.position.set(0, 0.012, 0.245);
    g.add(gagang, pegangan, mangkuk);
  } else if (jenis === 'mangkuk-bakso') {
    const keramik = std('#f3eee3', 0.25, 0.05); keramik.side = THREE.DoubleSide;
    const mangkuk = new THREE.Mesh(new THREE.SphereGeometry(0.088, 22, 14, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.54), keramik);
    mangkuk.position.set(0, 0.045, 0.075);
    const listMerah = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.0045, 8, 28), std('#b93228', 0.3));
    listMerah.rotation.x = Math.PI / 2; listMerah.position.set(0, 0.052, 0.075);
    const kuah = new THREE.Mesh(new THREE.CircleGeometry(0.078, 22), std('#cfa04a', 0.15, 0.1));
    kuah.rotation.x = -Math.PI / 2; kuah.position.set(0, 0.038, 0.075);
    const mBakso = std('#8c6b53', 0.65);
    for (const [bx, bz, r] of [[-0.024, 0.065, 0.021], [0.024, 0.07, 0.02], [0, 0.10, 0.018], [-0.015, 0.095, 0.015]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mBakso);
      b.position.set(bx, 0.045, bz); g.add(b);
    }
    g.add(mangkuk, listMerah, kuah);
  } else if (jenis === 'hp') {
    const bodi = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.12, 0.011), std('#222730', 0.3, 0.5));
    const layar = new THREE.Mesh(new THREE.PlaneGeometry(0.054, 0.108), new THREE.MeshBasicMaterial({ color: '#46b58a' }));
    layar.position.z = 0.0062;
    g.add(bodi, layar);
    g.position.set(0, -0.02, 0.032); g.rotation.set(-0.35, sisi === 'kiri' ? 0.3 : -0.3, 0);
  } else if (jenis === 'buku-catatan') {
    const sampul = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.155, 0.022), std('#8d3c28', 0.65));
    const kertas = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.148, 0.018), std('#f4ecdb', 0.85));
    kertas.position.x = 0.003;
    const pita = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.156, 0.024), std('#e2b04a', 0.5));
    pita.position.x = -0.036;
    g.add(sampul, kertas, pita);
    g.position.set(0, -0.03, 0.045); g.rotation.set(0.25, 0, 0.15);
  } else if (jenis === 'papan-jalan') {
    const papan = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.21, 0.009), std('#7c5234', 0.6));
    const kertas = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.185, 0.004), std('#fbf8f0', 0.85));
    kertas.position.set(0, -0.005, 0.0055);
    const klip = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.022, 0.014), std('#bcc4cc', 0.22, 0.85));
    klip.position.set(0, 0.095, 0.006);
    g.add(papan, kertas, klip);
    g.position.set(0, -0.02, 0.042); g.rotation.set(0.15, 0, 0.12);
  } else if (jenis === 'tas-belanja') {
    const kantong = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.08), std('#d98c35', 0.78));
    kantong.position.set(0, -0.145, 0.015);
    const peg = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.007, 8, 22, Math.PI), std('#8d4824', 0.7));
    peg.position.set(0, -0.068, 0.015);
    g.add(kantong, peg);
  } else if (jenis === 'kopi-gelas') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.105, 18), std('#f2e6d0', 0.55));
    const sabuk = new THREE.Mesh(new THREE.CylinderGeometry(0.0355, 0.032, 0.036, 18), std('#8d4f28', 0.78));
    const tutup = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.040, 0.014, 18), std('#2c211b', 0.45));
    tutup.position.y = 0.058;
    g.add(cup, sabuk, tutup);
    g.position.set(0, -0.01, 0.038);
  } else if (jenis === 'sabit') {
    const gagang = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.20, 12), std('#6d4323', 0.78));
    gagang.position.set(0, 0.01, 0.04); gagang.rotation.x = Math.PI / 2;
    const bilah = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.0085, 8, 24, Math.PI * 0.95), std('#9ba4ad', 0.25, 0.85));
    bilah.position.set(0, 0.01, 0.19); bilah.rotation.set(Math.PI / 2, 0, -Math.PI * 0.45);
    g.add(gagang, bilah);
  } else if (jenis === 'tongkat-kayu') {
    const batang = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.010, panjang, 12), std('#5e371b', 0.72));
    batang.position.set(0, 0.02 - panjang / 2, 0.02);
    const lengkung = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.013, 10, 20, Math.PI), std('#5e371b', 0.72));
    lengkung.position.set(0, 0.02, -0.02); lengkung.rotation.y = Math.PI / 2;
    const ujung = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.03, 10), std('#23201e', 0.8));
    ujung.position.set(0, 0.035 - panjang, 0.02);
    g.add(batang, lengkung, ujung);
  }
  // benda yang harus tegak: maju() membatalkan kemiringan tangan supaya kuah tidak tumpah dan tongkat berdiri lurus
  if (['tongkat-kayu', 'mangkuk-bakso', 'kopi-gelas', 'tas-belanja'].includes(jenis)) { g.rotation.set(0.255, 0, sisi === 'kiri' ? -0.45 : 0.38); g.userData.tegak = true; }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return g;
}

export function buatProperti({ rig, u, P, resep, bahanKain, kepala, adaHijab }) {
  const { tulang: T } = rig, { L, bahuY, bahuM } = u;
  const K = resep.kostum;
  const leherGrup = new THREE.Group(); leherGrup.name = 'aksesori_leher';
  T.dada.add(leherGrup);

  const warnaMap = {};
  const dinamika = [];
  const jLeher = K.leher?.jenis ?? 'tanpa';
  const wLeher = K.leher?.warna ?? '#f3ead8';

  // Semua aksesori leher dibentuk dari permukaan baju, jadi menempel tanpa tenggelam. Ujungnya hanya bisa terayun ke luar dada.
  const TY = rig.dadaY, R = 0.058 * L * Math.sqrt(bahuM), kulitBaju = P.permukaan, leher = (x, y, z) => Math.hypot(x, z) - R;
  const depan = (x, y) => { let z = 0.34; for (let i = 0; i < 70; i++) { const d = kulitBaju(x, y, z); if (d < 3e-4) break; z -= d * 0.8; if (z < 0) break; } return z; };
  const jalaSdf = (f, k, res, mat, nama, pivot = [0, TY, 0]) => {
    const m = ringkas(bentukMesh(f, k, res), 0.0003), g = new THREE.BufferGeometry(); for (let i = 0; i < m.P.length; i += 3) { m.P[i] -= pivot[0]; m.P[i + 1] -= pivot[1]; m.P[i + 2] -= pivot[2]; }
    g.setAttribute('position', new THREE.BufferAttribute(m.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.N, 3)); g.setIndex(m.I); const o = new THREE.Mesh(g, mat); o.name = nama; return o;
  };
  const lilitan = (tebal, r = 0.012) => (x, y, z) => Math.hypot(leher(x, y, z) - r - tebal * 0.55, kulitBaju(x, y, z) - tebal * 0.42) - tebal; // gulungan di lekuk leher dan bahu
  const KL = [-R - 0.1, bahuY - 0.05, -R - 0.1, R + 0.1, bahuY + 0.17, R + 0.1];
  const juntai = (nama, mat, x0, lebar, y1, y0, tebal, opsi = {}) => { // sehelai kain yang mengikuti lengkung dada
    const w = (y) => lebar + (opsi.mekar ?? 0) * (y1 - y) / (y1 - y0), f = (x, y, z) => { if (z < 0) return 0.1; const d = kulitBaju(x, y, z), X = x - x0 - (opsi.miring ?? 0) * (y1 - y), ujung = opsi.lancip ? (Math.abs(X) - w(y)) * 0.75 : 0; return iris(iris(Math.max(d - tebal, -(d + 0.006)), Math.abs(X) - w(y), 0.004), Math.max(y0 - y - ujung, y - y1), 0.004); };
    const pv = new THREE.Group(), p = [x0, y1, depan(x0, y1)]; pv.name = nama; pv.position.set(p[0], p[1] - TY, p[2]); pv.add(jalaSdf(f, [Math.min(x0 - lebar - 0.05, x0 - 0.08), y0 - 0.03, 0, Math.max(x0 + lebar + 0.05, x0 + 0.08), y1 + 0.01, 0.34], 0.0052, mat, `kain_${nama}`, p)); leherGrup.add(pv);
    dinamika.push({ obj: pv, ax: 0, az: 0, vx: 0, vz: 0, lama: null, kaku: 45, redam: 7.5, batasX: [-0.4, 0], batasZ: [-0.1, 0.1] }); return pv;
  };
  const kainLeher = (nama, x) => { const m = bahanKain(wLeher, nama, x); m.vertexColors = false; warnaMap['kostum.leher.warna'] = [m]; return m; };

  if (jLeher === 'handuk') {
    const m = kainLeher('handuk_leher', { roughness: 0.94, sheen: 0.55 }), g = lilitan(0.021);
    leherGrup.add(jalaSdf((x, y, z) => iris(g(x, y, z), Math.max(z - 0.052 * L + Math.max(0, 0.03 - Math.abs(x)) * 2, bahuY + 0.03 - y), 0.012), KL, 0.0062, m, 'handuk_kerah'));
    for (const [sisi, q, pjg] of [['kiri', 1, 0.2], ['kanan', -1, 0.17]]) juntai(`handuk_ujung_${sisi}`, m, q * 0.062 * L, 0.026, bahuY + 0.032, bahuY + 0.032 - pjg, 0.012);
  } else if (jLeher === 'syal') {
    const m = kainLeher('syal_leher', { roughness: 0.88, sheen: 0.6 }), g = lilitan(0.026);
    leherGrup.add(jalaSdf((x, y, z) => g(x, y, z) - 0.0022 * Math.sin(Math.atan2(x, z) * 9 + y * 90), KL, 0.0062, m, 'syal_lilit'));
    juntai('syal_ekor', m, 0.04 * L, 0.024, bahuY + 0.024, bahuY - 0.175, 0.012, { mekar: 0.008, miring: 0.12 });
  } else if (jLeher === 'dasi') {
    const m = kainLeher('dasi_kantor', { roughness: 0.45, sheen: 0.65 }), y1 = P.yKerah - 0.022, z1 = depan(0, y1);
    leherGrup.add(jalaSdf((x, y, z) => iris(Math.hypot(x / (0.013 + 0.26 * Math.max(0, y - y1 + 0.014)), (z - z1 - 0.005) / 0.011) * 0.012 - 0.012, Math.abs(y - y1) - 0.014, 0.004), [-0.035, y1 - 0.03, z1 - 0.02, 0.035, y1 + 0.03, z1 + 0.03], 0.0034, m, 'simpul_dasi'));
    juntai('badan_dasi', m, 0, 0.0095, y1 - 0.01, bahuY - 0.2, 0.0065, { mekar: 0.0125, lancip: true });
  } else if (jLeher === 'kalung' || jLeher === 'kalung-id') {
    const id = jLeher === 'kalung-id', m = id ? kainLeher('tali_kalung', { roughness: 0.6 }) : new THREE.MeshStandardMaterial({ color: K.leher?.warna ?? '#d8a23a', roughness: 0.25, metalness: 0.85 }); if (!id) { m.name = 'logam_kalung'; warnaMap['kostum.leher.warna'] = [m]; }
    const yB = bahuY - (id ? 0.15 : 0.045), tebal = id ? 0.0042 : 0.0034, titik = [], nT = 30;
    const rL = 0.066 * L * Math.sqrt(bahuM) + (id ? 0.03 : 0.022), yA = P.yKerah - 0.012, lekat = (x, y) => new THREE.Vector3(x, y - TY, depan(x, y) + tebal);
    for (let i = 0; i <= nT; i++) { const t = (i / nT) * 2 - 1, y = yB + (yA - yB) * Math.abs(t) ** (id ? 1.05 : 1.6); if (Math.abs(t) < 0.9) titik.push(lekat(t * rL, y)); } // depan: V di dada
    const zS = titik.at(-1).z; for (let i = 1; i < 14; i++) { const a = Math.PI * (0.5 - i / 14), n = Math.sin(a); titik.push(new THREE.Vector3(Math.cos(a) * 0 + rL * n * 1.0, yA + 0.004 - TY, n > 0.97 ? zS * 0.4 : -Math.sqrt(Math.max(0, 1 - n * n)) * rL)); } // belakang: melingkari tengkuk
    const tali = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik, true), 120, tebal, 8, true), m); tali.name = 'tali_kalung'; leherGrup.add(tali);
    const pv = new THREE.Group(); pv.name = 'liontin'; pv.position.copy(lekat(0, yB)); leherGrup.add(pv);
    if (id) { const kartu = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.076, 0.004), new THREE.MeshStandardMaterial({ color: '#f7f4ec', roughness: 0.4 })), pita = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.016, 0.0046), m), foto = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.026, 0.0048), new THREE.MeshStandardMaterial({ color: '#9fb6c4', roughness: 0.5 })); kartu.name = 'kartu'; pita.name = 'pita_kartu'; foto.name = 'foto_kartu'; kartu.position.set(0, -0.044, 0.004); pita.position.set(0, -0.014, 0.004); foto.position.set(-0.012, -0.05, 0.004); pv.add(kartu, pita, foto); }
    else { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 18, 14), m); b.name = 'liontin_logam'; b.scale.z = 0.6; b.position.set(0, -0.009, 0.002); pv.add(b); }
    dinamika.push({ obj: pv, ax: 0, az: 0, vx: 0, vz: 0, lama: null, kaku: 55, redam: 7, batasX: [-0.4, 0], batasZ: [-0.25, 0.25] });
  } else if (jLeher === 'stetoskop') {
    const mSelang = new THREE.MeshStandardMaterial({ color: wLeher || '#223244', roughness: 0.48 }); mSelang.name = 'selang_stetoskop'; mSelang.vertexColors = false;
    const mLogam = new THREE.MeshStandardMaterial({ color: '#cfd7df', roughness: 0.2, metalness: 0.9 }); mLogam.name = 'logam_stetoskop';
    warnaMap['kostum.leher.warna'] = [mSelang]; const titik = [];
    // jalur: dada kanan, naik ke bahu, memutar tengkuk, turun ke dada kiri; tiap titik diangkat ke atas permukaan baju
    const angkat = (x, y, z, t = 0.0085) => { const v = new THREE.Vector3(x, y, z), e = 0.003, n = new THREE.Vector3(); for (let i = 0; i < 12; i++) { const d = kulitBaju(v.x, v.y, v.z) - t; if (Math.abs(d) < 4e-4) break; n.set(kulitBaju(v.x + e, v.y, v.z) - kulitBaju(v.x - e, v.y, v.z), kulitBaju(v.x, v.y + e, v.z) - kulitBaju(v.x, v.y - e, v.z), kulitBaju(v.x, v.y, v.z + e) - kulitBaju(v.x, v.y, v.z - e)).normalize(); v.addScaledVector(n, -d); } v.y -= TY; return v; };
    const X = 0.066 * L; for (const [x, y] of [[-X * 0.72, -0.125], [-X * 0.95, -0.075], [-X * 1.1, -0.02]]) titik.push(angkat(x, bahuY + y, 0.2)); titik.push(angkat(-X * 1.22, bahuY + 0.05, 0.035, 0.018));
    for (let i = 0; i <= 6; i++) { const a = -Math.PI * (0.62 + (i / 6) * 0.76), r = 0.066 * L * Math.sqrt(bahuM) + 0.036; titik.push(new THREE.Vector3(Math.sin(a) * r, P.yKerah - 0.006 - TY, Math.cos(a) * r)); }
    titik.push(angkat(X * 1.22, bahuY + 0.05, 0.035, 0.018)); for (const [x, y] of [[X * 1.1, -0.02], [X * 0.95, -0.075], [X * 0.78, -0.135]]) titik.push(angkat(x, bahuY + y, 0.2));
    const selang = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik), 90, 0.0075, 10, false), mSelang); selang.name = 'selang_stetoskop_mesh'; leherGrup.add(selang);
    const ujung = (nama, p, r, h) => { const pv = new THREE.Group(); pv.name = nama; pv.position.copy(p); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), mLogam); c.name = `${nama}_logam`; c.rotation.x = Math.PI / 2; c.position.set(0, -r * 0.7, 0.002); pv.add(c); leherGrup.add(pv); dinamika.push({ obj: pv, ax: 0, az: 0, vx: 0, vz: 0, lama: null, kaku: 60, redam: 8, batasX: [-0.25, 0], batasZ: [-0.12, 0.12] }); };
    ujung('stetoskop_ujung', titik.at(-1), 0.021, 0.012); ujung('stetoskop_telinga', titik[0], 0.009, 0.012);
  }
  leherGrup.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });

  /* ----- aksesori kecil: telinga dan pergelangan ----- */
  const H = u.H, jT = K.telinga?.jenis, jP = K.pergelangan?.jenis;
  if (jT && jT !== 'tanpa' && !(adaHijab && jT !== 'headphone')) {
    const g = new THREE.Group(); g.name = 'aksesori_telinga'; g.scale.setScalar(H); T.kepala.add(g); const tel = resep.wajah.telinga ?? 1, x0 = kepala.rx + 0.012 * tel;
    const m = new THREE.MeshStandardMaterial({ color: K.telinga.warna, roughness: jT === 'headphone' ? 0.45 : 0.22, metalness: jT === 'headphone' ? 0.1 : 0.88 }); m.name = 'bahan_aksesori_telinga'; warnaMap['kostum.telinga.warna'] = [m];
    if (jT === 'headphone') {
      const R = kepala.rx + (adaHijab ? 0.07 : 0.05), band = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0125, 12, 48, Math.PI), m); band.name = 'bando_headphone'; band.position.set(0, 0.2, -0.012); band.scale.y = (0.302 + (adaHijab ? 0.02 : 0)) / R; g.add(band);
      const busa = new THREE.MeshStandardMaterial({ color: '#24262b', roughness: 0.9 }); busa.name = 'busa_headphone'; for (const q of [1, -1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.05, 0.032, 28), m), b = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.017, 12, 28), busa); c.name = `headphone_${q > 0 ? 'kiri' : 'kanan'}`; b.name = `busa_${q > 0 ? 'kiri' : 'kanan'}`; c.rotation.z = -q * Math.PI / 2; c.position.set(q * (R + 0.008), 0.19, -0.012); b.rotation.y = Math.PI / 2; b.position.set(q * (R - 0.012), 0.19, -0.012); g.add(c, b); }
    } else for (const q of [1, -1]) {
      const pv = new THREE.Group(); pv.name = `anting_${q > 0 ? 'kiri' : 'kanan'}`; pv.position.set(q * x0, 0.178 - 0.05 * tel, -0.004); g.add(pv);
      const o = jT === 'anting-bulat' ? new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0032, 10, 28), m) : new THREE.Mesh(new THREE.SphereGeometry(0.0095, 16, 12), m); o.name = `${pv.name}_logam`;
      if (jT === 'anting-bulat') { o.position.y = -0.014; o.rotation.y = 0.5 * q; } else { o.position.y = -0.03; o.scale.y = 1.35; const t = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.024, 8), m); t.name = `${pv.name}_kait`; t.position.y = -0.01; pv.add(t); }
      pv.add(o); dinamika.push({ obj: pv, ax: 0, az: 0, vx: 0, vz: 0, lama: null, kaku: 90, redam: 5, batasX: [-0.5, 0.5], batasZ: [-0.35, 0.35] });
    }
  }
  if (jP && jP !== 'tanpa') {
    const sisi = K.pergelangan.sisi ?? 'kiri', q = sisi === 'kiri' ? 1 : -1, s = u.t.ukuranTangan, g = new THREE.Group(); g.name = 'aksesori_pergelangan'; g.position.set(0, P.lenganPendek || P.lenganTigaPerempat ? 0.018 * s : -0.004 * s, 0); T[`tangan_${sisi}`].add(g);
    const m = new THREE.MeshStandardMaterial({ color: K.pergelangan.warna, roughness: jP === 'gelang' ? 0.25 : 0.6, metalness: jP === 'gelang' ? 0.8 : 0.05 }); m.name = 'bahan_pergelangan'; warnaMap['kostum.pergelangan.warna'] = [m];
    const tali = new THREE.Mesh(new THREE.TorusGeometry(0.0285 * s, jP === 'gelang' ? 0.0038 : 0.0042, 10, 36), m); tali.name = jP === 'gelang' ? 'gelang' : 'tali_jam'; tali.rotation.x = Math.PI / 2; tali.scale.z = jP === 'gelang' ? 1 : 2.1; g.add(tali);
    if (jP === 'jam-tangan') { const mM = new THREE.MeshStandardMaterial({ color: '#e9eef2', roughness: 0.18, metalness: 0.3 }), muka = new THREE.Mesh(new THREE.CylinderGeometry(0.0165 * s, 0.0165 * s, 0.007, 28), m), kaca = new THREE.Mesh(new THREE.CylinderGeometry(0.0132 * s, 0.0132 * s, 0.0078, 28), mM); mM.name = 'muka_jam'; muka.name = 'badan_jam'; kaca.name = 'kaca_jam'; for (const o of [muka, kaca]) { o.rotation.z = Math.PI / 2; o.position.x = q * 0.032 * s; g.add(o); } }
    g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  }

  const tanganGrup = { kiri: new THREE.Group(), kanan: new THREE.Group() };
  tanganGrup.kiri.name = 'wadah_properti_kiri';
  tanganGrup.kanan.name = 'wadah_properti_kanan';
  const uT = u.t.ukuranTangan;
  tanganGrup.kiri.position.set(-0.015 * uT, -0.075 * uT, 0.018 * uT);
  tanganGrup.kanan.position.set(0.015 * uT, -0.075 * uT, 0.018 * uT);
  T.tangan_kiri.add(tanganGrup.kiri);
  T.tangan_kanan.add(tanganGrup.kanan);

  const pasangTangan = (sisi, jenis) => {
    const w = tanganGrup[sisi];
    while (w.children.length) {
      const c = w.children[0];
      c.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
      w.remove(c);
    }
    if (jenis && jenis !== 'tanpa') w.add(buatPropertiTangan(jenis, sisi, bahuY - (u.la + u.lb) * 0.985 - 0.012 - 0.06 * uT));
  };
  pasangTangan('kiri', K.propertiKiri ?? 'tanpa');
  pasangTangan('kanan', K.propertiKanan ?? 'tanpa');

  const tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
  const qTegak = new THREE.Quaternion(), arahZ = new THREE.Vector3();
  const benda = () => ['kiri', 'kanan'].flatMap((x) => tanganGrup[x].children.filter((c) => c.userData.tegak));
  const maju = (dt) => {
    for (const b of benda()) { // tegak lurus lantai, hadapnya mengikuti tangan
      b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(tmpQ); arahZ.set(0, 0, 1).applyQuaternion(tmpQ); if (arahZ.x ** 2 + arahZ.z ** 2 < 0.05) arahZ.set(0, 1, 0).applyQuaternion(tmpQ);
      b.quaternion.copy(tmpQ.invert().multiply(qTegak.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(arahZ.x, arahZ.z))));
    }
    for (const d of dinamika) {
      d.obj.parent?.updateWorldMatrix(true, false);
      d.obj.getWorldPosition(tmpP);
      if (dt > 0 && d.lama) {
        const vx = (tmpP.x - d.lama.x) / dt, vy = (tmpP.y - d.lama.y) / dt, vz = (tmpP.z - d.lama.z) / dt;
        d.obj.parent.getWorldQuaternion(tmpQ).invert();
        const vel = new THREE.Vector3(vx, vy, vz).applyQuaternion(tmpQ);
        const tX = jepit(-vel.z * 0.35, ...d.batasX);
        const tZ = jepit(vel.x * 0.42, ...d.batasZ);
        d.vx += ((tX - d.ax) * d.kaku - d.vx * d.redam) * dt;
        d.vz += ((tZ - d.az) * d.kaku - d.vz * d.redam) * dt;
        d.ax = jepit(d.ax + d.vx * dt, ...d.batasX);
        d.az = jepit(d.az + d.vz * dt, ...d.batasZ);
      } else {
        d.ax = d.az = d.vx = d.vz = 0;
      }
      d.lama = (d.lama ?? new THREE.Vector3()).copy(tmpP);
      d.obj.rotation.set(d.ax, 0, d.az);
    }
  };

  return {
    leherGrup, tanganGrup, warna: warnaMap, maju, pegas: () => [...dinamika.map((d) => d.obj), ...benda()],
    aturTangan(kostum) {
      pasangTangan('kiri', kostum.propertiKiri ?? 'tanpa');
      pasangTangan('kanan', kostum.propertiKanan ?? 'tanpa');
    },
  };
}
