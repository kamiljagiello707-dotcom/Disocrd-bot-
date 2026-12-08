const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

process.env.DB_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shopdb-')), 'db.json');

const { MessageFlags, ComponentType } = require('discord.js');
const config = require('../config');
const db = require('../database');
const shop = require('../database/shop');
const { loadFeatures, collectCommands } = require('../handlers/loader');
const { createRouter } = require('../handlers/router');
const m = require('./mocks');

const features = loadFeatures();
const route = createRouter(features, collectCommands(features));
const lastText = (i) => m.textOf(m.lastResponse(i));
const ephemeral = (i) => {
  const p = m.lastResponse(i);
  return Boolean(p && (m.isEphemeral(p) || i.responses.some((r) => r.type === 'defer' && r.o?.flags & MessageFlags.Ephemeral)));
};
const buttonsOf = (payload) => {
  const out = [];
  const walk = (c) => { const j = c.toJSON ? c.toJSON() : c; if (j.type === ComponentType.Button) out.push(j); (j.components ?? []).forEach(walk); if (j.accessory) walk(j.accessory); };
  payload.components.forEach(walk);
  return out;
};

function env() {
  db.reset();
  const guild = m.makeGuild({ name: 'ChristmasShop' });
  const staffRole = m.makeRole(guild, 'Obsługa', 10);
  const sellerRole = m.makeRole(guild, 'Sprzedawca', 9);
  const makerRole = m.makeRole(guild, 'Realizator', 8);
  config.roles.staff = [staffRole.id];
  config.roles.admin = [staffRole.id];
  config.roles.seller = [sellerRole.id];
  const ch = (name) => m.makeChannel(guild, name);
  const channels = { log: ch('logi'), lc: ch('opinie'), bl: ch('blacklista'), payouts: ch('wyplaty'), partners: ch('partnerstwa'), plog: ch('logi-partnerstw'), admin: ch('admin'), invlog: ch('logi-zaproszen'), panel: ch('panel') };
  Object.assign(config.tickets, { logChannelId: channels.log.id, categoryId: '', closeDelaySeconds: 0 });
  Object.assign(config.legitcheck, { channelId: channels.lc.id, dailyChannelId: '', channelNameTemplate: '' });
  config.blacklist.channelId = channels.bl.id;
  Object.assign(config.settlements, { requestsChannelId: channels.payouts.id, minPayout: 10 });
  Object.assign(config.partnerships, { channelId: channels.partners.id, logChannelId: channels.plog.id, makerRoleIds: [makerRole.id] });
  config.logs.adminChannelId = channels.admin.id;
  config.invites.logChannelId = channels.invlog.id;
  const client = m.makeMember(guild, m.makeUser('klient'));
  const staff = m.makeMember(guild, m.makeUser('mikolaj'), { roles: [staffRole, sellerRole] });
  const seller = m.makeMember(guild, m.makeUser('elf'), { roles: [sellerRole] });
  const maker = m.makeMember(guild, m.makeUser('realizator'), { roles: [makerRole] });
  const other = m.makeMember(guild, m.makeUser('inny'));
  for (const x of [client, staff, seller, maker, other]) guild.client.users.cache.set(x.id, x.user);
  const panelMsg = m.makeMessage(channels.panel, {});
  return { guild, channels, client, staff, seller, maker, other, panelMsg, staffRole, sellerRole };
}

const comp = (e, member, customId, values, extra = {}) => m.makeInteraction({ guild: e.guild, member, customId, values, message: e.panelMsg, ...extra });
const modal = (e, member, customId, fields, extra = {}) => m.makeInteraction({ guild: e.guild, member, customId, kind: 'modal', fields, ...extra });

