// Pełny scenariusz na atrapie Discorda + prawdziwym MongoDB (mongodb-memory-server albo MONGODB_URI_TEST).
// Uruchom: npm test
const fs = require('fs');
const path = require('path');
const { MessageFlags } = require('discord.js');

const config = require('../src/config');
// szybsze timery w testach
config.tickety.usunKanalPoS = 0;
config.lc.zamknijTicketPoS = 0;
config.lc.cooldownS = 0;

const db = require('../src/db');
const emojis = require('../src/emojis');
const state = require('../src/state');
const registry = require('../src/panels/registry');
const bot = require('../src/bot');
const { Ticket, Order, LegitCheck } = require('../src/db/models');
const { FakeClient, FakeGuild, FakeUser, FakeInteraction, zapis, bledyLimitow } = require('./atrapa');
const { sprawdz } = require('./tekst');

const wyniki = [];
const ok = (warunek, opis) => {
  wyniki.push({ ok: !!warunek, opis });
  console.log(`${warunek ? '✓' : '✗'} ${opis}`);
};
const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));
const jsonWiadomosci = (m) => JSON.stringify(m?.components || []);

async function main() {
  // ─── Baza ─────────────────────────────────────────────────
  let mongo = null;
  let uri = process.env.MONGODB_URI_TEST;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri('bottly-test');
  }
  await db.polacz(uri);

  // ─── Discord (atrapa) ─────────────────────────────────────
  const client = new FakeClient();
  const guild = new FakeGuild(client);
  client.guilds.cache.set(guild.id, guild);
  guild.members.me = guild.dodaj(client.user, { admin: true });
  const szef = guild.dodaj(new FakeUser({ username: 'marek' }), { admin: true });
  const klient = guild.dodaj(new FakeUser({ username: 'kuba_gamer' }));
  const klient2 = guild.dodaj(new FakeUser({ username: 'ola' }));

  bot.zaladujModuly();
  bot.podlaczZdarzenia(client);

  // emotki aplikacji: wgrywa brakujące, drugi raz nic nie dubluje
  await emojis.sync(client);
  const ileEmotek = (await client.application.emojis.fetch()).size;
  await emojis.sync(client);
  ok(ileEmotek === emojis.pliki().length && (await client.application.emojis.fetch()).size === ileEmotek, `emotki: wgrane ${ileEmotek}, restart nic nie dubluje`);
  ok(/^<:bt_kasa:\d+>$/.test(emojis.e('kasa')), 'e("kasa") daje custom emotkę');

  const klik = async (member, customId, { channel, message, values, typ = 'button', user } = {}) => {
    const i = new FakeInteraction({ client, guild: member ? guild : null, member, user: user || member?.user, channel, customId, values, message, typ });
    await bot.obsluzInterakcje(i);
    await client.poczekaj();
    return i;
  };
  const wyslijModal = async (member, poprzednia, pola, { channel, message, user } = {}) => {
    if (!poprzednia.modal) throw new Error(`Brak modala po ${poprzednia.customId}`);
    const i = new FakeInteraction({
      client,
      guild: member ? guild : null,
      member,
      user: user || member?.user,
      channel: channel || poprzednia.channel,
      customId: poprzednia.modal.custom_id,
      pola,
      message: message || poprzednia.message,
      typ: 'modal',
    });
    await bot.obsluzInterakcje(i);
    await client.poczekaj();
    return i;
  };
  const komenda = async (member, commandName, opcje = {}, channel) => {
    const i = new FakeInteraction({ client, guild, member, channel, commandName, typ: 'command', opcje });
    await bot.obsluzInterakcje(i);
    await client.poczekaj();
    return i;
  };
  const ostatnia = (i) => i.odpowiedzi[i.odpowiedzi.length - 1]?.payload;
  const tekstOdp = (i) => JSON.stringify(ostatnia(i) || {});
  const kanal = (klucz) => guild.channels.cache.get(state.get(guild.id).kanaly[klucz]);
  const panelMsg = (klucz) => {
    const z = state.get(guild.id).panele[klucz];
    return z && guild.channels.cache.get(z.channelId)?.messages.cache.get(z.messageId);
  };

  // ─── /setup ───────────────────────────────────────────────
  let i = await komenda(szef, 'setup');
  ok(/Gotowe/.test(tekstOdp(i)), '/setup odpowiada podsumowaniem');
  const ileKanalow = guild.channels.cache.size;
  const ileRol = guild.roles.cache.size;
  ok(ileKanalow === Object.keys(config.kategorie).length + Object.keys(config.kanaly).length, `/setup stworzył ${ileKanalow} kanałów/kategorii`);
  ok(registry.lista().every((k) => panelMsg(k)), 'każdy panel jest wysłany');
  ok(szef.roles.cache.has(state.get(guild.id).role.obsluga), 'odpalający /setup dostał Obsługę');
  await komenda(szef, 'setup');
  ok(guild.channels.cache.size === ileKanalow && guild.roles.cache.size === ileRol, '/setup drugi raz nic nie dubluje');
  ok(registry.lista().every((k) => kanal(registry.def(k).kanal).messages.cache.size === 1), 'panele edytowane, nie dublowane');
  ok(/Zawołaj|tickety/.test(jsonWiadomosci(panelMsg('tickety'))) && panelMsg('tickety').attachments.size === 1, 'panel ticketów ma menu i baner');

  // ─── Weryfikacja ──────────────────────────────────────────
  i = await klik(klient, 'wf:start', { channel: kanal('weryfikacja') });
  const [, , a, b] = i.modal.custom_id.split(':');
  let m = await wyslijModal(klient, i, { wynik: '999' });
  ok(/Zły wynik/.test(tekstOdp(m)), 'weryfikacja: zły wynik odrzucony');
  i = await klik(klient, 'wf:start', { channel: kanal('weryfikacja') });
  const [, , a2, b2] = i.modal.custom_id.split(':');
  m = await wyslijModal(klient, i, { wynik: String(Number(a2) + Number(b2)) });
  ok(klient.roles.cache.has(state.get(guild.id).role.zweryfikowany), `weryfikacja: dobry wynik daje rolę (${a}+${b})`);

  // ─── Ticket: zamówienie bota ──────────────────────────────
  i = await klik(klient, 'tk:otworz', { channel: kanal('tickety'), values: ['zamowienie'], typ: 'select' });
  ok(i.modal?.custom_id === 'tk:formularz:zamowienie', 'menu ticketów otwiera formularz');
  m = await wyslijModal(klient, i, { bot: 'Bot do ticketów z LC', funkcje: 'tickety\ntranskrypty\noceny', budzet: '120 PLN', termin: '', metoda: ['paypal'] });
  let t = await Ticket.findOne({ ownerId: klient.id, status: 'otwarty' });
  ok(t && t.num === 1, 'ticket #0001 zapisany w bazie');
  const tkKanal = guild.channels.cache.get(t.channelId);
  ok(tkKanal && tkKanal.parentId === state.get(guild.id).kategorie.tickety, `kanał ticketu: ${tkKanal?.name}`);
  ok(/Gotowe/.test(tekstOdp(m)) && tekstOdp(m).includes(`<#${tkKanal.id}>`), 'odpowiedź: „Gotowe! Ticket czeka tutaj #kanał”');
  const karta = tkKanal.messages.cache.get(t.kartaId);
  const kartaJson = jsonWiadomosci(karta);
  ok(karta?.pinned, 'karta ticketu przypięta');
  ok(kartaJson.includes('ˈ Zawołaj tych jebańców') && kartaJson.includes('pw:zawolaj'), 'przycisk powiadomień: „Zawołaj tych jebańców”');
  ok(kartaJson.includes('Jaki bot chcesz?') && kartaJson.includes('Bot do ticketów z LC') && !kartaJson.includes('Na kiedy?'), 'karta: pytania dosłownie, puste pominięte');
  ok(karta.components[0].type === 10 && karta.components[0].content.includes(`<@${klient.id}>`), 'ping nad ramką');
  ok(karta.payload.allowedMentions?.users?.includes(klient.id), 'ping klienta dozwolony');

  m = await klik(klient, 'tk:otworz', { channel: kanal('tickety'), values: ['pytanie'], typ: 'select' });
  ok(!m.modal && /już masz/.test(tekstOdp(m)), 'limit: drugi ticket zablokowany');

  // ─── Powiadomienia ────────────────────────────────────────
  const dmSzefa = szef.user.dms.length;
  i = await klik(klient, 'pw:zawolaj', { channel: tkKanal });
  ok(/Zawołane/.test(tekstOdp(i)), 'klient woła obsługę');
  ok(szef.user.dms.length === dmSzefa + 1, 'obsługa dostała PV');
  i = await klik(klient, 'pw:zawolaj', { channel: tkKanal });
  ok(/Wolniej/.test(tekstOdp(i)), 'cooldown na wołanie');

  // ─── Obsługa: przejęcie, cena, wpłata, realizacja ─────────
  i = await klik(klient, 'tk:przejmij', { channel: tkKanal });
  ok(/tylko dla/.test(tekstOdp(i)), 'klient nie może przejąć');
  i = await klik(szef, 'tk:przejmij', { channel: tkKanal });
  t = await Ticket.findById(t._id);
  ok(t.przejal === szef.id && jsonWiadomosci(karta).includes('tk:odprzejmij'), 'przejęcie: karta pokazuje „Odprzejmij”');
  const dmKlienta = klient.user.dms.length;
  i = await klik(szef, 'pw:zawolaj', { channel: tkKanal });
  ok(klient.user.dms.length === dmKlienta + 1, 'obsługa woła klienta (PV)');

  await tkKanal.napisz(szef, 'Siema, robimy!');
  t = await Ticket.findById(t._id);
  ok(t.pierwszaOdpowiedz && t.ostatniaObsluga, 'liczymy czas pierwszej odpowiedzi');

  i = await klik(szef, 'tk:ustawienia', { channel: tkKanal });
  ok(tekstOdp(i).includes('tk:opcja'), 'ustawienia ticketa: menu dla obsługi');
  const ust = i;
  i = await klik(szef, 'tk:opcja', { channel: tkKanal, values: ['zrealizuj'], typ: 'select', message: { zmien() {} } });
  ok(/ustaw/.test(tekstOdp(i)), 'realizacja bez ceny zablokowana');
  i = await klik(szef, 'tk:opcja', { channel: tkKanal, values: ['cena'], typ: 'select' });
  m = await wyslijModal(szef, i, { kwota: 'abc', produkt: '' });
  ok(/Zła kwota/.test(tekstOdp(m)), 'zła kwota odrzucona');
  i = await klik(szef, 'tk:opcja', { channel: tkKanal, values: ['cena'], typ: 'select' });
  m = await wyslijModal(szef, i, { kwota: '119,99', produkt: 'Bot Ticketów Pro' });
  t = await Ticket.findById(t._id);
  ok(t.cena === 11999 && t.etap === 'do_zaplaty', 'cena 119.99 zapisana w groszach');
  ok(jsonWiadomosci(karta).includes('125.99 PLN'), 'karta: Do Zapłaty z prowizją PayPal (+5%)');
  i = await klik(szef, 'tk:opcja', { channel: tkKanal, values: ['oplacone'], typ: 'select', message: { zmien() {} } });
  t = await Ticket.findById(t._id);
  ok(t.etap === 'oplacone', 'wpłata odhaczona');
  i = await klik(szef, 'tk:opcja', { channel: tkKanal, values: ['dodaj'], typ: 'select', message: { zmien() {} } });
  i = await klik(szef, 'tk:dodaj', { channel: tkKanal, values: [klient2.id], typ: 'select', message: { zmien() {} } });
  ok(tkKanal.permissionOverwrites.cache.get(klient2.id)?.ViewChannel === true, 'dodanie osoby do ticketa');
  i = await klik(szef, 'tk:usun', { channel: tkKanal, values: [klient2.id], typ: 'select', message: { zmien() {} } });
  ok(!tkKanal.permissionOverwrites.cache.has(klient2.id), 'usunięcie osoby z ticketa');
  i = await klik(szef, 'tk:opcja', { channel: tkKanal, values: ['transkrypt'], typ: 'select' });
  ok(tekstOdp(i).includes('transkrypt-0001.html'), 'transkrypt na żądanie');
  i = await klik(szef, 'tk:opcja', { channel: tkKanal, values: ['zrealizuj'], typ: 'select', message: { zmien() {} } });
  t = await Ticket.findById(t._id);
  ok(t.etap === 'zrealizowane' && (await Order.countDocuments({ userId: klient.id })) === 1, 'realizacja: zamówienie w bazie');
  ok(klient.roles.cache.has(state.get(guild.id).role.klient), 'klient dostał rolę Klient');
  ok(klient.roles.cache.has(state.get(guild.id).role.ranga_braz), 'ranga Brąz za 119.99 PLN');
  ok(JSON.stringify(klient.user.dms.at(-1).components).includes('+rep @marek Bot Ticketów Pro 119.99 PLN'), 'PV z gotowym wzorem LC');
  void ust;

  // ─── Legit Check ──────────────────────────────────────────
  const lcKanal = kanal('lc');
  let wiad = await lcKanal.napisz(klient, 'dzięki wielkie!');
  ok(wiad.deleted, 'LC: zły wzór usunięty');
  wiad = await lcKanal.napisz(klient, `+rep <@${szef.id}> Bot Ticketów Pro 119.99 PLN`);
  ok(wiad.deleted && (await LegitCheck.countDocuments()) === 1, 'LC #0001 zapisany');
  const lc = await LegitCheck.findOne();
  ok(lc.kwota === 11999 && lc.tresc === 'Bot Ticketów Pro' && lc.sprzedawcaId === szef.id, 'LC: produkt, kwota i sprzedawca sparsowane');
  ok(jsonWiadomosci(lcKanal.messages.cache.get(lc.messageId)).includes('LEGIT CHECK #0001'), 'karta LC z numerem');
  await czekaj(1600);
  ok(lcKanal.renames.at(-1)?.endsWith('・1'), `licznik w nazwie: ${lcKanal.renames.at(-1)}`);
  await czekaj(1600);
  ok(lcKanal.lastMessageId === state.get(guild.id).panele.lc.messageId, 'panel LC wraca na dół (sticky)');
  await czekaj(50);
  await client.poczekaj();
  t = await Ticket.findById(t._id);
  ok(t.status === 'zamkniety' && t.lcNum === 1, 'po +rep ticket zamknął się sam');
  await czekaj(50);
  ok(!guild.channels.cache.has(tkKanal.id), 'kanał ticketu usunięty');
  const logiTr = kanal('log_transkrypty');
  const trMsg = logiTr.messages.cache.last();
  ok(trMsg && [...trMsg.attachments.values()].some((x) => x.name === 'transkrypt-0001.html'), 'transkrypt HTML w logach');
  const html = [...trMsg.attachments.values()][0].data.toString();
  ok(html.includes('Siema, robimy!') && html.includes('Ticket #0001'), 'transkrypt ma rozmowę');
  fs.mkdirSync(path.join(__dirname, 'podglad'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'podglad', 'transkrypt-0001.html'), html);

  // ─── Ocena z PV ───────────────────────────────────────────
  const pvZamkniecie = klient.user.dms.find((d) => JSON.stringify(d.components).includes('TICKET ZAMKNIĘTY'));
  ok(pvZamkniecie && pvZamkniecie.attachments.size === 1, 'PV: zamknięcie z transkryptem');
  i = await klik(null, `oc:ocena:${t._id}:5`, { user: klient.user, message: pvZamkniecie });
  m = await wyslijModal(null, i, { opinia: 'Szybko i konkretnie' }, { user: klient.user, message: pvZamkniecie });
  t = await Ticket.findById(t._id);
  ok(t.ocena === 5 && t.opinia === 'Szybko i konkretnie', 'ocena 5 ⭐ zapisana');
  ok(JSON.stringify(pvZamkniecie.components).includes('Dzięki') && pvZamkniecie.attachments.size === 1, 'PV: gwiazdki → podziękowanie, transkrypt zostaje');
  i = await klik(null, `oc:ocena:${t._id}:1`, { user: klient.user, message: pvZamkniecie });
  ok(!i.modal && /już oceniłeś/.test(tekstOdp(i)), 'drugiej oceny nie ma');

  // ─── Cennik → Kup Teraz → ticket z ceną ───────────────────
  for (const p of config.produkty) {
    i = await klik(klient, 'cn:bot', { channel: kanal('cennik'), values: [p.id], typ: 'select' });
    ok(tekstOdp(i).includes(p.custom ? 'tk:typ:zamowienie' : `tk:kup:${p.id}`), `cennik: karta ${p.nazwa}`);
  }
  i = await klik(klient, 'tk:kup:lc', { channel: kanal('cennik') });
  ok(!i.modal && /Wolniej/.test(tekstOdp(i)), 'cooldown między ticketami');
  require('../src/modules/tickety')._cooldowny.clear();
  i = await klik(klient, 'tk:kup:lc', { channel: kanal('cennik') });
  ok(JSON.stringify(i.modal).includes('"default":true'), 'Kup Teraz: bot zaznaczony w formularzu');
  m = await wyslijModal(klient, i, { produkt: ['lc'], serwer: 'discord.gg/test', metoda: ['blik'] });
  const t2 = await Ticket.findOne({ ownerId: klient.id, status: 'otwarty' });
  ok(t2?.cena === 2999 && t2.etap === 'do_zaplaty' && t2.produkt === 'Bot Legit Checków', 'gotowiec: cena z cennika od razu');
  const tk2 = guild.channels.cache.get(t2.channelId);

  // zamknięcie z powodem (klient)
  i = await klik(klient, 'tk:zamknij', { channel: tk2 });
  ok(tekstOdp(i).includes('tk:zamknijTak'), 'zamknięcie pyta o potwierdzenie');
  i = await klik(klient, 'tk:zamknijPowod', { channel: tk2 });
  m = await wyslijModal(klient, i, { powod: 'Rozmyśliłem się' }, { channel: tk2 });
  await czekaj(20);
  ok((await Ticket.findById(t2._id)).powod === 'Rozmyśliłem się', 'zamknięcie z powodem');

  // ─── Auto: przypomnienie, auto zamknięcie, auto LC ────────
  const otworz = async (member, typ, pola) => {
    const x = await klik(member, 'tk:otworz', { channel: kanal('tickety'), values: [typ], typ: 'select' });
    await wyslijModal(member, x, pola);
    require('../src/modules/tickety')._cooldowny.clear();
    return Ticket.findOne({ ownerId: member.id, status: 'otwarty' });
  };
  let t3 = await otworz(klient2, 'pytanie', { pytanie: 'Czy bot działa na 2 serwerach?' });
  await Ticket.updateOne({ _id: t3._id }, { ostatniKlient: new Date(Date.now() - 30 * 3600e3), ostatniaObsluga: new Date(Date.now() - 25 * 3600e3) });
  await bot.tick(client);
  t3 = await Ticket.findById(t3._id);
  ok(t3.przypomniano && t3.status === 'otwarty', 'po 24h ciszy: przypomnienie');
  await Ticket.updateOne({ _id: t3._id }, { ostatniKlient: new Date(Date.now() - 80 * 3600e3), ostatniaObsluga: new Date(Date.now() - 73 * 3600e3) });
  await bot.tick(client);
  await czekaj(20);
  t3 = await Ticket.findById(t3._id);
  ok(t3.status === 'zamkniety' && t3.powod === 'Brak odpowiedzi klienta', 'po 72h: auto zamknięcie');

  let t4 = await otworz(klient2, 'gotowy', { produkt: ['weryfikacja'], serwer: '', metoda: ['przelew'] });
  const tk4 = guild.channels.cache.get(t4.channelId);
  await komenda(szef, 'ticket', { _sub: 'cena', kwota: 24.5 }, tk4);
  i = await klik(szef, 'tk:opcja', { channel: tk4, values: ['zrealizuj'], typ: 'select', message: { zmien() {} } });
  await Ticket.updateOne({ _id: t4._id }, { zrealizowano: new Date(Date.now() - 25 * 3600e3) });
  await bot.tick(client);
  await czekaj(20);
  t4 = await Ticket.findById(t4._id);
  const autoLc = await LegitCheck.findOne({ auto: true });
  ok(t4.status === 'zamkniety' && autoLc?.kwota === 2450 && t4.lcNum === autoLc.num, 'Auto LC po 24h + zamknięcie');

  // klient wychodzi z serwera z otwartym ticketem
  const t5 = await otworz(klient2, 'pomoc', { bot: 'Bot Weryfikacji', problem: 'Nie daje roli' });
  client.emit('guildMemberRemove', klient2);
  await client.poczekaj();
  await czekaj(20);
  ok((await Ticket.findById(t5._id)).status === 'zamkniety', 'klient wyszedł → ticket zamknięty');

  // ─── Panele: klient, admin, płatności, dzienne LC ─────────
  for (const w of ['staty', 'historia', 'tickety', 'topka']) {
    i = await klik(klient, 'kl:widok', { channel: kanal('klient'), values: [w], typ: 'select' });
    ok(i.odpowiedzi.length === 1, `panel klienta: ${w}`);
  }
  ok(tekstOdp(await klik(klient, 'kl:widok', { channel: kanal('klient'), values: ['staty'], typ: 'select' })).includes('119.99 PLN'), 'panel klienta: wydałeś 119.99 PLN');
  i = await klik(klient, 'ad:widok', { channel: kanal('admin'), values: ['staty'], typ: 'select' });
  ok(/tylko dla/.test(tekstOdp(i)), 'panel admina: klient odbity');
  for (const w of ['staty', 'tickety', 'zamowienia', 'odswiez']) {
    i = await klik(szef, 'ad:widok', { channel: kanal('admin'), values: [w], typ: 'select' });
    ok(i.odpowiedzi.length >= 1, `panel admina: ${w}`);
  }
  i = await klik(szef, 'ad:widok', { channel: kanal('admin'), values: ['dodaj'], typ: 'select' });
  m = await wyslijModal(szef, i, { kto: [klient.user], produkt: 'Hosting 3 mies.', kwota: '45', metoda: ['blik'] });
  ok(/Dodane/.test(tekstOdp(m)) && (await Order.countDocuments({ userId: klient.id })) === 2, 'ręczne zamówienie');
  ok(klient.roles.cache.has(state.get(guild.id).role.ranga_braz), 'ranga po ręcznym zamówieniu (164.99 PLN = Brąz)');
  i = await klik(klient, 'pl:kalkulator', { channel: kanal('platnosci') });
  m = await wyslijModal(klient, i, { kwota: '100', metoda: ['psc'] });
  ok(tekstOdp(m).includes('115.00 PLN'), 'kalkulator: 100 PLN + PSC 15% = 115.00 PLN');
  await registry.refresh(guild, 'statystyki');
  ok(jsonWiadomosci(panelMsg('statystyki')).includes('2 LC'), 'dzienne LC: dzisiaj 2');
  await registry.refresh(guild, 'admin');
  ok(jsonWiadomosci(panelMsg('admin')).includes('3 zam.'), 'panel admina: dzisiaj 3 zamówienia');

  // ─── Powitalnia ───────────────────────────────────────────
  const nowy = guild.dodaj(new FakeUser({ username: 'nowy' }));
  client.emit('guildMemberAdd', nowy);
  await client.poczekaj();
  ok(jsonWiadomosci(kanal('powitalnia').messages.cache.last()).includes('Siema'), 'powitalnia: karta z awatarem');

  // ─── Kanał ticketu usunięty ręcznie ───────────────────────
  const t6 = await otworz(nowy, 'pytanie', { pytanie: 'Ile kosztuje hosting?' });
  await guild.channels.cache.get(t6.channelId).delete();
  await client.poczekaj();
  ok((await Ticket.findById(t6._id)).status === 'zamkniety', 'ręcznie usunięty kanał → ticket zamknięty w bazie');

  // ─── Limity i tekst ───────────────────────────────────────
  await czekaj(3200); // dokończ odświeżenia paneli
  bot.stop();
  ok(bledyLimitow.length === 0, `limity Discorda (komponenty, znaki, modale)${bledyLimitow.length ? `\n   ${[...new Set(bledyLimitow)].join('\n   ')}` : ''}`);
  const bledyTekstu = [...new Set(zapis.flatMap(sprawdz))];
  ok(bledyTekstu.length === 0, `kontrola długości tekstu (${zapis.length} wiadomości)${bledyTekstu.length ? `\n   ${bledyTekstu.join('\n   ')}` : ''}`);

  // zapis do podglądu PNG (test/podglad.js)
  fs.writeFileSync(path.join(__dirname, 'podglad', 'wiadomosci.json'), JSON.stringify({ emotki: emojisMapa(), zapis }, null, 1));

  await db.rozlacz();
  if (mongo) await mongo.stop();
  const zle = wyniki.filter((w) => !w.ok);
  console.log(`\n${zle.length ? '✗' : '✓'} ${wyniki.length - zle.length}/${wyniki.length} testów OK`);
  process.exit(zle.length ? 1 : 0);
}

function emojisMapa() {
  const mapa = {};
  for (const k of emojis.pliki()) {
    const m = /^<:(\w+):(\d+)>$/.exec(emojis.e(k));
    if (m) mapa[m[2]] = k;
  }
  return mapa;
}

main().catch(async (err) => {
  console.error('✗ test wywalił się:', err);
  await db.rozlacz();
  process.exit(1);
});
void MessageFlags;
