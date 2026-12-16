// Powiadomienia: przycisk w tickecie („Zawołaj tych jebańców”).
// Klient klika → ping + PV do obsługi. Obsługa klika → ping + PV do klienta. Z cooldownem w bazie.
const config = require('../config');
const ui = require('../style/ui');
const ids = require('../ids');
const { log } = require('../logs');
const { odp, nazwa } = require('../util');
const { Ticket } = require('../db/models');

const C = config.powiadomienia;
const T = config.teksty;
const nr = (n) => `#${String(n).padStart(4, '0')}`;

function pv(guild, t, tresc, ikona) {
  return ui.panel({
    title: 'Powiadomienie',
    small: true,
    emoji: '🔔',
    blocks: [ui.quote(tresc, ikona), ui.row('Ticket', `<#${t.channelId}> ${ui.code(nr(t.num))}`, 'ticket')],
    rows: [ui.button(null, 'Przejdź Do Ticketa', 'link', 'Secondary', { url: `https://discord.com/channels/${guild.id}/${t.channelId}` })],
    footer: guild.name.slice(0, 40),
  });
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja !== 'zawolaj') return null;
  const guild = i.guild;
  const t = await Ticket.findOne({ channelId: i.channelId, status: 'otwarty' });
  if (!t) return odp(i, ui.notice('Ten ticket jest **już zamknięty**.', 'err'));

  const staff = ids.czyObsluga(i.member);
  const pole = staff ? 'zawolanoKlienta' : 'zawolanoObsluge';
  const kiedy = (t[pole]?.getTime() || 0) + C.cooldownMin * 60e3;
  if (kiedy > Date.now()) return odp(i, ui.notice(T.odp.wolniej(ui.ts(kiedy)), 'err'));

  // atomowo – dwa szybkie kliknięcia nie zawołają dwa razy
  const ok = await Ticket.updateOne(
    { _id: t._id, $or: [{ [pole]: null }, { [pole]: { $lte: new Date(Date.now() - C.cooldownMin * 60e3) } }] },
    { $set: { [pole]: new Date() } },
  );
  if (!ok.modifiedCount) return odp(i, ui.notice(T.odp.wolniej(ui.ts(kiedy)), 'err'));

  const kanal = guild.channels.cache.get(t.channelId);
  let kogo;
  if (staff) {
    kogo = `<@${t.ownerId}>`;
    await kanal?.send(
      ui.info([ui.quote(`**Halo!** ${i.user} czeka na __Twoją odpowiedź__!`, 'dzwonek')], { top: kogo, mentions: { users: [t.ownerId] } }),
    );
    const user = await guild.client.users.fetch(t.ownerId).catch(() => null);
    await user?.send(pv(guild, t, '**Obsługa** czeka na __Twoją odpowiedź__!', 'dzwonek')).catch(() => {});
  } else {
    const S = ids.rolaId(guild, 'obsluga');
    kogo = t.przejal ? `<@${t.przejal}>` : S ? `<@&${S}>` : '@obsługa';
    await kanal?.send(
      ui.info([ui.quote(`**Pobudka!** ${i.user} woła __obsługę__!`, 'dzwonek')], {
        top: kogo,
        mentions: t.przejal ? { users: [t.przejal] } : { roles: S ? [S] : [] },
      }),
    );
    if (C.pvDoObslugi) {
      let odbiorcy = [];
      if (t.przejal) odbiorcy = [t.przejal];
      else if (S) {
        await guild.members.fetch().catch(() => {});
        odbiorcy = [...(guild.roles.cache.get(S)?.members.keys() || [])].slice(0, 10);
      }
      for (const id of odbiorcy) {
        const u = await guild.client.users.fetch(id).catch(() => null);
        await u?.send(pv(guild, t, `**Klient** ${ui.code(t.ownerTag || t.ownerId)} czeka na __odpowiedź__!`, 'dzwonek')).catch(() => {});
      }
    }
  }

  await odp(i, ui.notice('**Zawołane!** Czekaj na __odpowiedź__.', 'ok'));
  return log(guild, 'powiadomienia', 'Zawołanie', [
    ['Kto', `${i.user} ${ui.code(nazwa(i.member))}`],
    ['Kogo', kogo],
    ['Ticket', `<#${t.channelId}> ${ui.code(nr(t.num))}`],
  ]);
}

module.exports = { name: 'powiadomienia', prefix: 'pw', handle };