test('wszystkie panele i widoki przechodzą zasady układu (V2, separatory, limity)', () => {
  const e = env();
  shop.addOrder({ clientId: e.client.id, sellerId: e.staff.id, product: 'Nitro Boost 1M', qty: 1, amount: 19.99, method: 'blik' });
  shop.addLegitCheck({ authorId: e.client.id, sellerId: e.staff.id, qty: 1, product: 'Nitro Boost 1M', method: 'BLIK', amount: 19.99 });
  for (const [name, feat] of features) {
    if (feat.views?.panel) m.checkPayload(feat.views.panel(e.guild));
    else if (name === 'tickety' || name === 'weryfikacja') m.checkPayload(require(`../features/${name}/views`).panel(e.guild));
  }
  const sklep = features.get('sklep').views;
  for (const cat of config.shop.categories) {
    m.checkPayload(sklep.categoryView(e.guild, cat));
    for (const sub of cat.subcategories) m.checkPayload(sklep.productsView(e.guild, { ...sub, categoryId: cat.id }, 0));
  }
  m.checkPayload(features.get('kadra').views.sellerView(e.guild, e.staff, 0));
  m.checkPayload(features.get('panelklienta').views.statsView(e.guild, e.client.user));
  m.checkPayload(features.get('panelklienta').views.topView(e.guild, e.client.id));
  m.checkPayload(features.get('legitcheck').views.dailyView(e.guild, require('../features/legitcheck/service').dailySummary()));
  m.checkPayload(features.get('powitalnia').views.welcome(e.guild, e.client));
  m.checkPayload(features.get('adminpanel').views.productPicker(e.guild, 0, true));
  m.checkPayload(features.get('regulamin').views.sectionView(e.guild, 0, true));
});

test('sklep: kategoria → podkategoria → produkty → „Kup teraz” z wypełnionym formularzem', async () => {
  const e = env();
  const cat = comp(e, e.client, 'sklep:cat', ['nitro']);
  await route(cat);
  assert.ok(ephemeral(cat));
  assert.match(lastText(cat), /Nitro Gift/);
  assert.equal(e.panelMsg.edits.length, 1, 'panel zresetowany');

  const sub = comp(e, e.client, 'sklep:sub:nitro', ['nitro_gift']);
  await route(sub);
  const page = m.textOf(sub.updates[0]);
  assert.match(page, /Nitro Boost 1M/);
  assert.match(page, /\*\*Cena:\*\* __19,99 zł__/);
  assert.ok(buttonsOf(sub.updates[0]).some((b) => b.custom_id === 'sklep:buy:nitro_boost_1m'));

  const buy = comp(e, e.client, 'sklep:buy:nitro_boost_1m');
  await route(buy);
  assert.equal(buy.modal.custom_id, 'tickety:form:zakup');
  const produkt = buy.modal.components.find((l) => l.component.custom_id === 'produkt');
  assert.equal(produkt.component.value, 'Nitro Boost 1M');
  const metoda = buy.modal.components.find((l) => l.component.custom_id === 'metoda');
  assert.ok(metoda.component.options.some((o) => o.default));

  const empty = comp(e, e.client, 'sklep:buy:hbo_1m');
  await route(empty);
  assert.equal(empty.modal, null);
  assert.match(lastText(empty), /chwilowo niedostępny/);
});

async function openPurchase(e) {
  const form = modal(e, e.client, 'tickety:form:zakup', { text: { produkt: 'Nitro Boost 1M', ilosc: '2' }, selects: { metoda: ['blik'] } });
  await route(form);
  const channel = [...e.guild.channels.cache.values()].find((c) => c.options?.name?.startsWith('zakup'));
  return { channel, ticketMsg: channel.messages.list[0] };
}

test('tickety: potwierdzenie zamówienia → statystyki klienta i wzór legit checka', async () => {
  const e = env();
  const { channel, ticketMsg } = await openPurchase(e);
  assert.match(m.textOf(channel.sent[0]), /\*\*Metoda płatności:\*\* __BLIK__/);

  const byClient = comp(e, e.client, 'tickety:manage', ['confirm'], { channel, message: ticketMsg });
  await route(byClient);
  assert.match(lastText(byClient), /tylko dla obsługi/);

  const open = comp(e, e.staff, 'tickety:manage', ['confirm'], { channel, message: ticketMsg });
  await route(open);
  const kwota = open.modal.components.find((l) => l.component.custom_id === 'kwota');
  assert.equal(kwota.component.value, '39,98', 'kwota z cennika × ilość');

  const bad = modal(e, e.staff, `tickety:confirm:${channel.id}`, { text: { produkt: 'Nitro Boost 1M', ilosc: '2', kwota: 'dużo' }, selects: { metoda: ['blik'] } }, { channel });
  await route(bad);
  assert.match(lastText(bad), /poprawną kwotę/);

  const ok = modal(e, e.staff, `tickety:confirm:${channel.id}`, { text: { produkt: 'Nitro Boost 1M', ilosc: '2', kwota: '39,98' }, selects: { metoda: ['blik'] } }, { channel });
  await route(ok);
  assert.match(lastText(ok), /Zapisano zamówienie/);
  const notice = m.textOf(channel.sent.at(-1));
  assert.match(notice, new RegExp(`\\+rep <@${e.staff.id}> x2 Nitro Boost 1M \\[BLIK\\] \\[39,98 zł\\]`));
  assert.deepEqual(shop.clientStats(e.client.id).spent, 39.98);
  assert.equal(shop.product('nitro_boost_1m').stock, 3, 'stan zmniejszony');

  const twice = modal(e, e.staff, `tickety:confirm:${channel.id}`, { text: { produkt: 'x', ilosc: '1', kwota: '1' }, selects: { metoda: ['blik'] } }, { channel });
  await route(twice);
  assert.match(lastText(twice), /już potwierdzone/);
  assert.equal(shop.orders().length, 1);
});

