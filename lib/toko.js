/**
 * JENJEN SNACK — logika toko (versi Vercel + Neon).
 * Nama fungsi sama dengan Code.gs lama, jadi halaman toko dan admin
 * tetap memanggil google.script.run.namaFungsi(...) lewat public/gas-shim.js.
 */
import crypto from 'node:crypto';
import { q, tx } from './db.js';

export class GalatPengguna extends Error {}
const galat = (m) => new GalatPengguna(m);

const LABEL = ['Terlaris', 'Baru', 'Promo'];
const STATUS = ['Baru', 'Dibayar', 'Diproses', 'Dikirim', 'Selesai', 'Batal'];

/* ========================= BANTUAN ========================= */

export function benar_(v) { return v === true || String(v).trim().toUpperCase() === 'TRUE'; }

export function urlFoto_(url) {
  url = String(url || '').trim();
  if (!url) return '';
  const cocok = url.match(/\/d\/([a-zA-Z0-9_-]{20,})/) || url.match(/[?&]id=([a-zA-Z0-9_-]{20,})/);
  if (url.indexOf('drive.google.com') > -1 && cocok) return 'https://lh3.googleusercontent.com/d/' + cocok[1];
  return url;
}

export function normalisasiWa_(no) {
  let a = String(no || '').replace(/\D/g, '');
  if (a.indexOf('0') === 0) a = '62' + a.substring(1);
  return a;
}

