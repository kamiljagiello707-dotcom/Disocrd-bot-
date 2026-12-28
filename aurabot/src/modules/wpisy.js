// 🔮 Aurabot︲📝 rzeczy, które ktoś dodaje, a inni głosują albo ekipa decyduje: propozycje, podania, partnerstwa, konkursy, ankiety, ogłoszenia
const { Wpis } = require('../db/modele.js');
const S = require('../ai/schemat.js');
const kanaly = require('../kanaly.js');
const dostep = require('../dostep.js');
const { log } = require('../log.js');
const silnik = require('../moduly.js');

const stare = (ui) => ui.notice('To jest już **nieaktualne**. Zajrzyj na __nowy panel__!', 'info');
const tylkoEkipa = (ui) => ui.notice('To jest **tylko dla __ekipy__**.', 'err');
const pv = async (c, id, p) => { const u = await c.guild.client.users.fetch(id).catch(() => null); return u?.send(p).catch(() => null); };
const nowy = async (c, d) => { for (let n = 0; n < 5; n += 1) { try { return await Wpis.create({ guildId: c.guild.id, kod: c.ui.losowyKod(8), ...d }); } catch (err) { if (err.code !== 11000) throw err; } } throw new Error('Nie udało się zapisać'); };
const zPrzerwa = async (c, user, rodzaj, min) => { const w = await Wpis.findOne({ guildId: c.guild.id, userId: user.id, rodzaj, data: { $gt: new Date(Date.now() - min * 60e3) } }).lean(); return w && c.ui.notice(`**Wolniej!** Możesz znowu ${c.ui.ts(+w.data + min * 60e3)}.`, 'err'); };
const msgZ = async (c, w) => c.guild.channels.cache.get(w.channelId)?.messages.fetch(w.messageId).catch(() => null);

