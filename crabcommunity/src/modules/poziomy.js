// 🦀 CrabCommunity︲POZIOMY (#poziomy) i TOPKA AKTYWNOŚCI: XP za wiadomości (raz na minutę) i za rozmowy na głosowych,
// role za poziomy, karta „Nowy Poziom”, a co poniedziałek ranga Krab Tygodnia. Wszystko siedzi w MongoDB, więc restart nic nie psuje.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const xp = require('../services/xp.js');
const muszelki = require('../services/muszelki.js');
const { Profile } = require('../db/models');
const { ChannelType } = require('../lib.js');

const { e } = ui;
const X = config.xp;
const TX = config.texts.levels;
const TOP = config.texts.topActivity;
const MIEJSCA = ['nr1', 'nr2', 'nr3'];
const LISTA = ['blacklisted', 'scammer'];
const liczba = (n) => Math.round(n).toLocaleString('pl-PL').replace(/\u00a0/g, ' ');
const xpTxt = (n) => ui.code(`${liczba(n)} XP`);
const ranga = (poziom) => [...X.ranks].reverse().find((r) => poziom >= r.level) || null;
const nazwaRangi = (klucz) => config.roles.find((r) => r.key === klucz)?.name || klucz;
const kanal = (guild, klucz) => {
  const id = ids.channelId(guild.id, klucz);
  return id ? guild.channels.fetch(id).catch(() => null) : null;
};
// lista miejsc: pierwsza trójka ma swoje medale
const miejsca = (lista, opis) => lista.map((p, n) => ui.li(`${n < 3 ? '' : `**${n + 1}.** `}<@${p.userId}> - ${opis(p)}`, e(MIEJSCA[n] || 'strzalki'))).join('\n');

// ───────────── ROLE ZA POZIOMY ─────────────
// jedna ranga naraz: ta za najwyższy wbity poziom
async function nadajRangi(guild, userId, poziom) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member || ids.maRole(member, LISTA)) return null;
  const lvl = poziom ?? (await Profile.findOne({ guildId: guild.id, userId }, { level: 1 }).lean())?.level ?? 0;
  const ma = ranga(lvl)?.role;
  for (const r of X.ranks) {
    const rola = ids.roleId(guild.id, r.role);
    if (!rola || !guild.roles.cache.has(rola)) continue;
    if (r.role === ma && !member.roles.cache.has(rola)) await member.roles.add(rola, 'Poziom').catch((err) => console.error('⚠️ Rola za poziom:', err.message));
    if (r.role !== ma && member.roles.cache.has(rola)) await member.roles.remove(rola, 'Poziom').catch(() => {});
  }
  return ma || null;
}

// ───────────── NOWY POZIOM ─────────────
async function sprawdzPoziom(guild, p) {
  const poziom = xp.poziomZ(p.xp);
  if (poziom <= (p.level || 0)) return null;
  const przed = await Profile.findOneAndUpdate({ _id: p._id, level: p.level || 0 }, { level: poziom }).lean(); // karta leci tylko raz
  if (!przed) return null;
  const nagroda = (poziom - (p.level || 0)) * X.shellsPerLevel;
  await muszelki.dodaj(guild.id, p.userId, nagroda);
  const nowa = ranga(poziom);
  const awans = nowa && nowa.level > (p.level || 0) ? nowa : null;
  if (awans) await nadajRangi(guild, p.userId, poziom);
  const ch = await kanal(guild, 'levels');
  if (!ch) return null;
  const user = await guild.client.users.fetch(p.userId).catch(() => null);
  await ch.send(
    ui.panel({
      title: 'Nowy Poziom',
      blocks: [
        {
          text: [
            ui.quote(ui.fill(TX.up, { user: `<@${p.userId}>`, level: poziom }), e('rakieta')),
            '',
            awans ? ui.row('Nowa Ranga', ui.code(nazwaRangi(awans.role)), e('medal')) : null,
            nagroda ? ui.row('Nagroda', muszelki.txt(nagroda), e('muszelka')) : null,
          ].filter((x) => x !== null).join('\n').trim(),
          thumbnail: (user || guild.client.user).displayAvatarURL({ size: 256 }),
        },
      ],
      top: `<@${p.userId}>`,
      mentions: { users: [p.userId] },
    }),
  );
  sticky.poWiadomosci(ch, 'levels', 1500);
  return poziom;
}

