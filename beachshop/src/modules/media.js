// 🌴 BeachShop︲MEDIA: ranga Media wrzuca filmy przez #panel·media → karta na #nasze·filmy z przyciskiem do filmu i pingiem dla chętnych.
// Rangę daje rekrutacja (modules/recruit.js) albo Panel Ownera → Ekipa Media. Tam właściciel widzi też, ile kto nagrywa.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const team = require('./team.js');
const pingi = require('./pings.js');
const filmy = require('../services/filmy.js');
const proofy = require('../services/proofy.js');
const liczniki = require('../services/liczniki.js');
const { Film } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TX = config.texts.media;
const M = config.media;
const OBRAZ = /\.(png|jpe?g|gif|webp)$/i;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const RANGA = team.nazwa('media');
const ileFilmow = (n) => ui.code(ui.odm(n, 'film', 'filmy', 'filmów'));
const poczatekMiesiaca = () => ui.poczatekDnia(ui.naDate(`${ui.dzien().slice(0, 7)}-01`));
const wpuszczony = (member) => ids.maRole(member, ['media']) || ids.isAdmin(member);

registry.register('media', async (guild) => {
  const moje = { guildId: guild.id };
  const [n, mies, ost] = await Promise.all([Film.countDocuments(moje), Film.countDocuments({ ...moje, createdAt: { $gte: poczatekMiesiaca() } }), Film.findOne(moje).sort({ createdAt: -1 }).lean()]);
  return ui.panel({
    title: TX.title,
    blocks: ui.uklad(TX, 'film', {
      tytul: TX.info, wiersze: [
        ui.row('Wrzucasz Z', Object.keys(M.sites).map(ui.code).join(' '), e('link')),
        n ? ui.row('Filmy Razem', ui.code(n), e('film')) : null,
        mies ? ui.row('W Tym Miesiącu', ui.code(mies), e('kalendarz')) : null,
        ost ? ui.row('Ostatni', `<@${ost.userId}> ${ui.ts(ost.createdAt)}`, e('zegar')) : null,
      ],
    }),
    rows: [
      ui.select('md:opt', TX.placeholder, [
        { label: 'Dodaj Film', description: 'Wklej link, resztę robi bot', value: 'dodaj', emoji: e('plus') },
        { label: 'Moje Filmy', description: 'Ile już masz u nas filmów', value: 'moje', emoji: e('film') },
        { label: 'Topka Media', description: 'Kto nagrywa najwięcej', value: 'topka', emoji: e('topka') },
      ]),
    ],
    banner: 'media',
    footer: TX.title,
  });
});

// ───────────── NOWY FILM ─────────────
const okienkoFilmu = () =>
  ui.modal('md:filmM', 'Dodaj Film', [
    { id: 'link', label: 'Link Do Filmu', placeholder: 'np. https://www.tiktok.com/@nick/video/123', max: 300 },
    { id: 'tytul', label: 'Tytuł', placeholder: 'np. Kupuję Nitro za 25 zł', max: 100 },
    { id: 'obraz', label: 'Miniaturka (Opcjonalnie)', description: 'Przy filmie z YouTube bot weźmie ją sam', type: 'file', required: false, maxValues: 1 },
  ]);
