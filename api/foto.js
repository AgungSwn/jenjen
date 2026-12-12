/** GET /foto/<uuid>  ->  gambar produk yang disimpan di Neon. */
import { q } from '../lib/db.js';

export default async function handler(req, res) {
  const id = String(req.query.id || '');
  if (!/^[0-9a-f-]{36}$/.test(id)) return res.status(404).end();
  const r = await q("SELECT mime, encode(data, 'base64') AS b64 FROM foto WHERE id = $1", [id]);
  if (!r.length) return res.status(404).end();
  res.setHeader('Content-Type', r[0].mime);
  // Foto tidak pernah berubah (ganti foto = id baru), jadi aman di-cache lama.
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.status(200).send(Buffer.from(r[0].b64, 'base64'));
}
