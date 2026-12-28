// 🔮 Aurabot︲komendy (globalne, więc działają na każdym serwerze, na którym jest bot)
const { SlashCommandBuilder, PermissionFlagsBits: P, InteractionContextType, ApplicationIntegrationType } = require('./lib.js');
const config = require('./config.js');
const { Serwer, Osoba, Licznik } = require('./db/modele.js');
const serwery = require('./serwery.js');
const silnik = require('./moduly.js');
const panel = require('./panel.js');
const ekrany = require('./design/ekrany.js');
const buduj = require('./design/buduj.js');
const dostep = require('./dostep.js');
const emotki = require('./style/emotki.js');
const S = require('./ai/schemat.js');
const { wlaczone } = require('./ai/klient.js');
const { poprawnyHex, kolorZTekstu } = require('./grafika/kolory.js');
const { jednaEmotka } = require('./style/symbole.js');
const { poKolei } = require('./kolejka.js');
const { log, zKomendy } = require('./log.js');

const PORZADEK = [];
const kom = (nazwa, opis, uprawnienie, dodaj, wykonaj, o = {}) => {
  const d = new SlashCommandBuilder().setName(nazwa).setDescription(opis).setContexts(InteractionContextType.Guild).setIntegrationTypes(ApplicationIntegrationType.GuildInstall);
  if (uprawnienie) d.setDefaultMemberPermissions(uprawnienie);
  dodaj?.(d);
  PORZADEK.push({ data: d, wykonaj, uprawnienie, ...o });
};
const tekst = (n, o, wymagany = false, max = 1500) => (x) => x.setName(n).setDescription(o).setRequired(wymagany).setMaxLength(max);
const osoba = (o, wymagana = true) => (x) => x.setName('osoba').setDescription(o).setRequired(wymagana);

// ───────────── projektowanie ─────────────
const projekt = (rodzaj) => (i, c) => {
  const opis = i.options.getString('opis');
  return opis ? ekrany.zacznij(i, c, rodzaj, { opis, nazwa: i.options.getString('nazwa'), kolor: i.options.getString('kolor') }) : ekrany.ekran(i, c, rodzaj);
};
const zOpisem = (d) => d.addStringOption(tekst('opis', 'Jaki ma być serwer? np. sklep z nitro, fioletowy, z ticketami')).addStringOption(tekst('nazwa', 'Nazwa serwera', false, 28)).addStringOption(tekst('kolor', 'Kolor, np. fioletowy albo #8B5CF6', false, 20));
kom('server_design', 'Opisz serwer, a AI zaprojektuje role, kategorie i kanały', P.ManageGuild, zOpisem, projekt('server'));
kom('caly_design', 'Cały serwer z opisu: kanały, role, panele, teksty i banery', P.ManageGuild, zOpisem, projekt('caly'));
kom('panel_bota', 'Wszystkie funkcje w jednym miejscu', P.ManageGuild, null, async (i, c) => i.reply(await panel.panelBota(c, true)));