// ───────────── XP ZA WIADOMOŚCI I ROZMOWY ─────────────
const ostatnio = new Map(); // „serwer:osoba” → kiedy ostatnio wpadł XP (przerwa między wiadomościami)
const losuj = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));
const wTickecie = (ch) => config.ticketCategories.some((k) => ids.categoryId(ch.guild.id, k.key) === ch.parentId);
async function messageCreate(msg) {
  if (!msg.guild || msg.author?.bot || msg.system || msg.webhookId || !msg.member) return;
  if (wTickecie(msg.channel) || ids.maRole(msg.member, LISTA)) return;
  const klucz = `${msg.guild.id}:${msg.author.id}`;
  const bezXp = X.skip.some((k) => ids.channelId(msg.guild.id, k) === msg.channelId) || Date.now() - (ostatnio.get(klucz) || 0) < X.cooldownSec * 1000;
  if (!bezXp) ostatnio.set(klucz, Date.now());
  let ile = 0;
  if (!bezXp) {
    const p = await Profile.findOne({ guildId: msg.guild.id, userId: msg.author.id }, { boostUntil: 1 }).lean();
    ile = Math.round(losuj(X.message) * xp.mnoznik(msg.guild.id, p, msg.member));
  }
  const po = await xp.dopisz(msg.guild.id, msg.author.id, { xp: ile, messages: 1 });
  if (ile) await sprawdzPoziom(msg.guild, po);
}
// kto teraz naprawdę rozmawia: co najmniej dwie osoby na kanale, bez wyciszonych słuchawek i bez AFK
function rozmowy(guild) {
  const out = [];
  for (const ch of guild.channels.cache.filter((c) => c.type === ChannelType.GuildVoice).values()) {
    if (ch.id === guild.afkChannelId || ['afk', 'createRoom'].some((k) => ids.channelId(guild.id, k) === ch.id)) continue;
    const slucha = [...ch.members.values()].filter((m) => !m.user.bot && !m.voice?.deaf && !ids.maRole(m, LISTA));
    if (slucha.length > 1) out.push(...slucha);
  }
  return out;
}
async function xpZaRozmowy(guild) {
  const osoby = rozmowy(guild);
  if (!osoby.length) return;
  const profile = new Map((await Profile.find({ guildId: guild.id, userId: { $in: osoby.map((m) => m.id) } }, { userId: 1, boostUntil: 1 }).lean()).map((p) => [p.userId, p]));
  for (const m of osoby) await sprawdzPoziom(guild, await xp.dopisz(guild.id, m.id, { xp: Math.round(X.voicePerMin * xp.mnoznik(guild.id, profile.get(m.id), m)), voiceMin: 1 }));
}

