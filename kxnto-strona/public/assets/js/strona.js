// kxnto™ – proste podstrony (polityka prywatności, 404): nawigacja, stopka, kolory z panelu, animacje wejścia
import { $, $$, esc, daneStrony, ustawKolory, ustawStatus, ozyw, start, stopka, odslonStrone } from './core.js';

start({ strona: '' });
const main = $('#tresc');

async function init() {
  let d = null;
  try {
    d = await daneStrony();
  } catch {}
  if (d) {
    ustawKolory(d.tresci);
    // dane kontaktowe z panelu wpinają się w tekst (np. e-mail w polityce prywatności)
    const k = d.tresci.kontakt || {};
    const kontakt = [k.email && `e-mail <a href="mailto:${esc(k.email)}">${esc(k.email)}</a>`, k.discord && `Discord: <strong>${esc(k.discord)}</strong>`].filter(Boolean).join(' albo ');
    $$('[data-kontakt]').forEach((el) => (el.innerHTML = kontakt || 'formularz kontaktowy na <a href="/#kontakt">stronie głównej</a>'));
    main.after(stopka(d));
    ustawStatus(d.tresci);
  }
  odslonStrone();
  setTimeout(() => ozyw(), 120);
}
init();
