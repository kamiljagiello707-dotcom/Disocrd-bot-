// 🛍️ KATALOG – panel zespołu (dodaj / edytuj / status / usuń, do 10 zdjęć) → karta produktu ze zdjęciami
// → publiczny katalog z menu → „Kupuję” / „Zapytaj” otwiera ticket z tym produktem
const config = require('../core/config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, link, select, ok, err, info, L, k, ph, EPH } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { przeslane, pobierzZdjecia, linkiZWiadomosci } = require('../core/pliki');

const db = store('produkty', { counter: 0, items: {} });

const STATUS = {
  dostepny: { emoji: '🟢', label: 'Dostępny' },
  rezerwacja: { emoji: '🟡', label: 'Zarezerwowany' },
  sprzedany: { emoji: '🔴', label: 'Sprzedany' },
};

const wszystkie = () => Object.values(db.data.items).filter((p) => !p.removed).sort((a, b) => b.createdAt - a.createdAt);
const dostepne = () => wszystkie().filter((p) => p.status === 'dostepny');
const produkt = (num) => {
  const p = db.data.items[num];
  return p && !p.removed ? p : null;
};

// „Nike | 42 | bardzo dobry” → { brand, size, condition }
function szczegoly(s) {
  const parts = String(s || '')
    .split(/\s*[|•;]\s*/)
    .map((x) => x.trim())
    .filter(Boolean);
  return { brand: parts[0] || '', size: parts[1] || '', condition: parts.slice(2).join(', ') || '' };
}
const szczegolyTekst = (p) => [p.details?.brand, p.details?.size, p.details?.condition].filter(Boolean).join(' | ');
const krotko = (p) => [p.details?.brand, p.details?.size && `rozm. ${p.details.size}`, p.details?.condition].filter(Boolean).join(' • ');

// ── karta produktu ──
function karta(p, { urls, podglad = false } = {}) {
  const st = STATUS[p.status] || STATUS.dostepny;
  const em = u.productEmoji(p.name);
  const sold = p.status === 'sprzedany';
  const d = p.details || {};
  const P = panel()
    .allow({ roles: !podglad && p.ping ? [p.ping] : [] })
    .header(sold ? 'Sprzedane' : `Produkt #${u.pad(p.num)}`, em)
    .sep()
    .q(
      L('tag', `**Nazwa:** ${sold ? `~~${k(u.clean(p.name, 80))}~~` : k(u.clean(p.name, 80))}`),
      L('money', `**Cena:** ${k(u.money(p.price))}`),
      d.brand ? L('shirt', `**Marka:** ${k(d.brand)}`) : null,
      d.size ? L('ruler', `**Rozmiar:** ${k(d.size)}`) : null,
      d.condition ? L('sparkles', `**Stan:** ${k(d.condition)}`) : null,
      L(st.emoji, `**Status:** ${k(st.label)}${sold && p.soldAt ? ` • <t:${p.soldAt}:R>` : ''}`),
    );
  if (p.desc) P.q(L('pencil', '**Opis:**'), u.clean(p.desc, 1500));
  P.q(sold ? L('eyes', '**Ten już poleciał** 🔥 Zerknij do __katalogu__ – co chwilę **coś wpada**!') : L('arrow', '**Podoba się?** Kliknij __Kupuję__ i **lecimy** z zamówieniem!'));
  P.sep().row(
    p.status === 'dostepny'
      ? btn(`kt:buy:${p.num}`, 'Kupuję', 'cart', 'Success')
      : btn(`kt:buy:${p.num}`, p.status === 'rezerwacja' ? 'Zarezerwowany' : 'Sprzedany', p.status === 'rezerwacja' ? 'hourglass' : 'lock', 'Secondary', true),
    btn(`kt:ask:${p.num}`, 'Zapytaj', 'question', 'Secondary', sold),
    /^https?:\/\//.test(p.vinted || '') ? link(p.vinted, 'Zobacz na Vinted', 'vinted') : null,
  );
  const zdj = urls || (p.images || []).map((n) => `attachment://${n}`);
  if (zdj.length) P.sep().gallery(zdj);
  if (!podglad && !sold && p.ping) P.text(`-# ${L('bell', `<@&${p.ping}>`)}`);
  return P.foot(`Produkt #${u.pad(p.num)}`);
}

// ── publiczny katalog ──
function katalog() {
  const list = dostepne();
  const nowe = list.filter((p) => u.now() - p.createdAt < 86400).length;
  const sprzedane = wszystkie().filter((p) => p.status === 'sprzedany').length;
  const guildId = m.setup.data.guildId;
  const prodCh = m.kanalId('produkty');
  const P = panel()
    .banner('products')
    .header('Katalog')
    .sep()
    .q(
      L('basket', '**Szukasz** czegoś __wyjątkowego__? **U nas** znajdziesz __perełki z Vinted__ w **super cenach**!'),
      L('camera', '**Każdy** produkt ma __zdjęcia__, **opis** i __dokładny stan__ – zero ściemy 😎'),
    )
    .q(L('box', `**Na stanie:** ${k(list.length)} • **Nowości (24h):** ${k(nowe)} • **Sprzedane:** ${k(sprzedane)}`))
    .q(L('arrow', '**Wybierz** produkt z __listy poniżej__ i **zgarniaj**, zanim ktoś Cię wyprzedzi!'))
    .sep();
  if (list.length) {
    P.row(
      select(
        'kt:view',
        ph('Wybierz produkt, który Cię interesuje...', 'search'),
        list.slice(0, 25).map((p) => ({ label: `${p.name} – ${u.money(p.price)}`, value: String(p.num), description: krotko(p) || 'Kliknij, żeby zobaczyć zdjęcia', emoji: u.productEmoji(p.name) })),
      ),
    );
  } else P.row(select('kt:view', ph('Na razie pusto – zajrzyj niedługo...', 'eyes'), [{ label: 'Brak produktów', value: '0' }], { disabled: true }));
  P.row(btn('kt:drops', 'Powiadomienia o dropach', 'bell'), guildId && prodCh ? link(`https://discord.com/channels/${guildId}/${prodCh}`, 'Wszystkie produkty', 'shirt') : null);
  return P.foot('Katalog');
}

// ── panel zespołu ──
function panelZespolu() {
  const all = wszystkie();
  const ile = (s) => all.filter((p) => p.status === s).length;
  return panel()
    .banner('productsPanel')
    .header('Panel produktów')
    .sep()
    .q(L('box', '**Wrzucasz** nowy __drop__? **Kliknij** przycisk __poniżej__ – zdjęcia, opis i cena w **30 sekund**!'))
    .q(
      L('pencil', '**Edytuj** – zmień __dane__ albo dodaj **link do Vinted**'),
      L('tag', '**Status** – __dostępny__ • zarezerwowany • **sprzedany**'),
      L('cross', '**Usuń** – zdejmuje produkt z __kanału__ i **katalogu**'),
    )
    .q(
      L('chart', `**Dostępne:** ${k(ile('dostepny'))} • **Rezerwacje:** ${k(ile('rezerwacja'))} • **Sprzedane:** ${k(ile('sprzedany'))}`),
      L('wallet', `**Wartość** na stanie: ${k(u.money(dostepne().reduce((s, p) => s + p.price, 0)))}`),
    )
    .sep()
    .row(btn('kt:add', 'Dodaj produkt', 'box', 'Success'), btn('kt:edit', 'Edytuj', 'pencil'), btn('kt:status', 'Status', 'tag'), btn('kt:del', 'Usuń', 'cross', 'Danger'))
    .foot('Panel Produktów');
}

async function odswiez() {
  await m.refreshPanel('katalog', katalog().edit());
  await m.refreshPanel('produktyPanel', panelZespolu().edit());
}

async function edytujKarte(p) {
  if (!p.channelId) return;
  const ch = await client.channels.fetch(p.channelId).catch(() => null);
  if (ch) await ch.messages.edit(p.messageId, karta(p).edit()).catch((e) => console.error('Karta produktu:', e.message));
}

async function ustawStatus(p, status, kupujacyId) {
  p.status = status;
  if (status === 'sprzedany') {
    p.soldAt = u.now();
    if (kupujacyId) p.buyerId = kupujacyId;
  }
  db.save();
  await edytujKarte(p);
  await odswiez();
}

// ── formularze ──
const formularzDodaj = () =>
  f.modal(
    'kt:addm',
    '📦 Nowy produkt',
    f.pole('Nazwa produktu', 'nazwa', { placeholder: 'np. Nike Air Max 90 białe', max: 80 }),
    f.pole('Cena (PLN)', 'cena', { placeholder: 'np. 149.99', max: 12 }),
    f.pole('Marka | Rozmiar | Stan', 'szczegoly', { placeholder: 'np. Nike | 42 | bardzo dobry', max: 120, wymagane: false, opis: 'Oddziel kreską |' }),
    f.pole('Opis', 'opis', { dlugie: true, placeholder: 'Stan, wady, wymiary, co jest w zestawie…', max: 1500, wymagane: false }),
    f.zdjecia('Zdjęcia (do 10)', 'zdjecia', { wymagane: true, opis: 'Pierwsze zdjęcie będzie największe' }),
  );
const formularzEdytuj = (p) =>
  f.modal(
    `kt:editm:${p.num}`,
    `✏️ Produkt #${u.pad(p.num)}`,
    f.pole('Nazwa produktu', 'nazwa', { max: 80, wartosc: p.name }),
    f.pole('Cena (PLN)', 'cena', { max: 12, wartosc: p.price.toFixed(2) }),
    f.pole('Marka | Rozmiar | Stan', 'szczegoly', { max: 120, wymagane: false, wartosc: szczegolyTekst(p) }),
    f.pole('Opis', 'opis', { dlugie: true, max: 1500, wymagane: false, wartosc: p.desc }),
    f.pole('Link do Vinted', 'vinted', { placeholder: 'https://www.vinted.pl/items/…', max: 300, wymagane: false, wartosc: p.vinted }),
  );
const opcje = (lista) =>
  lista.slice(0, 25).map((p) => ({ label: `#${u.pad(p.num)} ${p.name}`, value: String(p.num), description: `${u.money(p.price)} • ${STATUS[p.status].label}`, emoji: STATUS[p.status].emoji }));

const tylkoZespol = (i) => (m.isStaff(i.member) ? null : i.reply(err('Hola hola 😅 – to **tylko dla __administracji__**.')));
function wybierz(i, akcja, tytul) {
  const list = wszystkie();
  if (!list.length) return i.reply(info('**Pusto** w katalogu – dodaj pierwszy produkt przyciskiem __Dodaj produkt__ 📦', 'Produkty'));
  return i.reply(
    panel()
      .header(tytul)
      .sep()
      .q(L('search', '**Wybierz** produkt z __listy__ (25 najnowszych). Starsze ogarniesz komendą **/produkt** 😉'))
      .sep()
      .row(select(`kt:${akcja}`, ph('Wybierz produkt...', 'search'), opcje(list)))
      .foot('Produkty')
      .eph(),
  );
}
const potwierdzUsun = (p) =>
  panel(config.colors.err)
    .header('Usunąć produkt?')
    .sep()
    .q(L('cross', `**Na pewno** usunąć ${k(`#${u.pad(p.num)} ${p.name}`)}? Karta zniknie z __kanału__ i **katalogu**.`))
    .sep()
    .row(btn(`kt:delok:${p.num}`, 'Tak, usuń', 'cross', 'Danger'), btn('kt:delno', 'Anuluj', 'return'))
    .foot('Produkty')
    .eph();

module.exports = {
  id: 'kt',
  db,
  STATUS,
  produkt,
  wszystkie,
  dostepne,
  karta,
  katalog,
  panelZespolu,
  ustawStatus,
  odswiez,

  buttons: {
    add: (i) => tylkoZespol(i) || i.showModal(formularzDodaj()),
    edit: (i) => tylkoZespol(i) || wybierz(i, 'editsel', 'Edytuj produkt'),
    del: (i) => tylkoZespol(i) || wybierz(i, 'delsel', 'Usuń produkt'),
    status: (i) => {
      if (tylkoZespol(i)) return null;
      const list = wszystkie();
      if (!list.length) return i.reply(info('**Pusto** w katalogu 👀', 'Produkty'));
      return i.showModal(
        f.modal(
          'kt:statusm',
          '🏷️ Zmień status',
          f.wybor('Produkt', 'produkt', opcje(list)),
          f.wybor(
            'Nowy status',
            'status',
            Object.entries(STATUS).map(([value, s]) => ({ label: s.label, value, emoji: s.emoji })),
          ),
        ),
      );
    },
    delok: async (i, num) => {
      if (tylkoZespol(i)) return null;
      const p = produkt(num);
      if (!p) return i.update(err('Ten produkt **już zniknął** 😅'));
      p.removed = true;
      db.save();
      const ch = await client.channels.fetch(p.channelId).catch(() => null);
      if (ch) await ch.messages.delete(p.messageId).catch(() => {});
      await odswiez();
      return i.update(ok(`**${u.clean(p.name)}** wyleciał z __katalogu__ 🗑️`, 'Produkty'));
    },
    delno: (i) => i.update(info('**Spoko**, nic nie usuwam 👍', 'Produkty')),
    buy: (i, num) => {
      const p = produkt(num);
      if (!p || p.status !== 'dostepny') return i.reply(err('Ojj, **tego akurat brak** 😕 Zerknij do __katalogu__ – może coś innego wpadnie Ci w oko!'));
      return require('./tickety').otworzFormularz(i, 'zakup', p);
    },
    ask: (i, num) => {
      const p = produkt(num);
      if (!p) return i.reply(err('Ojj, **tego produktu** już nie ma 😕'));
      return require('./tickety').otworzFormularz(i, 'pytanie', p);
    },
    drops: async (i) => {
      const role = m.rolaId('dropy');
      if (!role) return i.reply(err('Powiadomienia o dropach **nie są** jeszcze __ustawione__ 😅'));
      const has = i.member.roles.cache.has(role);
      const res = has ? await i.member.roles.remove(role).catch(() => null) : await i.member.roles.add(role).catch(() => null);
      if (!res) return i.reply(err('Ups, **nie mogę** zmienić Ci roli 😬 Rola bota musi być __wyżej__.'));
      return i.reply(has ? info('**Wyłączone** – nie będę Cię już __pingować__ o dropach 🔕', 'Dropy') : ok('**Gotowe!** 🔔 Dam Ci znać, jak wpadnie __coś nowego__!', 'Dropy'));
    },
  },

  selects: {
    view: async (i) => {
      i.message?.edit(katalog().edit()).catch(() => {});
      const p = produkt(i.values[0]);
      if (!p || p.status === 'sprzedany') return i.reply(err('Ojj, **ten produkt** właśnie __poleciał__ 😕'));
      const urls = await linkiZWiadomosci(client, p.channelId, p.messageId);
      return i.reply(karta(p, { urls, podglad: true }).eph());
    },
    editsel: (i) => {
      const p = produkt(i.values[0]);
      return p ? i.showModal(formularzEdytuj(p)) : i.update(err('Ten produkt **już zniknął** 😅'));
    },
    delsel: (i) => {
      const p = produkt(i.values[0]);
      return p ? i.update(potwierdzUsun(p)) : i.update(err('Ten produkt **już zniknął** 😅'));
    },
  },

  modals: {
    addm: async (i) => {
      if (tylkoZespol(i)) return null;
      await i.deferReply({ flags: EPH });
      const price = u.parseMoney(f.tekst(i, 'cena'));
      if (!price) return i.editReply(err('Ups, coś tu nie gra 😅 – cenę wpisz jak __149.99__.'));
      const ch = await m.kanal(i.guild, 'produkty');
      if (!ch) return i.editReply(err('Brak **kanału z produktami** 😅 Odpal __/setup__ albo wpisz ID w config.json.'));
      const num = db.data.counter + 1;
      const { files, pominiete } = await pobierzZdjecia(przeslane(i, 'zdjecia'), `produkt-${num}`, i.guild);
      if (!files.length) return i.editReply(err('Ups, **nie wciągnęło** zdjęć 😬 Wgraj __JPG / PNG / WEBP__ i spróbuj jeszcze raz.'));
      db.data.counter = num;
      const p = {
        num,
        name: f.tekst(i, 'nazwa'),
        price,
        details: szczegoly(f.tekst(i, 'szczegoly')),
        desc: f.tekst(i, 'opis'),
        vinted: '',
        status: 'dostepny',
        images: files.map((x) => x.name),
        createdAt: u.now(),
        by: i.user.id,
        ping: m.rolaId('dropy'),
      };
      const P = karta(p).msg();
      const msg = await ch.send({ ...P, files: [...P.files, ...files] }).catch((e) => e);
      if (msg instanceof Error) {
        db.data.counter = num - 1;
        return i.editReply(err(`Ups, **Discord nie przyjął** wiadomości 😬 Spróbuj z __mniejszą__ liczbą zdjęć. ${k(msg.message)}`));
      }
      Object.assign(p, { channelId: ch.id, messageId: msg.id });
      db.data.items[num] = p;
      db.save();
      await odswiez();
      console.log(`📦 Produkt #${u.pad(num)}: ${p.name} (${u.money(price)})`);
      return i.editReply(
        ok(
          `**${u.clean(p.name)}** za ${k(u.money(price))} jest już na __kanale__ i w **katalogu** 🔥${pominiete ? `\n${L('bell', `Pominięto ${k(`${pominiete} zdj.`)} – za duże albo zły format.`)}` : ''}`,
          `Produkt #${u.pad(num)}`,
          (P) => P.sep().row(link(msg.url, 'Zobacz produkt', 'shirt')),
        ),
      );
    },
    editm: async (i, num) => {
      if (tylkoZespol(i)) return null;
      const p = produkt(num);
      if (!p) return i.reply(err('Ten produkt **już zniknął** 😅'));
      const price = u.parseMoney(f.tekst(i, 'cena'));
      if (!price) return i.reply(err('Ups, coś tu nie gra 😅 – cenę wpisz jak __149.99__.'));
      const vinted = f.tekst(i, 'vinted');
      if (vinted && !/^https?:\/\/\S+$/.test(vinted)) return i.reply(err('Ups, coś tu nie gra 😅 – link musi zaczynać się od __https://__.'));
      const stara = p.price;
      Object.assign(p, { name: f.tekst(i, 'nazwa'), price, details: szczegoly(f.tekst(i, 'szczegoly')), desc: f.tekst(i, 'opis'), vinted });
      db.save();
      await edytujKarte(p);
      await odswiez();
      return i.reply(ok(`**Zapisane!** ${k(p.name)}${stara !== price ? `\n${L('money', `**Cena:** ~~${u.money(stara)}~~ → ${k(u.money(price))}`)}` : ''}`, `Produkt #${u.pad(p.num)}`));
    },
    statusm: async (i) => {
      if (tylkoZespol(i)) return null;
      const p = produkt(f.wybrane(i, 'produkt')[0]);
      const st = f.wybrane(i, 'status')[0];
      if (!p || !STATUS[st]) return i.reply(err('Ups, nie znalazłem __produktu__ 😅'));
      await ustawStatus(p, st);
      return i.reply(ok(`${k(p.name)} → ${STATUS[st].emoji} **${STATUS[st].label}**`, 'Status'));
    },
  },

  commands: {
    produkt: async (i) => {
      if (tylkoZespol(i)) return null;
      const sub = i.options.getSubcommand();
      if (sub === 'dodaj') return i.showModal(formularzDodaj());
      const p = produkt(i.options.getInteger('numer'));
      if (!p) return i.reply(err('Ups, nie ma __produktu__ o takim numerze 😅'));
      if (sub === 'edytuj') return i.showModal(formularzEdytuj(p));
      if (sub === 'status') {
        const st = i.options.getString('status');
        await ustawStatus(p, st);
        return i.reply(ok(`${k(p.name)} → ${STATUS[st].emoji} **${STATUS[st].label}**`, 'Status'));
      }
      if (sub === 'usun') return i.reply(potwierdzUsun(p));
      return null;
    },
  },
  autocomplete: {
    produkt: (i) => {
      const q = String(i.options.getFocused() || '').toLowerCase();
      return i.respond(
        wszystkie()
          .filter((p) => !q || p.name.toLowerCase().includes(q) || String(p.num).includes(q))
          .slice(0, 25)
          .map((p) => ({ name: `#${u.pad(p.num)} ${p.name} – ${u.money(p.price)} (${STATUS[p.status].label})`.slice(0, 100), value: p.num })),
      );
    },
  },
};
