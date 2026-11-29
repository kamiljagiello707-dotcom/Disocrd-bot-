// 🛍️ KATALOG PRODUKTÓW
// Panel zespołu (dodaj / edytuj / status / usuń) → karta produktu ze zdjęciami na kanale produktów
// → publiczny katalog z menu → „Kupuję” / „Zapytaj” otwiera ticket z tym produktem.
const config = require('../../config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, link, select, ok, okLink, err, info, C, EPH } = require('../core/ui');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { przeslane, pobierzZdjecia, linkiZWiadomosci } = require('../core/pliki');

const db = store('produkty', { counter: 0, items: {} });

const STATUS = {
  dostepny: { emoji: '🟢', label: 'Dostępny', color: C.main },
  rezerwacja: { emoji: '🟡', label: 'Zarezerwowany', color: C.warn },
  sprzedany: { emoji: '🔴', label: 'Sprzedany', color: C.dark },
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
  const e = u.productEmoji(p.name);
  const sold = p.status === 'sprzedany';
  const P = panel(st.color);
  const zdj = urls || (p.images || []).map((n) => `attachment://${n}`);
  if (zdj.length) P.gallery(zdj);
  P.text(sold ? `## ${e} ~~${u.clean(p.name, 80)}~~` : `## ${e} ${u.clean(p.name, 80)}`, sold ? '### 🔴 Sprzedane' : `### 💸 ${u.money(p.price)}`);
  P.sep();
  const d = p.details || {};
  P.text(
    d.brand && `🏷️ **Marka:** ${u.clean(d.brand, 60)}`,
    d.size && `📏 **Rozmiar:** ${u.clean(d.size, 30)}`,
    d.condition && `✨ **Stan:** ${u.clean(d.condition, 60)}`,
    `${st.emoji} **Status:** ${st.label}`,
    sold && p.soldAt ? `🤝 **Sprzedano:** <t:${p.soldAt}:R>` : null,
  );
  if (p.desc) P.text(u.quote(p.desc, 1500));
  P.sep(false);
  const buy =
    p.status === 'dostepny'
      ? btn(`kt:buy:${p.num}`, 'Kupuję', '🛒', 'Success')
      : btn(`kt:buy:${p.num}`, p.status === 'rezerwacja' ? 'Zarezerwowany' : 'Sprzedany', p.status === 'rezerwacja' ? '⏳' : '🔒', 'Secondary', true);
  P.row(buy, btn(`kt:ask:${p.num}`, 'Zapytaj', '💬', 'Secondary', sold), /^https?:\/\//.test(p.vinted || '') ? link(p.vinted, 'Zobacz na Vinted', '🔗') : null);
  P.text(`-# 📦 Produkt #${u.pad(p.num)} • dodano <t:${p.createdAt}:R>${!podglad && p.ping ? ` • 🔔 <@&${p.ping}>` : ''}`);
  return P;
}

// ── publiczny katalog ──
function katalog() {
  const list = dostepne();
  const nowe = list.filter((p) => u.now() - p.createdAt < 86400).length;
  const sprzedane = wszystkie().filter((p) => p.status === 'sprzedany').length;
  const guildId = m.setup.data.guildId;
  const prodCh = m.kanalId('produkty');
  const P = panel(C.main)
    .banner('katalog')
    .title('🛍️', 'Katalog', `${config.shopName} • wszystko, co mamy teraz na stanie`)
    .sep()
    .text('Hej! 👋 Wybierz produkt z listy – pokażę Ci **zdjęcia, opis i cenę**.', '🛒 Spodoba Ci się? Kliknij **Kupuję**, a otworzy się ticket z tym produktem.')
    .text(`📦 **Na stanie:** ${list.length}  •  🔥 **Nowości (24h):** ${nowe}  •  ✅ **Sprzedane:** ${sprzedane}`)
    .sep(false);
  if (list.length) {
    P.row(
      select(
        'kt:view',
        '👀 Wybierz produkt…',
        list.slice(0, 25).map((p) => ({
          label: `${p.name} – ${u.money(p.price)}`,
          value: String(p.num),
          description: krotko(p) || 'Kliknij, żeby zobaczyć zdjęcia',
          emoji: u.productEmoji(p.name),
        })),
      ),
    );
  } else {
    P.row(select('kt:view', '😴 Na razie pusto – zajrzyj niedługo', [{ label: 'Brak produktów', value: '0' }], { disabled: true }));
  }
  P.row(btn('kt:drops', 'Powiadomienia o dropach', '🔔'), guildId && prodCh ? link(`https://discord.com/channels/${guildId}/${prodCh}`, 'Wszystkie produkty', '👕') : null);
  if (list.length > 25) P.text(`-# W menu widać 25 najnowszych – resztę znajdziesz na kanale z produktami.`);
  return P.foot('lista odświeża się sama');
}

// ── panel zespołu ──
function panelZespolu() {
  const all = wszystkie();
  const ile = (s) => all.filter((p) => p.status === s).length;
  const wartosc = dostepne().reduce((s, p) => s + p.price, 0);
  return panel(C.main)
    .banner('produkty')
    .title('📦', 'Panel produktów', 'tylko dla zespołu • tu dodajesz i zmieniasz produkty')
    .sep()
    .text(
      '➕ **Dodaj produkt** – nazwa, cena, szczegóły, opis i do **10 zdjęć**',
      '✏️ **Edytuj** – zmień dane albo dodaj link do Vinted',
      '🏷️ **Status** – dostępny • zarezerwowany • sprzedany',
      '🗑️ **Usuń** – zdejmuje produkt z kanału i katalogu',
    )
    .sep()
    .text(`🟢 Dostępne: **${ile('dostepny')}**  •  🟡 Rezerwacje: **${ile('rezerwacja')}**  •  🔴 Sprzedane: **${ile('sprzedany')}**`, `💰 Wartość na stanie: **${u.money(wartosc)}**`)
    .row(btn('kt:add', 'Dodaj produkt', '➕', 'Success'), btn('kt:edit', 'Edytuj', '✏️'), btn('kt:status', 'Status', '🏷️'), btn('kt:del', 'Usuń', '🗑️', 'Danger'))
    .foot('produkt od razu trafia na kanał z produktami i do katalogu');
}

async function odswiez() {
  await m.refreshPanel(client, 'katalog', katalog().edit());
  await m.refreshPanel(client, 'produktyPanel', panelZespolu().edit());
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
    '➕ Nowy produkt',
    f.pole('Nazwa produktu', 'nazwa', { placeholder: 'np. Nike Air Max 90 białe', max: 80 }),
    f.pole('Cena (zł)', 'cena', { placeholder: 'np. 149,99', max: 12 }),
    f.pole('Marka | Rozmiar | Stan', 'szczegoly', { placeholder: 'np. Nike | 42 | bardzo dobry', max: 120, wymagane: false, opis: 'Oddziel kreską |' }),
    f.pole('Opis', 'opis', { dlugie: true, placeholder: 'Stan, wady, wymiary, co jest w zestawie…', max: 1500, wymagane: false }),
    f.zdjecia('Zdjęcia (do 10)', 'zdjecia', { wymagane: true, opis: 'Pierwsze zdjęcie będzie na górze karty' }),
  );

const formularzEdytuj = (p) =>
  f.modal(
    `kt:editm:${p.num}`,
    `✏️ Produkt #${u.pad(p.num)}`,
    f.pole('Nazwa produktu', 'nazwa', { max: 80, wartosc: p.name }),
    f.pole('Cena (zł)', 'cena', { max: 12, wartosc: String(p.price).replace('.', ',') }),
    f.pole('Marka | Rozmiar | Stan', 'szczegoly', { max: 120, wymagane: false, wartosc: szczegolyTekst(p) }),
    f.pole('Opis', 'opis', { dlugie: true, max: 1500, wymagane: false, wartosc: p.desc }),
    f.pole('Link do Vinted', 'vinted', { placeholder: 'https://www.vinted.pl/items/…', max: 300, wymagane: false, wartosc: p.vinted }),
  );

const opcjeProduktow = (lista) =>
  lista.slice(0, 25).map((p) => ({
    label: `#${u.pad(p.num)} ${p.name}`,
    value: String(p.num),
    description: `${u.money(p.price)} • ${STATUS[p.status].label}`,
    emoji: STATUS[p.status].emoji,
  }));

const tylkoZespol = (i) => (m.isStaff(i.member) ? null : i.reply(err('To może zrobić tylko zespół sklepu.')));

function wybierzProdukt(i, akcja, tytul) {
  const list = wszystkie();
  if (!list.length) return i.reply(info('Nie ma jeszcze żadnych produktów – dodaj pierwszy przyciskiem **Dodaj produkt**.'));
  return i.reply(
    panel(C.main)
      .text(`### ${tytul}`, 'Wybierz produkt z listy (25 najnowszych). Starsze zmienisz komendą `/produkt` z numerem.')
      .row(select(`kt:${akcja}`, 'Wybierz produkt…', opcjeProduktow(list)))
      .eph(),
  );
}

// ── obsługa ──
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
    edit: (i) => tylkoZespol(i) || wybierzProdukt(i, 'editsel', '✏️ Który produkt edytujesz?'),
    del: (i) => tylkoZespol(i) || wybierzProdukt(i, 'delsel', '🗑️ Który produkt usunąć?'),
    status: (i) => {
      if (tylkoZespol(i)) return null;
      const list = wszystkie();
      if (!list.length) return i.reply(info('Nie ma jeszcze żadnych produktów.'));
      return i.showModal(
        f.modal(
          'kt:statusm',
          '🏷️ Zmień status produktu',
          f.wybor('Produkt', 'produkt', opcjeProduktow(list)),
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
      if (!p) return i.update(err('Ten produkt już nie istnieje.'));
      p.removed = true;
      db.save();
      const ch = await client.channels.fetch(p.channelId).catch(() => null);
      if (ch) await ch.messages.delete(p.messageId).catch(() => {});
      await odswiez();
      return i.update(ok(`Usunięto **${u.clean(p.name)}** (#${u.pad(p.num)}).`, 'Produkt usunięty'));
    },
    delno: (i) => i.update(info('Ok, nic nie usuwam 👍')),
    buy: async (i, num) => {
      const p = produkt(num);
      if (!p || p.status !== 'dostepny') return i.reply(err('Ten produkt nie jest już dostępny 😕 Zajrzyj do katalogu – może znajdziesz coś innego!'));
      return require('./tickety').otworzFormularz(i, 'zakup', p);
    },
    ask: async (i, num) => {
      const p = produkt(num);
      if (!p) return i.reply(err('Tego produktu już nie ma.'));
      return require('./tickety').otworzFormularz(i, 'pytanie', p);
    },
    drops: async (i) => {
      const role = m.rolaId('dropy');
      if (!role) return i.reply(err('Powiadomienia o dropach nie są jeszcze ustawione (brak roli).'));
      const has = i.member.roles.cache.has(role);
      const res = has ? await i.member.roles.remove(role).catch(() => null) : await i.member.roles.add(role).catch(() => null);
      if (!res) return i.reply(err('Nie mogę zmienić Ci roli – bot musi mieć rolę wyżej niż rola dropów.'));
      return i.reply(has ? info('Wyłączono powiadomienia o nowych produktach 🔕') : ok('Dam Ci znać, gdy wpadnie coś nowego 🔔', 'Powiadomienia włączone'));
    },
  },

  selects: {
    view: async (i) => {
      const p = produkt(i.values[0]);
      // reset wyboru w menu katalogu
      i.message?.edit(katalog().edit()).catch(() => {});
      if (!p || p.status === 'sprzedany') return i.reply(err('Ups, ten produkt właśnie się sprzedał 😕'));
      const urls = await linkiZWiadomosci(client, p.channelId, p.messageId);
      return i.reply(karta(p, { urls, podglad: true }).eph());
    },
    editsel: (i) => {
      const p = produkt(i.values[0]);
      return p ? i.showModal(formularzEdytuj(p)) : i.update(err('Ten produkt już nie istnieje.'));
    },
    delsel: (i) => {
      const p = produkt(i.values[0]);
      if (!p) return i.update(err('Ten produkt już nie istnieje.'));
      return i.update(
        panel(C.danger)
          .text(`### 🗑️ Usunąć produkt #${u.pad(p.num)}?`, `**${u.clean(p.name)}** – ${u.money(p.price)}`, '-# Karta zniknie z kanału i z katalogu.')
          .row(btn(`kt:delok:${p.num}`, 'Tak, usuń', '🗑️', 'Danger'), btn('kt:delno', 'Anuluj', '↩️'))
          .eph(),
      );
    },
  },

  modals: {
    addm: async (i) => {
      if (tylkoZespol(i)) return null;
      await i.deferReply({ flags: EPH });
      const price = u.parseMoney(f.tekst(i, 'cena'));
      if (!price) return i.editReply(err('Zła cena – wpisz samą kwotę, np. `149,99`.'));
      const ch = await m.kanal(i.guild, 'produkty');
      if (!ch) return i.editReply(err('Nie ma kanału z produktami – użyj `/setup` albo wpisz ID w `config.js`.'));
      const num = db.data.counter + 1;
      const { files, pominiete } = await pobierzZdjecia(przeslane(i, 'zdjecia'), `produkt-${num}`, i.guild);
      if (!files.length) return i.editReply(err('Nie udało się pobrać zdjęć – wgraj JPG, PNG albo WEBP i spróbuj jeszcze raz.'));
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
      const msg = await ch.send({ ...karta(p).msg(), files, allowedMentions: { roles: p.ping ? [p.ping] : [] } }).catch((e) => e);
      if (msg instanceof Error) {
        db.data.counter = num - 1;
        return i.editReply(err(`Discord nie przyjął wiadomości: \`${msg.message}\`. Spróbuj z mniejszą liczbą zdjęć.`));
      }
      p.channelId = ch.id;
      p.messageId = msg.id;
      db.data.items[num] = p;
      db.save();
      await odswiez();
      console.log(`📦 Produkt #${u.pad(num)}: ${p.name} (${u.money(price)})`);
      return i.editReply(
        okLink(
          `**${u.clean(p.name)}** za **${u.money(price)}** jest już na kanale z produktami i w katalogu 🎉${pominiete ? `\n-# ⚠️ Pominięto ${pominiete} zdj. (za duże albo zły format – limit wysyłki na serwerze to ${i.guild.premiumTier >= 2 ? '50 MB' : '10 MB'}).` : ''}`,
          `Produkt #${u.pad(num)} dodany`,
          msg.url,
          'Zobacz produkt',
          '👕',
        ),
      );
    },
    editm: async (i, num) => {
      if (tylkoZespol(i)) return null;
      const p = produkt(num);
      if (!p) return i.reply(err('Ten produkt już nie istnieje.'));
      const price = u.parseMoney(f.tekst(i, 'cena'));
      if (!price) return i.reply(err('Zła cena – wpisz samą kwotę, np. `149,99`.'));
      const vinted = f.tekst(i, 'vinted');
      if (vinted && !/^https?:\/\/\S+$/.test(vinted)) return i.reply(err('Link do Vinted musi zaczynać się od `https://`.'));
      const stara = p.price;
      Object.assign(p, { name: f.tekst(i, 'nazwa'), price, details: szczegoly(f.tekst(i, 'szczegoly')), desc: f.tekst(i, 'opis'), vinted });
      db.save();
      await edytujKarte(p);
      await odswiez();
      return i.reply(ok(`Zapisano zmiany w **${u.clean(p.name)}**.${stara !== price ? `\n💸 Cena: ~~${u.money(stara)}~~ → **${u.money(price)}**` : ''}`, `Produkt #${u.pad(p.num)} zaktualizowany`));
    },
    statusm: async (i) => {
      if (tylkoZespol(i)) return null;
      const p = produkt(f.wybrane(i, 'produkt')[0]);
      const st = f.wybrane(i, 'status')[0];
      if (!p || !STATUS[st]) return i.reply(err('Nie znalazłem tego produktu.'));
      await ustawStatus(p, st);
      return i.reply(ok(`**${u.clean(p.name)}** → ${STATUS[st].emoji} **${STATUS[st].label}**`, 'Status zmieniony'));
    },
  },

  // /produkt …
  commands: {
    produkt: async (i) => {
      if (tylkoZespol(i)) return null;
      const sub = i.options.getSubcommand();
      if (sub === 'dodaj') return i.showModal(formularzDodaj());
      const p = produkt(i.options.getInteger('numer'));
      if (!p) return i.reply(err('Nie ma produktu o takim numerze.'));
      if (sub === 'edytuj') return i.showModal(formularzEdytuj(p));
      if (sub === 'status') {
        const st = i.options.getString('status');
        await ustawStatus(p, st);
        return i.reply(ok(`**${u.clean(p.name)}** → ${STATUS[st].emoji} **${STATUS[st].label}**`, 'Status zmieniony'));
      }
      if (sub === 'usun') {
        return i.reply(
          panel(C.danger)
            .text(`### 🗑️ Usunąć produkt #${u.pad(p.num)}?`, `**${u.clean(p.name)}** – ${u.money(p.price)}`)
            .row(btn(`kt:delok:${p.num}`, 'Tak, usuń', '🗑️', 'Danger'), btn('kt:delno', 'Anuluj', '↩️'))
            .eph(),
        );
      }
      return null;
    },
  },
  autocomplete: {
    produkt: (i) => {
      const q = String(i.options.getFocused() || '').toLowerCase();
      const list = wszystkie()
        .filter((p) => !q || p.name.toLowerCase().includes(q) || String(p.num).includes(q))
        .slice(0, 25)
        .map((p) => ({ name: `#${u.pad(p.num)} ${p.name} – ${u.money(p.price)} (${STATUS[p.status].label})`.slice(0, 100), value: p.num }));
      return i.respond(list);
    },
  },
};
