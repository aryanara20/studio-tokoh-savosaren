// Teks dialog bahasa Indonesia -> jadwal gerak mulut (viseme), penekanan kata, dan raut per kalimat.
// Tanpa jaringan dan tanpa audio. Teks, kecepatan, dan batas frasa yang sama selalu menghasilkan jadwal yang sama.

// Bentuk mulut. Angkanya memakai bidang yang sama dengan ekspresi (ekspresi.js).
const NOL = { lebar: 0.9, buka: 0, bulat: 0, senyum: 0, gigi: 0, gigiBawah: 0, lidah: 0, gigit: 0, rapat: 0, bibirAtas: 0 };
export const VISEME = {
  A: { label: 'A', lebar: 0.96, buka: 1, gigi: 0.7, gigiBawah: 0.25, lidah: 0.1 },
  I: { label: 'I, Y', lebar: 1.16, buka: 0.32, gigi: 1, gigiBawah: 0.45, senyum: 0.28, lidah: 0.3 },
  U: { label: 'U, W', lebar: 0.44, buka: 0.4, bulat: 1 },
  E: { label: 'E (enak)', lebar: 1.08, buka: 0.6, gigi: 0.95, gigiBawah: 0.3, senyum: 0.15, lidah: 0.25 },
  EH: { label: 'E (emas)', lebar: 0.86, buka: 0.44, gigi: 0.55, lidah: 0.2 },
  O: { label: 'O', lebar: 0.6, buka: 0.82, bulat: 0.9 },
  MBP: { label: 'M, B, P', lebar: 0.88, rapat: 1 },
  FV: { label: 'F, V', lebar: 0.9, buka: 0.3, gigi: 1, gigit: 1, bibirAtas: 0.9 },
  TDNL: { label: 'T, D, N, L', lebar: 0.94, buka: 0.4, gigi: 0.8, lidah: 1 },
  S: { label: 'S, C, J, Z', lebar: 1.04, buka: 0.34, gigi: 0.85, gigiBawah: 1, bibirAtas: 0.25 },
  K: { label: 'K, G, NG', lebar: 0.88, buka: 0.42, gigi: 0.45, lidah: 0.45 },
  R: { label: 'R', lebar: 0.8, buka: 0.4, bulat: 0.25, gigi: 0.7, lidah: 0.8 },
};
for (const k in VISEME) VISEME[k] = { ...NOL, ...VISEME[k] };
export const BIDANG_MULUT = Object.keys(NOL);