test('legit checki: poprawny, zły format, sam sobie, nie-sprzedawca, czat obsługi', async () => {
  const e = env();
  const lc = features.get('legitcheck').events.messageCreate;
  const msg = (member, content) => m.makeUserMessage({ guild: e.guild, member, channel: e.channels.lc, content });

  const good = msg(e.client, `+rep <@${e.seller.id}> x1 Netflix Premium 1M [BLIK] [12,99 zł]`);
  const r1 = await lc(good);
  assert.ok(r1.ok);
  assert.equal(good.reactions.length, 1);
  assert.equal(shop.sellerStats(e.seller.id).total, 12.99);
  assert.match(m.textOf(e.channels.lc.sent.at(-1)), /Wzór/, 'wzór wysłany ponownie na dół');

  const swapped = await lc(msg(e.client, `+rep <@${e.seller.id}> x1 Nitro z warr [22 PLN] [Litecoin]`));
  assert.ok(swapped.ok);
  assert.equal(swapped.entry.method, 'Litecoin');

  for (const [content, member, reason] of [
    ['+rep fajny sklep', e.client, 'format'],
    [`+rep <@${e.client.id}> x1 A [BLIK] [5 zł]`, e.client, 'self'],
    [`+rep <@${e.other.id}> x1 A [BLIK] [5 zł]`, e.client, 'seller'],
    ['siema, kiedy dostawa?', e.client, 'text'],
  ]) {
    const bad = msg(member, content);
    const r = await lc(bad);
    assert.equal(r.reason, reason);
    assert.ok(bad.deleted, `wiadomość usunięta (${reason})`);
  }
  assert.equal(await lc(msg(e.staff, 'Dziękujemy za zakupy!')), null, 'obsługa może pisać');
  assert.equal(shop.legitChecks().length, 2);
});

test('dzienne LC: podsumowanie i pora wysyłki', async () => {
  const e = env();
  const service = require('../features/legitcheck/service');
  shop.addLegitCheck({ authorId: e.client.id, sellerId: e.seller.id, qty: 2, product: 'Netflix', method: 'BLIK', amount: 25 });
  shop.addLegitCheck({ authorId: e.client.id, sellerId: e.staff.id, qty: 1, product: 'Nitro', method: 'BLIK', amount: 20 });
  const s = service.dailySummary();
  assert.equal(s.count, 2);
  assert.equal(s.total, 45);
  assert.equal(s.topProduct, 'Netflix');
  const at = (h, mm) => { const d = new Date(); d.setHours(h, mm, 0, 0); return d.getTime(); };
  assert.equal(service.dailyDue(at(23, 50), '23:55', null), false);
  assert.equal(service.dailyDue(at(23, 56), '23:55', null), true);
  assert.equal(service.dailyDue(at(23, 56), '23:55', service.startOfDay(Date.now())), false);
  await features.get('legitcheck').postDaily(e.guild.client);
  assert.match(m.textOf(e.channels.lc.sent.at(-1)), /Podsumowanie dnia/);
});

