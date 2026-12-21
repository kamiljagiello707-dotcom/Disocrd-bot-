// Router API: /api/... → publiczne albo panel admina
import { config } from './config.js';
import { bazaGotowa } from './db.js';
import { BladHttp, json } from './http.js';
import { kto } from './auth.js';
import { wyslijPlik } from './pliki.js';
import { publiczne, wymagajBazy } from './publiczne.js';
import { admin } from './admin.js';

export async function api(req, res) {
  const url = new URL(req.url, 'http://x');
  const sciezka = url.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  const czesci = sciezka.split('/').map((c) => {
    try {
      return decodeURIComponent(c);
    } catch {
      return '';
    }
  });
  const m = req.method;
  try {
    // zmiany tylko z naszej strony (własny nagłówek wymusza preflight CORS u obcych domen)
    if (m !== 'GET' && m !== 'HEAD' && req.headers['x-kx'] !== '1') throw new BladHttp(403, 'Brak dostępu.');

    if (sciezka === 'zdrowie') return json(res, 200, { ok: true, baza: bazaGotowa(), panel: !!config.ownerHaslo });
    if (czesci[0] === 'pliki' && czesci.length === 2 && (m === 'GET' || m === 'HEAD')) {
      wymagajBazy();
      return await wyslijPlik(req, res, czesci[1], !!(await kto(req)));
    }
    if (sciezka === 'strona' && m === 'GET') return await publiczne.strona(req, res);
    if (sciezka === 'projekty' && m === 'GET') return await publiczne.projekty(req, res, url);
    if (czesci[0] === 'projekty' && czesci.length === 2 && m === 'GET') return await publiczne.projekt(req, res, czesci[1]);
    if (czesci[0] === 'projekty' && czesci.length === 3 && czesci[2] === 'wyswietlenie' && m === 'POST') return await publiczne.wyswietlenie(req, res, czesci[1]);
    if (sciezka === 'kontakt' && m === 'POST') return await publiczne.kontakt(req, res);
    if (czesci[0] === 'admin') return await admin(req, res, czesci.slice(1), m, url);
    throw new BladHttp(404, 'Nie ma takiego adresu API.');
  } catch (e) {
    if (res.headersSent) {
      console.error('API (po wysłaniu nagłówków):', e.message);
      return res.destroy();
    }
    if (e instanceof BladHttp) return json(res, e.status, { blad: e.message });
    if (e?.name === 'ValidationError' || e?.name === 'CastError') return json(res, 400, { blad: 'Coś się nie zgadza w danych – sprawdź formularz.' });
    if (e?.code === 11000) return json(res, 409, { blad: 'Coś o takiej nazwie/adresie już istnieje.' });
    console.error('API:', e);
    return json(res, 500, { blad: 'Ups, coś się wysypało 😬 Spróbuj za chwilę.' });
  }
}