export function rupiah_(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function jakarta_(d, pola) {
  const f = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta', year: '2-digit', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  }).formatToParts(d).reduce((o, p) => (o[p.type] = p.value, o), {});
  return pola.replace('yy', f.year).replace('MM', f.month).replace('dd', f.day)
    .replace('HH', f.hour === '24' ? '00' : f.hour).replace('mm', f.minute).replace('ss', f.second);
}

/* ========================= BACA DATA ========================= */

async function getPengaturan_() {
  const rows = await q('SELECT kunci, nilai FROM pengaturan');
  const hasil = {};
  rows.forEach((b) => { hasil[b.kunci] = b.nilai; });
  hasil.whatsapp = normalisasiWa_(hasil.whatsapp);
  return hasil;
}

function bentukProduk_(b) {
  const harga = Number(b.harga) || 0;
  const coret = Number(b.harga_coret) || 0;
  return {
    id: b.id, nama: b.nama, kategori: b.kategori || 'Lainnya', harga, stok: Number(b.stok) || 0,
    fotoAsli: b.foto || '', foto: urlFoto_(b.foto), deskripsi: b.deskripsi || '', aktif: !!b.aktif,
    label: b.label || '', hargaCoret: coret > harga ? coret : 0, hargaModal: Number(b.harga_modal) || 0
  };
}

async function getProduk_(semua) {
  const rows = await q('SELECT * FROM produk' + (semua ? '' : ' WHERE aktif') + ' ORDER BY urutan, id');
  return rows.map(bentukProduk_);
}

async function getBanner_() {
  const rows = await q(`SELECT judul, subjudul, gambar, label, link FROM banner
                        WHERE aktif AND (judul <> '' OR gambar <> '')
                          AND (mulai IS NULL OR mulai <= (now() AT TIME ZONE 'Asia/Jakarta')::date)
                          AND (sampai IS NULL OR sampai >= (now() AT TIME ZONE 'Asia/Jakarta')::date)
                        ORDER BY urutan, id`);
  return rows.map((b) => ({ judul: b.judul, subjudul: b.subjudul, gambar: urlFoto_(b.gambar), label: b.label || '', link: linkBanner_(b.link) }));
}

/** Link banner: "produk:P001" (buka detail produk) atau alamat http(s)/wa.me. Selain itu diabaikan. */
export function linkBanner_(v) {
  v = String(v || '').trim();
  if (/^produk:[A-Za-z0-9_-]{1,40}$/.test(v)) return v;
  if (/^wa\.me\//i.test(v)) v = 'https://' + v;
  if (/^https?:\/\/[^\s<>"']+$/i.test(v)) return v.slice(0, 500);
  return '';
}

async function getOngkir_() {
  const rows = await q('SELECT wilayah, ongkir, keterangan FROM ongkir ORDER BY id');
  return rows.map((b) => ({ wilayah: b.wilayah, ongkir: Number(b.ongkir), ket: b.keterangan || '' }));
}

function getMetodeBayar_(p) {
  const m = [];
  if (String(p.bayar_transfer || '').trim()) m.push({ kode: 'Transfer', nama: 'Transfer Bank', info: String(p.bayar_transfer).trim() });
  if (String(p.bayar_qris_url || '').trim()) m.push({ kode: 'QRIS', nama: 'QRIS', info: 'Scan QRIS di bawah ini, lalu kirim bukti bayar lewat WhatsApp.', gambar: urlFoto_(p.bayar_qris_url) });
  if (benar_(p.bayar_cod)) m.push({ kode: 'COD', nama: 'Bayar di tempat (COD)', info: 'Bayar tunai saat pesanan diterima.' });
  return m;
}

export async function getDataToko() {
  const [p, produk, banner, ongkir] = await Promise.all([getPengaturan_(), getProduk_(false), getBanner_(), getOngkir_()]);
  produk.forEach((x) => { delete x.fotoAsli; delete x.hargaModal; });
  return {
    pengaturan: {
      nama_toko: p.nama_toko, alamat: p.alamat, jam_buka: p.jam_buka, info_ongkir: p.info_ongkir,
      whatsapp: p.whatsapp,
      minimal_order: Number(p.minimal_order) || 0,
      gratis_ongkir_min: Number(p.gratis_ongkir_min) || 0,
      gratis_ongkir_wilayah: String(p.gratis_ongkir_wilayah || '')
    },
    produk, banner, ongkir,
    pembayaran: getMetodeBayar_(p)
  };
}

/* ====================== VOUCHER & ONGKIR ====================== */

export async function cekVoucher(kode, subtotal) {
  const v = await hitungVoucher_(kode, Number(subtotal) || 0);
  return { kode: v.kode, diskon: v.diskon, pesan: v.pesan };
}

async function hitungVoucher_(kode, subtotal) {
  kode = String(kode || '').trim().toUpperCase();
  if (!kode) return { kode: '', diskon: 0 };
  const rows = await q('SELECT *, (berlaku_sampai IS NOT NULL AND berlaku_sampai < (now() AT TIME ZONE \'Asia/Jakarta\')::date) AS lewat FROM voucher WHERE upper(kode) = $1', [kode]);
  const b = rows[0];
  if (!b) throw galat('Kode voucher tidak ditemukan.');
  if (!b.aktif) throw galat('Kode voucher tidak aktif.');
  if (b.lewat) throw galat('Kode voucher sudah kedaluwarsa.');
  if (b.kuota > 0 && b.terpakai >= b.kuota) throw galat('Kuota voucher sudah habis.');
  if (subtotal < b.minimal_belanja) throw galat('Voucher ' + kode + ' berlaku untuk belanja min. Rp' + rupiah_(b.minimal_belanja) + '.');
  let diskon = b.tipe === 'persen' ? subtotal * (Number(b.nilai) || 0) / 100 : Number(b.nilai) || 0;
  if (b.maks_diskon > 0) diskon = Math.min(diskon, b.maks_diskon);
  diskon = Math.min(Math.round(diskon), subtotal);
  return { kode: b.kode, diskon, pesan: 'Hemat Rp' + rupiah_(diskon) };
}

async function hitungOngkir_(wilayah, subtotalSetelahDiskon, p) {
  const d = (await getOngkir_()).find((x) => x.wilayah === wilayah);
  if (!d) throw galat('Pilih wilayah pengiriman.');
  let o = d.ongkir;
  const min = Number(p.gratis_ongkir_min) || 0;
  const wil = String(p.gratis_ongkir_wilayah || '').split(',').map((s) => s.trim()).filter(String);
  if (o > 0 && min > 0 && subtotalSetelahDiskon >= min && (!wil.length || wil.indexOf(wilayah) > -1)) o = 0;
  return o; // -1 = dikonfirmasi lewat WA
}

/* ========================== PESANAN =========================== */

export async function kirimPesanan(data) {
  data = data || {};
  const nama = String(data.nama || '').trim().slice(0, 100);
  const hp = String(data.hp || '').trim();
  const alamat = String(data.alamat || '').trim().slice(0, 500);
  const catatan = String(data.catatan || '').trim().slice(0, 500);
  const wilayah = String(data.wilayah || '').trim();
  const bayar = String(data.bayar || '').trim();
  const items = Array.isArray(data.items) ? data.items : [];

  if (!nama || !hp || !alamat) throw galat('Nama, nomor HP, dan alamat wajib diisi.');
  if (!/^[0-9+\-\s]{8,16}$/.test(hp)) throw galat('Nomor HP tidak valid.');
  if (!items.length || items.length > 100) throw galat('Keranjang masih kosong.');

  const p = await getPengaturan_();
  let pelanggan = null;
  if (data.pelanggan) {
    const pr = await q('SELECT id, lat, lng, maps FROM pelanggan WHERE token = $1', [String(data.pelanggan)]);
    pelanggan = pr[0] || null;
  }
  const lokasi = pelanggan ? linkMaps_(pelanggan.lat, pelanggan.lng, pelanggan.maps) : '';
  const metode = getMetodeBayar_(p).find((m) => m.kode === bayar);
  if (!metode) throw galat('Pilih metode pembayaran.');

  const ids = items.map((it) => String(it.id));
  const rows = await q('SELECT id, nama, harga, harga_modal, stok, aktif FROM produk WHERE id = ANY($1)', [ids]);
  const idx = {}; rows.forEach((r) => { idx[r.id] = r; });

  let subtotal = 0, jumlah = 0;
  const rincian = [], detail = [], ubahStok = [];
  items.forEach((it) => {
    const b = idx[String(it.id)];
    const qty = Math.floor(Number(it.qty));
    if (!b || !(qty > 0)) throw galat('Produk tidak ditemukan.');
    if (!b.aktif) throw galat(b.nama + ' sedang tidak dijual.');
    if (qty > b.stok) throw galat('Stok ' + b.nama + ' tinggal ' + b.stok + '.');
    subtotal += b.harga * qty; jumlah += qty;
    rincian.push(qty + 'x ' + b.nama + ' @' + rupiah_(b.harga) + ' = ' + rupiah_(b.harga * qty));
    detail.push({ id: b.id, nama: b.nama, harga: b.harga, modal: b.harga_modal || 0, qty });
    ubahStok.push([b.id, qty]);
  });

  const minimal = Number(p.minimal_order) || 0;
  if (subtotal < minimal) throw galat('Minimal belanja Rp' + rupiah_(minimal) + '.');

  const v = await hitungVoucher_(data.voucher, subtotal);
  const ongkir = await hitungOngkir_(wilayah, subtotal - v.diskon, p);
  const total = subtotal - v.diskon + Math.max(ongkir, 0);

  const sekarang = new Date();
  const id = 'JJ' + jakarta_(sekarang, 'yyMMdd-HHmmss') + crypto.randomBytes(1).toString('hex').toUpperCase();
  const teks = rincian.join('\n');

  // Satu transaksi: stok dikurangi, voucher dihitung, pesanan disimpan.
  // Jika stok keburu habis (pembeli lain), constraint stok >= 0 membatalkan semuanya.
  const daftar = ubahStok.map(([pid, qty]) => ['UPDATE produk SET stok = stok - $2 WHERE id = $1', [pid, qty]]);
  if (v.kode) daftar.push(['UPDATE voucher SET terpakai = terpakai + 1 WHERE kode = $1', [v.kode]]);
  daftar.push([
    `INSERT INTO pesanan (id, waktu, nama, hp, alamat, wilayah, catatan, rincian, item, jumlah_item, subtotal, voucher, diskon, ongkir, total, pembayaran, status, pelanggan_id, lokasi)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'Baru',$17,$18)`,
    [id, sekarang.toISOString(), nama, hp, alamat, wilayah, catatan, teks, JSON.stringify(detail), jumlah,
      subtotal, v.kode, v.diskon, ongkir < 0 ? null : ongkir, total, metode.kode, pelanggan ? pelanggan.id : null, lokasi]
  ]);
  try {
    await tx(daftar);
  } catch (e) {
    if (/produk_stok_check/.test(e.message)) throw galat('Maaf, stok baru saja habis dibeli orang lain. Muat ulang halaman.');
    if (/voucher_kuota_check/.test(e.message)) throw galat('Kuota voucher sudah habis.');
    throw e;
  }

  const ongkirTeks = ongkir < 0 ? 'dikonfirmasi' : (ongkir === 0 ? 'Gratis' : 'Rp' + rupiah_(ongkir));
  const pesan = [
    'Halo ' + (p.nama_toko || 'JENJEN SNACK') + ', saya mau pesan:', '',
    '*No. Pesanan:* ' + id, '',
    teks, '',
    'Subtotal: Rp' + rupiah_(subtotal),
    v.diskon ? 'Diskon (' + v.kode + '): -Rp' + rupiah_(v.diskon) : null,
    'Ongkir (' + wilayah + '): ' + ongkirTeks,
    '*Total: Rp' + rupiah_(total) + (ongkir < 0 ? ' + ongkir' : '') + '*', '',
    '*Pembayaran:* ' + metode.nama,
    '*Nama:* ' + nama,
    '*No HP:* ' + hp,
    '*Alamat:* ' + alamat,
    lokasi ? '*Lokasi:* ' + lokasi : null,
    catatan ? '*Catatan:* ' + catatan : null
  ].filter((s) => s !== null).join('\n').trim();

  return {
    idPesanan: id, subtotal, diskon: v.diskon, ongkir, total, bayar: metode,
    waUrl: 'https://wa.me/' + p.whatsapp + '?text=' + encodeURIComponent(pesan)
  };
}

/** Status pesanan milik pembeli: daftar = [{id, hp}] → {idPesanan: status}. HP harus cocok. */
export async function getStatusPesanan(daftar) {
  daftar = (Array.isArray(daftar) ? daftar : []).slice(0, 50);
  if (!daftar.length) return {};
  const rows = await q('SELECT id, hp, status FROM pesanan WHERE id = ANY($1)', [daftar.map((d) => String(d && d.id || ''))]);
  const digit = (s) => String(s || '').replace(/\D/g, '').replace(/^62/, '0');
  const hasil = {};
  rows.forEach((r) => {
    const cocok = daftar.find((d) => String(d.id) === r.id && digit(d.hp) && digit(d.hp) === digit(r.hp));
    if (cocok) hasil[r.id] = r.status;
  });
  return hasil;
}

/* ===================== ADMIN ===================== */

const ADMIN_SESI_DETIK = 6 * 60 * 60; // login berlaku 6 jam

function rahasia_(pin) {
  const dasar = process.env.ADMIN_SECRET || process.env.DATABASE_URL || 'jenjen';
  return crypto.createHash('sha256').update(dasar + '|' + pin).digest();
}

function tandaTangan_(isi, pin) {
  return crypto.createHmac('sha256', rahasia_(pin)).update(isi).digest('base64url');
}

async function pinAdmin_() {
  const r = await q("SELECT nilai FROM pengaturan WHERE kunci = 'pin_admin'");
  return String(r[0] && r[0].nilai || '').trim();
}

export async function adminLogin(pin, ip) {
  const kunci = 'admin:' + (ip || '-');
  const g = (await q('SELECT jumlah FROM login_gagal WHERE kunci = $1 AND sampai > now()', [kunci]))[0];
  if (g && g.jumlah >= 5) throw galat('Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
  const benar = await pinAdmin_();
  if (!benar) throw galat('PIN admin belum diatur. Isi pin_admin di tabel pengaturan.');
  const a = Buffer.from(String(pin || '').trim()), b = Buffer.from(benar);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    await q(`INSERT INTO login_gagal (kunci, jumlah, sampai) VALUES ($1, 1, now() + interval '15 minutes')
             ON CONFLICT (kunci) DO UPDATE SET jumlah = CASE WHEN login_gagal.sampai > now() THEN login_gagal.jumlah + 1 ELSE 1 END,
             sampai = now() + interval '15 minutes'`, [kunci]);
    throw galat('PIN salah.');
  }
  await q('DELETE FROM login_gagal WHERE kunci = $1', [kunci]);
  const isi = String(Math.floor(Date.now() / 1000) + ADMIN_SESI_DETIK);
  const p = await getPengaturan_();
  return { token: isi + '.' + tandaTangan_(isi, benar), toko: p.nama_toko || 'JENJEN SNACK' };
}

async function cekAdmin_(token) {
  const [isi, ttd] = String(token || '').split('.');
  if (!isi || !ttd || Number(isi) < Date.now() / 1000) throw galat('SESI_HABIS');
  const harus = tandaTangan_(isi, await pinAdmin_());
  const a = Buffer.from(ttd), b = Buffer.from(harus);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw galat('SESI_HABIS');
}

export async function adminLogout() { return true; }

export async function adminDaftarProduk(token) {
  await cekAdmin_(token);
  const produk = await getProduk_(true);
  const kategori = [];
  produk.forEach((p) => { if (p.kategori && kategori.indexOf(p.kategori) < 0) kategori.push(p.kategori); });
  return { produk, kategori };
}

export async function adminSimpanProduk(token, p) {
  await cekAdmin_(token);
  p = p || {};
  const nama = String(p.nama || '').trim().slice(0, 80);
  const harga = Math.round(Number(p.harga));
  const stok = Math.round(Number(p.stok));
  const coret = Math.round(Number(p.hargaCoret)) || 0;
  if (!nama) throw galat('Nama produk wajib diisi.');
  if (!(harga > 0)) throw galat('Harga harus lebih dari 0.');
  if (!(stok >= 0)) throw galat('Stok tidak boleh minus.');
  if (coret && coret <= harga) throw galat('Harga coret harus lebih besar dari harga jual.');
  const label = LABEL.indexOf(p.label) > -1 ? p.label : '';
  const modal = Math.max(0, Math.round(Number(p.hargaModal)) || 0);
  const nilai = [nama, String(p.kategori || 'Lainnya').trim().slice(0, 40) || 'Lainnya', harga, stok,
    String(p.fotoAsli || '').trim(), String(p.deskripsi || '').trim().slice(0, 500), p.aktif !== false, label, coret, modal];

  let id = String(p.id || '').trim();
  if (id) {
    const r = await q(`UPDATE produk SET nama=$2, kategori=$3, harga=$4, stok=$5, foto=$6, deskripsi=$7, aktif=$8, label=$9, harga_coret=$10, harga_modal=$11
                       WHERE id=$1 RETURNING id`, [id, ...nilai]);
    if (!r.length) throw galat('Produk tidak ditemukan. Muat ulang halaman.');
    return { id };
  }
  // ID baru: P + nomor terbesar + 1 (P007, P008, ...). Ulangi jika bentrok.
  for (let coba = 0; coba < 3; coba++) {
    const m = await q("SELECT coalesce(max(substring(id from '^[Pp]([0-9]+)$')::int), 0) + 1 AS n FROM produk");
    id = 'P' + String(m[0].n).padStart(3, '0');
    const r = await q(`INSERT INTO produk (id, nama, kategori, harga, stok, foto, deskripsi, aktif, label, harga_coret, harga_modal)
                       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING RETURNING id`, [id, ...nilai]);
    if (r.length) return { id };
  }
  throw galat('Gagal membuat ID produk. Coba lagi.');
}

export async function adminUbahCepat(token, id, perubahan) {
  await cekAdmin_(token);
  perubahan = perubahan || {};
  const hasil = {};
  if (perubahan.stokDelta) {
    const r = await q('UPDATE produk SET stok = greatest(0, stok + $2) WHERE id = $1 RETURNING stok', [String(id), Math.round(Number(perubahan.stokDelta)) || 0]);
    if (!r.length) throw galat('Produk tidak ditemukan.');
    hasil.stok = r[0].stok;
  }
  if (perubahan.aktif !== undefined) {
    const r = await q('UPDATE produk SET aktif = $2 WHERE id = $1 RETURNING aktif', [String(id), !!perubahan.aktif]);
    if (!r.length) throw galat('Produk tidak ditemukan.');
    hasil.aktif = r[0].aktif;
  }
  return hasil;
}

export async function adminHapusProduk(token, id) {
  await cekAdmin_(token);
  const r = await q('DELETE FROM produk WHERE id = $1 RETURNING foto', [String(id)]);
  if (!r.length) throw galat('Produk tidak ditemukan.');
  const m = String(r[0].foto || '').match(/^\/foto\/([0-9a-f-]{36})$/);
  if (m) await q('DELETE FROM foto WHERE id = $1', [m[1]]);
  return true;
}

/** Foto dari HP disimpan langsung di database Neon (sudah diperkecil di HP, maks ~900px). */
export async function adminUnggahFoto(token, dataUrl) {
  await cekAdmin_(token);
  const m = String(dataUrl || '').match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!m) throw galat('Format foto tidak didukung.');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 3 * 1024 * 1024) throw galat('Foto terlalu besar (maks 3 MB).');
  const r = await q("INSERT INTO foto (mime, data) VALUES ($1, decode($2, 'base64')) RETURNING id", [m[1], buf.toString('base64')]);
  const link = '/foto/' + r[0].id;
  return { fotoAsli: link, foto: link };
}

export async function getUrlToko() { return '/'; }

/* ---------- Banner promo / iklan di beranda toko ---------- */

function tglAtauNull_(v) {
  v = String(v || '').trim();
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw galat('Format tanggal tidak dikenal.');
  return v;
}

/** Hapus foto unggahan (/foto/<uuid>) kalau sudah tidak dipakai banner/produk mana pun. */
async function hapusFotoYatim_(link) {
  const m = String(link || '').match(/^\/foto\/([0-9a-f-]{36})$/);
  if (!m) return;
  await q(`DELETE FROM foto WHERE id = $1::uuid
             AND NOT EXISTS (SELECT 1 FROM banner WHERE gambar = $2)
             AND NOT EXISTS (SELECT 1 FROM produk WHERE foto = $2)`, [m[1], link]);
}

export async function adminDaftarBanner(token) {
  await cekAdmin_(token);
  const rows = await q(`SELECT id, judul, subjudul, gambar, aktif, label, link, urutan,
                               to_char(mulai, 'YYYY-MM-DD') AS mulai, to_char(sampai, 'YYYY-MM-DD') AS sampai,
                               (sampai IS NOT NULL AND sampai < (now() AT TIME ZONE 'Asia/Jakarta')::date) AS lewat,
                               (mulai IS NOT NULL AND mulai > (now() AT TIME ZONE 'Asia/Jakarta')::date) AS belum
                        FROM banner ORDER BY urutan, id`);
  const produk = await q('SELECT id, nama FROM produk ORDER BY nama');
  return {
    banner: rows.map((b) => ({ ...b, gambarAsli: b.gambar, gambar: urlFoto_(b.gambar), mulai: b.mulai || '', sampai: b.sampai || '' })),
    produk
  };
}

export async function adminSimpanBanner(token, b) {
  await cekAdmin_(token);
  b = b || {};
  const judul = String(b.judul || '').trim().slice(0, 80);
  const subjudul = String(b.subjudul || '').trim().slice(0, 140);
  const gambar = String(b.gambarAsli || '').trim().slice(0, 500);
  if (!judul && !gambar) throw galat('Isi judul atau pasang gambar banner.');
  const linkMentah = String(b.link || '').trim();
  const link = linkBanner_(linkMentah);
  if (linkMentah && !link) throw galat('Link harus diawali https:// (atau wa.me/...).');
  const mulai = tglAtauNull_(b.mulai), sampai = tglAtauNull_(b.sampai);
  if (mulai && sampai && sampai < mulai) throw galat('Tanggal selesai tidak boleh sebelum tanggal mulai.');
  const nilai = [judul, subjudul, gambar, b.aktif !== false, String(b.label == null ? 'PROMO' : b.label).trim().slice(0, 20), link, mulai, sampai];
  if (b.id) {
    const lama = await q('SELECT gambar FROM banner WHERE id = $1', [Number(b.id)]);
    if (!lama.length) throw galat('Banner tidak ditemukan. Muat ulang halaman.');
    await q('UPDATE banner SET judul=$2, subjudul=$3, gambar=$4, aktif=$5, label=$6, link=$7, mulai=$8, sampai=$9 WHERE id=$1', [Number(b.id), ...nilai]);
    if (lama[0].gambar !== gambar) await hapusFotoYatim_(lama[0].gambar);
    return { id: Number(b.id) };
  }
  const r = await q(`INSERT INTO banner (judul, subjudul, gambar, aktif, label, link, mulai, sampai, urutan)
                     VALUES ($1,$2,$3,$4,$5,$6,$7,$8, (SELECT coalesce(max(urutan), 0) + 1 FROM banner)) RETURNING id`, nilai);
  return { id: r[0].id };
}

export async function adminUbahBanner(token, id, aktif) {
  await cekAdmin_(token);
  const r = await q('UPDATE banner SET aktif = $2 WHERE id = $1 RETURNING aktif', [Number(id), !!aktif]);
  if (!r.length) throw galat('Banner tidak ditemukan.');
  return { aktif: r[0].aktif };
}

export async function adminHapusBanner(token, id) {
  await cekAdmin_(token);
  const r = await q('DELETE FROM banner WHERE id = $1 RETURNING gambar', [Number(id)]);
  if (!r.length) throw galat('Banner tidak ditemukan.');
  await hapusFotoYatim_(r[0].gambar);
  return true;
}

/** Simpan urutan banner sesuai daftar id dari admin (atas = tampil pertama). */
export async function adminUrutBanner(token, ids) {
  await cekAdmin_(token);
  ids = (Array.isArray(ids) ? ids : []).map(Number).filter((x) => x > 0).slice(0, 100);
  if (!ids.length) return true;
  await tx(ids.map((id, i) => ['UPDATE banner SET urutan = $2 WHERE id = $1', [id, i + 1]]));
  return true;
}

/* ---------- Pesanan (menggantikan sheet Pesanan) ---------- */

export async function adminDaftarPesanan(token, opsi) {
  await cekAdmin_(token);
  opsi = opsi || {};
  const status = STATUS.indexOf(opsi.status) > -1 ? opsi.status : null;
  const rows = await q(`SELECT id, waktu, nama, hp, alamat, wilayah, lokasi, catatan, rincian, jumlah_item, subtotal, voucher, diskon, ongkir, total, pembayaran, status
                        FROM pesanan WHERE ($1::text IS NULL OR status = $1) ORDER BY waktu DESC LIMIT 200`, [status]);
  const ringkas = await q(`SELECT status, count(*)::int AS n,
                             coalesce(sum(total) FILTER (WHERE status <> 'Batal' AND waktu >= date_trunc('month', now() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta'), 0)::int AS omzet_bulan
                           FROM pesanan GROUP BY status`);
  const jumlah = {}; let omzet = 0;
  ringkas.forEach((r) => { jumlah[r.status] = r.n; omzet += r.omzet_bulan; });
  return {
    pesanan: rows.map((r) => ({ ...r, waktu: new Date(r.waktu).toISOString(), wa: normalisasiWa_(r.hp) })),
    jumlah, omzetBulanIni: omzet, status: STATUS
  };
}

export async function adminUbahStatusPesanan(token, id, status) {
  await cekAdmin_(token);
  if (STATUS.indexOf(status) < 0) throw galat('Status tidak dikenal.');
  const r = await q('UPDATE pesanan SET status = $2 WHERE id = $1 RETURNING status', [String(id), status]);
  if (!r.length) throw galat('Pesanan tidak ditemukan.');
  return { status: r[0].status };
}

/* ---------- Impor data lama dari Google Sheets (sekali jalan) ---------- */

function angka_(v) { const n = Math.round(Number(String(v ?? '').replace(/[^\d.-]/g, ''))); return Number.isFinite(n) ? n : 0; }
function teks_(v) { return v == null ? '' : String(v).trim(); }
function tanggal_(v) { const d = new Date(v); return isNaN(d) ? null : d.toISOString(); }
function tglJakarta_(v) {
  if (!v) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(v))) return String(v);
  const d = new Date(v);
  return isNaN(d) ? null : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d);
}

