// Tab Bicara: teks dialog -> mulut dan raut. Suara boleh dari komputer, dari rekaman sendiri, atau tanpa suara.
import { susunBicara, frasaDariAudio, jadwalJSON, VISEME } from './inti/bicara.js';

const el = (tag, isi = {}, ...anak) => { const e = document.createElement(tag); for (const k in isi) k in e ? (e[k] = isi[k]) : e.setAttribute(k, isi[k]); e.append(...anak); return e; };
const CONTOH = 'Selamat pagi, Mas! Baksonya masih ada? Waduh, jangan sampai habis ya.';

export function buatBicara({ resep, pemutar, kabar, unduhkan, saatBerubah, slugId }) {
  const D = { teks: CONTOH, kecepatan: 1, kuat: 1, raut: true, suara: true, frasa: null }, rasio = new Map(); // rasio: laju tiap suara komputer, dipelajari dari pemutaran sebelumnya
  let audio = null, namaAudio = '', totalAudio = 0, elKata = null, spans = [], kini = -1, giliran = 0, jadwalTeks = '';
  const synth = globalThis.speechSynthesis, suaraID = () => synth?.getVoices().find((s) => /^id([-_]|$)/i.test(s.lang)) ?? null; synth?.addEventListener?.('voiceschanged', () => {});
  const opsi = () => ({ kecepatan: D.kecepatan, kuat: D.kuat, raut: D.raut, frasa: D.frasa }), jadwal = () => susunBicara(D.teks, opsi());

  function hentikan() { giliran++; synth?.cancel(); audio?.pause(); pemutar.diam(); tandai(-1); segarTombol(); }
  function putar() {
    if (!D.teks.trim()) { kabar('Tulis dialognya dulu.'); return; } hentikan(); const no = giliran, J = pemutar.bicara(D.teks, opsi()); jadwalTeks = D.teks; isiKata();
    if (audio) { audio.currentTime = 0; pemutar.dialog.jam = () => audio.currentTime; audio.onended = () => { if (no === giliran) { const mulai = performance.now(), t = audio.duration; if (pemutar.dialog) pemutar.dialog.jam = () => t + (performance.now() - mulai) / 1000; } }; audio.play().catch(() => { kabar('Rekaman tidak bisa diputar di browser ini.'); hentikan(); }); segarTombol(); return; }
    const s = D.suara && suaraID();
    if (D.suara && !s) kabar('Diputar tanpa suara: tidak ada suara Indonesia di browser ini');
    if (s) { // jam mulut mengikuti suara: dimulai saat suara keluar, diluruskan di tiap awal kata bila browser memberitahukannya
      const u = new SpeechSynthesisUtterance(D.teks.replace(/\([^)]*\)|\[[^\]]*\]/g, (x) => ' '.repeat(x.length))), a = J.kata[0]?.a ?? 0, akhir = J.kata.at(-1)?.b ?? J.durasi; u.voice = s; u.lang = s.lang; u.rate = D.kecepatan;
      let dasar = 0, sejak = 0, laju = rasio.get(s.name) ?? 1, mulai = 0, adaKata = false, tutup = false; pemutar.dialog.jam = () => (sejak ? dasar + ((performance.now() - sejak) / 1000) * (tutup ? 1 : laju) : 0);
      u.onstart = () => { if (no === giliran) { dasar = a; sejak = mulai = performance.now(); } };
      u.onboundary = (e) => { if (no !== giliran || e.name === 'sentence') return; const k = J.kata.find((q) => q.akhir > e.charIndex); if (!k) return; adaKata = true; dasar = k.a; sejak = performance.now(); };
      u.onend = () => { if (no !== giliran || !mulai) return; const lama = (performance.now() - mulai) / 1000; if (!adaKata && lama > 0.4) rasio.set(s.name, Math.min(2, Math.max(0.5, (akhir - a) / lama))); dasar = Math.max(akhir, pemutar.dialog?.t ?? 0); sejak = performance.now(); tutup = true; };
      u.onerror = (e) => { if (no === giliran && e.error !== 'canceled' && e.error !== 'interrupted') { kabar('Suara komputer gagal, diputar tanpa suara'); if (pemutar.dialog) { pemutar.dialog.jam = null; } } }; synth.speak(u);
      setTimeout(() => { if (no === giliran && !sejak && pemutar.dialog) { synth.cancel(); pemutar.dialog.jam = null; kabar('Suara komputer gagal, diputar tanpa suara'); } }, 4000);
    }
    segarTombol();
  }

  /* kata yang sedang diucapkan ditandai */
  function isiKata() { if (!elKata) return; kini = -1; const J = jadwal(); spans = J.kata.map((k) => el('span', {}, k.kata)); elKata.replaceChildren(...(spans.length ? spans.flatMap((s) => [s, ' ']) : [el('span', { className: 'petunjuk' }, 'Belum ada kata yang bisa diucapkan.')])); const f = D.frasa ? ` · ${D.frasa.length} bagian suara, ${J.frasa} bagian teks` : ''; info?.replaceChildren(`${J.kata.length} kata · ${J.durasi.toFixed(1).replace('.', ',')} detik${f}`); }
  function tandai(i) { if (i === kini) return; spans[kini]?.classList.remove('diucap'); spans[i]?.classList.add('diucap'); kini = i; }
  let tombol = null, info = null; const segarTombol = () => { if (tombol) tombol.textContent = pemutar.dialog ? 'Berhenti' : 'Putar dialog'; };
  pemutar.selesaiBicara = () => { tandai(-1); segarTombol(); };
  const tiapBingkai = () => { const d = pemutar.dialog; if (d && !d.tahan && elKata?.isConnected && jadwalTeks === D.teks) tandai(d.jadwal.kata.findIndex((k) => d.t >= k.a && d.t < k.b)); };

  async function pakaiRekaman(f) {
    if (!f) return; try {
      const C = new (window.AudioContext ?? window.webkitAudioContext)(), b = await C.decodeAudioData(await f.arrayBuffer()), F = frasaDariAudio(b.getChannelData(0), b.sampleRate); C.close(); if (!F.length) { kabar('Rekaman itu sunyi. Pakai rekaman lain.'); return; }
      lepasRekaman(); audio = new Audio(URL.createObjectURL(f)); namaAudio = f.name; totalAudio = b.duration; D.frasa = cocokkan(F, susunBicara(D.teks).frasa); kabar(`Rekaman dipakai: ${b.duration.toFixed(1).replace('.', ',')} detik`);
    } catch (e) { console.warn(e); kabar('Berkas suara itu tidak bisa dibaca.'); }
  }
  // jeda di suara bisa lebih banyak daripada tanda baca: gabungkan dulu bagian yang jaraknya paling pendek
  function cocokkan(F, n) { const o = F.map((q) => [...q]); while (n > 0 && o.length > n) { let m = 0; for (let i = 1; i < o.length - 1; i++) if (o[i + 1][0] - o[i][1] < o[m + 1][0] - o[m][1]) m = i; o[m][1] = o[m + 1][1]; o.splice(m + 1, 1); } return o; }
  function lepasRekaman() { if (audio) { audio.pause(); URL.revokeObjectURL(audio.src); } audio = null; namaAudio = ''; D.frasa = null; }

  function gambar(wadah) {
    const R = resep(), area = el('textarea', { id: 'teks-dialog', rows: 4, maxLength: 2000, value: D.teks, placeholder: 'Tulis dialog tokoh di sini…', oninput: () => { D.teks = area.value; if (audio) lepasRekaman(); isiKata(); } });
    const geser = (id, label, k, a, b, tulis) => { const o = el('output', {}, tulis(D[k])), i = el('input', { type: 'range', id, min: a, max: b, step: 0.05, value: D[k], oninput: () => { D[k] = +i.value; o.textContent = tulis(D[k]); if (pemutar.dialog && k === 'kuat') pemutar.dialog.kuat = D.kuat; isiKata(); } }); return el('div', { className: 'baris' }, el('label', { htmlFor: id }, label, o), i); };
    const centang = (id, label, k) => el('div', { className: 'baris datar' }, el('label', { htmlFor: id }, label), el('input', { type: 'checkbox', id, checked: D[k], onchange: (e) => { D[k] = e.target.checked; isiKata(); } })), kali = (v) => `${v.toFixed(2).replace('.', ',')}x`;
    tombol = el('button', { type: 'button', id: 'putar-dialog', className: 'utama', onclick: () => (pemutar.dialog ? hentikan() : putar()) }); elKata = el('p', { className: 'kata-dialog', 'aria-live': 'off' }); info = el('p', { className: 'petunjuk', id: 'info-dialog' });
    const berkas = el('input', { type: 'file', id: 'rekaman', accept: 'audio/*', hidden: true, onchange: async () => { hentikan(); await pakaiRekaman(berkas.files[0]); ulang(); } }), nama = el('input', { type: 'text', id: 'nama-dialog', maxLength: 40, placeholder: 'Nama dialog…' }), ulang = () => { wadah.replaceChildren(); gambar(wadah); };
    wadah.append(el('p', { className: 'petunjuk' }, 'Mulut mengikuti bunyi tiap suku kata. Petunjuk dalam (kurung) tidak diucapkan.'), area, elKata, info, el('div', { className: 'dua' }, tombol, el('button', { type: 'button', id: 'unduh-jadwal', onclick: () => unduhkan(`${R.id}-${slugId(nama.value.trim() || 'dialog', [])}-mulut.json`, new Blob([JSON.stringify({ tokoh: R.id, ...jadwalJSON(jadwal()) })], { type: 'application/json' })) }, 'Unduh jadwal mulut')),
      ...(audio ? [] : [geser('laju-dialog', 'Kecepatan bicara', 'kecepatan', 0.6, 1.6, kali)]), geser('kuat-dialog', 'Lebar gerak mulut', 'kuat', 0.5, 1.4, kali), centang('raut-dialog', 'Raut mengikuti isi kalimat', 'raut'), ...(audio ? [] : [centang('suara-dialog', 'Bacakan dengan suara komputer', 'suara')]),
      audio ? el('div', { className: 'baris datar' }, el('span', {}, namaAudio, el('small', {}, ` ${totalAudio.toFixed(1).replace('.', ',')} detik`)), el('button', { type: 'button', onclick: () => { hentikan(); lepasRekaman(); ulang(); } }, 'Lepas')) : el('div', { className: 'dua' }, el('button', { type: 'button', onclick: () => berkas.click() }, 'Pakai rekaman suara')), berkas,
      el('form', { className: 'simpan-pose', onsubmit: (e) => { e.preventDefault(); if (!nama.value.trim()) { nama.focus(); return; } if (!jadwal().kata.length) { kabar('Tulis dialognya dulu.'); return; } R.dialog = (R.dialog ?? []).slice(0, 59); R.dialog.push({ id: `dialog-${slugId(nama.value.trim(), R.dialog.map((d) => d.id.replace('dialog-', '')))}`, nama: nama.value.trim(), teks: D.teks, kecepatan: D.kecepatan, kuat: D.kuat, raut: D.raut, ekspresi: R.ekspresi, frasa: D.frasa }); saatBerubah(); kabar('Dialog disimpan. Ikut menjadi klip di GLB.'); ulang(); } }, nama, el('button', { type: 'submit' }, 'Simpan dialog')));
    if (R.dialog?.length) wadah.append(el('h3', {}, 'Dialog tersimpan'), ...R.dialog.map((d) => el('div', { className: 'baris datar' }, el('span', {}, d.nama, el('small', {}, ` ${d.teks.slice(0, 34)}${d.teks.length > 34 ? '…' : ''}`)), el('span', { className: 'aksi-dialog' }, el('button', { type: 'button', onclick: () => { hentikan(); lepasRekaman(); Object.assign(D, { teks: d.teks, kecepatan: d.kecepatan, kuat: d.kuat, raut: d.raut, frasa: d.frasa }); ulang(); putar(); } }, 'Putar'), el('button', { type: 'button', 'aria-label': `Hapus dialog ${d.nama}`, onclick: () => { R.dialog = R.dialog.filter((q) => q !== d); saatBerubah(); ulang(); } }, 'Hapus')))));
    const uji = (v) => { hentikan(); pemutar.bicara({ teks: '', durasi: 1.1, kunci: [{ t: 0, v: null, k: 1 }, { t: 0.22, v, k: 1 }, { t: 0.8, v, k: 1 }, { t: 1.1, v: null, k: 1 }], bunyi: [], kata: [], raut: [], tanya: [], seru: [], tekan: [] }, { kuat: D.kuat }); };
    wadah.append(el('h3', {}, 'Coba bentuk mulut'), el('div', { className: 'chip-mulut' }, ...Object.entries(VISEME).map(([k, v]) => el('button', { type: 'button', onclick: () => uji(k) }, v.label)))); isiKata(); segarTombol();
  }
  return { gambar, putar, hentikan, tiapBingkai, isi(teks) { hentikan(); lepasRekaman(); D.teks = teks; }, pakaiRekaman, keadaan: () => D };
}
