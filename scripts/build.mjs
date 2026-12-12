/**
 * Menyusun folder public/ untuk Vercel dari src/ (halaman ala Apps Script) + ikon di root repo.
 * - <?!= include('Logo'); ?> diganti isi src/Logo.html
 * - ditambah ikon, manifest, dan gas-shim.js (pengganti google.script.run)
 */
import fs from 'node:fs';
import path from 'node:path';

const akar = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const keluar = path.join(akar, 'public');
fs.rmSync(keluar, { recursive: true, force: true });
fs.mkdirSync(keluar, { recursive: true });

// Aset statis: ikon/gambar di root repo + isi folder static/
for (const f of fs.readdirSync(akar)) {
  if (/\.(png|jpg|jpeg|ico|svg|webp)$/i.test(f)) fs.copyFileSync(path.join(akar, f), path.join(keluar, f));
}
for (const f of fs.readdirSync(path.join(akar, 'static'))) fs.copyFileSync(path.join(akar, 'static', f), path.join(keluar, f));

const KEPALA = `
  <meta name="theme-color" content="#0E1F45">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="JenJen Snack">
  <script src="/gas-shim.js"></script>`;

function susun(sumber, tujuan, judul, tambahan = '') {
  let html = fs.readFileSync(path.join(akar, 'src', sumber), 'utf8');
  html = html.replace(/<\?!=\s*include\(['"](\w+)['"]\);?\s*\?>/g, (_, nama) => fs.readFileSync(path.join(akar, 'src', nama + '.html'), 'utf8'));
  if (/<\?/.test(html)) throw new Error(sumber + ' masih berisi scriptlet Apps Script yang belum didukung.');
  html = html.replace(/<base target="_top">\s*/i, '');
  if (!/<meta name="viewport"/i.test(html)) html = html.replace(/<meta charset="utf-8">/i, '$&\n  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">');
  if (!/<title>/i.test(html)) html = html.replace(/<\/head>/i, `  <title>${judul}</title>\n</head>`);
  html = html.replace(/<\/head>/i, KEPALA + tambahan + '\n</head>');
  fs.writeFileSync(path.join(keluar, tujuan), html);
}

// Link lama ".../?admin" diarahkan ke /admin
susun('Index.html', 'index.html', 'JENJEN SNACK · Snack Kemasan Cimahi',
  `\n  <meta name="description" content="Pesan snack kemasan JENJEN SNACK lewat HP. Jl. Sadarmanah Leuwi Gajah, Kota Cimahi.">
  <meta property="og:title" content="JENJEN SNACK · Camilan enak, tinggal pesan">
  <meta property="og:description" content="Snack kemasan pilihan. Pesan lewat HP, konfirmasi via WhatsApp.">
  <meta property="og:image" content="/banner.jpg">
  <script>if (/[?&]admin\\b/.test(location.search)) location.replace('/admin');</script>`);
susun('Admin.html', 'admin.html', 'Admin · JENJEN SNACK', '\n  <meta name="robots" content="noindex">');
console.log('public/ siap:', fs.readdirSync(keluar).join(', '));
