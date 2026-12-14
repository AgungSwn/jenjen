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

-- Pelanggan: daftar sekali (nama, HP, alamat, lokasi), masuk otomatis tanpa PIN lewat token di HP pembeli.
CREATE TABLE pelanggan (
  id serial PRIMARY KEY,
  token text NOT NULL UNIQUE,
  nama text NOT NULL,
  hp text NOT NULL UNIQUE,             -- disimpan dalam bentuk 08xxxxxxxxxx
  alamat text NOT NULL,
  wilayah text NOT NULL DEFAULT '',
  lat double precision,
  lng double precision,
  maps text NOT NULL DEFAULT '',       -- link Google Maps lokasi pelanggan
  dibuat timestamptz NOT NULL DEFAULT now(),
  terakhir_aktif timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE pesanan ADD COLUMN pelanggan_id integer REFERENCES pelanggan(id) ON DELETE SET NULL, ADD COLUMN lokasi text NOT NULL DEFAULT '';
CREATE INDEX pesanan_pelanggan_idx ON pesanan (pelanggan_id);

-- Pembelian (stok masuk dari pemasok) + harga modal untuk laporan laba.
ALTER TABLE produk ADD COLUMN harga_modal integer NOT NULL DEFAULT 0;   -- harga beli terakhir per pcs
CREATE TABLE pembelian (
  id serial PRIMARY KEY,
  tanggal date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Jakarta')::date,
  pemasok text NOT NULL DEFAULT '',
  catatan text NOT NULL DEFAULT '',
  total integer NOT NULL DEFAULT 0,
  dibuat timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE pembelian_item (
  id serial PRIMARY KEY,
  pembelian_id integer NOT NULL REFERENCES pembelian(id) ON DELETE CASCADE,
  produk_id text REFERENCES produk(id) ON DELETE SET NULL,
  nama_produk text NOT NULL,
  qty integer NOT NULL CHECK (qty > 0),
  harga_beli integer NOT NULL DEFAULT 0 CHECK (harga_beli >= 0)
);
CREATE INDEX pembelian_tanggal_idx ON pembelian (tanggal DESC);

-- Pemasok (supplier)
CREATE TABLE pemasok (
  id serial PRIMARY KEY,
  nama text NOT NULL UNIQUE,
  hp text NOT NULL DEFAULT '',
  alamat text NOT NULL DEFAULT '',
  catatan text NOT NULL DEFAULT '',
  aktif boolean NOT NULL DEFAULT true,
  dibuat timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE pembelian ADD COLUMN pemasok_id integer REFERENCES pemasok(id) ON DELETE SET NULL;

-- Banner promo/iklan diatur dari tab Banner di admin (2026-12-14).
ALTER TABLE banner
  ADD COLUMN IF NOT EXISTS label text NOT NULL DEFAULT 'PROMO',   -- tulisan kecil di pojok banner; kosong = tanpa label
  ADD COLUMN IF NOT EXISTS link text NOT NULL DEFAULT '',          -- 'produk:P001' atau https://...
  ADD COLUMN IF NOT EXISTS urutan integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS mulai date,                             -- NULL = langsung tampil
  ADD COLUMN IF NOT EXISTS sampai date;                            -- NULL = tanpa batas
UPDATE banner SET urutan = id WHERE urutan = 0;
