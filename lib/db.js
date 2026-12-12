import { neon } from '@neondatabase/serverless';

let _sql;
/** Koneksi ke Neon lewat HTTP (cocok untuk fungsi serverless Vercel). */
export function db() {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL belum diatur di Vercel (Settings > Environment Variables).');
    _sql = neon(url);
  }
  return _sql;
}

/** Jalankan satu query berparameter: q('SELECT ... WHERE id = $1', [id]) */
export function q(text, params = []) {
  if (globalThis.__jjDbUji) return globalThis.__jjDbUji.q(text, params); // hanya untuk tes lokal
  return db().query(text, params);
}

/** Jalankan beberapa query dalam satu transaksi (semua berhasil atau semua batal). */
export function tx(list) {
  if (globalThis.__jjDbUji) return globalThis.__jjDbUji.tx(list); // hanya untuk tes lokal
  const sql = db();
  return sql.transaction(list.map(([text, params]) => sql.query(text, params || [])));
}