test('panel klienta: statystyki, klucz przeniesienia, ponowne użycie klucza', async () => {
  const e = env();
  const keygenEmpty = comp(e, e.client, 'panelklienta:menu', ['keygen']);
  await route(keygenEmpty);
  assert.match(lastText(keygenEmpty), /nie ma czego przenosić/);

  shop.addOrder({ clientId: e.client.id, sellerId: e.staff.id, product: 'Spotify', qty: 1, amount: 300, method: 'blik' });
  const stats = comp(e, e.client, 'panelklienta:menu', ['stats']);
  await route(stats);
  assert.match(lastText(stats), /\*\*Ranga:\*\* __Stały klient__/);

  const keygen = comp(e, e.client, 'panelklienta:menu', ['keygen']);
  await route(keygen);
  const key = /`(XMAS-[A-F0-9]{6}-[A-F0-9]{6})`/.exec(lastText(keygen))[1];

  const self = modal(e, e.client, 'panelklienta:use', { text: { klucz: key } });
  await route(self);
  assert.match(lastText(self), /tego samego konta/);

  const use = modal(e, e.other, 'panelklienta:use', { text: { klucz: key.toLowerCase() } });
  await route(use);
  assert.match(lastText(use), /Przeniesiono \*\*1\*\* zamówień/);
  assert.equal(shop.clientStats(e.other.id).spent, 300);
  assert.equal(e.channels.admin.sent.length, 1, 'log przeniesienia');

  const again = modal(e, e.other, 'panelklienta:use', { text: { klucz: key } });
  await route(again);
  assert.match(lastText(again), /Nie znaleziono takiego klucza/);
});

test('blacklista: uprawnienia, blokada ticketów, odwołanie, usunięcie z wyłączeniem przycisków', async () => {
  const e = env();
  const byClient = modal(e, e.client, 'blacklista:add', { text: { powod: 'Próba oszustwa' }, users: { osoba: e.other.user } });
  await route(byClient);
  assert.match(lastText(byClient), /tylko administracja/);

  const add = modal(e, e.staff, 'blacklista:add', { text: { powod: 'Próba oszustwa' }, users: { osoba: e.other.user } });
  await route(add);
  assert.match(lastText(add), /Dodano/);
  const card = e.channels.bl.sent[0];
  assert.deepEqual(buttonsOf(card).map((b) => b.label), ['⟍ Odwołaj się', '⟍ Usuń z blacklisty']);

  const buy = comp(e, e.other, 'sklep:buy:nitro_boost_1m');
  await route(buy);
  assert.equal(buy.modal, null);
  assert.match(lastText(buy), /blacklistcie/);

  const foreignAppeal = comp(e, e.client, `blacklista:appeal:${e.other.id}`);
  await route(foreignAppeal);
  assert.match(lastText(foreignAppeal), /Odwołać się może tylko/);
  const appeal = comp(e, e.other, `blacklista:appeal:${e.other.id}`);
  await route(appeal);
  assert.equal(appeal.modal.custom_id, 'tickety:form:odwolanie');

  const remove = comp(e, e.staff, `blacklista:remove:${e.other.id}`);
  await route(remove);
  const buttons = buttonsOf(remove.updates[0]);
  assert.ok(buttons.every((b) => b.disabled));
  assert.ok(buttons.some((b) => b.label === '✓ ⟍ Usunięto z blacklisty'));
  const again = comp(e, e.staff, `blacklista:remove:${e.other.id}`);
  await route(again);
  assert.match(lastText(again), /nie jest już na blacklistcie/);
});

test('rozliczenia: minimum, za duża kwota, akceptacja wypłaty i ponowne kliknięcie', async () => {
  const e = env();
  const low = comp(e, e.maker, 'rozliczenia:payout');
  await route(low);
  assert.match(lastText(low), /Minimalna wypłata/);

  shop.addBalance(e.maker.id, 20, 'test');
  const open = comp(e, e.maker, 'rozliczenia:payout');
  await route(open);
  assert.equal(open.modal.components[0].component.value, '20,00');

  const tooMuch = modal(e, e.maker, 'rozliczenia:request', { text: { kwota: '50', dane: '500600700' }, selects: { metoda: ['blik'] } });
  await route(tooMuch);
  assert.match(lastText(tooMuch), /Masz tylko/);

  const req = modal(e, e.maker, 'rozliczenia:request', { text: { kwota: '20', dane: '500600700' }, selects: { metoda: ['blik'] } });
  await route(req);
  assert.match(lastText(req), /Zgłoszono wypłatę/);
  assert.equal(shop.available(e.maker.id), 0, 'kwota zarezerwowana');
  const id = /rozliczenia:paid:(\w+)/.exec(JSON.stringify(e.channels.payouts.sent[0].components.map((c) => c.toJSON())))[1];

  const notAdmin = comp(e, e.maker, `rozliczenia:paid:${id}`);
  await route(notAdmin);
  assert.match(lastText(notAdmin), /tylko administracja/);
  const paid = comp(e, e.staff, `rozliczenia:paid:${id}`);
  await route(paid);
  assert.ok(buttonsOf(paid.updates[0]).every((b) => b.disabled));
  assert.equal(shop.balance(e.maker.id).paid, 20);
  assert.equal(e.maker.user.dms.length, 1);
  const twice = comp(e, e.staff, `rozliczenia:reject:${id}`);
  await route(twice);
  assert.match(lastText(twice), /już rozpatrzona/);
});