// ───────────── /setup ─────────────
kom('setup', 'Pierwsze kroki: nazwa, kolor i panel bota', P.ManageGuild, null, (i, { ui, g }) => i.showModal(ui.modal('s:zapisz', 'Setup', [
  { id: 'nazwa', label: 'Nazwa Serwera', max: 28, value: ui.marka.nazwa }, { id: 'emoji', label: 'Emotka Serwera', placeholder: 'np. 🛒', max: 16, value: ui.marka.emoji }, { id: 'kolor', label: 'Kolor', placeholder: 'np. fioletowy albo #8B5CF6', max: 20, value: ui.marka.kolor },
  { id: 'opis', label: 'O Czym Jest Serwer?', description: 'AI pisze pod to wszystkie teksty', placeholder: 'np. sklep z kontami i nitro, luźny klimat', dlugie: true, required: false, max: 1500, value: g.opis },
])));
async function setup(i, c) {
  const { guild, ui } = c;
  const zly = panel.braki(c);
  if (zly) return i.reply(zly);
  await i.deferReply({ flags: 64 });
  return poKolei(`serwer:${guild.id}`, async () => {
    const M = require('./ai/motywy.js');
    const opis = S.tekst(ui.wartosc(i, 'opis'), 1500);
    const kolor = poprawnyHex(ui.wartosc(i, 'kolor')) || kolorZTekstu(ui.wartosc(i, 'kolor')) || ui.marka.kolor;
    await serwery.ustaw(guild, { opis, ...(opis && { typ: M.rozpoznaj(opis) }), marka: { ...c.g.marka, nazwa: S.linia(ui.wartosc(i, 'nazwa'), 28) || ui.marka.nazwa, emoji: jednaEmotka(ui.wartosc(i, 'emoji'), ui.marka.emoji), kolor } });
    const { d, zapisz } = await buduj.nowaBudowa(guild, i.user.id, 'panele', 'Setup');
    const nowe = await serwery.ctx(guild);
    await emotki.zapewnij(nowe.ui.pal);
    const k = await panel.postawPanel(guild, zapisz);
    if (!serwery.dziala(nowe.g, 'logi')) await silnik.postaw(guild, 'logi', {}, { zapisz });
    await silnik.odswiezWszystkie(guild);
    await buduj.wycofaj(d._id);
    const { ui: u } = nowe;
    return i.editReply(u.forReply(u.panel({ title: 'Gotowe', color: u.KOLORY.ok, footer: 'Setup', blocks: [u.quote(`**Panel** czeka już na <#${k.id}>!`, u.e('tak')), u.cta('**Chcesz** od razu __cały serwer__? Kliknij **Cały Design** i opisz go w kilku słowach!')], rows: [u.buttons(u.button('d:caly', 'Cały Design', u.e('rakieta'), 'green'), u.button('d:server', 'Server Design', u.e('magia')), u.button('p:start', 'Panel Bota', u.e('ustawienia')))] })));
  });
}

// ───────────── skróty do funkcji ─────────────
for (const [nazwa, opis, key] of [['konkurs', 'Nowy konkurs: opisz go w kilku słowach', 'konkursy'], ['ankieta', 'Nowa ankieta: napisz, o co pytasz', 'ankiety'], ['ogloszenie', 'Napisz, o co chodzi, a AI ułoży ogłoszenie', 'ogloszenia']])
  kom(nazwa, opis, P.ManageGuild, null, (i, { ui }) => i.showModal(panel.oknoOpisu(ui, silnik.wg[key])));

// ───────────── dla wszystkich ─────────────
const wylaczone = (ui) => ui.notice('Ta funkcja jest teraz **__wyłączona__**.', 'info');
kom('ranga', 'Twój poziom albo poziom innej osoby', null, (d) => d.addUserOption(osoba('Czyj poziom?', false)), async (i, c) => i.reply(serwery.dziala(c.g, 'poziomy') ? await silnik.wg.poziomy.karta(c, i.options.getUser('osoba') || i.user) : wylaczone(c.ui)));
kom('zapytaj', 'Zadaj pytanie asystentowi AI', null, (d) => d.addStringOption(tekst('pytanie', 'O co chodzi?', true, 500)), async (i, c) => {
  if (!serwery.dziala(c.g, 'asystent')) return i.reply(wylaczone(c.ui));
  await i.deferReply({ flags: 64 });
  return i.editReply(c.ui.forReply(await silnik.wg.asystent.odpowiedz(c, i.user, i.options.getString('pytanie'))));
});
kom('pomoc', 'Co potrafi Aurabot?', null, null, (i, { ui }) => i.reply(ui.panel({
  title: 'Pomoc', ephemeral: true,
  blocks: [ui.quote('**Opisujesz** serwer w kilku słowach, a **__reszta__** robi się sama!', ui.e('magia')), [['/caly_design', 'cały serwer z panelami'], ['/server_design', 'same role i kanały'], ['/panel_bota', 'wszystkie funkcje'], ['/setup', 'nazwa, kolor i panel bota'], ['/konkurs', 'szybki konkurs'], ['/ranga', 'Twój poziom']].map(([k, o]) => ui.li(`**${k}** - ${o}`)).join('\n')],
  rows: [ui.buttons(ui.linkButton(dostep.zaproszenie(i.client.application.id), 'Dodaj Na Swój Serwer', ui.e('plus')), config.supportUrl && ui.linkButton(config.supportUrl, 'Serwer Pomocy', ui.e('pomoc')))],
})));

