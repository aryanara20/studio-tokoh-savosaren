// Rambut, penutup kepala, kumis, dan jenggot. Semua dihitung dari bentuk kepala, jadi selalu pas dan ikut kepala.
import { elips, kapsul, gabung, iris, gabungSemua, mulus, campur } from './sdf.js';

export const GAYA_RAMBUT = { 'hijab-segiempat': 'Hijab', pendek: 'Pendek', 'belah-samping': 'Belah samping', keriting: 'Keriting', sebahu: 'Sebahu', kuncir: 'Kuncir', 'kuncir-dua': 'Kuncir dua', sanggul: 'Sanggul', botak: 'Botak' };
export const TUTUP_KEPALA = { tanpa: 'Tanpa', peci: 'Peci', caping: 'Caping', helm: 'Helm', topi: 'Topi', 'topi-koki': 'Topi koki' };
const cx = (f) => (x, y, z) => f(Math.abs(x), y, z), S = Math.sin;

// k: SDF kepala tanpa telinga (satuan kepala). Hasil: daftar { nama, f, kotak, res, bahan }
export function bentukRambut(k, gaya, tutup) {
  const adaTutup = tutup && tutup !== 'tanpa', hasil = [], batas = (x, z, depan, samping, belakang) => { const a = Math.atan2(Math.abs(x), z); return a < 1.15 ? campur(depan, samping, mulus(0.62, 1.15, a)) : campur(samping, belakang, mulus(1.5, 2.3, a)); };
  const potong = (f) => (adaTutup ? (x, y, z) => iris(f(x, y, z), y - (tutup === 'topi' ? 0.33 : 0.348), 0.012) : f);
  // tudung rambut: kulit kepala ditebalkan, dipotong di garis rambut
  const tudung = (tebal, garis, alur) => (x, y, z) => { const g = garis(x, z); const t = tebal * mulus(-0.012, 0.05, y - g) + 0.004; return iris(k(x, y, z) - t - (alur ? alur(x, y, z) * mulus(0.0, 0.05, y - g) : 0), g - y, 0.012); };
  const helai = (n, amp, sx = 1) => (x, y, z) => amp * mulus(0.02, 0.13, Math.hypot(x, y - 0.2)) * (S(Math.atan2(x * sx + 0.04, y - 0.2) * n) * 0.6 + S(Math.atan2(x, z + 0.06) * n * 0.7 + y * 26) * 0.5);
  const B = [-0.31, -0.06, -0.36, 0.31, 0.56, 0.32], tambah = (nama, f, kotak = B, res = 0.0105, bahan = 'rambut') => hasil.push({ nama, f, kotak, res, bahan });
  if (gaya === 'pendek') {
    const g = (x, z) => batas(x, z, 0.352, 0.2, 0.06) + 0.008 * S(x * 60), dasar = tudung(0.03, g, helai(22, 0.0045)), jambul = elips(0, 0.435, 0.085, 0.13, 0.05, 0.1);
    tambah('rambut', potong((x, y, z) => gabung(dasar(x, y, z), jambul(x, y, z) - 0.004 * S(x * 85 + z * 20), 0.05)));
  } else if (gaya === 'belah-samping') {
    const g = (x, z) => batas(x, z, 0.352 - 0.028 * mulus(0.02, -0.12, x), 0.185, 0.055), dasar = tudung(0.03, g, helai(18, 0.0035, 1));
    const sapu = kapsul([0.075, 0.425, 0.13], [-0.135, 0.372, 0.13], 0.034, 0.03), sapu2 = kapsul([0.06, 0.455, 0.05], [-0.13, 0.43, 0.04], 0.04, 0.036);
    tambah('rambut', potong((x, y, z) => { const garis = 0.011 * Math.exp(-(((x - 0.085) / 0.009) ** 2)) * mulus(0.3, 0.38, y) * mulus(-0.12, 0.05, z); return gabung(dasar(x, y, z), gabung(sapu(x, y, z), sapu2(x, y, z), 0.03) - 0.003 * S(y * 150 + x * 40), 0.035) + garis; }));
  } else if (gaya === 'keriting') {
    const g = (x, z) => batas(x, z, 0.34, 0.19, 0.055), ikal = (x, y, z) => 0.0105 * (S(x * 62) * S(y * 62 + 1) + S(y * 58 + 2) * S(z * 62) + S(z * 60 + 1) * S(x * 58 + 2));
    tambah('rambut', potong(tudung(0.046, g, ikal)), B, 0.0095);
  } else if (gaya === 'sebahu' || gaya.startsWith('kuncir') || gaya === 'sanggul') {
    const poni = gaya === 'sebahu' ? 0.318 : gaya === 'sanggul' ? 0.358 : 0.312, g = (x, z) => batas(x, z, poni + (gaya === 'sanggul' ? 0.02 - 0.42 * Math.max(0, Math.abs(x - 0.03) - 0.012) : 0) + (gaya.startsWith('kuncir') ? 0.016 * Math.abs(S(x * 46 + 0.6)) - 0.014 : 0), gaya === 'sebahu' ? 0.03 : 0.2, gaya === 'sebahu' ? -0.02 : 0.075) + 0.005 * S(x * 70);
    const dasar0 = tudung(gaya === 'sebahu' ? 0.034 : 0.022, g, helai(gaya === 'sanggul' ? 30 : 24, 0.0032));
    const jurai = cx(gabungSemua(0.02, kapsul([0.185, 0.33, 0.115], [0.222, 0.16, 0.088], 0.027, 0.021), kapsul([0.222, 0.16, 0.088], [0.205, 0.045, 0.098], 0.021, 0.005))), dasar = gaya !== 'sebahu' ? (x, y, z) => gabung(dasar0(x, y, z), jurai(x, y, z), 0.02) : dasar0; // anak rambut di depan telinga
    if (gaya === 'sebahu') { const sisi = cx(gabungSemua(0.05, elips(0.2, 0.11, -0.02, 0.055, 0.14, 0.09), elips(0.12, 0.06, -0.15, 0.12, 0.11, 0.07))); tambah('rambut', potong((x, y, z) => iris(gabung(dasar(x, y, z), sisi(x, y, z) - 0.0035 * S(Math.atan2(x, z) * 34), 0.04), -(k(x, y, z) + 0.004), 0.004))); } else tambah('rambut', potong(dasar));
    if (gaya === 'kuncir') {
      const ekor = gabungSemua(0.05, kapsul([0, 0.33, -0.235], [0, 0.27, -0.325], 0.03, 0.052), kapsul([0, 0.27, -0.325], [0, 0.1, -0.335], 0.054, 0.042), kapsul([0, 0.1, -0.335], [0.012, 0.01, -0.3], 0.04, 0.008));
      tambah('ekor_kuncir', (x, y, z) => ekor(x, y, z) - 0.003 * S(Math.atan2(x, z + 0.32) * 9 + y * 20), [-0.09, -0.03, -0.42, 0.09, 0.4, -0.18]); tambah('ikat_rambut', (x, y, z) => { const Y = (y - 0.322) * 0.75 + (z + 0.253) * 0.66, R = Math.hypot(x, (y - 0.322) * 0.66 - (z + 0.253) * 0.75); return Math.hypot(R - 0.033, Y) - 0.0115; }, [-0.06, 0.26, -0.32, 0.06, 0.39, -0.19], 0.0052, 'ikat');
    }
    if (gaya === 'kuncir-dua') {
      const ekor = cx(gabungSemua(0.05, kapsul([0.245, 0.285, -0.07], [0.312, 0.235, -0.075], 0.026, 0.05), kapsul([0.312, 0.235, -0.075], [0.335, 0.08, -0.06], 0.052, 0.042), kapsul([0.335, 0.08, -0.06], [0.31, -0.01, -0.03], 0.038, 0.007)));
      tambah('ekor_kuncir', (x, y, z) => ekor(x, y, z) - 0.003 * S(Math.atan2(Math.abs(x) - 0.32, z + 0.07) * 7 + y * 22), [-0.42, -0.05, -0.17, 0.42, 0.35, 0.03]);
      tambah('ikat_rambut', cx((x, y, z) => { const d = [0.8, -0.6], a = (x - 0.258) * d[0] + (y - 0.275) * d[1], b = (x - 0.258) * 0.6 + (y - 0.275) * 0.8; return Math.hypot(Math.hypot(b, z + 0.071) - 0.031, a) - 0.0125; }), [-0.32, 0.21, -0.13, 0.32, 0.34, -0.01], 0.0052, 'ikat');
    }
    if (gaya === 'sanggul') tambah('sanggul', (x, y, z) => { const d = elips(0, 0.215, -0.262, 0.088, 0.08, 0.062)(x, y, z); return d - 0.004 * S(Math.atan2(y - 0.215, x) * 3 + Math.hypot(x, y - 0.215) * 110); }, [-0.12, 0.11, -0.35, 0.12, 0.32, -0.16]);
  }
  /* ---- penutup kepala ---- */
  if (tutup === 'peci') {
    const f = (x, y, z) => { const Y = y + z * 0.1, t = (Y - 0.318) / 0.16, d = (Math.hypot(x / campur(0.243, 0.21, t), (z + 0.006) / campur(0.243, 0.208, t)) - 1) * 0.21; return iris(d, Math.max(0.316 - Y, Y - 0.47 + 0.01 * Math.exp(-(x * x) / 0.0025)), 0.012); };
    tambah('peci', f, [-0.27, 0.27, -0.27, 0.27, 0.53, 0.27], 0.0095, 'tutup'); tambah('list_peci', (x, y, z) => { const Y = y + z * 0.1; return Math.hypot((Math.hypot(x / 0.239, (z + 0.006) / 0.239) - 1) * 0.23 - 0.002, Y - 0.336) - 0.0062; }, [-0.27, 0.28, -0.27, 0.27, 0.4, 0.27], 0.0062, 'list');
  } else if (tutup === 'caping') {
    const f = (x, y, z) => { const r = Math.hypot(x, z + 0.01), Y = 0.575 - r * 0.62 - 0.16 * r * r + 0.0032 * S(Math.atan2(x, z) * 36) * mulus(0.03, 0.14, r) + 0.0026 * S(r * 190); return Math.max(Math.abs(y - Y) * 0.82 - 0.0125, r - 0.385); };
    tambah('caping', f, [-0.41, 0.26, -0.42, 0.41, 0.6, 0.4], 0.0098, 'tutup'); tambah('tepi_caping', (x, y, z) => { const r = Math.hypot(x, z + 0.01); return Math.hypot(r - 0.381, y - (0.575 - 0.381 * 0.62 - 0.16 * 0.145)) - 0.0165; }, [-0.42, 0.26, -0.43, 0.42, 0.36, 0.41], 0.0085, 'list');
    tambah('tali_caping', cx((x, y, z) => Math.min(kapsul([0.235, 0.36, 0.0], [0.205, 0.12, 0.03], 0.0055)(x, y, z), kapsul([0.205, 0.12, 0.03], [0.0, -0.012, 0.115], 0.0055)(x, y, z))), [-0.26, -0.03, -0.02, 0.26, 0.38, 0.14], 0.0052, 'list');
  } else if (tutup === 'helm') {
    const luar = gabungSemua(0.05, elips(0, 0.262, -0.012, 0.282, 0.262, 0.278), elips(0, 0.13, -0.05, 0.268, 0.15, 0.235)), muka = (x, y) => (Math.hypot(Math.max(0, Math.abs(x) - 0.13) / 0.085, (y - 0.15) / 0.205) - 1) * 0.09;
    const f = (x, y, z) => { let d = luar(x, y, z); d = iris(d, -Math.max(muka(x, y), 0.0 - z), 0.02); d = iris(d, 0.045 - y, 0.018); return iris(d, -Math.max(luar(x, y, z) + 0.03, y - 0.34), 0.006); };
    tambah('helm', f, [-0.31, 0.0, -0.33, 0.31, 0.55, 0.3], 0.0115, 'tutup');
    tambah('list_helm', (x, y, z) => { const d = luar(x, y, z); return Math.max(Math.abs(d - 0.001) - 0.0035, Math.abs(Math.abs(x) - 0.045) - 0.0115, 0.375 - y); }, [-0.08, 0.36, -0.32, 0.08, 0.55, 0.3], 0.0058, 'list');
    tambah('kaca_helm', (x, y, z) => Math.max(Math.abs(luar(x, y, z) - 0.019) - 0.0075, iris(0.365 - y - 0.05 * x * x * 10, y - 0.468, 0.01), 0.03 - z, Math.abs(x) - 0.24), [-0.3, 0.32, 0.0, 0.3, 0.5, 0.33], 0.0062, 'kaca');
  } else if (tutup === 'topi') {
    const kubah = (x, y, z) => iris(k(x, y, z) - 0.036 - 0.0015 * Math.abs(S(Math.atan2(x, z) * 3)), 0.332 - y - z * 0.03, 0.01), paruh = (x, y, z) => { const Y = 0.342 + 0.03 * (z - 0.2) - 1.5 * x * x, d = (Math.hypot(x / 0.165, (z - 0.17) / 0.185) - 1) * 0.16; return iris(iris(d, Math.abs(y - Y) - 0.0065, 0.006), 0.14 - z, 0.01); };
    tambah('topi', kubah, [-0.29, 0.29, -0.29, 0.29, 0.52, 0.3], 0.0105, 'tutup'); tambah('paruh_topi', paruh, [-0.2, 0.25, 0.1, 0.2, 0.4, 0.38], 0.0066, 'list');
  } else if (tutup === 'topi-koki') {
    const pita = (x, y, z) => iris((Math.hypot(x / 0.222, (z + 0.004) / 0.219) - 1) * 0.21, Math.abs(y - 0.375) - 0.045, 0.012), awan = (x, y, z) => { const a = Math.atan2(x, z); return elips(0, 0.485, -0.005, 0.262, 0.085, 0.255)(x, y, z) - 0.012 * Math.abs(S(a * 4.5)); };
    tambah('topi_koki', (x, y, z) => gabung(pita(x, y, z), awan(x, y, z), 0.02), [-0.3, 0.31, -0.3, 0.3, 0.6, 0.3], 0.011, 'tutup');
  }
  return hasil;
}
export function bentukJenggot(k, jenis) { // menutup dagu & rahang; penuh = sampai cambang
  const f = (x, y, z) => { const ax = Math.abs(x), atas = jenis === 'penuh' ? campur(0.052, 0.17, mulus(0.055, 0.19, ax)) : campur(0.06, 0.03, mulus(0.02, 0.07, ax)), t = ((jenis === 'penuh' ? 0.007 : 0.013) + (jenis === 'penuh' ? 0.012 : 0.034 * Math.max(0, 1 - (ax / 0.075) ** 2)) * mulus(0.045, -0.02, y)) * mulus(0, 0.03, atas - y) + 0.002 + 0.002 * S(x * 120) * mulus(0, 0.03, atas - y); return iris(iris(k(x, y, z) - t, y - atas, 0.006), Math.max(jenis === 'penuh' ? 0.01 - z : 0.06 - z, jenis === 'penuh' ? -1 : ax - 0.072), 0.012); };
  return f;
}
