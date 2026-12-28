// 🦀 CrabCommunity︲ZDJĘCIA I MEMY: na #zdjęcia i #memy są same obrazki i filmy, bot sam daje pod nimi reakcję, a co poniedziałek wybiera Mem Tygodnia.
// Głosy liczą się z reakcji 🔥 (bez bota i bez autora mema), nagroda leci raz – także wtedy, gdy bot akurat się restartował.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const data = require('../services/data.js');
const xp = require('../services/xp.js');
const muszelki = require('../services/muszelki.js');
const { oznacz } = require('../services/moderacja.js');
const { Meme } = require('../db/models');

const { e } = ui;
const M = config.memes;
const TX = config.texts.memes;
const OBRAZ = /\.(png|jpe?g|gif|webp|mp4|mov|webm)$/i;
const GIFY = /https?:\/\/(?:\w+\.)?(?:tenor|giphy|imgur)\.com\/\S+/i;
const nasza = () => ui.reakcja('ogien', M.reaction);
const pasuje = (emoji) => emoji.name === M.reaction || `<:${emoji.name}:${emoji.id}>` === config.emojis.ogien;
const maObraz = (msg) => [...(msg.attachments?.values() || [])].some((a) => /^(image|video)\//.test(a.contentType || '') || OBRAZ.test(a.name || '')) || GIFY.test(msg.content || '');

async function messageCreate(msg) {
  if (!msg.guild || msg.author?.bot || msg.system) return;
  const memy = msg.channelId === ids.channelId(msg.guild.id, 'memes');
  if (!memy && msg.channelId !== ids.channelId(msg.guild.id, 'photos')) return;
  if (!maObraz(msg)) {
    if (ids.isTeam(msg.member)) return;
    oznacz(msg.id);
    if (!(await msg.delete().then(() => true, () => false))) return; // ochrona czatu była szybsza
    const m = await msg.channel.send(ui.info(ui.quote(ui.fill(TX.onlyImages, { user: `<@${msg.author.id}>`, chat: ids.channelMention(msg.guild.id, 'chat', '#czat') }), e('obraz')), { title: 'Uwaga', mentions: { users: [msg.author.id] } })).catch(() => null);
    if (m) setTimeout(() => m.delete().catch(() => {}), 7000).unref?.();
    return;
  }
  if (memy) await Meme.create({ guildId: msg.guild.id, channelId: msg.channelId, messageId: msg.id, userId: msg.author.id }).catch((err) => (err.code === 11000 ? null : Promise.reject(err)));
  await msg.react(memy ? nasza() : ui.reakcja('serce', '❤️')).catch(() => {});
}
async function reakcja(r, user) {
  if (user.bot || !r.message.guildId || r.message.channelId !== ids.channelId(r.message.guildId, 'memes') || !pasuje(r.emoji)) return;
  const pelna = r.partial ? await r.fetch().catch(() => null) : r;
  await Meme.updateOne({ guildId: r.message.guildId, messageId: r.message.id, done: false }, { votes: Math.max(0, (pelna?.count || 0) - (pelna?.me ? 1 : 0)) });
}
const messageDelete = (msg) => (msg.guild && msg.channelId === ids.channelId(msg.guild.id, 'memes') ? Meme.deleteOne({ guildId: msg.guild.id, messageId: msg.id, done: false }) : null);

// ───────────── MEM TYGODNIA ─────────────
// prawdziwa liczba głosów: osoby spod reakcji bez bota i bez autora
async function policz(ch, m) {
  const msg = await ch.messages.fetch(m.messageId).catch(() => null);
  const r = msg?.reactions.cache.find((x) => pasuje(x.emoji));
  if (!r) return { msg, glosy: 0 };
  const osoby = await r.users.fetch({ limit: 100 }).catch(() => null);
  return { msg, glosy: osoby ? [...osoby.values()].filter((u) => !u.bot && u.id !== m.userId).length : 0 };
}
async function memTygodnia(guild) {
  const week = xp.tydzien();
  const dzis = ui.dzien();
  if (dzis === week && data.godzina() < M.hour) return; // poniedziałek przed 18:00
  const ost = state.get(guild.id).settings.memeWeek;
  if (ost === week) return;
  await state.ustaw(guild.id, 'settings', 'memeWeek', week);
  if (!ost) return;
  const id = ids.channelId(guild.id, 'memes');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const teraz = new Date();
  const lista = ch ? await Meme.find({ guildId: guild.id, done: false, createdAt: { $gte: new Date(teraz - 8 * 24 * 60 * 60 * 1000) } }).sort({ votes: -1, createdAt: 1 }).limit(6).lean() : [];
  let naj = null;
  for (const m of lista) {
    const w = await policz(ch, m);
    if (w.msg && w.glosy > (naj?.glosy || 0) && (await guild.members.fetch(m.userId).catch(() => null))) naj = { ...w, m };
  }
  await Meme.updateMany({ guildId: guild.id, done: false, createdAt: { $lte: teraz } }, { done: true });
  if (!naj) return;
  await muszelki.dodaj(guild.id, naj.m.userId, M.shells);
  await naj.msg.reply(
    ui.panel({
      title: TX.title,
      blocks: [{ text: [ui.quote(ui.fill(TX.body, { user: `<@${naj.m.userId}>`, shells: muszelki.tekst(M.shells) }), e('smiech')), ui.row('Głosy', ui.code(naj.glosy), e('ogien'))].join('\n'), thumbnail: naj.msg.author.displayAvatarURL({ size: 256 }) }],
      banner: 'memes',
      mentions: { users: [naj.m.userId] },
    }),
  ).catch((err) => console.error('⚠️ Mem Tygodnia:', err.message));
}

module.exports = { name: 'zdjęcia i memy', tick: memTygodnia, events: { messageCreate, messageReactionAdd: reakcja, messageReactionRemove: reakcja, messageDelete } };
