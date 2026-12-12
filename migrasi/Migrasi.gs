/**
 * JENJEN SNACK — pindahkan data lama dari Google Sheets ke Neon (sekali jalan).
 *
 * Cara pakai:
 * 1. Buka Google Sheets toko > Ekstensi > Apps Script.
 * 2. Klik + > Skrip, beri nama "Migrasi", tempel seluruh isi file ini.
 * 3. Isi dua baris di bawah: alamat toko Vercel dan PIN admin versi Vercel.
 * 4. Pilih fungsi pindahkanKeNeon, klik Jalankan, izinkan akses.
 * 5. Lihat hasilnya di Log eksekusi (jumlah produk, pesanan, dst. yang terkirim).
 *
 * Yang terjadi: produk, banner, voucher, dan ongkir di Neon DIGANTI dengan isi Sheets;
 * pengaturan diperbarui (kecuali PIN admin); pesanan lama ditambahkan (yang sudah ada dilewati).
 * Aman dijalankan ulang.
 */
const URL_VERCEL = 'https://NAMA-PROYEK.vercel.app';   // ganti dengan alamat toko di Vercel
const PIN_VERCEL = '';                                 // PIN admin versi Vercel

function pindahkanKeNeon() {
  if (URL_VERCEL.indexOf('NAMA-PROYEK') > -1 || !PIN_VERCEL) throw new Error('Isi URL_VERCEL dan PIN_VERCEL dulu di bagian atas file.');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const baris = function (nama) {
    const s = ss.getSheetByName(nama);
    return s ? s.getDataRange().getValues().slice(1) : null;
  };
  const tgl = function (v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Jakarta', 'yyyy-MM-dd') : v; };

  const data = {
    produk: baris('Produk'),
    banner: baris('Banner'),
    voucher: (baris('Voucher') || []).map(function (b) { b[7] = tgl(b[7]); return b; }),
    ongkir: baris('Ongkir'),
    pengaturan: baris('Pengaturan'),
    pesanan: baris('Pesanan')
  };
  Object.keys(data).forEach(function (k) { if (data[k] === null) delete data[k]; });

  const panggil = function (fn, args) {
    const r = UrlFetchApp.fetch(URL_VERCEL.replace(/\/+$/, '') + '/api/rpc', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ fn: fn, args: args })
    });
    let j;
    try { j = JSON.parse(r.getContentText()); } catch (e) { throw new Error('Balasan server tidak terbaca (HTTP ' + r.getResponseCode() + '). Cek URL_VERCEL.'); }
    if (!j.ok) throw new Error(fn + ': ' + j.error);
    return j.data;
  };

  const token = panggil('adminLogin', [PIN_VERCEL]).token;
  const hasil = panggil('adminImpor', [token, data]);
  Logger.log('Selesai. Terkirim ke Neon: ' + JSON.stringify(hasil));
  return hasil;
}
