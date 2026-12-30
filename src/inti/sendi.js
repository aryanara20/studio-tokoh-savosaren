// Atur Sendi: geseran sudut (derajat) di atas pose dasar, dengan batas wajar. Simetris: nilai sama = gerak cermin.
import * as THREE from 'three';
const ayun = 'Depan / belakang', buka = 'Buka / tutup', pilin = 'Putar', tunduk = 'Tunduk / dongak', tengok = 'Tengok', miring = 'Miring';
// sumbu: [label, min, maks] untuk x, y, z; null = sendi tidak bergerak ke arah itu
export const SENDI = { kepala: { label: 'Kepala', s: [[tunduk, -30, 30], [tengok, -55, 55], [miring, -25, 25]] }, leher: { label: 'Leher', s: [[tunduk, -15, 15], [tengok, -20, 20], [miring, -12, 12]] }, dada: { label: 'Dada', s: [[tunduk, -14, 20], [tengok, -20, 20], [miring, -14, 14]] }, torso: { label: 'Pinggang', s: [[tunduk, -18, 30], [tengok, -35, 35], [miring, -20, 20]] }, pinggul: { label: 'Pinggul', s: [[tunduk, -12, 15], [tengok, -40, 40], [miring, -10, 10]] } };
for (const [k, n] of [['kiri', 'kiri'], ['kanan', 'kanan']]) Object.assign(SENDI, {
  [`lengan_atas_${k}`]: { label: `Bahu ${n}`, s: [[ayun, -110, 45], [pilin, -60, 60], [buka, -15, 95]] },
  [`lengan_bawah_${k}`]: { label: `Siku ${n}`, s: [['Tekuk', -120, 60], [pilin, -60, 60], null], engsel: [-138, 0] },
  [`tangan_${k}`]: { label: `Pergelangan ${n}`, s: [[ayun, -45, 45], [pilin, -50, 50], [miring, -45, 45]] },
  [`paha_${k}`]: { label: `Paha ${n}`, s: [[ayun, -55, 25], [pilin, -20, 20], [buka, -4, 16]] },
  [`betis_${k}`]: { label: `Lutut ${n}`, s: [['Tekuk', -60, 95], null, null], engsel: [0, 125] },
  [`kaki_${k}`]: { label: `Mata kaki ${n}`, s: [[ayun, -25, 30], [pilin, -20, 20], null] },
  [`jari_kaki_${k}`]: { label: `Jari kaki ${n}`, s: [['Tekuk', -40, 25], null, null] },
  [`bahu_${k}`]: { label: `Tulang belikat ${n}`, s: [null, ['Maju / mundur', -18, 18], ['Naik / turun', -8, 25]] },
});
for (const n of ['kiri', 'kanan']) for (const [j, L] of [['jempol', 'Jempol'], ['telunjuk', 'Telunjuk'], ['tengah', 'Jari tengah'], ['manis', 'Jari manis'], ['kelingking', 'Kelingking']]) for (const [r, R] of [[1, 'pangkal'], [2, 'tengah'], [3, 'ujung']]) SENDI[`jari_${j}_${r}_${n}`] = { label: `${L} ${R} ${n}`, jari: true, s: [r === 1 ? ['Renggang', -18, 18] : null, null, ['Tekuk', -95, 25]] };
const E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), M = new THREE.Matrix4(), rad = Math.PI / 180, batas = (v, a, b) => Math.min(b, Math.max(a, v));
export function terapkanGeser(tokoh, geser) {
  const { rig: { tulang: T }, akar, ukuran: u } = tokoh; let kaki = false; const sol = () => { // titik sol terendah kedua kaki
    akar.updateMatrixWorld(true); M.copy(akar.matrixWorld).invert(); let y = 1e9; for (const k of ['kiri', 'kanan']) for (const z of [-0.07, 0.115]) y = Math.min(y, P.set(0, -u.mataKaki, z * u.t.ukuranKaki).applyMatrix4(T[`kaki_${k}`].matrixWorld).applyMatrix4(M).y); return y; };
  const ada = Object.entries(geser).filter(([k, v]) => SENDI[k] && v.some((x) => x)); if (!ada.length) return;
  const ubahKaki = ada.some(([k]) => /^(pinggul|paha|betis|kaki)/.test(k)), y0 = ubahKaki ? sol() : 0;
  for (const [k, v] of ada) {
    const d = SENDI[k], s = k.endsWith('_kanan') ? -1 : 1, [x, y, z] = v.map((n, i) => (d.s[i] ? batas(n, d.s[i][1], d.s[i][2]) * rad : 0)), b = T[k].quaternion;
    if (d.engsel) { // siku & lutut: satu engsel, sudut akhir selalu dalam batas
      const a = 2 * Math.atan2(b.x, b.w), t = Math.atan2(Math.sin(a / 2) , Math.cos(a / 2)) * 2, sudut = t > Math.PI ? t - 2 * Math.PI : t < -Math.PI ? t + 2 * Math.PI : t, akhir = batas(sudut / rad + x / rad, ...d.engsel) * rad;
      b.multiply(Q.setFromEuler(E.set(akhir - sudut, 0, 0))).premultiply(Q.setFromEuler(E.set(0, y * s, 0)));
    } else b.premultiply(Q.setFromEuler(E.set(x, y * s, z * s)));
  }
  if (ubahKaki) T.pinggul.position.y += y0 - sol(); // telapak tetap di lantai
}
