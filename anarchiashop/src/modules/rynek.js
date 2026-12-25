// ⚔️ AnarchiaShop︲CZAT TO NIE RYNEK: co config.rynek.everyMin min bot sam wysyła przypomnienie na #czat – zawsze, nawet gdy nikt nie pisze.
// Poprzednie przypomnienie znika, więc na czacie wisi najwyżej jedno. Czas ostatniego siedzi w bazie, więc restart niczego nie przyspiesza ani nie gubi.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');

const TX = config.texts.rynek;
const CO_MS = config.rynek.everyMin * 60 * 1000;
const ZAPAS = 30 * 1000; // automat bota leci co minutę – bez zapasu z 10 minut robiłoby się 11

async function tick(guild) {
  const ost = state.get(guild.id).settings.rynek; // { messageId, at }
  if (!CO_MS || (ost && Date.now() - ost.at < CO_MS - ZAPAS)) return;
  const id = ids.channelId(guild.id, 'chat');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return;
  const tresc = [ui.sekcja(ui.e('nie'), TX.head), ui.quote(ui.fill(TX.lines.join('\n'), { channel: ids.channelMention(guild.id, 'tickets', '#stwórz-ticketa') }))].join('\n');
  const msg = await ch.send(ui.panel({ title: TX.title, blocks: [tresc], footer: TX.footer, strip: false }));
  await state.ustaw(guild.id, 'settings', 'rynek', { messageId: msg.id, at: Date.now() });
  const stara = ost && (await ch.messages.fetch(ost.messageId).catch(() => null));
  if (stara) await stara.delete().catch(() => {});
}

module.exports = { name: 'czat to nie rynek', tick };
