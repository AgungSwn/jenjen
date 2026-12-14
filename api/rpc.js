/**
 * Satu pintu untuk semua panggilan dari halaman (pengganti google.script.run).
 * POST /api/rpc  { fn: "namaFungsi", args: [...] }  ->  { ok: true, data } | { ok: false, error }
 */
import * as toko from '../lib/toko.js';

const BOLEH = [
  'getDataToko', 'cekVoucher', 'kirimPesanan', 'getStatusPesanan',
  'adminLogin', 'adminLogout', 'adminDaftarProduk', 'adminSimpanProduk', 'adminUbahCepat',
  'adminHapusProduk', 'adminUnggahFoto', 'getUrlToko',
  'adminDaftarPesanan', 'adminUbahStatusPesanan', 'adminImpor',
  'adminAmbilPengaturan', 'adminSimpanPengaturan',
  'daftarPelanggan', 'masukPelanggan', 'ubahPelanggan', 'adminDaftarPelanggan',
  'adminSimpanPembelian', 'adminDaftarPembelian', 'adminHapusPembelian', 'adminLaporan', 'adminDashboard', 'adminSimpanPemasok',
  'adminDaftarBanner', 'adminSimpanBanner', 'adminUbahBanner', 'adminHapusBanner', 'adminUrutBanner'
];


export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Metode tidak diizinkan.' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const fn = body && body.fn;
  const args = Array.isArray(body && body.args) ? body.args : [];
  if (BOLEH.indexOf(fn) < 0) return res.status(404).json({ ok: false, error: 'Fungsi tidak dikenal.' });
  try {
    if (fn === 'adminLogin') {
      const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      args[1] = ip;
    }
    const data = await toko[fn](...args);
    res.status(200).json({ ok: true, data: data === undefined ? null : data });
  } catch (e) {
    const pengguna = e instanceof toko.GalatPengguna;
    if (!pengguna) console.error(fn, e);
    res.status(200).json({ ok: false, error: pengguna ? e.message : 'Terjadi gangguan di server. Coba lagi sebentar.' });
  }
}
