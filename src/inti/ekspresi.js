// Ekspresi = sekumpulan angka. Rig muka (muka.js) menerjemahkannya menjadi gerak otot.
// kepalaX/Y/Z: anggukan, tengok, miring (derajat) yang menyertai ekspresi. asim: senyum kiri lebih kuat bila positif.
export const DASAR = { kelopakAtas: 44, kelopakBawah: -52, kelopakMiring: 0, belalak: 0, pupil: 1, pandangX: 0, pandangY: 0, alisNaik: 0, alisMiring: 0, alisLengkung: 1, alisBeda: 0, lebar: 1, senyum: 0, buka: 0, bulat: 0, miring: 0, gigi: 0, gigiBawah: 0, lidah: 0, gigit: 0, rapat: 0, bibirAtas: 0, pipi: 0, hidung: 0, asim: 0.06, kepalaX: 0, kepalaY: 0, kepalaZ: 0 };
// alisMiring: positif = ujung dalam naik (sedih), negatif = turun (marah).
// hidup(t): gerak kecil khas ekspresi itu, ditambahkan di atas nilai dasarnya.
const S = Math.sin;
export const EKSPRESI = {
  senang: { label: 'Senang', senyum: 0.95, buka: 0.5, gigi: 1, kelopakBawah: -34, alisNaik: 0.28, asim: 0.1, kepalaZ: 1.5, hidup: (t) => ({ buka: 0.05 * S(t * 1.7), senyum: 0.05 * S(t * 1.1 + 1), alisNaik: 0.08 * S(t * 0.9) }) },
  datar: { label: 'Datar', lebar: 0.74, senyum: 0.1, alisLengkung: 0.6, hidup: (t) => ({ senyum: 0.05 * S(t * 0.8) }) },
  kaget: { label: 'Kaget', belalak: 1, kelopakAtas: 66, kelopakBawah: -66, pupil: 0.76, alisNaik: 1.15, alisLengkung: 1.5, lebar: 0.5, buka: 0.85, bulat: 1, asim: 0, kepalaX: -5, hidup: (t) => ({ buka: 0.05 * S(t * 5.3), alisNaik: 0.06 * S(t * 4.1), pandangX: 1.6 * S(t * 7.7) }) },
  marah: { label: 'Marah', kelopakAtas: 27, kelopakBawah: -34, kelopakMiring: 17, alisNaik: -0.5, alisMiring: -1.1, alisLengkung: 0.35, lebar: 0.8, senyum: -0.85, hidung: 0.8, asim: 0.16, kepalaX: 4, hidup: (t) => ({ alisMiring: -0.09 * Math.abs(S(t * 3.1)), hidung: 0.35 * S(t * 2.6), senyum: -0.06 * S(t * 2.2) }) },
  bingung: { label: 'Bingung', alisNaik: 0.12, alisMiring: 0.45, alisBeda: 0.95, pandangX: 11, pandangY: 11, lebar: 0.62, senyum: -0.2, miring: 1, kelopakAtas: 46, kelopakBawah: -44, kepalaZ: 7, hidup: (t) => ({ alisBeda: 0.14 * S(t * 1.6), miring: 0.22 * S(t * 1.2), pandangX: 3 * S(t * 0.7) }) },
  mengantuk: { label: 'Mengantuk', kelopakAtas: 7, kelopakBawah: -42, kelopakMiring: -7, alisNaik: 0.3, alisMiring: 0.3, pandangY: -8, lebar: 0.45, buka: 0.22, bulat: 0.8, asim: 0, kepalaX: 6, hidup: (t) => { const n = S(t * 0.9); return { kelopakAtas: -9 * Math.max(0, n) ** 2, kepalaX: 6 * Math.max(0, n) ** 2, buka: 0.12 * Math.max(0, S(t * 0.45)) ** 3, alisNaik: 0.25 * Math.max(0, S(t * 0.9 + 0.6)) ** 2 }; } },
  percayaDiri: { label: 'Percaya diri', kelopakAtas: 33, kelopakBawah: -40, alisNaik: 0.05, alisMiring: -0.45, alisBeda: 0.55, lebar: 0.95, senyum: 0.75, miring: 0.8, asim: 0.3, kepalaX: -3.5, kepalaZ: 2.5, hidup: (t) => ({ alisBeda: 0.1 * S(t * 0.9), senyum: 0.05 * S(t * 1.3) }) },
  sedih: { label: 'Sedih', kelopakAtas: 31, kelopakBawah: -41, kelopakMiring: -14, alisNaik: 0.25, alisMiring: 1.2, alisLengkung: 0.4, pandangY: -9, lebar: 0.7, senyum: -0.95, asim: 0, kepalaX: 6, kepalaZ: -2, hidup: (t) => ({ senyum: -0.07 * S(t * 9.5) * Math.max(0, S(t * 0.8)), alisMiring: 0.08 * S(t * 1.4) }) },
  tertawa: { label: 'Tertawa', kelopakAtas: 21, kelopakBawah: 19, alisNaik: 0.5, alisLengkung: 1.3, lebar: 1.08, senyum: 1.05, buka: 0.68, gigi: 1, pipi: 0.25, asim: 0.08, kepalaX: -4, hidup: (t) => { const g = Math.abs(S(t * 7)); return { buka: 0.2 * g - 0.1, pipi: 0.12 * g, alisNaik: 0.12 * g, kepalaX: 2.2 * g }; } },
};
// Atur Muka: geseran di atas ekspresi. [label, min, maks]
export const OTOT = {
  alisNaik: ['Angkat alis', -1, 1], alisMiring: ['Alis marah / sedih', -1.3, 1.3], alisBeda: ['Angkat satu alis', -1, 1.2], kelopakAtas: ['Buka mata', -48, 24], kelopakBawah: ['Sipitkan mata', 0, 60], pandangX: ['Lirik samping', -20, 20], pandangY: ['Lirik atas / bawah', -15, 15],
  senyum: ['Cemberut / senyum', -1.6, 1.4], lebar: ['Lebar mulut', -0.45, 0.35], buka: ['Buka mulut', 0, 1], bulat: ['Monyongkan bibir', 0, 1], miring: ['Mulut miring', -1.2, 1.2], rapat: ['Rapatkan bibir', 0, 1], gigit: ['Gigit bibir bawah', 0, 1], bibirAtas: ['Angkat bibir atas', 0, 1], lidah: ['Angkat lidah', 0, 1], pipi: ['Angkat pipi', 0, 1], hidung: ['Kerut hidung', 0, 1.5], kepalaX: ['Angguk', -10, 10], kepalaZ: ['Miringkan kepala', -10, 10],
};
const BATAS = { kelopakAtas: [-16, 72], kelopakBawah: [-70, 24], pandangX: [-26, 26], pandangY: [-20, 20], alisNaik: [-1.1, 1.5], alisMiring: [-1.6, 1.6], senyum: [-1.4, 1.3], lebar: [0.4, 1.3], buka: [0, 1.05], bulat: [0, 1], gigi: [0, 1], gigiBawah: [0, 1], lidah: [0, 1], gigit: [0, 1], rapat: [0, 1], bibirAtas: [0, 1] };
export const jepitEkspresi = (e) => { for (const k in BATAS) e[k] = Math.min(BATAS[k][1], Math.max(BATAS[k][0], e[k])); return e; };
export const ambilEkspresi = (id, muka) => { const { label, hidup, ...e } = EKSPRESI[id] ?? EKSPRESI.datar, o = { ...DASAR, ...e }; for (const k in muka) if (k in o) o[k] += muka[k]; if (muka?.buka > 0.2 && !o.gigi && !o.bulat) o.gigi = 0.8; return muka ? jepitEkspresi(o) : o; };

