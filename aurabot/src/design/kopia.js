// 🔮 Aurabot︲kopia serwera: role, kategorie, kanały i ustawienia bota. Wiadomości Discord nie pozwala przywrócić, więc ich tu nie ma.
const { ChannelType, OverwriteType, PermissionFlagsBits: P } = require('../lib.js');
const { Kopia } = require('../db/modele.js');
const serwery = require('../serwery.js');
const config = require('../config.js');
const { losowyKod } = require('../style/ui.js');
const { zyje } = require('../kanaly.js');

const TYPY = [ChannelType.GuildText, ChannelType.GuildVoice, ChannelType.GuildAnnouncement, ChannelType.GuildForum, ChannelType.GuildStageVoice, ChannelType.GuildCategory];
async function zrob(guild, nazwa, userId, auto = false) {
  const g = await serwery.daj(guild);
  const role = [...guild.roles.cache.values()].filter((r) => !r.managed && r.id !== guild.id).sort((a, b) => b.position - a.position);
  const idRoli = new Map(role.map((r, n) => [r.id, n]));
  const kanaly = [...guild.channels.cache.values()].filter((c) => TYPY.includes(c.type)).sort((a, b) => (a.type === 4 ? -1 : 0) - (b.type === 4 ? -1 : 0) || a.rawPosition - b.rawPosition);
  const dane = {
    nazwa: guild.name,
    role: role.map((r) => ({ id: r.id, n: r.name, k: r.color, u: String(r.permissions.bitfield), o: r.hoist, w: r.mentionable })),
    kanaly: kanaly.map((c) => ({
      id: c.id, n: c.name, t: c.type, r: c.parentId || null, opis: c.topic || null, wolno: c.rateLimitPerUser || 0, nsfw: Boolean(c.nsfw), max: c.userLimit || 0,
      prawa: [...c.permissionOverwrites.cache.values()].filter((o) => o.id === guild.id || idRoli.has(o.id)).map((o) => [o.id === guild.id ? -1 : idRoli.get(o.id), String(o.allow.bitfield), String(o.deny.bitfield)]),
    })),
    bot: { marka: g.marka, opis: g.opis, typ: g.typ, kanaly: g.kanaly, kategorie: g.kategorie, role: g.role, ekipa: g.ekipa, moduly: g.moduly },
  };
  const k = await Kopia.create({ guildId: guild.id, kod: losowyKod(10), nazwa: nazwa || 'Kopia', userId, auto, dane });
  // najstarsze ponad limit znikają (automatyczne liczą się osobno)
  const limit = auto ? 3 : config.kopie[serwery.premium(g) ? 'premium' : 'zwykly'];
  const stare = await Kopia.find({ guildId: guild.id, auto }).sort({ data: -1 }).skip(limit).select('_id').lean();
  if (stare.length) await Kopia.deleteMany({ _id: { $in: stare.map((x) => x._id) } });
  return k;
}

// dokłada to, czego brakuje (rzeczy, które dalej są, zostają). zapisz(typ, id) = lista do cofnięcia
async function wczytaj(guild, kopia, { zapisz, postep } = {}) {
  const swoja = kopia.guildId === guild.id;
  const { dane } = kopia;
  const me = guild.members.me;
  const maska = me.permissions.bitfield & ~P.Administrator; // cudza kopia nigdy nie rozda administratora
  const mapaRol = new Map([[-1, guild.id]]);
  const noweId = new Map(); // stare ID → nowe
  let [role, kanaly] = [0, 0];
  for (const [n, r] of dane.role.entries()) {
    let jest = (swoja && guild.roles.cache.get(r.id)) || guild.roles.cache.find((x) => x.name === r.n && !x.managed && x.id !== guild.id);
    if (!jest) {
      jest = await guild.roles.create({ name: r.n, colors: { primaryColor: r.k }, permissions: BigInt(r.u) & maska, hoist: r.o, mentionable: r.w, reason: 'Aurabot – kopia serwera' });
      await zapisz?.('rola', jest.id);
      role += 1;
    }
    mapaRol.set(n, jest.id);
    noweId.set(r.id, jest.id);
  }
  const kat = dane.kanaly.filter((c) => c.t === ChannelType.GuildCategory);
  const reszta = dane.kanaly.filter((c) => c.t !== ChannelType.GuildCategory);
  for (const [i, c] of [...kat, ...reszta].entries()) {
    const parent = c.r ? noweId.get(c.r) || null : null;
    let jest = (swoja && zyje(guild, c.id)) || guild.channels.cache.find((x) => x.name === c.n && x.type === c.t && (x.parentId || null) === parent);
    if (!jest) {
      const prawa = c.prawa.map(([n, a, d]) => ({ id: mapaRol.get(n), type: OverwriteType.Role, allow: BigInt(a) & maska, deny: BigInt(d) & maska })).filter((o) => o.id);
      prawa.push({ id: me.id, type: OverwriteType.Member, allow: maska & (P.ViewChannel | P.SendMessages | P.ManageChannels | P.EmbedLinks | P.AttachFiles | P.ReadMessageHistory | P.Connect), deny: 0n });
      const typ = [ChannelType.GuildAnnouncement, ChannelType.GuildForum, ChannelType.GuildStageVoice].includes(c.t) && !guild.features.includes('COMMUNITY') ? (c.t === ChannelType.GuildStageVoice ? ChannelType.GuildVoice : ChannelType.GuildText) : c.t;
      jest = await guild.channels.create({ name: c.n, type: typ, parent, topic: c.opis || undefined, nsfw: c.nsfw, rateLimitPerUser: c.wolno || undefined, userLimit: c.max || undefined, permissionOverwrites: prawa, reason: 'Aurabot – kopia serwera' });
      await zapisz?.('kanal', jest.id);
      kanaly += 1;
    }
    noweId.set(c.id, jest.id);
    await postep?.(i + 1, dane.kanaly.length);
  }
  // ustawienia bota wracają razem z serwerem, tylko z nowymi ID
  if (swoja && dane.bot) {
    const zamien = (o = {}) => Object.fromEntries(Object.entries(o).map(([k, id]) => [k, noweId.get(id) || id]));
    await serwery.ustaw(guild, { ...dane.bot, kanaly: zamien(dane.bot.kanaly), kategorie: zamien(dane.bot.kategorie), role: zamien(dane.bot.role), ekipa: Object.fromEntries(Object.entries(dane.bot.ekipa || {}).map(([id, p]) => [noweId.get(id) || id, p])) });
  }
  return { role, kanaly };
}
module.exports = { zrob, wczytaj };
