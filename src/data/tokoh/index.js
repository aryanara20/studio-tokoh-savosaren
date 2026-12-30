// Daftar tokoh bawaan Studio Tokoh SAVOSAREN (7 tokoh beragam gender, usia, tinggi & postur + Bu Ratmi legasi).
import buRatmi from './bu-ratmi.json';
import masBambang from './mas-bambang.json';
import bangJaka from './bang-jaka.json';
import nadia from './nadia.json';
import pakKarto from './pak-karto.json';
import drSinta from './dr-sinta.json';
import mbahDarmo from './mbah-darmo.json';
import rara from './rara.json';

// Tokoh buatan agent lewat MCP: berkas JSON di folder aset/tokoh, langsung muncul di perpustakaan.
const dariAset = Object.values(import.meta.glob('../../../aset/tokoh/*.json', { eager: true, import: 'default' }));

export const TOKOH_BAWAAN = [
  buRatmi,
  masBambang,
  bangJaka,
  nadia,
  pakKarto,
  drSinta,
  mbahDarmo,
  rara,
  ...dariAset,
];

export const PETA_BAWAAN = Object.fromEntries(TOKOH_BAWAAN.map((t) => [t.id, t]));
export const BAKU_UTAMA = buRatmi;