/* ---------- gerak halus: tiap kelompok otot punya kecepatan sendiri (mata dulu, lalu alis, lalu mulut) ---------- */
const LAJU = { kelopakAtas: 430, kelopakBawah: 300, kelopakMiring: 260, belalak: 300, pupil: 90, pandangX: 700, pandangY: 700, alisNaik: 210, alisMiring: 190, alisLengkung: 190, alisBeda: 170, kepalaX: 45, kepalaY: 45, kepalaZ: 40 };
export class PegasMuka {
  constructor(e) { this.x = { ...e }; this.v = Object.fromEntries(Object.keys(DASAR).map((k) => [k, 0])); }
  langsung(e) { Object.assign(this.x, e); for (const k in this.v) this.v[k] = 0; }
  maju(ke, dt) { const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (const k in this.v) { const K = LAJU[k] ?? 135, c = 2 * Math.sqrt(K) * (k in LAJU ? 0.82 : 0.76); for (let i = 0; i < n; i++) { this.v[k] += ((ke[k] - this.x[k]) * K - this.v[k] * c) * h; this.x[k] += this.v[k] * h; } } }
}
const acak = (n) => { const x = S(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
// kedipan & lirikan acak tapi tetap (waktu sama = hasil sama)
export function kedipPada(t) { const L = 3.4, n = Math.floor(t / L), a = (n + 0.25 + 0.6 * acak(n)) * L, satu = (s) => { const d = t - s; return d < 0 || d > 0.22 ? 0 : d < 0.07 ? d / 0.07 : d < 0.1 ? 1 : 1 - (d - 0.1) / 0.12; }; return Math.max(satu(a), acak(n + 77) < 0.22 ? satu(a + 0.27) : 0); }
export function lirikPada(t) { const L = 1.35, n = Math.floor(t / L), T = (k) => (acak(k) < 0.5 ? [0, 0] : [(acak(k + 9) - 0.5) * 13, (acak(k + 5) - 0.5) * 7]), f = Math.min(1, ((t / L - n) * L) / 0.06), a = T(n - 1), b = T(n); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