async function dodajFilm(i) {
  const f = filmy.link(ui.wartosc(i, 'link'));
  const title = ui.clean(ui.wartosc(i, 'tytul'));
  const [plik] = ui.pliki(i, 'obraz');
  const moje = { guildId: i.guildId, userId: i.user.id };
  const id = ids.channelId(i.guildId, 'films');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  const stop = !ch ? config.texts.errors.notSetup
    : !f?.film ? ui.fill(TX.badLink, { sites: filmy.NAZWY.map((n) => ui.code(n)).join(' ') })
    : !title ? TX.badTitle
    : plik && ((!/^image\//.test(plik.contentType || '') && !OBRAZ.test(plik.name || '')) || proofy.zaDuzy(i.guild, plik)) ? TX.badImage : null;
  if (stop) return i.reply(ODP(stop, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const STOP = (tresc) => i.editReply(ui.forReply(ODP(tresc, 'err')));
  const ost = await Film.findOne(moje).sort({ createdAt: -1 }).lean();
  const od = ost ? ost.createdAt.getTime() + M.cooldownMin * 60 * 1000 : 0;
  if (od > Date.now()) return STOP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(od / 1000) }));
  // najpierw miejsce w bazie: dwa kliknięcia naraz nie wrzucą tego samego filmu dwa razy
  const film = await Film.create({ ...moje, url: f.url, title, platform: f.platform }).catch((err) => (err.code === 11000 ? null : Promise.reject(err)));
  if (!film) return STOP(TX.double);
  const zdjecie = plik ? { attachment: plik.url, name: `film.${(OBRAZ.exec(plik.name || '')?.[1] || 'png').toLowerCase()}` } : null;
  const obraz = zdjecie ? `attachment://${zdjecie.name}` : filmy.miniaturka(f.yt);
  const { top, mentions } = pingi.naGore(i.guildId, 'pingFilms');
  const p = ui.panel({
    title: 'Nowy Film',
    blocks: [
      { text: [ui.row('Twórca', `<@${i.user.id}>`, e('osoba')), ui.row('Tytuł', ui.gruby(title), e('film')), ui.row('Platforma', ui.code(f.platform), e('link'))].join('\n'), thumbnail: i.user.displayAvatarURL({ size: 256 }) },
      ...(obraz ? ['sep', { gallery: [obraz] }] : []),
    ],
    rows: [ui.buttons(ui.linkButton(f.url, 'Obejrzyj Film', e('film')), top ? pingi.przycisk('pingFilms', config.texts.restock.pings) : null)],
    footer: TX.films,
    top,
    mentions,
  });
  const msg = await ch.send({ ...p, files: [...p.files, ...(zdjecie ? [zdjecie] : [])] }).catch(async (err) => {
    await Film.deleteOne({ _id: film._id }); // karta nie poszła → film można wrzucić jeszcze raz
    throw err;
  });
  await Film.updateOne({ _id: film._id }, { channelId: ch.id, messageId: msg.id });
  await liczniki.odswiez(i.guild, 'films');
  await log(i.guild, 'team', 'Nowy Film', [ui.row('Twórca', kto(i.user), e('osoba')), ui.row('Tytuł', ui.code(title), e('film')), ui.row('Link', f.url, e('link')), ui.row('Wiadomość', msg.url, e('czat'))], { user: i.user });
  return i.editReply(ui.forReply(ODP(ui.fill(TX.sent, { channel: `<#${ch.id}>` }))));
}
// ktoś usunął kartę → film znika z liczb i można go wrzucić jeszcze raz
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'films')) return;
  const r = await Film.deleteOne({ guildId: msg.guild.id, messageId: msg.id });
  if (r.deletedCount) await liczniki.odswiez(msg.guild, 'films');
}

// ───────────── LICZBY ─────────────
// → [{ _id: userId, n: wszystkie, mies: w tym miesiącu }] od najaktywniejszych w tym miesiącu
const ranking = (guildId) =>
  Film.aggregate([
    { $match: { guildId } },
    { $group: { _id: '$userId', n: { $sum: 1 }, mies: { $sum: { $cond: [{ $gte: ['$createdAt', poczatekMiesiaca()] }, 1, 0] } } } },
    { $sort: { mies: -1, n: -1 } },
  ]);
async function mojeFilmy(i) {
  const moje = { guildId: i.guildId, userId: i.user.id };
  const [n, mies, ost] = await Promise.all([Film.countDocuments(moje), Film.countDocuments({ ...moje, createdAt: { $gte: poczatekMiesiaca() } }), Film.findOne(moje).sort({ createdAt: -1 }).lean()]);
  if (!n) return ODP(TX.empty, 'info');
  return ui.panel({
    title: 'Moje Filmy',
    blocks: [[ui.row('Łącznie', ileFilmow(n), e('film')), ui.row('W Tym Miesiącu', ileFilmow(mies), e('kalendarz')), ui.row('Ostatni', `${ui.gruby(ost.title)} . ${ui.ts(ost.createdAt)}`, e('zegar'))].join('\n')],
    ephemeral: true,
    footer: TX.title,
  });
}
async function topka(i) {
  const lista = (await ranking(i.guildId)).filter((x) => x.mies).slice(0, M.top);
  if (!lista.length) return ODP(TX.empty, 'info');
  return ui.panel({ title: 'Topka Media', blocks: [ui.numery('Ten Miesiąc', lista.map((x) => `<@${x._id}> . ${ileFilmow(x.mies)}`))], ephemeral: true, footer: TX.title });
}