// ───────────── 💡 PROPOZYCJE ─────────────
const propozycje = {
  key: 'propozycje', nazwa: 'Propozycje', ikona: 'lapka', opis: 'Pomysły z głosowaniem', dzial: 'ludzie', tytul: 'Propozycje', wymaga: ['pisz', 'wyslij'],
  gora: ['**Czegoś** Ci u nas __brakuje__? **Podrzuć** pomysł, a reszta serwera na niego **__zagłosuje__**!'], dol: ['**Kliknij** przycisk **__poniżej__** i opisz swój __pomysł__!'],
  pytanie: 'np. pomysły na nowe tryby na serwerze', wzor: () => ({}), oczysc: () => ({}),
  rows: ({ ui }) => [ui.buttons(ui.button('m:propozycje:pisz', 'Kliknij, aby dodać propozycję!', ui.e('lapka')))],
  async karta(c, w) {
    const { ui } = c;
    const u = await c.guild.client.users.fetch(w.userId).catch(() => null);
    const g = Object.values(w.glosy || {});
    const tresc = [ui.row('Autor', `<@${w.userId}>`, ui.e('osoba')), ui.row('Propozycja', ui.code(w.dane.tresc), ui.e('lapka')), w.dane.decyzja ? ui.row('Decyzja', ui.code(w.dane.decyzja), ui.e(w.stan === 'przyjete' ? 'tak' : 'nie')) : null].filter(Boolean).join('\n');
    const koniec = w.stan !== 'trwa';
    return ui.panel({ title: 'Propozycja', small: true, blocks: [u ? { text: tresc, thumbnail: u.displayAvatarURL({ size: 256 }) } : tresc], rows: [ui.buttons(ui.button(`m:propozycje:glos:${w.kod}:1`, String(g.filter((x) => x === 1).length), ui.e('kciuk'), 'gray', koniec), ui.button(`m:propozycje:glos:${w.kod}:0`, String(g.filter((x) => x === 0).length), ui.e('kciuk_dol'), 'gray', koniec), ui.button(`m:propozycje:decyzja:${w.kod}`, 'Decyzja', ui.e('mlotek'), 'gray', koniec))] });
  },
  async handle(i, c, { akcja, args }) {
    const { ui, guild, g } = c;
    if (akcja === 'pisz') return (await zPrzerwa(c, i.user, 'propozycja', 10).then((x) => x && i.reply(x))) || i.showModal(ui.modal('m:propozycje:wyslij', 'Twoja Propozycja', [{ id: 'tresc', label: 'Jaki Masz Pomysł?', placeholder: 'np. wieczór z planszówkami', dlugie: true, max: 900, min: 5 }]));
    if (akcja === 'wyslij') {
      await i.deferReply({ flags: 64 });
      const w = await nowy(c, { rodzaj: 'propozycja', userId: i.user.id, dane: { tresc: S.tekst(ui.wartosc(i, 'tresc'), 900).replace(/[*_`]/g, '') }, channelId: i.channelId });
      const msg = await i.channel.send(await propozycje.karta(c, w));
      await Wpis.updateOne({ _id: w._id }, { messageId: msg.id });
      await silnik.naDol(guild, 'propozycje');
      return i.editReply(ui.forReply(ui.notice('**Dzięki!** Twoja __propozycja__ już zbiera **głosy**.', 'ok')));
    }
    const w = await Wpis.findOne({ kod: args[0], guildId: guild.id }).lean();
    if (!w || w.stan !== 'trwa') return i.reply(stare(ui));
    if (akcja === 'glos') {
      const n = Number(args[1]);
      const nowyW = await Wpis.findOneAndUpdate({ _id: w._id }, w.glosy?.[i.user.id] === n ? { $unset: { [`glosy.${i.user.id}`]: 1 } } : { $set: { [`glosy.${i.user.id}`]: n } }, { returnDocument: 'after', lean: true });
      return ui.aktualizuj(i, await propozycje.karta(c, nowyW));
    }
    if (!dostep.ekipa(i.member, g, 'admin')) return i.reply(ui.notice('To jest **tylko dla __administracji__**.', 'err'));
    if (akcja === 'decyzja') return i.showModal(ui.modal(`m:propozycje:decyduj:${w.kod}`, 'Decyzja', [{ id: 'co', label: 'Przyjmujemy?', opcje: [{ label: 'Przyjęta', value: 'przyjete' }, { label: 'Odrzucona', value: 'odrzucone' }] }, { id: 'czemu', label: 'Odpowiedź (Opcjonalnie)', placeholder: 'np. robimy to w weekend', required: false, max: 200 }]));
    if (akcja === 'decyduj') {
      const stan = ui.wartosc(i, 'co') === 'przyjete' ? 'przyjete' : 'odrzucone';
      const w2 = await Wpis.findOneAndUpdate({ _id: w._id }, { stan, 'dane.decyzja': [stan === 'przyjete' ? 'Przyjęta' : 'Odrzucona', S.linia(ui.wartosc(i, 'czemu'), 200)].filter(Boolean).join(' - ') }, { returnDocument: 'after', lean: true });
      const msg = await msgZ(c, w2);
      if (msg) await ui.edytuj(msg, await propozycje.karta(c, w2));
      return i.reply(ui.notice('**Decyzja** jest już pod __propozycją__.', 'ok'));
    }
    return null;
  },
};

// ───────────── karta dla ekipy na #podania z Przyjmij / Odrzuć ─────────────
async function doDecyzji(c, w, tytul, wiersze, user) {
  const { ui, guild } = c;
  const k = await kanaly.zapewnij(guild, 'podania');
  const m = w.rodzaj === 'podanie' ? 'rekrutacja' : 'partnerstwa';
  const tresc = [ui.sekcja(ui.e('osoba'), 'Informacje O Osobie:'), ui.row('Ping', `<@${user.id}>`), ui.row('TAG', ui.code(user.username)), ui.row('Konto Z', ui.ts(user.createdAt))].join('\n');
  const p = (rows, dopisek) => ui.panel({ title: tytul, blocks: [{ text: tresc, thumbnail: user.displayAvatarURL({ size: 256 }) }, 'sep', [ui.sekcja(ui.e('info'), `${tytul}:`), ...wiersze].join('\n'), ...(dopisek ? ['sep', dopisek] : [])], rows });
  const msg = await k.send(p([ui.buttons(ui.button(`m:${m}:tak:${w.kod}`, 'Przyjmij', ui.e('tak'), 'green'), ui.button(`m:${m}:nie:${w.kod}`, 'Odrzuć', ui.e('nie'), 'red'))]));
  await Wpis.updateOne({ _id: w._id }, { channelId: k.id, messageId: msg.id });
}
async function zamknijKarte(c, w, kto, stan) {
  const msg = await msgZ(c, w);
  if (!msg) return;
  const comps = msg.components.map((x) => x.toJSON());
  const idz = (x) => { if (x.type === 1) x.components = [c.ui.button('x:stan', stan, c.ui.e(stan === 'Przyjęte' ? 'tak' : 'nie'), 'gray', true).toJSON()]; (x.components || []).forEach((y) => y.components && idz(y)); return x; };
  await msg.edit({ components: comps.map(idz), flags: c.ui.V2, allowedMentions: { parse: [] } }).catch(() => {});
  await log(c.guild, `${w.rodzaj === 'podanie' ? 'Podanie' : 'Partnerstwo'}: ${stan}`, [c.ui.row('Osoba', `<@${w.userId}>`), c.ui.row('Decyzja', `<@${kto.id}>`)], { ikona: 'praca' });
}

// ───────────── 💼 REKRUTACJA ─────────────
const st = (nazwa, ikona, opis, wymagania, pytania) => ({ nazwa, ikona, opis, wymagania, pytania });
const OG = ['Ile Masz Lat?', 'Ile Czasu Masz Dziennie?', 'Jakie Masz Doświadczenie?', 'Czemu Akurat Ty?'];
const rekrutacja = {
  key: 'rekrutacja', nazwa: 'Rekrutacja', ikona: 'praca', opis: 'Stanowiska, podania i decyzje', dzial: 'pomoc', tytul: 'Rekrutacja', menu: true, wymaga: ['pisz', 'wyslij'],
  proba: (i, { ui }, d) => { const s = d.stanowiska[Number(i.values[0])]; return i.reply(ui.panel({ title: s.nazwa, ephemeral: true, footer: 'Podgląd', blocks: [ui.numery('Pytania W Podaniu', s.pytania)] })); },
  gora: ['**Lubisz** __pomagać__ i chcesz **coś** z nami __rozkręcić__? Szukamy właśnie **__Ciebie__**!'], dol: ['**Wybierz** stanowisko z listy **__poniżej__**!'],
  pytanie: 'np. moderator 16+, grafik z portfolio, sprzedawca',
  schemat: { stanowiska: S.lista(S.obj({ nazwa: S.txt('np. Moderator'), ikona: S.ikona(), opis: S.txt('3–6 słów'), wymagania: S.lista(S.txt('1–3 słowa, np. „16+ lat”')), pytania: S.lista(S.txt('do 40 znaków, Każde Słowo Wielką Literą')) })) },
  wskazowki: '1–6 stanowisk pasujących do serwera, 2–4 wymagania i 3–5 pytań do każdego. Nie pytasz o dane osobowe poza wiekiem.',
  wzor: (c) => ({ stanowiska: [st('Moderator', 'tarcza', 'Dbasz o spokój na czacie', ['15+ lat', 'mikrofon'], OG), ...(['sklep', 'krypto'].includes(c.g.typ) ? [st('Sprzedawca', 'koszyk', 'Realizujesz zamówienia', ['16+ lat', 'legit checki'], ['Ile Masz Lat?', 'Co Chcesz Sprzedawać?', 'Ile Masz Legit Checków?', 'Ile Czasu Masz Dziennie?'])] : []), ...(c.g.typ === 'minecraft' ? [st('Budowniczy', 'klocek', 'Stawiasz mapy i spawny', ['portfolio'], ['Ile Masz Lat?', 'Co Już Budujesz?', 'Ile Czasu Masz Dziennie?'])] : []), st('Pomocnik', 'pomoc', 'Odpisujesz na tickety', ['14+ lat', 'cierpliwość'], OG)] }),
  oczysc: (raw, c, z) => { const s = S.porzadek(raw.stanowiska, 15, (x) => ({ nazwa: S.linia(x?.nazwa, 45), ikona: S.ikonka(x?.ikona, 'praca'), opis: S.linia(x?.opis, 80), wymagania: [].concat(x?.wymagania || []).map((w) => S.linia(w, 30)).filter(Boolean).slice(0, 6), pytania: [...new Set([].concat(x?.pytania || []).map((p) => S.linia(p, 45)).filter(Boolean))].slice(0, 5) })).map((x) => ({ ...x, pytania: x.pytania.length ? x.pytania : OG })); return { stanowiska: s.length ? s : z.stanowiska }; },
  pola: (d) => [{ id: 'lista', label: 'Stanowiska I Pytania', description: '# Stanowisko | opis | wymagania po przecinku, a pod spodem pytania', dlugie: true, max: 3500, value: silnik.doTekstu(d.stanowiska.map((s) => ({ nazwa: s.nazwa, opis: `${s.opis} | ${s.wymagania.join(', ')}`, linie: s.pytania }))) }],
  zPol: (get, d) => ({ stanowiska: silnik.zTekstu(get('lista')).filter((x) => x.nazwa).map((x) => { const [opis, w] = x.opis.split(' | '); return { nazwa: x.nazwa, opis, wymagania: (w || '').split(',').map((y) => y.trim()), ikona: d.stanowiska.find((s) => s.nazwa === x.nazwa)?.ikona, pytania: x.linie.map((l) => l[0]) }; }) }),
  srodek: ({ ui }, d) => d.stanowiska.filter((s) => s.wymagania.length).map((s) => ui.row(s.nazwa, s.wymagania.map(ui.code).join(' . '), ui.e(s.ikona))),
  rows: ({ ui }, d) => [ui.select('m:rekrutacja:pisz', 'Wybierz Stanowisko Z Listy!', d.stanowiska.map((s, i) => ({ label: s.nazwa, value: i, description: s.opis, emoji: ui.e(s.ikona) })))],
  async handle(i, c, { akcja, args, dane }) {
    const { ui, guild, g } = c;
    if (akcja === 'pisz') {
      const s = dane.stanowiska[Number(i.values[0])];
      if (!s) return i.reply(stare(ui));
      const juz = await Wpis.findOne({ guildId: guild.id, rodzaj: 'podanie', userId: i.user.id, stan: 'trwa' }).lean();
      if (juz) return i.reply(ui.notice('**Twoje** podanie już __czeka__ na decyzję.', 'info'));
      return i.showModal(ui.modal(`m:rekrutacja:wyslij:${i.values[0]}`, `Podanie: ${s.nazwa}`, s.pytania.map((p, n) => ({ id: `p${n}`, label: p, dlugie: !/lat|ile /i.test(p), max: 500 }))));
    }
    if (akcja === 'wyslij') {
      const s = dane.stanowiska[Number(args[0])];
      if (!s) return i.reply(stare(ui));
      await i.deferReply({ flags: 64 });
      const w = await nowy(c, { rodzaj: 'podanie', userId: i.user.id, dane: { stanowisko: s.nazwa } });
      await doDecyzji(c, w, 'Nowe Podanie', [ui.row('Stanowisko', ui.code(s.nazwa)), ...s.pytania.map((p, n) => ui.row(p.replace(/\?$/, ''), ui.code(ui.wartosc(i, `p${n}`))))], i.user);
      return i.editReply(ui.forReply(ui.notice('**Podanie** poszło do __ekipy__. Damy znać na **PV**!', 'ok')));
    }
    if (!dostep.ekipa(i.member, g, 'admin')) return i.reply(ui.notice('To jest **tylko dla __administracji__**.', 'err'));
    const w = await Wpis.findOne({ kod: args[0], guildId: guild.id });
    if (!w || w.stan !== 'trwa') return i.reply(ui.notice('**Decyzja** już __zapadła__.', 'info'));
    if (akcja === 'nie') {
      await Wpis.updateOne({ _id: w._id }, { stan: 'odrzucone' });
      await i.deferUpdate();
      await zamknijKarte(c, w, i.user, 'Odrzucone');
      return pv(c, w.userId, ui.panel({ title: 'Twoje Podanie', blocks: [ui.quote('**Dzięki** za podanie, ale tym razem __się nie udało__.', ui.e('nie'))] }));
    }
    if (akcja === 'tak') return i.reply(ui.panel({ title: 'Jaka Rola?', ephemeral: true, blocks: [ui.cta('**Wybierz** rolę **__poniżej__**, a ta osoba od razu ją __dostanie__!')], rows: [ui.wyborRoli(`m:rekrutacja:rola:${w.kod}`, 'Wybierz Rolę!')] }));
    if (akcja === 'rola') {
      const r = guild.roles.cache.get(i.values[0]);
      if (!r || r.managed || r.position >= guild.members.me.roles.highest.position) return i.reply(ui.notice('Tej roli **nie mogę** nadać - stoi __wyżej__ niż moja.', 'err'));
      if (guild.ownerId !== i.user.id && r.position >= i.member.roles.highest.position) return i.reply(ui.notice('**Możesz** nadać tylko rolę __niższą__ od swojej.', 'err'));
      const m = await guild.members.fetch(w.userId).catch(() => null);
      if (!m) return i.reply(ui.notice('Tej osoby **już z nami** __nie ma__.', 'info'));
      const x = await Wpis.updateOne({ _id: w._id, stan: 'trwa' }, { stan: 'przyjete' });
      if (!x.modifiedCount) return i.reply(ui.notice('**Decyzja** już __zapadła__.', 'info'));
      await i.deferUpdate();
      await m.roles.add(r, 'Aurabot – rekrutacja');
      await zamknijKarte(c, w, i.user, 'Przyjęte');
      await pv(c, w.userId, ui.panel({ title: 'Twoje Podanie', color: ui.KOLORY.ok, blocks: [ui.quote(`**Gratulacje!** Od teraz jesteś w __naszej ekipie__ jako **${w.dane.stanowisko}**!`, ui.e('konfetti'))] }));
      return i.editReply(ui.forEdit(ui.notice(`<@${m.id}> **ma już** rolę <@&${r.id}>.`, 'ok')));
    }
    return null;
  },
};

// ───────────── 🤝 PARTNERSTWA ─────────────
const partnerstwa = {
  key: 'partnerstwa', nazwa: 'Partnerstwa', ikona: 'umowa', opis: 'Zgłoszenia serwerów i karty partnerów', dzial: 'pomoc', tytul: 'Partnerstwa', wymaga: ['pisz', 'wyslij'],
  gora: ['**Masz** swój serwer i szukasz __nowych ludzi__? **Wymieńmy się** **__reklamą__**!'], dol: ['**Kliknij** przycisk **__poniżej__** i opowiedz o __swoim serwerze__!'],
  pytanie: 'np. partnerstwa od 100 osób, serwery o grach', wzor: () => ({ min: 0 }), oczysc: (r) => ({ min: Math.max(0, Math.min(100000, Number(r.min) || 0)) }),
  pola: (d) => [{ id: 'min', label: 'Od Ilu Osób? (0 = Bez Limitu)', placeholder: 'np. 100', max: 6, value: String(d.min) }], zPol: (get) => ({ min: Number(get('min')) || 0 }),
  srodek: ({ ui }, d) => (d.min ? [ui.row('Wymagania', ui.code(`${d.min}+ osób`), ui.e('osoby'))] : []),
  rows: ({ ui }) => [ui.buttons(ui.button('m:partnerstwa:pisz', 'Kliknij, aby zgłosić partnerstwo!', ui.e('umowa')))],
  async handle(i, c, { akcja, args, dane }) {
    const { ui, guild, g } = c;
    if (akcja === 'pisz') return (await zPrzerwa(c, i.user, 'partner', 60).then((x) => x && i.reply(x))) || i.showModal(ui.modal('m:partnerstwa:wyslij', 'Partnerstwo', [{ id: 'link', label: 'Link Do Serwera', placeholder: 'np. discord.gg/abc', max: 100 }, { id: 'opis', label: 'Reklama Twojego Serwera', placeholder: 'np. co u Was robimy', dlugie: true, max: 1200, min: 20 }]));
    if (akcja === 'wyslij') {
      const kod = /(?:discord\.gg|discord(?:app)?\.com\/invite)\/([\w-]{2,40})/i.exec(ui.wartosc(i, 'link'))?.[1];
      if (!kod) return i.reply(ui.notice('Wklej **link** z zaproszeniem, np. __discord.gg/abc__.', 'err'));
      await i.deferReply({ flags: 64 });
      const z = await guild.client.fetchInvite(kod).catch(() => null);
      if (!z?.guild) return i.editReply(ui.forReply(ui.notice('Ten link **nie __działa__**. Zrób nowy, który __nie wygasa__.', 'err')));
      if (dane.min && (z.memberCount || 0) < dane.min) return i.editReply(ui.forReply(ui.notice(`**Szukamy** serwerów od __${dane.min} osób__.`, 'err')));
      const w = await nowy(c, { rodzaj: 'partner', userId: i.user.id, dane: { kod, nazwa: S.linia(z.guild.name, 60) || 'Serwer', osoby: z.memberCount || 0, opis: S.tekst(ui.wartosc(i, 'opis'), 1200) } });
      await doDecyzji(c, w, 'Nowe Partnerstwo', [ui.row('Serwer', ui.code(w.dane.nazwa)), ui.row('Osoby', ui.code(w.dane.osoby)), ui.row('Link', `https://discord.gg/${kod}`), ui.quote(w.dane.opis, ui.e('megafon'))], i.user);
      return i.editReply(ui.forReply(ui.notice('**Zgłoszenie** poszło do __ekipy__. Damy znać na **PV**!', 'ok')));
    }
    if (!dostep.ekipa(i.member, g)) return i.reply(tylkoEkipa(ui));
    const w = await Wpis.findOneAndUpdate({ kod: args[0], guildId: guild.id, stan: 'trwa' }, { stan: akcja === 'tak' ? 'przyjete' : 'odrzucone' }).lean();
    if (!w) return i.reply(ui.notice('**Decyzja** już __zapadła__.', 'info'));
    await i.deferUpdate();
    await zamknijKarte(c, w, i.user, akcja === 'tak' ? 'Przyjęte' : 'Odrzucone');
    if (akcja === 'nie') return pv(c, w.userId, ui.panel({ title: 'Partnerstwo', blocks: [ui.quote('**Dzięki** za zgłoszenie, ale tym razem __się nie udało__.', ui.e('nie'))] }));
    const k = await kanaly.zapewnij(guild, 'partnerzy');
    await k.send(ui.panel({ title: 'Nowy Partner', small: true, blocks: [[ui.row('Serwer', ui.code(w.dane.nazwa), ui.e('globus')), ui.row('Osoby', ui.code(w.dane.osoby), ui.e('osoby')), ui.row('Partner', `<@${w.userId}>`, ui.e('umowa'))].join('\n'), 'sep', ui.quote(w.dane.opis, ui.e('megafon'))], rows: [ui.buttons(ui.linkButton(`https://discord.gg/${w.dane.kod}`, 'Dołącz Do Serwera', ui.e('link')))] }));
    return pv(c, w.userId, ui.panel({ title: 'Partnerstwo', color: ui.KOLORY.ok, blocks: [ui.quote(`**Mamy to!** Twój serwer jest już na naszym kanale z __partnerami__. Teraz **Twoja kolej**!`, ui.e('umowa'))] }));
  },
};

// ───────────── 🎉 KONKURSY ─────────────
const konkursy = {
  key: 'konkursy', nazwa: 'Konkursy', ikona: 'konfetti', opis: 'Rozdania z losowaniem o czasie', dzial: 'ludzie', tytul: 'Konkurs', wielokrotny: true, wymaga: [], dodaj: 'Nowy Konkurs',
  gora: ['**Łap** szansę na coś __ekstra__! Wystarczy **jedno** __kliknięcie__.'], dol: ['**Kliknij** przycisk **__poniżej__** i trzymaj __kciuki__!'],
  pytanie: 'np. nitro na 24 h, 2 zwycięzców',
  schemat: { nagroda: S.txt('1–5 słów'), zwyciezcow: S.liczba('ile osób wygrywa'), czas: S.txt('np. 24h, 3d, 90m') },
  wskazowki: 'Nagroda, czas i liczba osób dokładnie z prośby. Gdy czegoś brakuje: 1 osoba, 24h.',
  wzor: (c, z, opis = '') => ({ nagroda: S.linia(String(opis).split(/[,;]| na \d|\d+\s*(?:zwyci|os)/i)[0], 60) || 'Niespodzianka', zwyciezcow: Number(/(\d+)\s*(?:zwyci|os)/i.exec(opis)?.[1]) || 1, czas: /(\d+\s*(?:min|dni|d|h|m)\b)/i.exec(opis)?.[1]?.replace(/\s/g, '') || '24h' }),
  oczysc: (r, c, z) => ({ nagroda: S.linia(r.nagroda, 80) || z.nagroda, zwyciezcow: Math.max(1, Math.min(20, Math.trunc(Number(r.zwyciezcow)) || 1)), czas: Math.min(60 * 864e5, Math.max(60e3, c.ui.czas(r.czas) || 864e5)) / 60e3 + 'm' }),
  pola: (d) => [{ id: 'nagroda', label: 'Nagroda', max: 80, value: d.nagroda }, { id: 'zwyciezcow', label: 'Ile Osób Wygrywa?', max: 2, value: String(d.zwyciezcow) }, { id: 'czas', label: 'Ile Trwa?', placeholder: 'np. 24h, 3d, 90m', max: 10, value: d.czas }],
  zPol: (get) => ({ nagroda: get('nagroda'), zwyciezcow: get('zwyciezcow'), czas: get('czas') }),
  async karta(c, w) {
    const { ui } = c;
    const n = w.osoby.length;
    const licz = ui.button('x:ile', n ? `Bierze udział ${ui.odm(n, 'osoba', 'osoby', 'osób')}!` : 'Bądź pierwszą osobą!', ui.e('osoby'), 'gray', true);
    const koniec = w.stan !== 'trwa';
    return ui.panel({
      title: koniec ? 'Koniec Konkursu' : 'Konkurs',
      blocks: [koniec ? ui.quote(w.dane.wygrani?.length ? `**Gratulujemy** ${w.dane.wygrani.map((x) => `<@${x}>`).join(', ')}! **Zgłoś się** na __ticket__ po **odbiór nagrody**!` : '**Nikt** się tu nie __zapisał__. Następnym razem **wbijajcie**!', ui.e(w.dane.wygrani?.length ? 'topka' : 'info')) : ui.quote(w.dane.gora, ui.e('konfetti')), 'sep', [ui.row('Nagroda', ui.code(w.dane.nagroda), ui.e('prezent')), ui.row('Zwycięzcy', ui.code(w.dane.zwyciezcow), ui.e('topka')), ui.row('Koniec', ui.ts(w.koniec), ui.e('zegar'))].join('\n'), koniec ? null : ui.cta(w.dane.dol)].filter(Boolean),
      rows: koniec ? [ui.buttons(licz, w.osoby.length > w.dane.zwyciezcow && ui.button(`m:konkursy:losuj:${w.kod}`, 'Losuj Jeszcze Raz', ui.e('odswiez')))] : [ui.buttons(ui.button(`m:konkursy:biore:${w.kod}`, 'Kliknij, aby dołączyć do konkursu!', ui.e('konfetti'))), ui.buttons(licz)],
      banner: await ui.baner('Konkurs', 'prezent'), mentions: koniec ? { users: w.dane.wygrani || [] } : undefined,
    });
  },
  panel: (c, d) => konkursy.karta(c, { osoby: [], stan: 'trwa', dane: d, kod: 'x', koniec: new Date(Date.now() + c.ui.czas(d.czas)) }),
  async wyslij(c, d, k) {
    const w = await nowy(c, { rodzaj: 'konkurs', channelId: k.id, dane: d, koniec: new Date(Date.now() + c.ui.czas(d.czas)) });
    const msg = await k.send(await konkursy.karta(c, w));
    await Wpis.updateOne({ _id: w._id }, { messageId: msg.id });
  },
  async rozstrzygnij(c, w) {
    const pula = [...w.osoby];
    const wygrani = [];
    while (pula.length && wygrani.length < w.dane.zwyciezcow) {
      const [id] = pula.splice(require('crypto').randomInt(pula.length), 1);
      if (await c.guild.members.fetch(id).catch(() => null)) wygrani.push(id);
    }
    const w2 = await Wpis.findOneAndUpdate({ _id: w._id }, { stan: 'koniec', 'dane.wygrani': wygrani }, { returnDocument: 'after', lean: true });
    const msg = await msgZ(c, w2);
    const { ui } = c;
    if (msg) await msg.edit(ui.forEdit(await konkursy.karta(c, w2))).catch(() => {});
    if (msg && wygrani.length) await msg.reply(ui.info([ui.quote(`**Mamy to!** ${wygrani.map((x) => `<@${x}>`).join(', ')} **__zgarnia__** ${ui.code(w2.dane.nagroda)}!`, ui.e('topka'))], { title: 'Wyniki Konkursu', mentions: { users: wygrani } })).catch(() => {});
    for (const id of wygrani) await pv(c, id, ui.panel({ title: 'Wygrany Konkurs', color: ui.KOLORY.ok, blocks: [ui.quote(`**Gratulacje!** To Ty __zgarniasz__ **${w2.dane.nagroda}**!`, ui.e('topka'))], rows: msg ? [ui.buttons(ui.linkButton(msg.url, 'Zobacz Konkurs', ui.e('link')))] : [] }));
  },
  async handle(i, c, { akcja, args }) {
    const { ui, guild, g } = c;
    const w = await Wpis.findOne({ kod: args[0], guildId: guild.id }).lean();
    if (!w) return i.reply(stare(ui));
    if (akcja === 'losuj') {
      if (!dostep.ekipa(i.member, g, 'admin')) return i.reply(ui.notice('To jest **tylko dla __administracji__**.', 'err'));
      await i.deferUpdate();
      return konkursy.rozstrzygnij(c, { ...w, osoby: w.osoby.filter((x) => !w.dane.wygrani?.includes(x)) });
    }
    if (w.stan !== 'trwa' || w.koniec <= Date.now()) return i.reply(ui.notice('Ten konkurs już się __skończył__.', 'info'));
    const jest = w.osoby.includes(i.user.id);
    const w2 = await Wpis.findOneAndUpdate({ _id: w._id }, jest ? { $pull: { osoby: i.user.id } } : { $addToSet: { osoby: i.user.id } }, { returnDocument: 'after', lean: true });
    await ui.aktualizuj(i, await konkursy.karta(c, w2));
    return i.followUp(jest ? ui.notice('**Wypisane.** Zmienisz zdanie? Kliknij __jeszcze raz__!', 'info') : ui.notice('**Bierzesz udział!** Trzymamy __kciuki__!', 'ok'));
  },
  async tick(c) { for (const w of await Wpis.find({ guildId: c.guild.id, rodzaj: 'konkurs', stan: 'trwa', koniec: { $lte: new Date() } }).lean()) await konkursy.rozstrzygnij(c, w); },
};

// ───────────── 📊 ANKIETY ─────────────
const ankiety = {
  key: 'ankiety', nazwa: 'Ankiety', ikona: 'ankieta', opis: 'Głosowania z wynikami na żywo', dzial: 'ludzie', tytul: 'Ankieta', wielokrotny: true, wymaga: [], dodaj: 'Nowa Ankieta',
  gora: ['**Twój** głos ma __znaczenie__! Jak **myślisz**?'], dol: ['**Kliknij** odpowiedź **__poniżej__**!'],
  pytanie: 'np. o której robimy event: 18, 19 czy 20?',
  schemat: { pytanie: S.txt('pytanie, do 100 znaków'), opcje: S.lista(S.txt('1–5 słów')), czas: S.txt('np. 24h, 3d') },
  wskazowki: '2–5 odpowiedzi. „gora” to jedno krótkie zdanie zachęty, bez powtarzania pytania.',
  wzor: (c, z, opis = '') => { const [p, reszta] = String(opis).split(/[:?]\s*/); const o = (reszta || '').split(/,| albo | czy |\n/).map((x) => x.trim()).filter(Boolean); return { pytanie: p ? `${p.trim()}?` : 'Co Robimy W Weekend?', opcje: o.length > 1 ? o : ['Tak', 'Nie', 'Nie wiem'], czas: '24h' }; },
  oczysc: (r, c, z) => { const opcje = [...new Set([].concat(r.opcje || []).map((x) => S.linia(x, 60)).filter(Boolean))].slice(0, 5); return { pytanie: S.linia(r.pytanie, 150) || z.pytanie, opcje: opcje.length > 1 ? opcje : z.opcje, czas: `${Math.min(60 * 1440, Math.max(5, (c.ui.czas(r.czas) || 864e5) / 60e3))}m` }; },
  pola: (d) => [{ id: 'pytanie', label: 'Pytanie', max: 150, value: d.pytanie }, { id: 'opcje', label: 'Odpowiedzi (Każda W Nowej Linii)', dlugie: true, max: 400, value: d.opcje.join('\n') }, { id: 'czas', label: 'Ile Trwa?', placeholder: 'np. 24h, 3d', max: 10, value: d.czas }],
  zPol: (get) => ({ pytanie: get('pytanie'), opcje: String(get('opcje')).split('\n'), czas: get('czas') }),
  async karta(c, w) {
    const { ui } = c;
    const g = Object.values(w.glosy || {});
    const koniec = w.stan !== 'trwa';
    const wiersz = (o, n) => { const x = g.filter((y) => y === n).length; const p = g.length ? Math.round((x / g.length) * 100) : 0; return ui.row(o, `${ui.code(`${p}%`)} ${ui.odm(x, 'głos', 'głosy', 'głosów')}`); };
    return ui.panel({ title: koniec ? 'Wyniki Ankiety' : 'Ankieta', blocks: [ui.quote(`**${w.dane.pytanie}**`, ui.e('ankieta')), 'sep', [...w.dane.opcje.map(wiersz), ui.row('Koniec', ui.ts(w.koniec), ui.e('zegar'))].join('\n'), koniec ? null : ui.cta(w.dane.dol)].filter(Boolean), rows: koniec ? [] : [ui.buttons(...w.dane.opcje.map((o, n) => ui.button(`m:ankiety:glos:${w.kod}:${n}`, ui.tnij(o, 40))))], banner: await ui.baner('Ankieta', 'ankieta') });
  },
  panel: (c, d) => ankiety.karta(c, { dane: d, kod: 'x', stan: 'trwa', koniec: new Date(Date.now() + c.ui.czas(d.czas)) }),
  async wyslij(c, d, k) {
    const w = await nowy(c, { rodzaj: 'ankieta', channelId: k.id, dane: d, koniec: new Date(Date.now() + c.ui.czas(d.czas)) });
    const msg = await k.send(await ankiety.karta(c, w));
    await Wpis.updateOne({ _id: w._id }, { messageId: msg.id });
  },
  async handle(i, c, { args }) {
    const { ui, guild } = c;
    const w = await Wpis.findOneAndUpdate({ kod: args[0], guildId: guild.id, stan: 'trwa', koniec: { $gt: new Date() } }, { $set: { [`glosy.${i.user.id}`]: Number(args[1]) } }, { returnDocument: 'after', lean: true });
    return w ? ui.aktualizuj(i, await ankiety.karta(c, w)) : i.reply(ui.notice('Ta ankieta już się __skończyła__.', 'info'));
  },
  async tick(c) {
    for (const w of await Wpis.find({ guildId: c.guild.id, rodzaj: 'ankieta', stan: 'trwa', koniec: { $lte: new Date() } }).lean()) {
      await Wpis.updateOne({ _id: w._id }, { stan: 'koniec' });
      const msg = await msgZ(c, w);
      if (msg) await msg.edit(c.ui.forEdit(await ankiety.karta(c, { ...w, stan: 'koniec' }))).catch(() => {});
    }
  },
};

// ───────────── 📢 OGŁOSZENIA ─────────────
const ogloszenia = {
  key: 'ogloszenia', nazwa: 'Ogłoszenia', ikona: 'megafon', opis: 'AI pisze, Ty zatwierdzasz', dzial: 'ludzie', tytul: 'Ogłoszenie', wielokrotny: true, dodaj: 'Nowe Ogłoszenie',
  pytanie: 'np. jutro o 18 start sprzedaży, -20% na wszystko',
  schemat: { tytul: S.txt('1–3 słowa, np. Nowa Dostawa'), ikona: S.ikona('ikonka do ogłoszenia'), tresc: S.txt('2–5 krótkich zdań, każde w nowej linii, z **pogrubieniami**'), dol: S.txt('jedno zdanie: co teraz zrobić') },
  wskazowki: 'Piszesz ogłoszenie na podstawie prośby. Wszystkie konkrety (daty, ceny, liczby) dokładnie takie, jak podał właściciel. Tu nie obowiązuje limit 25 słów.',
  wzor: (c, z, opis = '') => ({ tytul: 'Ogłoszenie', ikona: 'megafon', tresc: opis ? S.tekst(opis, 1500) : '**Mamy** dla Was coś __nowego__!', dol: '**Daj znać** na czacie, co o tym __myślisz__!', ping: 'nie' }),
  oczysc: (r, c, z) => ({ tytul: S.linia(r.tytul, 40) || z.tytul, ikona: S.ikonka(r.ikona, 'megafon'), tresc: S.tekst(r.tresc, 1800) || z.tresc, dol: S.tekst(r.dol, 200) || z.dol, ping: ['nie', 'here', 'everyone'].includes(r.ping) ? r.ping : 'nie' }),
  pola: (d) => [{ id: 'tytul', label: 'Tytuł', max: 40, value: d.tytul }, { id: 'tresc', label: 'Treść', dlugie: true, max: 1800, value: d.tresc }, { id: 'dol', label: 'Szara Linia Na Dole', max: 200, value: d.dol }, { id: 'ping', label: 'Ping', opcje: [['nie', 'Bez pingu'], ['here', 'Ping @here'], ['everyone', 'Ping @everyone']].map(([value, label]) => ({ value, label, default: value === d.ping })) }],
  zPol: (get) => ({ tytul: get('tytul'), tresc: get('tresc'), dol: get('dol'), ping: get('ping') }),
  async panel(c, d, stan, ping) { const { ui } = c; return ui.panel({ title: d.tytul, blocks: [ui.quote(d.tresc, ui.e(d.ikona)), ui.cta(d.dol)], banner: await ui.baner(d.tytul, d.ikona), footer: 'Ogłoszenia', ...(ping && { top: `@${d.ping}`, mentions: { parse: ['everyone'] } }) }); },
  async wyslij(c, d, k) {
    const msg = await k.send(await ogloszenia.panel(c, d, null, d.ping !== 'nie'));
    if (k.type === 5) await msg.crosspost().catch(() => {});
  },
};
module.exports = [propozycje, rekrutacja, partnerstwa, konkursy, ankiety, ogloszenia];