test('partnerstwa: liczenie, duplikat, osoba bez roli', async () => {
  const e = env();
  const mc = features.get('partnerstwa').events.messageCreate;
  const msg = (member, content) => m.makeUserMessage({ guild: e.guild, member, channel: e.channels.partners, content });
  const r = await mc(msg(e.maker, 'Super serwer! https://discord.gg/zimowo'));
  assert.ok(r.ok);
  assert.equal(shop.available(e.maker.id), config.partnerships.ratePerPartnership);
  assert.match(m.textOf(e.channels.plog.sent[0]), /Serwer partnera/);
  const dup = await mc(msg(e.maker, 'discord.gg/ZIMOWO'));
  assert.equal(dup.reason, 'duplicate');
  assert.equal(await mc(msg(e.other, 'discord.gg/inny')), null);
});

test('zaproszenia: zapraszający, wyjście, konto fałszywe', async () => {
  const e = env();
  const ev = features.get('zaproszenia').events;
  const service = require('../features/zaproszenia/service');
  e.guild.invites.list.set('abc', { code: 'abc', uses: 0, inviter: { id: e.maker.id } });
  service.remember(e.guild.id, e.guild.invites.list);

  const newbie = m.makeMember(e.guild, m.makeUser('nowy'));
  e.guild.invites.list.get('abc').uses = 1;
  await ev.guildMemberAdd(newbie);
  assert.equal(service.effective(service.stats(e.maker.id)), 1);
  assert.match(m.textOf(e.channels.invlog.sent[0]), new RegExp(`z zaproszenia <@${e.maker.id}>`));

  const fake = m.makeMember(e.guild, m.makeUser('swiezak', { createdAt: Date.now() - 86400000 }));
  e.guild.invites.list.get('abc').uses = 2;
  await ev.guildMemberAdd(fake);
  assert.equal(service.effective(service.stats(e.maker.id)), 1, 'fałszywe nie liczy się');

  ev.guildMemberRemove(newbie);
  assert.equal(service.effective(service.stats(e.maker.id)), 0);
  const claim = comp(e, e.maker, 'zaproszenia:claim');
  await route(claim);
  assert.match(lastText(claim), /Pierwsza nagroda od/);
});

test('zaznacz role: dodanie i zdjęcie roli przy ponownym wyborze', async () => {
  const e = env();
  const role = m.makeRole(e.guild, 'Dostawy', 3);
  config.roleSelect.roles[0].roleId = role.id;
  const pick = () => comp(e, e.client, 'zaznaczrole:pick', [role.id]);
  const a = pick(); await route(a);
  assert.ok(e.client.roles.cache.has(role.id));
  assert.match(lastText(a), /dodano/);
  const b = pick(); await route(b);
  assert.ok(!e.client.roles.cache.has(role.id));
  assert.match(lastText(b), /zdjęto/);
  config.roleSelect.roles[0].roleId = '';
});

test('panel zarządzania: brak uprawnień, zła cena, zmiana ceny i stanu, zamówienie ręczne', async () => {
  const e = env();
  const denied = comp(e, e.client, 'adminpanel:menu', ['order']);
  await route(denied);
  assert.match(lastText(denied), /tylko dla obsługi/);

  const bad = modal(e, e.staff, 'adminpanel:setprod:netflix_1m', { text: { cena: 'tanio', stan: '' } });
  await route(bad);
  assert.match(lastText(bad), /poprawną cenę/);
  const set = modal(e, e.staff, 'adminpanel:setprod:netflix_1m', { text: { cena: '10,50', stan: '' } });
  await route(set);
  assert.equal(shop.product('netflix_1m').price, 10.5);
  assert.equal(shop.product('netflix_1m').stock, null);

  const order = modal(e, e.staff, 'adminpanel:order', { text: { produkt: 'Netflix Premium 1M', ilosc: '1', kwota: '10,50' }, users: { klient: e.client.user }, selects: { metoda: ['paypal'] } });
  await route(order);
  assert.match(lastText(order), /Dodano zamówienie/);
  assert.equal(shop.clientStats(e.client.id).count, 1);
});
