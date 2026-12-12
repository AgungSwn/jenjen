-- Skema database JENJEN SNACK di Neon (sudah dijalankan di project Neon "jenjen-snack").
-- Simpan di sini sebagai catatan; jalankan ulang hanya untuk database baru yang kosong.

CREATE TABLE produk (
  id text PRIMARY KEY,
  nama text NOT NULL,
  kategori text NOT NULL DEFAULT 'Lainnya',
  harga integer NOT NULL DEFAULT 0,
  stok integer NOT NULL DEFAULT 0 CHECK (stok >= 0),
  foto text NOT NULL DEFAULT '',
  deskripsi text NOT NULL DEFAULT '',
  aktif boolean NOT NULL DEFAULT true,
  label text NOT NULL DEFAULT '',
  harga_coret integer NOT NULL DEFAULT 0,
  urutan serial,
  dibuat timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE pesanan (
  id text PRIMARY KEY,
  waktu timestamptz NOT NULL DEFAULT now(),
  nama text NOT NULL,
  hp text NOT NULL,
  alamat text NOT NULL,
  wilayah text NOT NULL DEFAULT '',
  catatan text NOT NULL DEFAULT '',
  rincian text NOT NULL DEFAULT '',
  item jsonb NOT NULL DEFAULT '[]',
  jumlah_item integer NOT NULL DEFAULT 0,
  subtotal integer NOT NULL DEFAULT 0,
  voucher text NOT NULL DEFAULT '',
  diskon integer NOT NULL DEFAULT 0,
  ongkir integer,                      -- NULL = ongkir dikonfirmasi lewat WhatsApp
  total integer NOT NULL DEFAULT 0,
  pembayaran text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Baru' CHECK (status IN ('Baru','Dibayar','Diproses','Dikirim','Selesai','Batal'))
);
CREATE INDEX pesanan_waktu_idx ON pesanan (waktu DESC);

CREATE TABLE pengaturan (kunci text PRIMARY KEY, nilai text NOT NULL DEFAULT '');

CREATE TABLE banner (
  id serial PRIMARY KEY,
  judul text NOT NULL DEFAULT '',
  subjudul text NOT NULL DEFAULT '',
  gambar text NOT NULL DEFAULT '',
  aktif boolean NOT NULL DEFAULT true
);

CREATE TABLE voucher (
  kode text PRIMARY KEY,
  tipe text NOT NULL DEFAULT 'persen' CHECK (tipe IN ('persen','nominal')),
  nilai integer NOT NULL DEFAULT 0,
  minimal_belanja integer NOT NULL DEFAULT 0,
  maks_diskon integer NOT NULL DEFAULT 0,
  kuota integer NOT NULL DEFAULT 0,      -- 0 = tanpa batas
  terpakai integer NOT NULL DEFAULT 0,
  berlaku_sampai date,
  aktif boolean NOT NULL DEFAULT true,
  CONSTRAINT voucher_kuota_check CHECK (kuota = 0 OR terpakai <= kuota)
);

CREATE TABLE ongkir (
  id serial PRIMARY KEY,
  wilayah text NOT NULL UNIQUE,
  ongkir integer NOT NULL DEFAULT 0,     -- -1 = dikonfirmasi lewat WhatsApp
  keterangan text NOT NULL DEFAULT ''
);

CREATE TABLE foto (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mime text NOT NULL,
  data bytea NOT NULL,
  dibuat timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE login_gagal (kunci text PRIMARY KEY, jumlah integer NOT NULL DEFAULT 0, sampai timestamptz NOT NULL);