/* ---------- 1. teks -> kata yang dibaca ---------- */
const SATUAN = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan'];
export function terbilang(n) {
  if (n < 10) return SATUAN[n]; if (n === 10) return 'sepuluh'; if (n === 11) return 'sebelas'; if (n < 20) return `${SATUAN[n - 10]} belas`;
  const sisa = (b) => (n % b ? ` ${terbilang(n % b)}` : ''), d = Math.floor;
  if (n < 100) return `${SATUAN[d(n / 10)]} puluh${sisa(10)}`; if (n < 200) return `seratus${sisa(100)}`; if (n < 1e3) return `${SATUAN[d(n / 100)]} ratus${sisa(100)}`;
  if (n < 2e3) return `seribu${sisa(1e3)}`; if (n < 1e6) return `${terbilang(d(n / 1e3))} ribu${sisa(1e3)}`; if (n < 1e9) return `${terbilang(d(n / 1e6))} juta${sisa(1e6)}`; if (n < 1e12) return `${terbilang(d(n / 1e9))} miliar${sisa(1e9)}`;
  return `${terbilang(d(n / 1e12))} triliun${sisa(1e12)}`;
}
const SINGKAT = { yg: 'yang', dgn: 'dengan', utk: 'untuk', krn: 'karena', sdh: 'sudah', blm: 'belum', tdk: 'tidak', gk: 'gak', ga: 'gak', jgn: 'jangan', dll: 'dan lain lain', dsb: 'dan sebagainya', dr: 'dokter', jl: 'jalan', no: 'nomor', tgl: 'tanggal', kg: 'kilogram', km: 'kilometer', cm: 'sentimeter', ok: 'oke', bpk: 'bapak' };
const HURUF = { a: 'a', b: 'be', c: 'ce', d: 'de', e: 'e', f: 'ef', g: 'ge', h: 'ha', i: 'i', j: 'je', k: 'ka', l: 'el', m: 'em', n: 'en', o: 'o', p: 'pe', q: 'ki', r: 'er', s: 'es', t: 'te', u: 'u', v: 'fe', w: 'we', x: 'eks', y: 'ye', z: 'zet' };
const bacaAngka = (s) => { const [b, d] = s.split(','), k = b.replace(/\./g, ''); return (k.length > 15 || (k.length > 1 && k[0] === '0') ? [...k].map((c) => SATUAN[+c]).join(' ') : terbilang(+k)) + (d ? ` koma ${[...d].map((c) => SATUAN[+c]).join(' ')}` : ''); };
function eja(kata, semuaBesar) { // satu potong tulisan -> kata yang diucapkan
  const angka = kata.match(/^(rp\.?)?(\d[\d.]*(?:,\d+)?)(%|[a-z]*)$/i);
  if (angka) return `${bacaAngka(angka[2].replace(/\.$/, ''))}${angka[1] ? ' rupiah' : ''}${angka[3] === '%' ? ' persen' : angka[3] ? ` ${eja(angka[3], true)}` : ''}`;
  const k = kata.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z]/g, ''); if (!k) return '';
  const kecil = k.toLowerCase(); if (!semuaBesar && k.length <= 5 && k === k.toUpperCase() && k.length > 1 && (k.length === 2 || !/[AIUEO]/.test(k))) return [...kecil].map((h) => HURUF[h]).join(' ');
  return SINGKAT[kecil] ?? (/[aiueoy]/.test(kecil) || k.length === 1 ? kecil : /^(h+m+|m+|s+t+)$/.test(kecil) ? kecil : [...kecil].map((h) => HURUF[h]).join(' '));
}
/* Teks -> potongan: { kata, baca, awal, akhir } dan { jeda, tanda }. Petunjuk adegan di dalam kurung tidak diucapkan. */
function potong(teks) {
  const o = [], T = teks.replace(/\([^)]*\)|\[[^\]]*\]/g, (s) => ' '.repeat(s.length)), besar = !/[a-z]/.test(T);
  const jam = T.replace(/\b(\d{1,2})[.:](\d{2})\b(?![.,]?\d)/g, (s, a, b, p) => (/(jam|pukul)\s*$/i.test(T.slice(Math.max(0, p - 8), p)) ? `${a}\u0001${b}` : s)), rx = /(rp\.?\s?)?\d[\d.]*\d(?:,\d+)?%?|(rp\.?\s?)?\d(?:,\d+)?%?|\u0001|[\p{L}\p{M}']+|\.{2,}|…|[.,;:!?\n—–]/giu;
  for (const m of jam.matchAll(rx)) {
    const s = m[0], i = m.index;
    if (s === '\u0001') continue;
    if (/^(\.{2,}|…)$/.test(s)) o.push({ jeda: 0.6, tanda: '…' }); else if (/^[.!?\n]$/.test(s)) { if (s === '.' && SINGKAT[o.at(-1)?.kata?.toLowerCase()] && /^(dr|jl|no|tgl|bpk)$/i.test(o.at(-1).kata)) continue; o.push({ jeda: 0.42, tanda: s }); } else if (/^[,;:—–]$/.test(s)) o.push({ jeda: 0.2, tanda: ',' });
    else { const b = eja(s.replace(/\s/g, ''), besar); if (b) o.push({ kata: s, baca: b, awal: i, akhir: i + s.length }); }
  }
  return o.filter((p, i) => !(p.jeda && (i === 0 || (o[i - 1].jeda && o[i - 1].jeda >= p.jeda)))); // tanda baca beruntun dihitung sekali
}

