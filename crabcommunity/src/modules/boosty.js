// 🦀 CrabCommunity︲NAGRODY ZA BOOST (#nagrody·za·boost): panel z nagrodami, a po boostowaniu karta z podziękowaniem i muszelki od razu na konto.
// Mnożnik XP działa sam, dopóki ktoś boostuje (services/xp.js), a strefę VIP otwiera rola boosterów.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const muszelki = require('../services/muszelki.js');
const liczniki = require('../services/liczniki.js');
const { Profile } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const B = config.boosts;
const TX = config.texts.boosts;
const DZIEN = 24 * 60 * 60 * 1000;

registry.register('boosts', async (guild) =>
  ui.panel({
    title: TX.title,
    blocks: [
      ui.zaczepka(
        TX,
        'rakieta',
        [
          ui.row('Od Razu', muszelki.txt(B.shells), e('muszelka')),
          ui.row('Więcej XP', ui.code(`x${String(B.xp).replace('.', ',')}`), e('poziom')),
          ui.row('Strefa VIP', ids.channelMention(guild.id, 'vipChat', '#czat·vip'), e('gwiazda')),
          ui.row('Ranga', ids.roleMention(guild.id, 'booster') || (guild.roles.premiumSubscriberRole ? `<@&${guild.roles.premiumSubscriberRole.id}>` : ui.code('Booster')), e('medal')),
        ].join('\n'),
      ),
    ],
    banner: 'boosts',
  }),
);

async function guildMemberUpdate(stary, nowy) {
  if (!nowy.premiumSince || (stary.premiumSince && !stary.partial) || Date.now() - nowy.premiumSince.getTime() > 60 * 60 * 1000) return;
  const { guild } = nowy;
  const kiedys = { guildId: guild.id, userId: nowy.id };
  await Profile.updateOne(kiedys, { $setOnInsert: { shells: 0 } }, { upsert: true }).catch(() => {});
  // zdjęcie i wrzucenie tego samego boosta nie daje nagrody drugi raz
  const nowyBoost = await Profile.updateOne({ ...kiedys, $or: [{ boostAt: null }, { boostAt: { $lte: new Date(Date.now() - B.everyDays * DZIEN) } }] }, { boostAt: new Date() });
  if (!nowyBoost.modifiedCount) return;
  await muszelki.dodaj(guild.id, nowy.id, B.shells);
  const id = ids.channelId(guild.id, 'boosts');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) {
    await ch.send(
      ui.panel({
        title: TX.thanksTitle,
        blocks: [{ text: [ui.quote(ui.fill(TX.thanks, { user: `<@${nowy.id}>` }), e('serce')), '', ui.row('Prezent', muszelki.txt(B.shells), e('prezent')), ui.row('Boosty Serwera', ui.code(guild.premiumSubscriptionCount || 1), e('rakieta'))].join('\n'), thumbnail: nowy.user.displayAvatarURL({ size: 256 }) }],
        top: `<@${nowy.id}>`,
        mentions: { users: [nowy.id] },
      }),
    ).catch((err) => console.error('⚠️ Karta boosta:', err.message));
    sticky.poWiadomosci(ch, 'boosts', 1500);
  }
  await liczniki.odswiez(guild, 'boosts').catch(() => {});
  await log(guild, 'serwer', TX.thanksTitle, [ui.row('Osoba', kto(nowy.user), e('osoba')), ui.row('Prezent', muszelki.txt(B.shells), e('prezent'))], { user: nowy.user });
}

module.exports = { name: 'boosty', events: { guildMemberUpdate } };
