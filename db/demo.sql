-- Data demo JENJEN SNACK: 100 produk (foto di static/demo), 10 pemasok, 30 pelanggan, 20 pembelian, 150 pesanan.
-- PERINGATAN: menghapus semua produk lalu mengisi ulang. Jalankan hanya untuk demo.

DELETE FROM produk; INSERT INTO produk (id,nama,kategori,harga,stok,foto,deskripsi,aktif,label,harga_coret,harga_modal,urutan)
SELECT 'P'||lpad(n::text,3,'0'), nama, kat, harga, stok, '/demo/p'||lpad(n::text,3,'0')||'.jpg',
 nama||' kemasan '||berat||'. Renyah, higienis, tanpa pengawet berlebih. Cocok untuk camilan keluarga.', true, label, coret, modal, n
FROM (VALUES (1,'Keripik Singkong Balado','Keripik',17000,66,'',0,11200,'150 gr'),(2,'Keripik Singkong Original','Keripik',10000,36,'Baru',0,6600,'150 gr'),(3,'Keripik Singkong Pedas Manis','Keripik',10000,58,'Terlaris',0,5900,'100 gr'),(4,'Keripik Kentang BBQ','Keripik',10000,3,'Terlaris',0,6200,'100 gr'),(5,'Keripik Kentang Sapi Panggang','Keripik',15000,14,'',0,10100,'250 gr'),(6,'Keripik Pisang Cokelat','Keripik',20000,57,'Terlaris',0,11900,'250 gr'),(7,'Keripik Pisang Manis','Keripik',15000,28,'',0,9300,'100 gr'),(8,'Keripik Pisang Asin','Keripik',20000,5,'',0,12200,'150 gr'),(9,'Keripik Tempe Daun Jeruk','Keripik',10000,45,'',0,6300,'250 gr'),(10,'Keripik Tempe Original','Keripik',10000,0,'Terlaris',0,6100,'200 gr'),(11,'Keripik Talas Balado','Keripik',15000,4,'',0,8700,'250 gr'),(12,'Keripik Ubi Ungu','Keripik',10000,37,'Promo',12000,6700,'250 gr'),(13,'Keripik Bayam','Keripik',20000,79,'',0,12900,'200 gr'),(14,'Keripik Pare','Keripik',18000,57,'',0,12700,'150 gr'),(15,'Keripik Usus Pedas','Keripik',20000,53,'Terlaris',0,11200,'100 gr'),(16,'Makaroni Pedas Daun Jeruk','Makaroni',13000,4,'',0,8300,'200 gr'),(17,'Makaroni Bantat Balado','Makaroni',13000,40,'Promo',16000,7400,'200 gr'),(18,'Makaroni Spiral Keju','Makaroni',18000,68,'',0,10900,'150 gr'),(19,'Makaroni Original Asin','Makaroni',15000,0,'Promo',18000,8700,'100 gr'),(20,'Makaroni Pedas Level 5','Makaroni',10000,3,'',0,6500,'200 gr'),(21,'Makaroni Jagung Bakar','Makaroni',12000,13,'',0,7900,'150 gr'),(22,'Makaroni Rumput Laut','Makaroni',13000,51,'',0,8600,'250 gr'),(23,'Makaroni Seblak Kencur','Makaroni',18000,43,'',0,10200,'150 gr'),(24,'Basreng Pedas Daun Jeruk','Basreng',8000,30,'',0,4900,'200 gr'),(25,'Basreng Original','Basreng',8000,66,'',0,4800,'250 gr'),(26,'Basreng Stik Balado','Basreng',8000,4,'',0,4400,'150 gr'),(27,'Basreng Keju','Basreng',10000,75,'',0,6900,'250 gr'),(28,'Basreng Super Pedas','Basreng',12000,78,'',0,6700,'100 gr'),(29,'Basreng Bawang','Basreng',20000,38,'Promo',24000,12700,'100 gr'),(30,'Seblak Kering Kencur','Kerupuk',20000,5,'',0,11100,'250 gr'),(31,'Kerupuk Bawang','Kerupuk',13000,47,'Baru',0,7800,'100 gr'),(32,'Kerupuk Udang','Kerupuk',17000,64,'Promo',20000,10400,'150 gr'),(33,'Kerupuk Kulit Sapi','Kerupuk',15000,38,'',0,10100,'200 gr'),(34,'Kerupuk Gendar','Kerupuk',18000,52,'Terlaris',0,10500,'150 gr'),(35,'Kerupuk Jengkol','Kerupuk',17000,63,'',0,10200,'100 gr'),(36,'Kerupuk Ikan Tenggiri','Kerupuk',20000,28,'',0,11200,'250 gr'),(37,'Kerupuk Seblak Pedas','Kerupuk',8000,21,'',0,5300,'200 gr'),(38,'Opak Singkong','Kerupuk',17000,3,'',0,10900,'150 gr'),(39,'Rengginang Terasi','Kerupuk',17000,25,'',0,11300,'250 gr'),(40,'Kue Bawang Gurih','Kue Kering',40000,30,'',0,25300,'150 gr'),(41,'Nastar Nanas','Kue Kering',35000,5,'',0,23100,'150 gr'),(42,'Kastengel Keju','Kue Kering',45000,3,'',0,27500,'150 gr'),(43,'Putri Salju','Kue Kering',40000,20,'',0,22400,'100 gr'),(44,'Lidah Kucing','Kue Kering',25000,52,'Baru',0,17800,'250 gr'),(45,'Kue Sagu Keju','Kue Kering',30000,20,'Promo',36000,17300,'250 gr'),(46,'Choco Chip Cookies','Kue Kering',30000,42,'',0,18900,'150 gr'),(47,'Kue Kacang','Kue Kering',35000,79,'',0,19600,'150 gr'),(48,'Semprit Mentega','Kue Kering',25000,59,'',0,16300,'100 gr'),(49,'Stik Keju','Kue Kering',35000,64,'Terlaris',0,23600,'100 gr'),(50,'Pastel Mini Abon','Kue Kering',30000,0,'Baru',0,17300,'100 gr'),(51,'Kue Gabin','Kue Kering',40000,28,'',0,22800,'150 gr'),(52,'Kacang Bawang','Kacang',12000,72,'',0,6800,'150 gr'),(53,'Kacang Telur','Kacang',13000,65,'',0,9200,'100 gr'),(54,'Kacang Mete Madu','Kacang',13000,69,'',0,8600,'250 gr'),(55,'Kacang Atom Pedas','Kacang',17000,20,'',0,9600,'250 gr'),(56,'Kacang Koro','Kacang',10000,73,'',0,7200,'150 gr'),(57,'Kacang Polong Wasabi','Kacang',15000,47,'',0,9200,'150 gr'),(58,'Kacang Sukro','Kacang',18000,54,'',0,11000,'200 gr'),(59,'Kacang Almond Panggang','Kacang',12000,25,'Terlaris',0,7900,'200 gr'),(60,'Cokelat Batang Susu','Cokelat',15000,0,'Terlaris',0,9000,'250 gr'),(61,'Cokelat Kacang Almond','Cokelat',12000,0,'Terlaris',0,7900,'200 gr'),(62,'Cokelat Wafer Renyah','Cokelat',25000,80,'',0,15500,'150 gr'),(63,'Cokelat Isi Kurma','Cokelat',15000,45,'',0,8900,'150 gr'),(64,'Choco Crunchy Bites','Cokelat',15000,62,'Baru',0,10600,'150 gr'),(65,'Brownies Kering','Cokelat',25000,17,'Terlaris',0,17600,'100 gr'),(66,'Permen Jahe','Permen & Manisan',17000,61,'Promo',20000,12100,'150 gr'),(67,'Permen Susu','Permen & Manisan',15000,76,'',0,9300,'200 gr'),(68,'Manisan Mangga','Permen & Manisan',20000,35,'Terlaris',0,12900,'100 gr'),(69,'Manisan Pala','Permen & Manisan',17000,0,'Terlaris',0,12100,'200 gr'),(70,'Dodol Garut','Permen & Manisan',17000,78,'',0,10100,'150 gr'),(71,'Wajit Cililin','Permen & Manisan',15000,5,'',0,9100,'150 gr'),(72,'Jelly Rasa Buah','Permen & Manisan',12000,67,'',0,7400,'100 gr'),(73,'Permen Asam Jawa','Permen & Manisan',15000,27,'',0,8600,'250 gr'),(74,'Rangginang Manis','Snack Tradisional',12000,61,'Promo',14000,7500,'200 gr'),(75,'Opak Ketan','Snack Tradisional',10000,78,'Terlaris',0,5800,'250 gr'),(76,'Kue Semprong','Snack Tradisional',18000,57,'',0,9900,'250 gr'),(77,'Gapit Cirebon','Snack Tradisional',20000,41,'Promo',24000,14300,'150 gr'),(78,'Kembang Goyang','Snack Tradisional',13000,61,'',0,8200,'200 gr'),(79,'Akar Kelapa','Snack Tradisional',15000,50,'Terlaris',0,8600,'100 gr'),(80,'Emping Melinjo Manis','Snack Tradisional',10000,71,'',0,6200,'100 gr'),(81,'Emping Melinjo Pedas','Snack Tradisional',20000,54,'',0,12400,'200 gr'),(82,'Cireng Kering','Snack Tradisional',10000,63,'',0,6300,'200 gr'),(83,'Tahu Walik Kering','Snack Tradisional',17000,36,'Baru',0,10800,'150 gr'),(84,'Ladu Garut','Snack Tradisional',20000,59,'Promo',24000,12700,'100 gr'),(85,'Kolontong Ketan','Snack Tradisional',15000,63,'',0,9300,'200 gr'),(86,'Bandrek Instan','Minuman',10000,27,'',0,5600,'10 sachet'),(87,'Bajigur Instan','Minuman',12000,75,'Baru',0,7000,'10 sachet'),(88,'Wedang Jahe Sachet','Minuman',12000,69,'Terlaris',0,6900,'10 sachet'),(89,'Kopi Susu Botol','Minuman',7000,41,'',0,4200,'250 ml'),(90,'Teh Lemon Botol','Minuman',6000,60,'Terlaris',0,4200,'250 ml'),(91,'Susu Kedelai Botol','Minuman',12000,70,'',0,8500,'250 ml'),(92,'Es Kopi Aren Botol','Minuman',6000,52,'',0,3400,'250 ml'),(93,'Sirup Markisa','Minuman',5000,24,'',0,3000,'10 sachet'),(94,'Jus Jambu Botol','Minuman',8000,59,'',0,4400,'250 ml'),(95,'Cokelat Panas Sachet','Minuman',7000,16,'',0,5000,'10 sachet'),(96,'Teh Tarik Sachet','Minuman',12000,60,'Baru',0,7200,'10 sachet'),(97,'Air Mineral 600ml','Minuman',12000,61,'',0,8200,'10 sachet'),(98,'Lemon Tea Sachet','Minuman',6000,68,'',0,3500,'10 sachet'),(99,'Jahe Merah Instan','Minuman',8000,5,'',0,4800,'10 sachet'),(100,'Sari Kacang Hijau','Minuman',8000,29,'',0,5000,'10 sachet')) AS v(n,nama,kat,harga,stok,label,coret,modal,berat);