// ───────────── RANGA (rekrutacja i Panel Ownera) ─────────────
const wiersz = () => ui.row('Ranga', ui.code(RANGA), e('medal'));
// → { tekst } albo { blad }; umowa = co ta osoba dostaje za filmy (widzi to tylko ona i administracja)
async function dodaj(guild, member, byId, umowa = '') {
  const rola = ids.roleId(guild.id, 'media');
  if (!rola) return { blad: config.texts.errors.notSetup };
  if (member.user.bot) return { blad: 'To jest **bot**.' };
  if (ids.maRole(member, ['blacklisted', 'scammer'])) return { blad: team.NA_LISCIE };
  if (member.roles.cache.has(rola)) return { blad: `<@${member.id}> **ma już** rangę ${ui.code(RANGA)}.` };
  await member.roles.add(rola, `${config.name} – Media`);
  const pv = [
    ui.quote(`**Witaj** w __naszej ekipie__! Od teraz jesteś u nas jako **${RANGA}**.`, e('konfetti')),
    umowa ? ui.row('Co Dostajesz', ui.code(umowa), e('prezent')) : null,
    '',
    ui.cta(ui.fill(config.texts.recruit.mediaCta, { channel: ids.channelMention(guild.id, 'mediaPanel', '#panel-media') })),
  ];
  await team.sklad(guild, 'promotions', { tytul: 'Nowa Osoba W Ekipie', osoba: member.user, wiersze: [wiersz()], byId, pv });
  return { tekst: `<@${member.id}> ma teraz rangę ${ui.code(RANGA)}.` };
}
async function usun(guild, userId, byId, powod = '') {
  const rola = ids.roleId(guild.id, 'media');
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!rola || !member?.roles.cache.has(rola)) return { blad: `<@${userId}> **nie ma** rangi ${ui.code(RANGA)}.` };
  await member.roles.remove(rola, `${config.name} – koniec współpracy`);
  await team.sklad(guild, 'promotions', { tytul: 'Koniec Współpracy', osoba: member.user, wiersze: [wiersz(), powod ? ui.row('Powód', ui.code(powod), e('info')) : null], byId });
  return { tekst: `<@${userId}> **nie jest** już w __ekipie Media__.` };
}

// Panel Ownera → Ekipa Media: kto ma rangę i ile nagrywa
async function widokOwnera(guild) {
  const rola = ids.roleId(guild.id, 'media');
  const osoby = [...(guild.roles.cache.get(rola)?.members.keys() || [])];
  const liczby = new Map((await ranking(guild.id)).map((x) => [x._id, x]));
  const lista = osoby.map((id) => ({ id, n: 0, mies: 0, ...liczby.get(id) })).sort((a, b) => b.mies - a.mies || b.n - a.n).slice(0, 25);
  return ui.panel({
    title: 'Ekipa Media',
    blocks: [lista.length ? ui.numery('Filmy W Tym Miesiącu', lista.map((x) => `<@${x.id}> . ${ileFilmow(x.mies)} . łącznie ${ui.code(x.n)}`)) : ui.quote(TX.noTeam, e('info'))],
    rows: [ui.buttons(ui.button('md:add', 'Dodaj Osobę', e('plus')), lista.length ? ui.button('md:del', 'Usuń Osobę', e('usun_osobe')) : null)],
    ephemeral: true,
    footer: config.texts.owner.title,
  });
}
const okienkoOsoby = (co) =>
  ui.modal(`md:${co}M`, co === 'add' ? 'Dodaj Do Ekipy Media' : 'Usuń Z Ekipy Media', [
    { id: 'osoba', label: 'Osoba', type: 'user', placeholder: 'Wybierz osobę...' },
    co === 'add'
      ? { id: 'umowa', label: 'Co Ta Osoba Dostaje? (Opcjonalnie)', placeholder: 'np. Nitro za 3 filmy w tygodniu', required: false, max: 150 }
      : { id: 'umowa', label: 'Powód (Opcjonalnie)', placeholder: 'np. brak filmów', required: false, max: 150 },
  ]);
async function zapiszOsobe(i, co) {
  await i.deferUpdate();
  const [id] = ui.osoby(i, 'osoba');
  const dopisek = ui.clean(ui.wartosc(i, 'umowa'));
  const member = id && (await i.guild.members.fetch(id).catch(() => null));
  const w = !member ? { blad: 'Tej osoby **nie ma** na __serwerze__.' } : co === 'addM' ? await dodaj(i.guild, member, i.user.id, dopisek) : await usun(i.guild, id, i.user.id, dopisek);
  return i.editReply(ui.forEdit(ODP(w.blad || w.tekst, w.blad ? 'err' : 'ok')));
}

// ───────────── OBSŁUGA ─────────────
async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (['add', 'del', 'addM', 'delM'].includes(akcja)) {
    if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
    return akcja.endsWith('M') ? zapiszOsobe(i, akcja) : i.showModal(okienkoOsoby(akcja));
  }
  if (!wpuszczony(i.member)) return i.reply(ODP(TX.noMedia, 'err'));
  if (akcja === 'filmM') return dodajFilm(i);
  if (akcja !== 'opt') return null;
  if (i.values[0] === 'dodaj') await i.showModal(okienkoFilmu());
  else {
    await i.deferReply({ flags: ui.EPH });
    await i.editReply(ui.forReply(await (i.values[0] === 'topka' ? topka(i) : mojeFilmy(i))));
  }
  return registry.reset(i, 'media');
}

module.exports = { name: 'media', prefix: 'md', handle, events: { messageDelete }, dodaj, widokOwnera };