/* ---------- 2. kata -> bunyi ---------- */
const HIDUP = 'aiueo', KONSONAN = { b: 'MBP', m: 'MBP', p: 'MBP', f: 'FV', v: 'FV', t: 'TDNL', d: 'TDNL', n: 'TDNL', l: 'TDNL', s: 'S', z: 'S', c: 'S', j: 'S', k: 'K', g: 'K', q: 'K', r: 'R', y: 'I', w: 'U' };
const LAMA = { MBP: 0.08, FV: 0.085, TDNL: 0.06, S: 0.085, K: 0.06, R: 0.055, I: 0.06, U: 0.06 };
const PEPET = /^(me(?=[mnlrwy]|ng|ny)|be(?=[rlk])|te(?=[rlmnpk])|ke(?=[^ihk])|se(?=[^iw])|pe(?=[mnlrs])|de(?=ng)|e(?=mp|nam|mas))/; // awalan dan suku pertama yang lazim berbunyi e lemah
export function bunyi(kata) {
  const s = kata.toLowerCase().replace(/x/g, 'ks'), o = []; let i = 0; const lemah = s.match(PEPET)?.[0].indexOf('e') ?? -1;
  while (i < s.length) {
    const c = s[i], dua = s.slice(i, i + 2);
    if (['ng', 'ny', 'sy', 'kh'].includes(dua)) { o.push({ v: dua === 'ng' || dua === 'kh' ? 'K' : 'S', l: dua === 'ng' ? 0.07 : 0.085, h: dua }); i += 2; continue; }
    if (HIDUP.includes(c)) { let n = 1; while (s[i + n] === c) n++; const v = c === 'e' ? (i === lemah || (/^e[lrmn]$/.test(s.slice(i)) && i > 1) ? 'EH' : 'E') : c.toUpperCase(); o.push({ v, l: (v === 'EH' ? 0.075 : 0.108) + Math.min(6, n - 1) * 0.07, vokal: true, h: c }); i += n; continue; }
    if (c === 'h') { const t = s[i + 1], l = o.at(-1); if (HIDUP.includes(t) && t) o.push({ v: t === 'e' ? 'E' : t.toUpperCase(), l: 0.045, h: c, redam: 0.75 }); else if (l?.vokal) l.l += 0.045; else o.push({ v: 'K', l: 0.05, h: c }); i++; continue; } // h meminjam bentuk vokal di dekatnya
    const v = KONSONAN[c]; if (v) { if (o.at(-1)?.h === c) o.at(-1).l += 0.03; else o.push({ v, l: LAMA[v], h: c }); } i++;
  }
  const V = o.filter((b) => b.vokal); if (V.length > 1) { const p = V.at(-2).v === 'EH' ? V.at(-1) : V.at(-2); p.l *= 1.25; p.tekan = true; } else if (V[0]) V[0].tekan = true; // tekanan jatuh di suku kedua dari belakang
  return o;
}

/* ---------- 3. raut per kalimat ---------- */
const RAUT = [
  ['tertawa', /\b(ha(ha)+|he(he)+|hi(hi)+|wk(wk)+|ngakak|lucu|kocak)\b/i], ['kaget', /\b(astaga|waduh|hah|ya ampun|ya allah|masa sih|kok bisa|wah|lho|loh)\b/i],
  ['marah', /\b(marah|kesal|jengkel|geram|kurang ajar|diam|awas|keterlaluan|berani beraninya|jangan pernah|keluar kamu)\b/i], ['sedih', /\b(sedih|maaf|menyesal|kasihan|kecewa|menangis|kehilangan|rindu|kangen|gagal)\b/i],
  ['mengantuk', /\b(ngantuk|mengantuk|capek|lelah|hoam)\b/i], ['bingung', /\b(bingung|heran|kenapa|mengapa|entah|hmm+|kok|gimana|bagaimana)\b/i],
  ['percayaDiri', /\b(tenang saja|serahkan|pasti bisa|yakin|percaya|jelas dong|gampang)\b/i], ['senang', /\b(terima kasih|makasih|senang|selamat|hore|asyik|asik|mantap|halo|hai|mari|syukur|alhamdulillah|enak|bagus)\b/i],
];
export const rautKalimat = (s) => RAUT.find(([, rx]) => rx.test(s))?.[0] ?? null;