INSERT INTO pemasok (nama,hp,alamat,catatan) VALUES
('CV Sumber Rasa Cimahi','081322145566','Jl. Kebon Kopi No. 12, Cimahi Utara','Keripik singkong & pisang'),
('UD Makmur Snack','082115587340','Jl. Leuwigajah No. 88, Cimahi Selatan','Makaroni & basreng'),
('Pabrik Kerupuk Sri Rejeki','085720931122','Jl. Raya Batujajar No. 3, Bandung Barat','Kerupuk & opak'),
('Toko Kue Bu Ani','081394456781','Jl. Sangkuriang No. 21, Cimahi Tengah','Kue kering'),
('PT Kacang Garuda Lokal','087822113456','Jl. Soekarno-Hatta No. 501, Bandung','Aneka kacang'),
('Distributor Cokelat Priangan','081221907765','Jl. Pasirkaliki No. 140, Bandung','Cokelat & wafer'),
('Dodol Garut Picnic Supplier','085314567890','Jl. Ciledug No. 7, Garut','Dodol & manisan'),
('UMKM Rangginang Ceu Imas','089612345001','Kp. Cireundeu RT 02, Cimahi Selatan','Snack tradisional'),
('CV Minuman Segar Jabar','082240012233','Jl. Industri No. 9, Padalarang','Minuman botol & sachet'),
('Grosir Snack Pasar Atas','081809876543','Pasar Atas Blok C-15, Cimahi Tengah','Campuran, harga grosir');
INSERT INTO pelanggan (token,nama,hp,alamat,wilayah,lat,lng,dibuat) VALUES
(md5(random()::text||0),'Asep Saepudin','089587789328','Jl. Melong No. 162, RT 03/RW 02, Cimahi Selatan','Cimahi Selatan',-6.883738,107.513508,now()-interval '73 days'),
(md5(random()::text||1),'Dewi Lestari','081296792908','Jl. Kerkof No. 16, RT 01/RW 04, Cimahi Selatan','Cimahi Selatan',-6.853430,107.540977,now()-interval '64 days'),
(md5(random()::text||2),'Rina Kurniasih','085379383470','Jl. Cihanjuang No. 22, RT 08/RW 11, Cimahi Selatan','Cimahi Selatan',-6.895529,107.564859,now()-interval '15 days'),
(md5(random()::text||3),'Ujang Supriatna','085253840191','Jl. Cibeber No. 28, RT 05/RW 07, Cimahi Tengah','Cimahi Tengah',-6.910322,107.506013,now()-interval '5 days'),
(md5(random()::text||4),'Siti Nurhaliza','082230766619','Jl. Cihanjuang No. 51, RT 05/RW 06, Cimahi Tengah','Cimahi Tengah',-6.908900,107.524955,now()-interval '57 days'),
(md5(random()::text||5),'Budi Santoso','081323100772','Jl. Cihanjuang No. 144, RT 04/RW 08, Cimahi Utara','Cimahi Utara',-6.879379,107.564117,now()-interval '21 days'),
(md5(random()::text||6),'Euis Rahmawati','085761663049','Jl. Gatot Subroto No. 6, RT 04/RW 03, Cimahi','Kota/Kab. Bandung',-6.887401,107.556263,now()-interval '17 days'),
(md5(random()::text||7),'Dadang Hermawan','081223740954','Jl. Cibeber No. 19, RT 02/RW 02, Cimahi','Ambil di toko (Leuwigajah)',-6.900389,107.543195,now()-interval '6 days'),
(md5(random()::text||8),'Neng Yuliani','087755972979','Jl. Mahar Martanegara No. 99, RT 03/RW 11, Cimahi Selatan','Cimahi Selatan',-6.904211,107.559505,now()-interval '36 days'),
(md5(random()::text||9),'Agus Setiawan','082228367916','Jl. Sadarmanah No. 27, RT 02/RW 01, Cimahi Selatan','Cimahi Selatan',-6.879135,107.520311,now()-interval '55 days'),
(md5(random()::text||10),'Lilis Suryani','085269748212','Jl. Amir Machmud No. 123, RT 09/RW 11, Cimahi Selatan','Cimahi Selatan',-6.855332,107.541858,now()-interval '40 days'),
(md5(random()::text||11),'Hendra Gunawan','082230146730','Jl. Sadarmanah No. 46, RT 05/RW 06, Cimahi Tengah','Cimahi Tengah',-6.877830,107.563384,now()-interval '16 days'),
(md5(random()::text||12),'Teti Herawati','085327589290','Jl. Cimindi No. 5, RT 08/RW 15, Cimahi Tengah','Cimahi Tengah',-6.889977,107.523708,now()-interval '9 days'),
(md5(random()::text||13),'Yudi Prasetyo','081291714521','Jl. Kerkof No. 116, RT 09/RW 06, Cimahi Utara','Cimahi Utara',-6.863410,107.559012,now()-interval '21 days'),
(md5(random()::text||14),'Nining Wulandari','085351716079','Jl. Sadarmanah No. 160, RT 07/RW 07, Cimahi','Kota/Kab. Bandung',-6.874212,107.541532,now()-interval '15 days'),
(md5(random()::text||15),'Cecep Hidayat','081314656977','Jl. Melong No. 139, RT 02/RW 09, Cimahi','Ambil di toko (Leuwigajah)',-6.862485,107.506787,now()-interval '16 days'),
(md5(random()::text||16),'Ai Nurjanah','089503179740','Jl. Baros No. 78, RT 03/RW 11, Cimahi Selatan','Cimahi Selatan',-6.872177,107.536104,now()-interval '48 days'),
(md5(random()::text||17),'Rudi Hartono','089573564363','Jl. Cimindi No. 55, RT 07/RW 04, Cimahi Selatan','Cimahi Selatan',-6.874182,107.523989,now()-interval '22 days'),
(md5(random()::text||18),'Wulan Sari','082175014217','Jl. Melong No. 71, RT 04/RW 14, Cimahi Selatan','Cimahi Selatan',-6.886021,107.542544,now()-interval '68 days'),
(md5(random()::text||19),'Iwan Kurniawan','085397510490','Jl. Cihanjuang No. 72, RT 06/RW 05, Cimahi Tengah','Cimahi Tengah',-6.869550,107.538842,now()-interval '22 days'),
(md5(random()::text||20),'Ratna Dewi','085773043201','Jl. Melong No. 28, RT 09/RW 11, Cimahi Tengah','Cimahi Tengah',-6.870206,107.527121,now()-interval '14 days'),
(md5(random()::text||21),'Dedi Mulyadi','082237420780','Jl. Mahar Martanegara No. 58, RT 05/RW 13, Cimahi Utara','Cimahi Utara',-6.890798,107.546839,now()-interval '71 days'),
(md5(random()::text||22),'Fitri Handayani','089692631662','Jl. Melong No. 117, RT 04/RW 11, Cimahi','Kota/Kab. Bandung',-6.852887,107.505404,now()-interval '75 days'),
(md5(random()::text||23),'Asih Sumiati','087785753113','Jl. Amir Machmud No. 100, RT 02/RW 05, Cimahi','Ambil di toko (Leuwigajah)',-6.877413,107.552447,now()-interval '46 days'),
(md5(random()::text||24),'Bambang Irawan','085205810758','Jl. Cibeber No. 71, RT 08/RW 15, Cimahi Selatan','Cimahi Selatan',-6.913011,107.553548,now()-interval '13 days'),
(md5(random()::text||25),'Yanti Susanti','085702852728','Jl. Cimindi No. 133, RT 08/RW 15, Cimahi Selatan','Cimahi Selatan',-6.880519,107.561949,now()-interval '16 days'),
(md5(random()::text||26),'Opik Taufik','082278848288','Jl. Leuwigajah No. 144, RT 05/RW 05, Cimahi Selatan','Cimahi Selatan',-6.868009,107.562287,now()-interval '31 days'),
(md5(random()::text||27),'Mega Puspita','085228849736','Jl. Cijerah No. 30, RT 09/RW 01, Cimahi Tengah','Cimahi Tengah',-6.872634,107.506665,now()-interval '10 days'),
(md5(random()::text||28),'Ade Rohman','089668917121','Jl. Cimindi No. 138, RT 08/RW 07, Cimahi Tengah','Cimahi Tengah',-6.850545,107.553024,now()-interval '56 days'),
(md5(random()::text||29),'Intan Permata','085237725678','Jl. Baros No. 28, RT 04/RW 07, Cimahi Utara','Cimahi Utara',-6.871747,107.560516,now()-interval '21 days');