export async function adminImpor(token, data) {
  await cekAdmin_(token);
  data = data || {};
  const daftar = [];
  const n = {};
  if (Array.isArray(data.produk) && data.produk.length) {
    daftar.push(['DELETE FROM produk']);
    data.produk.forEach((b, i) => {
      if (!teks_(b[0]) || !teks_(b[1])) return;
      daftar.push([`INSERT INTO produk (id, nama, kategori, harga, stok, foto, deskripsi, aktif, label, harga_coret, urutan)
                    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
        [teks_(b[0]), teks_(b[1]), teks_(b[2]) || 'Lainnya', angka_(b[3]), Math.max(0, angka_(b[4])), teks_(b[5]), teks_(b[6]),
          benar_(b[7]), LABEL.indexOf(teks_(b[8])) > -1 ? teks_(b[8]) : '', angka_(b[9]), i + 1]]);
      n.produk = (n.produk || 0) + 1;
    });
  }
  if (Array.isArray(data.banner)) {
    daftar.push(['DELETE FROM banner']);
    data.banner.forEach((b) => {
      if (!teks_(b[0]) && !teks_(b[2])) return;
      daftar.push(['INSERT INTO banner (judul, subjudul, gambar, aktif) VALUES ($1,$2,$3,$4)', [teks_(b[0]), teks_(b[1]), teks_(b[2]), benar_(b[3])]]);
      n.banner = (n.banner || 0) + 1;
    });
  }
  if (Array.isArray(data.voucher)) {
    daftar.push(['DELETE FROM voucher']);
    data.voucher.forEach((b) => {
      if (!teks_(b[0])) return;
      const kuota = Math.max(0, angka_(b[5]));
      daftar.push([`INSERT INTO voucher (kode, tipe, nilai, minimal_belanja, maks_diskon, kuota, terpakai, berlaku_sampai, aktif)
                    VALUES ($1,$2,$3,$4,$5,$6,$7,$8::date,$9) ON CONFLICT (kode) DO NOTHING`,
        [teks_(b[0]).toUpperCase(), teks_(b[1]).toLowerCase() === 'nominal' ? 'nominal' : 'persen', angka_(b[2]), angka_(b[3]), angka_(b[4]),
          kuota, kuota ? Math.min(angka_(b[6]), kuota) : angka_(b[6]), tglJakarta_(b[7]), benar_(b[8])]]);
      n.voucher = (n.voucher || 0) + 1;
    });
  }
  if (Array.isArray(data.ongkir)) {
    daftar.push(['DELETE FROM ongkir']);
    data.ongkir.forEach((b) => {
      if (!teks_(b[0])) return;
      daftar.push(['INSERT INTO ongkir (wilayah, ongkir, keterangan) VALUES ($1,$2,$3) ON CONFLICT (wilayah) DO NOTHING', [teks_(b[0]), angka_(b[1]), teks_(b[2])]]);
      n.ongkir = (n.ongkir || 0) + 1;
    });
  }
  if (Array.isArray(data.pengaturan)) {
    data.pengaturan.forEach((b) => {
      const k = teks_(b[0]);
      if (!k || k === 'pin_admin' || k === 'Kunci') return; // PIN admin di Neon tidak ditimpa
      daftar.push(['INSERT INTO pengaturan (kunci, nilai) VALUES ($1,$2) ON CONFLICT (kunci) DO UPDATE SET nilai = EXCLUDED.nilai', [k, teks_(b[1])]]);
      n.pengaturan = (n.pengaturan || 0) + 1;
    });
  }
  if (Array.isArray(data.pesanan)) {
    data.pesanan.forEach((b) => {
      if (!teks_(b[1])) return;
      daftar.push([`INSERT INTO pesanan (waktu, id, nama, hp, alamat, wilayah, catatan, rincian, jumlah_item, subtotal, voucher, diskon, ongkir, total, pembayaran, status)
                    VALUES (coalesce($1::timestamptz, now()),$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) ON CONFLICT (id) DO NOTHING`,
        [tanggal_(b[0]), teks_(b[1]), teks_(b[2]), teks_(b[3]).replace(/^'/, ''), teks_(b[4]), teks_(b[5]), teks_(b[6]), teks_(b[7]),
          angka_(b[8]), angka_(b[9]), teks_(b[10]), angka_(b[11]), teks_(b[12]) === '' ? null : angka_(b[12]), angka_(b[13]),
          teks_(b[14]), STATUS.indexOf(teks_(b[15])) > -1 ? teks_(b[15]) : 'Baru']]);
      n.pesanan = (n.pesanan || 0) + 1;
    });
  }
  if (!daftar.length) throw galat('Tidak ada data untuk diimpor.');
  await tx(daftar);
  return n;
}

/* ---------- Pengaturan toko (menggantikan sheet Pengaturan) ---------- */

const KUNCI_PENGATURAN = [
  ['nama_toko', 'Nama toko'], ['alamat', 'Alamat'], ['whatsapp', 'Nomor WhatsApp toko'], ['jam_buka', 'Jam buka'],
  ['info_ongkir', 'Info ongkir'], ['minimal_order', 'Minimal belanja (Rp)'], ['gratis_ongkir_min', 'Gratis ongkir mulai (Rp)'],
  ['gratis_ongkir_wilayah', 'Wilayah gratis ongkir (pisahkan koma)'], ['bayar_transfer', 'Rekening transfer'],
  ['bayar_qris_url', 'Link gambar QRIS'], ['bayar_cod', 'Terima COD (TRUE/FALSE)'], ['pin_admin', 'PIN admin']
];

export async function adminAmbilPengaturan(token) {
  await cekAdmin_(token);
  const rows = await q('SELECT kunci, nilai FROM pengaturan');
  const nilai = {}; rows.forEach((r) => { nilai[r.kunci] = r.nilai; });
  return KUNCI_PENGATURAN.map(([kunci, judul]) => ({ kunci, judul, nilai: nilai[kunci] || '' }));
}

export async function adminSimpanPengaturan(token, data) {
  await cekAdmin_(token);
  data = data || {};
  const daftar = [];
  for (const [kunci] of KUNCI_PENGATURAN) {
    if (!(kunci in data)) continue;
    const v = String(data[kunci] ?? '').trim().slice(0, 500);
    if (kunci === 'pin_admin' && !/^\d{4,12}$/.test(v)) throw galat('PIN admin harus 4 sampai 12 angka.');
    daftar.push(['INSERT INTO pengaturan (kunci, nilai) VALUES ($1,$2) ON CONFLICT (kunci) DO UPDATE SET nilai = EXCLUDED.nilai', [kunci, v]]);
  }
  if (daftar.length) await tx(daftar);
  return true;
}

/* ---------- Pelanggan: daftar sekali, masuk otomatis tanpa PIN ---------- */

function hpLokal_(hp) {
  let a = String(hp || '').replace(/\D/g, '');
  if (a.indexOf('62') === 0) a = '0' + a.substring(2);
  return a;
}

function linkMaps_(lat, lng, maps) {
  if (lat != null && lng != null) return 'https://maps.google.com/?q=' + Number(lat).toFixed(6) + ',' + Number(lng).toFixed(6);
  return maps || '';
}

function bentukPelanggan_(r) {
  return { nama: r.nama, hp: r.hp, alamat: r.alamat, wilayah: r.wilayah, lat: r.lat, lng: r.lng, maps: linkMaps_(r.lat, r.lng, r.maps) };
}

function cekDataPelanggan_(d) {
  d = d || {};
  const nama = String(d.nama || '').trim().slice(0, 60);
  const hp = hpLokal_(d.hp);
  const alamat = String(d.alamat || '').trim().slice(0, 300);
  const wilayah = String(d.wilayah || '').trim().slice(0, 100);
  let lat = d.lat == null || d.lat === '' ? null : Number(d.lat);
  let lng = d.lng == null || d.lng === '' ? null : Number(d.lng);
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) { lat = null; lng = null; }
  let maps = String(d.maps || '').trim().slice(0, 500);
  if (maps && !/^https:\/\/([a-z0-9-]+\.)*(google\.[a-z.]+|goo\.gl|maps\.app\.goo\.gl)\//i.test(maps)) throw galat('Link lokasi harus dari Google Maps.');
  if (!nama) throw galat('Nama wajib diisi.');
  if (!/^0\d{8,14}$/.test(hp)) throw galat('Nomor WhatsApp tidak valid.');
  if (!alamat) throw galat('Alamat wajib diisi.');
  if (lat == null && !maps) throw galat('Tandai lokasi rumah di peta dulu.');
  if (lat != null) maps = '';
  return { nama, hp, alamat, wilayah, lat, lng, maps };
}

/** Daftar pertama kali. Nomor HP yang sudah terdaftar: datanya diperbarui, token tetap. */
export async function daftarPelanggan(data) {
  const d = cekDataPelanggan_(data);
  const token = crypto.randomBytes(24).toString('base64url');
  const r = await q(`INSERT INTO pelanggan (token, nama, hp, alamat, wilayah, lat, lng, maps) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
                     ON CONFLICT (hp) DO UPDATE SET nama = EXCLUDED.nama, alamat = EXCLUDED.alamat, wilayah = EXCLUDED.wilayah,
                       lat = EXCLUDED.lat, lng = EXCLUDED.lng, maps = EXCLUDED.maps, terakhir_aktif = now()
                     RETURNING *`, [token, d.nama, d.hp, d.alamat, d.wilayah, d.lat, d.lng, d.maps]);
  return { token: r[0].token, pelanggan: bentukPelanggan_(r[0]) };
}

/** Masuk otomatis dengan token yang tersimpan di HP. null = harus daftar lagi. */
export async function masukPelanggan(token) {
  if (!token) return null;
  const r = await q('UPDATE pelanggan SET terakhir_aktif = now() WHERE token = $1 RETURNING *', [String(token)]);
  return r.length ? bentukPelanggan_(r[0]) : null;
}

export async function ubahPelanggan(token, data) {
  const d = cekDataPelanggan_(data);
  const lain = await q('SELECT token FROM pelanggan WHERE hp = $1', [d.hp]);
  if (lain.length && lain[0].token !== String(token)) throw galat('Nomor WhatsApp ini sudah dipakai akun lain.');
  const r = await q(`UPDATE pelanggan SET nama=$2, hp=$3, alamat=$4, wilayah=$5, lat=$6, lng=$7, maps=$8, terakhir_aktif=now()
                     WHERE token = $1 RETURNING *`, [String(token || ''), d.nama, d.hp, d.alamat, d.wilayah, d.lat, d.lng, d.maps]);
  if (!r.length) throw galat('Data pelanggan tidak ditemukan. Silakan isi data lagi.');
  return bentukPelanggan_(r[0]);
}

export async function adminDaftarPelanggan(token) {
  await cekAdmin_(token);
  const rows = await q(`SELECT p.*, count(o.id)::int AS jumlah_pesanan,
                          coalesce(sum(o.total) FILTER (WHERE o.status <> 'Batal'), 0)::int AS total_belanja,
                          max(o.waktu) AS pesanan_terakhir
                        FROM pelanggan p LEFT JOIN pesanan o ON o.pelanggan_id = p.id
                        GROUP BY p.id ORDER BY coalesce(max(o.waktu), p.dibuat) DESC LIMIT 500`);
  return rows.map((r) => ({
    ...bentukPelanggan_(r), wa: normalisasiWa_(r.hp), dibuat: new Date(r.dibuat).toISOString(),
    jumlahPesanan: r.jumlah_pesanan, totalBelanja: r.total_belanja,
    pesananTerakhir: r.pesanan_terakhir ? new Date(r.pesanan_terakhir).toISOString() : null
  }));
}

/* ---------- Pembelian: stok masuk dari pemasok ---------- */

const TGL = /^\d{4}-\d{2}-\d{2}$/;
const hariIni_ = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());

/** data = {tanggal, pemasok, catatan, item: [{id, qty, hargaBeli}]}. Stok bertambah, harga modal diperbarui. */
export async function adminSimpanPembelian(token, data) {
  await cekAdmin_(token);
  data = data || {};
  const tanggal = TGL.test(String(data.tanggal)) ? String(data.tanggal) : hariIni_();
  const item = (Array.isArray(data.item) ? data.item : []).map((it) => ({
    id: String(it && it.id || ''), qty: Math.round(Number(it && it.qty)), harga: Math.round(Number(it && it.hargaBeli))
  }));
  if (!item.length || item.length > 100) throw galat('Tambahkan minimal satu produk.');
  const produk = await q('SELECT id, nama FROM produk WHERE id = ANY($1)', [item.map((i) => i.id)]);
  const nama = {}; produk.forEach((p) => { nama[p.id] = p.nama; });
  item.forEach((i) => {
    if (!nama[i.id]) throw galat('Produk tidak ditemukan. Muat ulang halaman.');
    if (!(i.qty > 0)) throw galat('Jumlah ' + nama[i.id] + ' harus lebih dari 0.');
    if (!(i.harga >= 0)) throw galat('Harga beli ' + nama[i.id] + ' tidak valid.');
  });
  const total = item.reduce((t, i) => t + i.qty * i.harga, 0);
  let pemasokId = null, pemasokNama = String(data.pemasok || '').trim().slice(0, 100);
  if (data.pemasokId) {
    const pm = await q('SELECT id, nama FROM pemasok WHERE id = $1', [Number(data.pemasokId)]);
    if (!pm.length) throw galat('Pemasok tidak ditemukan.');
    pemasokId = pm[0].id; pemasokNama = pm[0].nama;
  }
  const r = await q('INSERT INTO pembelian (tanggal, pemasok, pemasok_id, catatan, total) VALUES ($1,$2,$3,$4,$5) RETURNING id',
    [tanggal, pemasokNama, pemasokId, String(data.catatan || '').trim().slice(0, 300), total]);
  const id = r[0].id;
  const daftar = [];
  item.forEach((i) => {
    daftar.push(['INSERT INTO pembelian_item (pembelian_id, produk_id, nama_produk, qty, harga_beli) VALUES ($1,$2,$3,$4,$5)', [id, i.id, nama[i.id], i.qty, i.harga]]);
    daftar.push(['UPDATE produk SET stok = stok + $2, harga_modal = CASE WHEN $3 > 0 THEN $3 ELSE harga_modal END WHERE id = $1', [i.id, i.qty, i.harga]]);
  });
  try { await tx(daftar); } catch (e) { await q('DELETE FROM pembelian WHERE id = $1', [id]); throw e; }
  return { id, total };
}

export async function adminDaftarPembelian(token) {
  await cekAdmin_(token);
  const rows = await q(`SELECT b.id, b.tanggal::text AS tanggal, b.pemasok, b.catatan, b.total,
                          coalesce(json_agg(json_build_object('nama', i.nama_produk, 'qty', i.qty, 'harga', i.harga_beli) ORDER BY i.id) FILTER (WHERE i.id IS NOT NULL), '[]') AS item
                        FROM pembelian b LEFT JOIN pembelian_item i ON i.pembelian_id = b.id
                        GROUP BY b.id ORDER BY b.tanggal DESC, b.id DESC LIMIT 200`);
  const pemasok = await q(`SELECT s.id, s.nama, s.hp, s.alamat, s.catatan, s.aktif, count(b.id)::int AS transaksi, coalesce(sum(b.total), 0)::int AS total
                           FROM pemasok s LEFT JOIN pembelian b ON b.pemasok_id = s.id GROUP BY s.id ORDER BY s.nama`);
  return { pembelian: rows, pemasok, hariIni: hariIni_() };
}

/** Hapus catatan pembelian (salah input): stok dikurangi kembali. */
export async function adminHapusPembelian(token, id) {
  await cekAdmin_(token);
  const item = await q('SELECT produk_id, qty FROM pembelian_item WHERE pembelian_id = $1', [Number(id)]);
  const daftar = item.filter((i) => i.produk_id).map((i) => ['UPDATE produk SET stok = greatest(0, stok - $2) WHERE id = $1', [i.produk_id, i.qty]]);
  daftar.push(['DELETE FROM pembelian WHERE id = $1', [Number(id)]]);
  await tx(daftar);
  return true;
}

/* ---------- Laporan & Dashboard ---------- */

const TGL_JKT = "(o.waktu AT TIME ZONE 'Asia/Jakarta')::date";

async function ringkasPenjualan_(dari, sampai) {
  const r = await q(`SELECT count(*)::int AS pesanan,
                       coalesce(sum(o.jumlah_item), 0)::int AS item,
                       coalesce(sum(o.subtotal), 0)::int AS subtotal,
                       coalesce(sum(o.diskon), 0)::int AS diskon,
                       coalesce(sum(o.ongkir), 0)::int AS ongkir,
                       coalesce(sum(o.total), 0)::int AS omzet,
                       coalesce(sum((SELECT sum((x->>'qty')::int * coalesce((x->>'modal')::int, 0)) FROM jsonb_array_elements(o.item) x)), 0)::int AS hpp
                     FROM pesanan o WHERE o.status <> 'Batal' AND ${TGL_JKT} BETWEEN $1::date AND $2::date`, [dari, sampai]);
  const x = r[0];
  x.penjualanBersih = x.subtotal - x.diskon;
  x.labaKotor = x.penjualanBersih - x.hpp;
  return x;
}

export async function adminLaporan(token, dari, sampai) {
  await cekAdmin_(token);
  const hari = hariIni_();
  sampai = TGL.test(String(sampai)) ? String(sampai) : hari;
  dari = TGL.test(String(dari)) ? String(dari) : sampai.slice(0, 8) + '01';
  if (dari > sampai) [dari, sampai] = [sampai, dari];
  const [ringkas, perHari, perProduk, perBayar, beli, batal, tanpaModal] = await Promise.all([
    ringkasPenjualan_(dari, sampai),
    q(`SELECT ${TGL_JKT}::text AS tanggal, count(*)::int AS pesanan, sum(o.total)::int AS omzet
       FROM pesanan o WHERE o.status <> 'Batal' AND ${TGL_JKT} BETWEEN $1::date AND $2::date GROUP BY 1 ORDER BY 1`, [dari, sampai]),
    q(`SELECT x->>'nama' AS nama, sum((x->>'qty')::int)::int AS qty, sum((x->>'qty')::int * (x->>'harga')::int)::int AS penjualan,
              sum((x->>'qty')::int * coalesce((x->>'modal')::int, 0))::int AS modal
       FROM pesanan o, jsonb_array_elements(o.item) x
       WHERE o.status <> 'Batal' AND ${TGL_JKT} BETWEEN $1::date AND $2::date GROUP BY 1 ORDER BY 3 DESC`, [dari, sampai]),
    q(`SELECT o.pembayaran, count(*)::int AS pesanan, sum(o.total)::int AS total
       FROM pesanan o WHERE o.status <> 'Batal' AND ${TGL_JKT} BETWEEN $1::date AND $2::date GROUP BY 1 ORDER BY 3 DESC`, [dari, sampai]),
    q(`SELECT count(*)::int AS transaksi, coalesce(sum(total), 0)::int AS total FROM pembelian WHERE tanggal BETWEEN $1::date AND $2::date`, [dari, sampai]),
    q(`SELECT count(*)::int AS n FROM pesanan o WHERE o.status = 'Batal' AND ${TGL_JKT} BETWEEN $1::date AND $2::date`, [dari, sampai]),
    q(`SELECT count(*)::int AS n FROM pesanan o, jsonb_array_elements(o.item) x
       WHERE o.status <> 'Batal' AND ${TGL_JKT} BETWEEN $1::date AND $2::date AND coalesce((x->>'modal')::int, 0) = 0`, [dari, sampai])
  ]);
  return { dari, sampai, ringkas, perHari, perProduk, perBayar, pembelian: beli[0], batal: batal[0].n, itemTanpaModal: tanpaModal[0].n };
}

export async function adminDashboard(token) {
  await cekAdmin_(token);
  const hari = hariIni_(), awalBulan = hari.slice(0, 8) + '01';
  const [hariIniR, bulanIni, status, tujuhHari, terlaris, menipis, pelanggan] = await Promise.all([
    ringkasPenjualan_(hari, hari),
    ringkasPenjualan_(awalBulan, hari),
    q('SELECT status, count(*)::int AS n FROM pesanan GROUP BY status'),
    q(`SELECT d::date::text AS tanggal, coalesce(sum(o.total) FILTER (WHERE o.status <> 'Batal'), 0)::int AS omzet
       FROM generate_series($1::date - 6, $1::date, interval '1 day') d
       LEFT JOIN pesanan o ON ${TGL_JKT} = d::date GROUP BY d ORDER BY d`, [hari]),
    q(`SELECT x->>'nama' AS nama, sum((x->>'qty')::int)::int AS qty
       FROM pesanan o, jsonb_array_elements(o.item) x
       WHERE o.status <> 'Batal' AND ${TGL_JKT} >= $1::date GROUP BY 1 ORDER BY 2 DESC LIMIT 5`, [awalBulan]),
    q('SELECT id, nama, stok FROM produk WHERE aktif AND stok <= 5 ORDER BY stok, nama LIMIT 10'),
    q(`SELECT count(*)::int AS total, count(*) FILTER (WHERE (dibuat AT TIME ZONE 'Asia/Jakarta')::date >= $1::date)::int AS baru_bulan_ini FROM pelanggan`, [awalBulan])
  ]);
  const jumlahStatus = {}; status.forEach((r) => { jumlahStatus[r.status] = r.n; });
  return { hariIni: hariIniR, bulanIni, status: jumlahStatus, tujuhHari, terlaris, menipis, pelanggan: pelanggan[0], tanggal: hari };
}

export async function adminSimpanPemasok(token, d) {
  await cekAdmin_(token);
  d = d || {};
  const nama = String(d.nama || '').trim().slice(0, 100);
  if (!nama) throw galat('Nama pemasok wajib diisi.');
  const nilai = [nama, String(d.hp || '').trim().slice(0, 20), String(d.alamat || '').trim().slice(0, 300), String(d.catatan || '').trim().slice(0, 300), d.aktif !== false];
  try {
    if (d.id) {
      const r = await q('UPDATE pemasok SET nama=$2, hp=$3, alamat=$4, catatan=$5, aktif=$6 WHERE id=$1 RETURNING id', [Number(d.id), ...nilai]);
      if (!r.length) throw galat('Pemasok tidak ditemukan.');
      await q('UPDATE pembelian SET pemasok = $2 WHERE pemasok_id = $1', [Number(d.id), nama]);
      return { id: r[0].id };
    }
    const r = await q('INSERT INTO pemasok (nama, hp, alamat, catatan, aktif) VALUES ($1,$2,$3,$4,$5) RETURNING id', nilai);
    return { id: r[0].id };
  } catch (e) {
    if (/pemasok_nama_key/.test(e.message)) throw galat('Nama pemasok sudah ada.');
    throw e;
  }
}