/* ---------- 4. jadwal ---------- */
// opsi: kecepatan (1 = wajar), frasa: [[mulai, akhir], ...] detik dari audio, durasi: total detik, raut: true/false
export function susunBicara(teks, { kecepatan = 1, frasa = null, durasi = 0, raut = true } = {}) {
  const P = potong(String(teks ?? '').slice(0, 2000)), B = [], kata = [], R = [], tanya = [], kel = [], asal = []; let t = 0.12, kal = { mulai: t, teks: '' }, fr = null;
  const diam = (l) => { B.push({ v: null, t, l }); t += l; };
  B.push({ v: null, t: 0, l: t });
  const tutupKalimat = (tanda) => { if (kal.teks) { const id = raut ? rautKalimat(kal.teks) : null; R.push({ t: kal.mulai, id }); if (tanda === '?') tanya.push([Math.max(kal.mulai, t - 0.75), t + 0.1]); if (tanda === '!') kel.push([kal.mulai, t]); } kal = { mulai: t, teks: '' }; };
  P.forEach((p, i) => {
    if (p.jeda) { if (fr) { fr.b = t; fr = null; } const v = B.findLast((b) => b.vokal); if (v && B.at(-1).v) { const d = Math.min(0.07, v.l * 0.6); for (let k = B.indexOf(v) + 1; k < B.length; k++) B[k].t += d; v.l += d; t += d; kata.at(-1).b += d; } tutupKalimat(p.tanda === ',' ? null : p.tanda); if (p.tanda === ',') { kal = { ...kal, mulai: R.pop()?.t ?? kal.mulai, teks: P.slice(P.findLastIndex((q, k) => k < i && q.jeda && q.tanda !== ',') + 1, i).filter((q) => q.kata).map((q) => q.kata).join(' ') + ' ' }; } diam(p.jeda); if (!kal.teks) kal.mulai = t; return; }
    if (!fr) { fr = { a: t, b: t }; asal.push(fr); }
    const a = t; for (const w of p.baca.split(' ')) for (const b of bunyi(w)) { B.push({ v: b.v, t, l: b.l, vokal: b.vokal, tekan: b.tekan, k: b.redam ?? 1 }); t += b.l; }
    kata.push({ kata: p.kata, awal: p.awal, akhir: p.akhir, a, b: t }); kal.teks += `${p.kata} `;
  });
  if (fr) fr.b = t; tutupKalimat(''); diam(0.3);
  // waktu mentah -> waktu akhir: kecepatan, total audio, atau batas frasa dari audio
  const mentah = t; let peta = (x) => x / kecepatan;
  if (frasa?.length && asal.length) {
    const F = frasa.length === asal.length ? frasa : [[frasa[0][0], frasa.at(-1)[1]]], A = frasa.length === asal.length ? asal : [{ a: asal[0].a, b: asal.at(-1).b }], K = [[0, Math.max(0, F[0][0] - 0.12)], ...A.flatMap((q, i) => [[q.a, F[i][0]], [q.b, F[i][1]]]), [mentah, F.at(-1)[1] + 0.3]];
    peta = (x) => { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const [p, q] = [K[i], K[i + 1]]; return p[1] + ((x - p[0]) / (q[0] - p[0] || 1)) * (q[1] - p[1]); };
  } else if (durasi > 0) peta = (x) => (x / mentah) * durasi;
  for (const b of B) { const a = peta(b.t), z = peta(b.t + b.l); b.t = a; b.l = z - a; } for (const k of kata) { k.a = peta(k.a); k.b = peta(k.b); } for (const r of R) r.t = peta(r.t); for (const g of [tanya, kel]) for (const q of g) { q[0] = peta(q[0]); q[1] = peta(q[1]); }
  // titik kunci: konsonan bibir ditahan sebentar supaya benar-benar menutup, vokal ditahan di tengahnya
  const K = []; for (const b of B) { const h = b.v === null ? Math.max(0, b.l / 2 - 0.09) : b.v === 'MBP' ? b.l * 0.22 : b.vokal ? b.l * 0.16 : 0, c = b.t + b.l / 2; if (h > 0.004) K.push({ t: c - h, v: b.v, k: b.k ?? 1 }, { t: c + h, v: b.v, k: b.k ?? 1 }); else K.push({ t: c, v: b.v, k: b.k ?? 1 }); }
  return { teks, durasi: peta(mentah), kunci: K, bunyi: B, kata, raut: R, tanya, seru: kel, frasa: asal.length, tekan: B.filter((b) => b.tekan).map((b) => b.t + b.l / 2) };
}