DO $$
DECLARE
  d int; bid int; sid int; tot int; r record; c record; n int; k int; q int;
  w timestamptz; sub int; jml int; dis int; ong int; items jsonb; rinci text; st text; vk text; oid text;
BEGIN
  PERFORM setseed(0.42);
  -- Pembelian stok: kira-kira tiap 3 hari selama 60 hari terakhir
  FOR d IN SELECT generate_series(60, 1, -3) LOOP
    SELECT id INTO sid FROM pemasok ORDER BY random() LIMIT 1;
    INSERT INTO pembelian (tanggal, pemasok, pemasok_id, catatan, total)
      SELECT ((now() AT TIME ZONE 'Asia/Jakarta')::date - d), nama, id, 'Nota #' || (1000 + d), 0 FROM pemasok WHERE id = sid RETURNING id INTO bid;
    tot := 0;
    FOR r IN SELECT id, nama, harga_modal FROM produk ORDER BY random() LIMIT (2 + floor(random() * 4))::int LOOP
      q := (10 + floor(random() * 31))::int;
      INSERT INTO pembelian_item (pembelian_id, produk_id, nama_produk, qty, harga_beli) VALUES (bid, r.id, r.nama, q, r.harga_modal);
      tot := tot + q * r.harga_modal;
    END LOOP;
    UPDATE pembelian SET total = tot WHERE id = bid;
  END LOOP;

  -- Pesanan: 150 pesanan selama 60 hari, makin ramai mendekati hari ini
  FOR n IN 1..150 LOOP
    d := floor(60 * power(random(), 1.6))::int;
    w := (((now() AT TIME ZONE 'Asia/Jakarta')::date - d) + make_interval(hours => (8 + floor(random() * 12))::int, mins => floor(random() * 60)::int)) AT TIME ZONE 'Asia/Jakarta';
    IF w > now() THEN w := now() - make_interval(mins => (5 + floor(random() * 120))::int); END IF;
    SELECT * INTO c FROM pelanggan ORDER BY random() LIMIT 1;
    sub := 0; jml := 0; items := '[]'::jsonb; rinci := '';
    FOR r IN SELECT id, nama, harga, harga_modal FROM produk ORDER BY random() LIMIT (1 + floor(random() * 4))::int LOOP
      k := (1 + floor(random() * 3))::int;
      sub := sub + k * r.harga; jml := jml + k;
      items := items || jsonb_build_object('id', r.id, 'nama', r.nama, 'harga', r.harga, 'modal', r.harga_modal, 'qty', k);
      rinci := rinci || CASE WHEN rinci = '' THEN '' ELSE E'\n' END || k || 'x ' || r.nama || ' @' || replace(to_char(r.harga, 'FM999,999,999'), ',', '.') || ' = ' || replace(to_char(k * r.harga, 'FM999,999,999'), ',', '.');
    END LOOP;
    vk := ''; dis := 0;
    IF sub >= 30000 AND random() < 0.2 THEN vk := 'HEMAT10'; dis := least(10000, round(sub * 0.1)::int); END IF;
    SELECT o.ongkir INTO ong FROM ongkir o WHERE o.wilayah = c.wilayah;
    IF ong IS NULL OR ong < 0 THEN ong := NULL; END IF;
    IF ong > 0 AND c.wilayah = 'Cimahi Selatan' AND sub - dis >= 50000 THEN ong := 0; END IF;
    IF d >= 3 THEN st := CASE WHEN random() < 0.08 THEN 'Batal' ELSE 'Selesai' END;
    ELSE st := (ARRAY['Baru','Baru','Dibayar','Diproses','Dikirim','Selesai'])[1 + floor(random() * 6)::int]; END IF;
    oid := 'JJ' || to_char(w AT TIME ZONE 'Asia/Jakarta', 'YYMMDD-HH24MISS') || upper(substr(md5(random()::text), 1, 2));
    INSERT INTO pesanan (id, waktu, nama, hp, alamat, wilayah, catatan, rincian, item, jumlah_item, subtotal, voucher, diskon, ongkir, total, pembayaran, status, pelanggan_id, lokasi)
    VALUES (oid, w, c.nama, c.hp, c.alamat, c.wilayah, CASE WHEN random() < 0.15 THEN 'Tolong jangan terlalu pedas' ELSE '' END, rinci, items, jml, sub, vk, dis, ong,
            sub - dis + coalesce(ong, 0), CASE WHEN random() < 0.55 THEN 'Transfer' ELSE 'COD' END, st, c.id,
            'https://maps.google.com/?q=' || to_char(c.lat, 'FM990.000000') || ',' || to_char(c.lng, 'FM9990.000000'))
    ON CONFLICT (id) DO NOTHING;
  END LOOP;
  UPDATE voucher SET terpakai = (SELECT count(*) FROM pesanan WHERE voucher = 'HEMAT10' AND status <> 'Batal') WHERE kode = 'HEMAT10';
END $$;
