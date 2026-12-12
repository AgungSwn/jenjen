# JENJEN SNACK — toko online (Vercel + Neon)

Toko snack kemasan JENJEN SNACK. Halaman toko dan admin berjalan di **Vercel**, data disimpan di **Neon** (Postgres).

| Bagian | Lokasi |
|---|---|
| Halaman toko | `src/Index.html` → `/` |
| Halaman admin (PIN) | `src/Admin.html` → `/admin` (link lama `?admin` otomatis diarahkan) |
| API (pengganti Code.gs) | `api/rpc.js` + `lib/toko.js` |
| Foto produk | disimpan di tabel `foto` Neon, tampil di `/foto/<id>` |
| Skema database | `db/schema.sql` (sudah dipasang di project Neon `jenjen-snack`) |
| Pindah data dari Google Sheets | `migrasi/Migrasi.gs` |

Halaman di `src/` masih memanggil server dengan `google.script.run...` seperti di Apps Script.
`static/gas-shim.js` meneruskan panggilan itu ke `/api/rpc`, jadi desain halaman bisa diubah tanpa menyentuh API.

## Pasang di Vercel (sekali saja, ±10 menit)

1. Buka https://vercel.com, masuk dengan akun GitHub.
2. **Add New… → Project**, pilih repo **AgungSwn/jenjen**, klik **Import**.
3. Framework Preset: **Other**. Build Command dan Output Directory biarkan (sudah diatur di `vercel.json`).
4. Buka **Environment Variables**, tambahkan:
   - `DATABASE_URL` = connection string Neon. Ambil di https://console.neon.tech → project **jenjen-snack** → tombol **Connect** → salin yang diawali `postgresql://`.
5. Klik **Deploy**. Setelah selesai, Vercel memberi alamat seperti `https://jenjen.vercel.app`.

Setiap kali ada perubahan di branch `main`, Vercel otomatis memperbarui toko.

## Pindahkan data lama dari Google Sheets

1. Buka Google Sheets toko → **Ekstensi → Apps Script**.
2. **+ → Skrip**, beri nama `Migrasi`, tempel isi `migrasi/Migrasi.gs`.
3. Isi `URL_VERCEL` (alamat toko di Vercel) dan `PIN_VERCEL` (PIN admin versi Vercel).
4. Pilih fungsi `pindahkanKeNeon` → **Jalankan** → izinkan.

Produk, banner, voucher, dan ongkir di Neon diganti isi Sheets. Pengaturan diperbarui kecuali PIN admin. Pesanan lama ditambahkan. Aman dijalankan ulang.

Catatan foto: foto lama di Google Drive tetap tampil (link Drive tetap dipakai). Foto baru yang diunggah dari admin disimpan di Neon.

## Mengelola toko

Buka `/admin`, masukkan PIN.

- **Produk**: tambah/ubah/hapus, foto dari kamera HP, stok cepat, tampil/sembunyi.
- **Pesanan**: semua pesanan masuk, ubah status (Baru → Dibayar → Diproses → Dikirim → Selesai / Batal), omzet bulan ini, tombol chat WhatsApp pembeli. Status ini juga terlihat pembeli di tab Pesanan toko.
- **Pengaturan**: nama toko, alamat, WhatsApp, rekening, QRIS, COD, minimal belanja, gratis ongkir, PIN admin.

Banner promo, voucher, dan tarif ongkir diubah lewat https://console.neon.tech → project **jenjen-snack** → **Tables** (tabel `banner`, `voucher`, `ongkir`), tampilannya mirip spreadsheet.

## Pengembangan

```
npm install
npm run build     # menyusun public/ dari src/ + ikon
```