const lembut = (x) => x * x * (3 - 2 * x), puncak = (x, l) => { const u = Math.abs(x) / l; return u < 1 ? lembut(1 - u) : 0; };
// Keadaan mulut pada detik t. w: bobot tiap viseme, diam: sisa milik ekspresi (jumlah keduanya selalu 1).
export function mulutPada(J, t) {
  const K = J.kunci, w = {}; let diam = 0; if (t <= K[0].t || t >= K.at(-1).t) return { w, diam: 1, tekan: 0, alis: 0, kata: null };
  let a = 0, b = K.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (K[m].t <= t) a = m; else b = m; }
  const f = lembut((t - K[a].t) / (K[b].t - K[a].t || 1)); for (const [q, s] of [[K[a], 1 - f], [K[b], f]]) { if (q.v === null) { const dalam = q !== K[0] && q !== K.at(-1) && q.t < J.kunci.at(-1).t - 0.5 && q.t > J.kunci[1].t; if (dalam) { w.MBP = (w.MBP ?? 0) + s * 0.7; diam += s * 0.3; } else diam += s; } else { w[q.v] = (w[q.v] ?? 0) + s * q.k; diam += s * (1 - q.k); } }
  // jeda di tengah kalimat: bibir terkatup, bukan mulut menganga
  let tekan = 0; for (const p of J.tekan) tekan = Math.max(tekan, puncak(t - p, 0.16)); let alis = 0; for (const [p, q] of J.tanya) alis = Math.max(alis, Math.min(1, Math.max(0, (t - p) / 0.25)) * Math.min(1, Math.max(0, (q + 0.25 - t) / 0.25))); for (const [p, q] of J.seru) if (t >= p && t <= q) alis = Math.max(alis, tekan * 0.55);
  return { w, diam, tekan, alis: Math.max(alis, tekan * 0.16), kata: J.kata.find((k) => t >= k.a && t < k.b) ?? null };
}
export const rautPada = (J, t) => { let id = null; for (const r of J.raut) if (r.t - 0.12 <= t) id = r.id; return t > J.durasi ? null : id; };
// Campur mulut bicara ke angka ekspresi. kuat: seberapa lebar mulut bergerak.
export function campurMulut(e, m, kuat = 1) {
  const o = {}; for (const k of BIDANG_MULUT) o[k] = (e[k] ?? 0) * m.diam;
  for (const v in m.w) for (const k of BIDANG_MULUT) o[k] += m.w[v] * (VISEME[v][k] * (k === 'buka' ? kuat * (0.94 + 0.1 * m.tekan) : 1) + (k === 'senyum' ? e.senyum * 0.5 : 0));
  Object.assign(e, o); e.miring *= campur1(0.5, 1, m.diam); e.alisNaik += m.alis * 0.45; return e;
}
const campur1 = (a, b, t) => a + (b - a) * t;

// Batas frasa dari audio (Float32Array satu kanal): bagian bersuara yang dipisahkan hening paling sedikit 0,16 detik.
export function frasaDariAudio(data, laju, hening = 0.16) {
  const n = Math.round(laju * 0.02), E = []; let maks = 0; for (let i = 0; i + n <= data.length; i += n) { let s = 0; for (let k = 0; k < n; k++) s += data[i + k] ** 2; const e = Math.sqrt(s / n); E.push(e); maks = Math.max(maks, e); }
  const o = [], batas = Math.max(maks * 0.09, 0.0015); let a = -1, akhir = -1; E.forEach((e, i) => { if (e < batas) return; if (a < 0) a = i; else if ((i - akhir) * 0.02 > hening) { o.push([a * 0.02, (akhir + 1) * 0.02]); a = i; } akhir = i; });
  if (a >= 0) o.push([a * 0.02, (akhir + 1) * 0.02]); return o.filter(([p, q]) => q - p > 0.05);
}
// Jadwal ringkas untuk game: mesin game memutar viseme sesuai waktunya.
export const jadwalJSON = (J) => ({ skema: 'savosaren.bicara/1', teks: J.teks, durasi: +J.durasi.toFixed(3), viseme: J.kunci.map((k) => [+k.t.toFixed(3), k.v ?? 'diam']), kata: J.kata.map((k) => [+k.a.toFixed(3), +k.b.toFixed(3), k.kata]), raut: J.raut.filter((r) => r.id).map((r) => [+r.t.toFixed(3), r.id]) });
