/**
 * Pengganti google.script.run untuk versi Vercel.
 * google.script.run.withSuccessHandler(ok).withFailureHandler(gagal).namaFungsi(arg1, arg2)
 * dikirim sebagai POST /api/rpc { fn, args }.
 */
(function () {
  function runner(ok, gagal) {
    return new Proxy({}, {
      get: function (_, nama) {
        if (nama === 'withSuccessHandler') return function (f) { return runner(f, gagal); };
        if (nama === 'withFailureHandler') return function (f) { return runner(ok, f); };
        if (nama === 'withUserObject') return function () { return runner(ok, gagal); };
        return function () {
          var args = Array.prototype.slice.call(arguments);
          fetch('/api/rpc', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fn: nama, args: args })
          })
            .then(function (r) {
              return r.json().catch(function () { throw new Error('Server sedang sibuk. Coba lagi.'); });
            })
            .then(function (j) {
              if (j && j.ok) { if (ok) ok(j.data); }
              else throw new Error((j && j.error) || 'Terjadi kesalahan.');
            })
            .catch(function (e) {
              if (!(e instanceof Error) || /fetch|network/i.test(e.message)) e = new Error('Koneksi internet bermasalah. Coba lagi.');
              if (gagal) gagal(e); else console.error(e);
            });
        };
      }
    });
  }
  window.google = window.google || {};
  window.google.script = { get run() { return runner(null, null); } };
})();
