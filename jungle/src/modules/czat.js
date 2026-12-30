// 🐒 JungleExchange︲„CZAT TO NIE RYNEK”: karta z zasadami na #czat. Wisi od razu po starcie, a potem wraca na dół co config.rynek.everyMin min, gdy ktoś w tym czasie pisał.
// Poprzednia znika – na czacie jest najwyżej jedna. Czas siedzi w bazie, więc restart nic nie psuje. Oferty na czacie usuwa modules/automod.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const TX = config.texts.rynek;
const CO_MS = config.rynek.everyMin * 60 * 1000;
const ZAPAS = 30 * 1000; // automat bota leci co minutę

const karta = (guildId) =>
  ui.panel({
    title: TX.title,
    blocks: [`${ui.S(e('nie'))}${TX.body}\n${ui.quote(ui.fill(TX.points.join('\n'), { channel: ids.channelMention(guildId, 'tickets', '#stwórz-ticket') }))}`],
    footer: 'Informacja',
  });

async function tick(guild) {
  const ost = state.get(guild.id).settings.rynek; // { messageId, at }
  if (!CO_MS || !ustawienia.ochrona(guild.id).rynek || (ost && Date.now() - ost.at < CO_MS - ZAPAS)) return;
  const id = ids.channelId(guild.id, 'chat');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const wiadomosci = ch && (await ch.messages.fetch({ limit: 1 }).catch(() => null));
  if (!wiadomosci) return;
  if (ost && wiadomosci.first()?.id === ost.messageId) return; // cisza – karta dalej jest na samym dole
  const msg = await ch.send(karta(guild.id));
  await state.ustaw(guild.id, 'settings', 'rynek', { messageId: msg.id, at: Date.now() });
  const stara = ost && (await ch.messages.fetch(ost.messageId).catch(() => null));
  if (stara) await stara.delete().catch(() => {});
}

module.exports = { name: 'czat', tick };