// ───────────── moderacja ─────────────
// nikt nie ukarze osoby, która stoi wyżej od niego albo od bota
function mozna(i, c, cel, akcja) {
  const { ui, guild } = c;
  if (!cel) return ui.notice('Tej osoby **nie ma** już na __serwerze__.', 'err');
  if (cel.id === i.user.id || cel.id === guild.client.user.id || cel.id === guild.ownerId) return ui.notice('Tej osoby **nie da się** __ukarać__.', 'err');
  if (guild.ownerId !== i.user.id && cel.roles.highest.position >= i.member.roles.highest.position) return ui.notice('Ta osoba ma rolę **__równą albo wyższą__** od Twojej.', 'err');
  if (akcja && !cel[akcja]) return ui.notice('**Nie mogę** tego zrobić - ta osoba stoi __wyżej__ ode mnie albo brakuje mi **uprawnień**.', 'err');
  return null;
}
async function kara(i, c, cel, co, powod, wiersze = []) {
  const { ui, guild } = c;
  const w = [...wiersze, powod ? ui.row('Powód', ui.code(powod)) : null].filter(Boolean);
  await cel.send(ui.panel({ title: co, color: ui.KOLORY.err, blocks: [[ui.row('Serwer', ui.code(guild.name)), ...w].join('\n')] })).catch(() => {}); // PV może być zamknięte
  return () => log(guild, co, [ui.row('Osoba', `<@${cel.id}> ${ui.code(cel.user.username)}`), ...w, ui.row('Kto', `<@${i.user.id}>`)], { user: cel.user, ikona: 'mlotek' });
}
const zPowodem = (d) => d.addUserOption(osoba('Kto?')).addStringOption(tekst('powod', 'Za co?', false, 300));
const dane = (i) => [i.options.getMember('osoba'), S.linia(i.options.getString('powod') || '', 300)];
kom('warn', 'Daj ostrzeżenie (trzecie = godzina przerwy)', P.ModerateMembers, zPowodem, async (i, c) => {
  const { ui, guild } = c;
  const [cel, powod] = dane(i);
  const nie = mozna(i, c, cel);
  if (nie) return i.reply(nie);
  await i.deferReply({ flags: 64 });
  const o = await Osoba.findOneAndUpdate({ guildId: guild.id, userId: cel.id }, { $push: { warny: { powod, kto: i.user.id, data: new Date() } } }, { upsert: true, returnDocument: 'after', lean: true });
  const n = o.warny.length;
  const przerwa = n % 3 === 0 && cel.moderatable && (await cel.timeout(3600e3, `${n}. ostrzeżenie`).then(() => true, () => false));
  await (await kara(i, c, cel, 'Ostrzeżenie', powod, [ui.row('Które', ui.code(n)), przerwa ? ui.row('Przerwa', ui.code('1 h')) : null]))();
  return i.editReply(ui.forReply(ui.notice(`<@${cel.id}> ma już **${ui.odm(n, 'ostrzeżenie', 'ostrzeżenia', 'ostrzeżeń')}**${przerwa ? ' i __godzinę przerwy__' : ''}.`, 'ok')));
});
kom('ostrzezenia', 'Lista ostrzeżeń danej osoby', P.ModerateMembers, (d) => d.addUserOption(osoba('Kto?')).addBooleanOption((x) => x.setName('wyczysc').setDescription('Usuń wszystkie ostrzeżenia')), async (i, c) => {
  const { ui, guild } = c;
  const u = i.options.getUser('osoba');
  if (i.options.getBoolean('wyczysc')) { await Osoba.updateOne({ guildId: guild.id, userId: u.id }, { warny: [] }); return i.reply(ui.notice(`<@${u.id}> ma już **__czyste konto__**.`, 'ok')); }
  const w = (await Osoba.findOne({ guildId: guild.id, userId: u.id }).lean())?.warny || [];
  return i.reply(w.length ? ui.panel({ title: 'Ostrzeżenia', ephemeral: true, blocks: [{ text: [ui.row('Osoba', `<@${u.id}>`), ui.numery('Ostrzeżenia', w.slice(-15).map((x) => `${ui.code(x.powod || 'bez powodu')} od <@${x.kto}> ${ui.ts(x.data)}`))].join('\n'), thumbnail: u.displayAvatarURL({ size: 256 }) }] }) : ui.notice('Ta osoba **nie ma** żadnych __ostrzeżeń__.', 'info'));
});
kom('wycisz', 'Przerwa od pisania', P.ModerateMembers, (d) => d.addUserOption(osoba('Kto?')).addStringOption(tekst('czas', 'Na ile? np. 30m, 2h, 1d', true, 10)).addStringOption(tekst('powod', 'Za co?', false, 300)), async (i, c) => {
  const { ui } = c;
  const [cel, powod] = dane(i);
  const ms = ui.czas(i.options.getString('czas'));
  const nie = mozna(i, c, cel, 'moderatable') || ((!ms || ms > 28 * 864e5) && ui.notice('**Czas** wpisz np. jako __30m__, __2h__ albo __1d__ (do 28 dni).', 'err'));
  if (nie) return i.reply(nie);
  await i.deferReply({ flags: 64 });
  await cel.timeout(ms, powod || `Aurabot (${i.user.username})`);
  await (await kara(i, c, cel, 'Wyciszenie', powod, [ui.row('Do', ui.ts(Date.now() + ms, 'f'))]))();
  return i.editReply(ui.forReply(ui.notice(`<@${cel.id}> ma **przerwę** ${ui.ts(Date.now() + ms)}.`, 'ok')));
});
for (const [nazwa, opis, upr, moze, tytul, wynik, rob] of [
  ['wyrzuc', 'Wyrzuć osobę z serwera', P.KickMembers, 'kickable', 'Wyrzucenie', 'już tu __nie ma__', (m, p) => m.kick(p)],
  ['zbanuj', 'Zbanuj osobę (znikną też wiadomości z ostatniej doby)', P.BanMembers, 'bannable', 'Ban', 'ma __bana__', (m, p) => m.ban({ reason: p, deleteMessageSeconds: 86400 })],
]) kom(nazwa, opis, upr, zPowodem, async (i, c) => {
  const [cel, powod] = dane(i);
  const nie = mozna(i, c, cel, moze);
  if (nie) return i.reply(nie);
  await i.deferReply({ flags: 64 });
  const zapisz = await kara(i, c, cel, tytul, powod); // PV najpierw, bo po wyjściu już nie dojdzie
  if (nazwa === 'zbanuj') zKomendy.add(cel.id);
  await rob(cel, powod || `Aurabot (${i.user.username})`);
  await zapisz();
  return i.editReply(c.ui.forReply(c.ui.notice(`**${c.ui.clean(cel.user.username)}** ${wynik}.`, 'ok')));
});
kom('wyczysc', 'Usuń ostatnie wiadomości z kanału', P.ManageMessages, (d) => d.addIntegerOption((x) => x.setName('ile').setDescription('Ile wiadomości? (1–100)').setRequired(true).setMinValue(1).setMaxValue(100)).addUserOption(osoba('Tylko od tej osoby', false)), async (i, c) => {
  const { ui } = c;
  await i.deferReply({ flags: 64 });
  const ile = i.options.getInteger('ile');
  const u = i.options.getUser('osoba');
  const l = [...(await i.channel.messages.fetch({ limit: 100 })).values()].filter((m) => !m.pinned && (!u || m.author.id === u.id) && Date.now() - m.createdTimestamp < 13.9 * 864e5).slice(0, ile);
  const n = l.length ? (await i.channel.bulkDelete(l, true)).size : 0;
  if (n) await log(c.guild, 'Czyszczenie Kanału', [ui.row('Kanał', `<#${i.channelId}>`), ui.row('Ile', ui.code(n)), ui.row('Kto', `<@${i.user.id}>`)], { ikona: 'kosz' });
  return i.editReply(ui.forReply(ui.notice(n ? `**Posprzątane!** Zniknęło: **${ui.odm(n, 'wiadomość', 'wiadomości', 'wiadomości')}**.` : '**Nie ma** tu czego __sprzątać__ (starszych niż 14 dni Discord nie pozwala).', 'ok')));
});