// ───────────── KRAB TYGODNIA ─────────────
const wTygodniu = (guildId, week, ile) => Profile.find({ guildId, week, weekXp: { $gt: 0 } }).sort({ weekXp: -1, _id: 1 }).limit(ile).lean();
// poprzedni tydzień: jedni już coś napisali w nowym (prevWeek), a inni jeszcze nie (week)
async function zeszlyTydzien(guildId, week) {
  const [jeszcze, juz] = await Promise.all([wTygodniu(guildId, week, 5), Profile.find({ guildId, prevWeek: week, prevWeekXp: { $gt: 0 } }).sort({ prevWeekXp: -1, _id: 1 }).limit(5).lean()]);
  return [...jeszcze.map((p) => ({ userId: p.userId, xp: p.weekXp })), ...juz.map((p) => ({ userId: p.userId, xp: p.prevWeekXp }))].sort((a, b) => b.xp - a.xp);
}
async function krabTygodnia(guild) {
  const week = xp.tydzien();
  const ost = state.get(guild.id).settings.weekly; // ostatni policzony tydzień
  if (ost === week) return;
  await state.ustaw(guild.id, 'settings', 'weekly', week); // najpierw zapis: przerwane ogłoszenie nie rozda nagrody drugi raz
  if (!ost) return;
  let member = null;
  for (const p of await zeszlyTydzien(guild.id, ui.plusDni(week, -7))) {
    member = await guild.members.fetch(p.userId).catch(() => null);
    if (member && !ids.maRole(member, LISTA)) break;
    member = null;
  }
  const rola = ids.roleId(guild.id, X.weekly.role);
  if (rola && guild.roles.cache.has(rola)) {
    for (const m of guild.roles.cache.get(rola).members.values()) if (m.id !== member?.id) await m.roles.remove(rola, 'Krab Tygodnia').catch(() => {});
    if (member && !member.roles.cache.has(rola)) await member.roles.add(rola, 'Krab Tygodnia').catch((err) => console.error('⚠️ Krab Tygodnia:', err.message));
  }
  const ch = await kanal(guild, 'topActivity');
  if (member) {
    await muszelki.dodaj(guild.id, member.id, X.weekly.shells);
    await ch?.send(
      ui.panel({
        title: 'Krab Tygodnia',
        blocks: [{ text: ui.quote(ui.fill(TOP.winner, { user: `<@${member.id}>`, shells: muszelki.tekst(X.weekly.shells) }), e('topka')), thumbnail: member.user.displayAvatarURL({ size: 256 }) }],
        top: `<@${member.id}>`,
        mentions: { users: [member.id] },
      }),
    ).catch((err) => console.error('⚠️ Krab Tygodnia:', err.message));
  }
  if (ch) sticky.poWiadomosci(ch, 'topActivity', 1500);
}

// ───────────── PANELE ─────────────
registry.register('levels', async (guild) => {
  const a = xp.akcja(guild.id);
  return ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'poziom', a ? ui.row(`XP x${String(a.x).replace('.', ',')}`, `do ${ui.ts(a.until / 1000, 'f')}`, e('rakieta')) : null)],
    rows: [
      ui.select('lv:opt', TX.placeholder, [
        { label: 'Mój Poziom', description: 'Poziom, ranga i ile brakuje', value: 'moj', emoji: e('poziom') },
        { label: 'Topka Poziomów', description: 'Kto wypłynął najwyżej', value: 'topka', emoji: e('topka') },
        { label: 'Rangi Za Poziomy', description: 'Co i kiedy wpada', value: 'rangi', emoji: e('medal') },
      ]),
    ],
    banner: 'levels',
  });
});
registry.register('topActivity', async (guild) => {
  const lista = await wTygodniu(guild.id, xp.tydzien(), X.top);
  return ui.panel({
    title: TOP.title,
    blocks: [ui.zaczepka({ ...TOP, body: ui.fill(TOP.body, { shells: muszelki.tekst(X.weekly.shells) }) }, 'topka', lista.length ? miejsca(lista, (p) => xpTxt(p.weekXp)) : null)],
    rows: [ui.buttons(ui.button('lv:tydzien', TOP.button, e('statystyki')))],
    banner: 'topActivity',
  });
});

