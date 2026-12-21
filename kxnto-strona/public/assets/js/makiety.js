// kxnto™ – mini-makiety w kartach usług (HTML + CSS z klasami .mk-*). Owner wybiera typ w panelu.
import { logoSvg } from './core.js';

const okno = (adres, cialo) => `<div class="mk-okno"><div class="mk-pasek"><i></i><i></i><i></i><b>${adres}</b></div><div class="mk-cialo">${cialo}</div></div>`;

const MAKIETY = {
  strona: () =>
    okno(
      'twojamarka.pl',
      `<div class="mk-linia g"></div><div class="mk-linia" style="width:84%"></div><div class="mk-linia" style="width:52%"></div>
       <div class="mk-rzad" style="margin-top:4px"><span class="mk-btn">Zobacz ofertę</span><span class="mk-btn" style="background:#22222e">Kontakt</span></div>
       <div class="mk-rzad" style="margin-top:6px"><div class="mk-blok"></div><div class="mk-blok"></div><div class="mk-blok"></div></div>`,
    ),
  sklep: () =>
    okno(
      'sklep.twojserwer.pl',
      `<div class="mk-status"><i></i>Serwer online · 1 248 graczy</div>
       <div class="mk-rzad">${[['VIP', '19,99 zł'], ['SVIP', '39,99 zł'], ['Klucz', '4,99 zł']]
         .map(([n, c]) => `<div class="mk-produkt"><div class="mk-blok" style="height:26px;background:linear-gradient(135deg,color-mix(in srgb,var(--akcent) 45%,#171721),#171721)"></div><b>${n}</b><span>${c}</span></div>`)
         .join('')}</div>
       <div class="mk-rzad"><span class="mk-btn" style="flex:1">Kup teraz</span></div>`,
    ),
  bot: () => `<div class="mk-dc"><div class="kanal"># stwórz-ticket</div><div class="wiad"><span class="av"></span><div class="panel"><b>TICKETY</b><div class="mk-linia" style="width:90%"></div><div class="mk-linia" style="width:64%"></div><div class="przyc"><span>Zakup</span><span>Pomoc</span><span class="z">Partnerstwo</span></div></div></div><div class="wiad"><span class="av" style="background:#2a2a36"></span><div class="panel" style="border-color:var(--akcent-2)"><b>Ticket #0142 otwarty</b><div class="przyc"><span class="cz">Zamknij</span><span>Przejmij</span></div></div></div></div>`,
  plugin: () => `<div class="mk-gui">${['a', '', 'b', '', 'c', '', '', 'b', '', 'a', '', '', 'c', '', '', '', 'b', 'a']
    .map((k) => `<i${k ? ` class="${k}"` : ''}></i>`)
    .join('')}<div class="opis">/skrzynka otworz <b>legendarna</b></div></div>`,
  model: () => `<div class="mk mk-3d"><div class="mk-kostka"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="mk-cien"></div></div>`,
  grafika: () => `<div class="mk-figma"><div class="warstwy"><span></span><span></span><span></span><span></span><span></span></div><div class="plotno"><div class="ramka"></div><div class="zaz"></div><svg class="kursor-f" viewBox="0 0 24 24" fill="currentColor"><path d="M4 2l16 9-7 2-3 7z"/></svg></div></div>`,
  branding: () => `<div class="mk-brand"><div class="znak">${logoSvg()}</div><div class="paleta"><span style="background:var(--akcent)"></span><span style="background:var(--akcent-2)"></span><span style="background:#f3f3f6"></span><span style="background:#15151d;box-shadow:inset 0 0 0 1px var(--linia-2)"></span></div><div class="aa">Aa</div></div>`,
  motion: () => `<div class="mk-motion"><div class="podglad"><div class="kulka"></div></div><div class="os"><i style="left:8%"></i><i style="left:38%"></i><i style="left:72%"></i><b></b></div></div>`,
  wydajnosc: () => `<div class="mk-wyniki">${[
    ['Wydajność', 99],
    ['Dostępność', 100],
    ['SEO', 100],
  ]
    .map(([n, w]) => `<div class="mk-wynik" style="--w:${w}"><svg viewBox="0 0 58 58"><circle class="t" cx="29" cy="29" r="24"/><circle class="p" cx="29" cy="29" r="24"/></svg><strong>${w}</strong>${n}</div>`)
    .join('')}</div>`,
};

export function makieta(typ) {
  const f = MAKIETY[typ] || MAKIETY.strona;
  const html = f();
  return html.startsWith('<div class="mk ') ? html : `<div class="mk">${html}</div>`;
}

export const ikonaUslugi = (typ) => ({ strona: 'globe', sklep: 'cart', bot: 'bot', plugin: 'puzzle', model: 'cube', grafika: 'palette', branding: 'pen', motion: 'film', wydajnosc: 'zap' })[typ] || 'sparkles';