// ───────────── /aura: tylko właściciel bota, tylko na serwerze z SUPPORT_GUILD_ID ─────────────
const sub = (n, o, dodaj) => (s) => { s.setName(n).setDescription(o); dodaj?.(s); return s; };
kom('aura', 'Panel właściciela bota', P.Administrator, (d) => d.addSubcommand(sub('statystyki', 'Serwery i zużycie AI')).addSubcommand(sub('serwery', 'Największe serwery'))
  .addSubcommand(sub('premium', 'Włącz premium serwerowi', (s) => s.addStringOption(tekst('serwer', 'ID serwera', true, 20)).addIntegerOption((x) => x.setName('dni').setDescription('Na ile dni? (0 = wyłącz)').setRequired(true).setMinValue(0).setMaxValue(3650))))
  .addSubcommand(sub('blokada', 'Zablokuj albo odblokuj serwer', (s) => s.addStringOption(tekst('serwer', 'ID serwera', true, 20)).addStringOption(tekst('powod', 'Powód (puste = odblokuj)', false, 200)))), async (i, c) => {
  const { ui } = c;
  if (!config.ownerId || i.user.id !== config.ownerId) return i.reply(ui.notice('To jest **tylko dla __właściciela bota__**.', 'err'));
  await i.deferReply({ flags: 64 });
  const { client } = i;
  const co = i.options.getSubcommand();
  if (co === 'statystyki') {
    const l = await Licznik.findById(`ai:${ui.dzien()}`).lean();
    const [razem, prem] = await Promise.all([Serwer.countDocuments({ wyszedl: null }), Serwer.countDocuments({ premiumDo: { $gt: new Date() } })]);
    return i.editReply(ui.forReply(ui.panel({ title: 'Statystyki Bota', ephemeral: true, blocks: [[ui.row('Serwery', ui.code(client.guilds.cache.size)), ui.row('Osoby', ui.code(client.guilds.cache.reduce((n, g) => n + (g.memberCount || 0), 0))), ui.row('W Bazie', ui.code(razem)), ui.row('Premium', ui.code(prem)), ui.row('AI', ui.code(wlaczone() ? config.ai.model : 'Wyłączone')), ui.row('AI Dzisiaj', ui.code(`${l?.n || 0}${config.ai.dziennie ? ` z ${config.ai.dziennie}` : ''}`))].join('\n')] })));
  }
  if (co === 'serwery') return i.editReply(ui.forReply(ui.panel({ title: 'Największe Serwery', ephemeral: true, blocks: [ui.numery('Serwery', [...client.guilds.cache.values()].sort((a, b) => b.memberCount - a.memberCount).slice(0, 20).map((g) => `${ui.code(ui.tnij(g.name, 40))} ${ui.code(g.id)} ${ui.odm(g.memberCount, 'osoba', 'osoby', 'osób')}`))] })));
  const id = i.options.getString('serwer').trim();
  const d = /^\d{16,20}$/.test(id) && (await Serwer.findById(id).lean());
  if (!d) return i.editReply(ui.forReply(ui.notice('**Nie znam** takiego __serwera__.', 'err')));
  const dni = i.options.getInteger('dni');
  const powod = i.options.getString('powod');
  await serwery.ustaw(id, co === 'premium' ? { premiumDo: dni ? new Date(Date.now() + dni * 864e5) : undefined } : { blokada: powod || undefined });
  return i.editReply(ui.forReply(ui.notice(co === 'premium' ? (dni ? `**${ui.clean(d.nazwa)}** ma premium na **${ui.odm(dni, 'dzień', 'dni', 'dni')}**.` : `**${ui.clean(d.nazwa)}** jest już __bez premium__.`) : powod ? `**${ui.clean(d.nazwa)}** jest __zablokowany__.` : `**${ui.clean(d.nazwa)}** jest __odblokowany__.`, 'ok')));
}, { tylkoWsparcie: true });

const wg = new Map(PORZADEK.map((k) => [k.data.name, k]));
// Discord sam pilnuje uprawnień, ale właściciel serwera może je zmienić w Integracjach – projektowania pilnujemy podwójnie
const wolno = (k, member) => !k.uprawnienie || k.uprawnienie !== P.ManageGuild || dostep.zarzadza(member);
async function zarejestruj(client) {
  const json = (l) => l.map((k) => k.data.toJSON());
  await client.application.commands.set(json(PORZADEK.filter((k) => !k.tylkoWsparcie)));
  const g = config.supportGuildId && client.guilds.cache.get(config.supportGuildId);
  if (g) await g.commands.set(json(PORZADEK.filter((k) => k.tylkoWsparcie))).catch((err) => console.error('⚠️ Komenda /aura:', err.message));
  return PORZADEK.length;
}
module.exports = { wg, wolno, zarejestruj, setup };