// ───────────── WIDOKI ─────────────
async function widokPoziom(guild, user, swoje = true) {
  const p = await Profile.findOne({ guildId: guild.id, userId: user.id }).lean();
  if (!p?.xp) return ui.notice(swoje ? ui.fill(TX.none, { channel: ids.channelMention(guild.id, 'chat', '#czat') }) : TX.noneOther, 'info');
  const poziom = xp.poziomZ(p.xp);
  const nast = X.ranks.find((r) => r.level > poziom);
  return ui.panel({
    title: swoje ? 'Twój Poziom' : 'Poziom',
    blocks: [
      {
        text: [
          swoje ? null : `> <@${user.id}>`,
          ui.row('Poziom', `${ui.code(poziom)} ${xpTxt(p.xp)}`, e('poziom')),
          ui.row('Ranga', ui.code(ranga(poziom) ? nazwaRangi(ranga(poziom).role) : 'Jeszcze Przed Tobą'), e('medal')),
          ui.row('Do Następnego', `${xpTxt(xp.brakuje(p.xp))}${nast ? ` (**${nazwaRangi(nast.role)}** od ${ui.code(nast.level)})` : ''}`, e('rakieta')),
        ].filter(Boolean).join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
    ],
    ephemeral: true,
  });
}
async function widokTopka(guild) {
  const lista = await Profile.find({ guildId: guild.id, xp: { $gt: 0 } }).sort({ xp: -1, _id: 1 }).limit(X.top).lean();
  if (!lista.length) return ui.notice(TX.empty, 'info');
  return ui.panel({ title: 'Topka Poziomów', blocks: [miejsca(lista, (p) => `poziom ${ui.code(xp.poziomZ(p.xp))} ${xpTxt(p.xp)}`)], ephemeral: true });
}
const widokRang = (guild) =>
  ui.panel({
    title: 'Rangi Za Poziomy',
    blocks: [X.ranks.map((r) => ui.li(`${ids.roleMention(guild.id, r.role) || `**${nazwaRangi(r.role)}**`} - od poziomu ${ui.code(r.level)}`, e('medal'))).join('\n')],
    ephemeral: true,
  });
async function widokTygodnia(guild, user) {
  const week = xp.tydzien();
  const p = await Profile.findOne({ guildId: guild.id, userId: user.id, week, weekXp: { $gt: 0 } }).lean();
  if (!p) return ui.notice(ui.fill(TX.none, { channel: ids.channelMention(guild.id, 'chat', '#czat') }), 'info');
  const [wyzej, pierwszy] = await Promise.all([Profile.countDocuments({ guildId: guild.id, week, weekXp: { $gt: p.weekXp } }), wTygodniu(guild.id, week, 1)]);
  const brak = pierwszy[0].weekXp - p.weekXp;
  return ui.panel({
    title: 'Twoja Aktywność',
    blocks: [
      {
        text: [ui.row('Miejsce', ui.code(`#${wyzej + 1}`), e(MIEJSCA[wyzej] || 'topka')), ui.row('W Tym Tygodniu', xpTxt(p.weekXp), e('poziom')), brak > 0 ? ui.row('Do Pierwszego', xpTxt(brak), e('rakieta')) : null].filter(Boolean).join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
    ],
    ephemeral: true,
  });
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  const co = akcja === 'opt' ? i.values[0] : akcja;
  await i.deferReply({ flags: ui.EPH });
  const widok = { moj: () => widokPoziom(i.guild, i.user), topka: () => widokTopka(i.guild), rangi: () => widokRang(i.guild), tydzien: () => widokTygodnia(i.guild, i.user) }[co];
  await i.editReply(ui.forReply(widok ? await widok() : ui.notice(config.texts.errors.old, 'info')));
  return akcja === 'opt' ? registry.reset(i, 'levels') : null;
}

// powrót na serwer → ranga za poziom wraca
const guildMemberAdd = async (member) => (member.user.bot ? null : nadajRangi(member.guild, member.id));

let nr = 0;
async function tick(guild) {
  await xpZaRozmowy(guild);
  await krabTygodnia(guild);
  const a = state.get(guild.id).settings.xp;
  if (a && a.until <= Date.now()) {
    await state.usun(guild.id, 'settings', 'xp'); // koniec akcji „więcej XP”
    registry.refreshSoon(guild, 'levels', 1000);
  }
  nr += 1;
  if (nr % X.refreshMin === 0) await registry.refresh(guild, 'topActivity');
}

module.exports = { name: 'poziomy', prefix: 'lv', handle, tick, events: { messageCreate, guildMemberAdd }, nadajRangi, sprawdzPoziom, widokPoziom, widokTopka, rozmowy };
