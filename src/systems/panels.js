// Rejestr paneli: wysyłanie na kanały (/panel, /setup) i automatyczne odświeżanie po zmianach
const { getConfig, updateConfig } = require('../database/guildConfig');
const { getChannel } = require('../utils/discord');

// systemy ładowane leniwie (unikamy zapętlonych require)
const sys = (name) => require(`./${name}`);

const PANELS = {
  wymiana: { channel: 'exchange', label: '💱 Wymiana', build: (g, c) => sys('exchange').buildPanel(g, c) },
  'lista-prowizji': { channel: 'commissionList', label: '❄️ Lista prowizji', build: (g, c) => sys('commission').buildListPanel(g, c) },
  'oblicz-prowizje': { channel: 'commissionCalc', label: '🏔️ Oblicz prowizję', build: (g, c) => sys('commission').buildCalcPanel(g, c) },
  'panel-klienta': { channel: 'clientPanel', label: '🚠 Panel klienta', build: (g, c) => sys('clientPanel').buildPanel(g, c) },
  'dodaj-dane': { channel: 'addData', label: '☃️ Dodaj dane', build: (g, c) => sys('customerData').buildPanel(g, c) },
  znizki: { channel: 'discounts', label: '🚀 Zniżki', build: (g, c) => sys('discounts').buildPanel(g, c) },
  ticket: { channel: 'ticket', label: '🎄 Stwórz ticket', build: (g, c) => sys('tickets').buildPanel(g, c) },
  middleman: { channel: 'middleman', label: '🎄 Middleman', build: (g, c) => sys('middleman').buildPanel(g, c) },
  rekrutacja: { channel: 'recruitment', label: '🎄 Rekrutacja', build: (g, c) => sys('recruitment').buildPanel(g, c) },
  opinie: { channel: 'reviews', label: '🌟 Opinie', build: (g, c) => sys('reviews').buildPanel(g, c) },
  reakcje: { channel: 'reactions', label: '📌 Zaznacz reakcje', build: (g, c) => sys('reactions').buildPanel(g, c), after: (m, g, c) => sys('reactions').addReactions(m, c) },
  regulamin: { channel: 'rules', label: '📜 Regulamin', build: (g, c) => sys('lobby').buildRulesPanel(g, c) },
  zaproszenia: { channel: 'invites', label: '📩 Zaproszenia', build: (g, c) => sys('invites').buildPanel(g, c) },
  event: { channel: 'eventMain', label: '🚠 Event główny', build: (g, c) => sys('events').buildPanel(g, c) },
  zadania: { channel: 'tasks', label: '🎅 Zadania', build: (g, c) => sys('tasks').buildPanel(g, c) },
  polowanie: { channel: 'hunt', label: '🦌 Polowanie', build: (g, c) => sys('hunt').buildPanel(g, c) },
  kalendarz: { channel: 'calendar', label: '❄️ Kalendarz', build: (g, c) => sys('calendar').buildPanel(g, c) },
  'happy-hour': { channel: 'happyHour', label: '🗓️ Happy Hour', build: (g, c) => sys('happyHour').buildPanel(g, c) },
  wyplaty: { channel: 'payouts', label: '💰 Wypłaty', build: (g, c) => sys('payouts').buildPanel(g, c) },
  blacklista: { channel: 'blacklist', label: '🚨 Blacklista', build: (g, c) => sys('blacklist').buildPanel(g, c) },
  oszusci: { channel: 'scammers', label: '🚫 Oszuści', build: (g, c) => sys('scammers').buildPanel(g, c) },
};

/** Wysyła panel na kanał (domyślnie skonfigurowany) i zapamiętuje go. Stary panel jest usuwany. */
async function postPanel(guild, type, channel = null) {
  const def = PANELS[type];
  if (!def) throw new Error(`Nieznany panel: ${type}`);
  const cfg = await getConfig(guild.id);
  const target = channel || getChannel(guild, cfg, def.channel);
  if (!target) return null;
  const old = cfg.panels?.[type];
  if (old?.messageId) {
    const oldCh = guild.channels.cache.get(old.channelId);
    const oldMsg = await oldCh?.messages.fetch(old.messageId).catch(() => null);
    await oldMsg?.delete().catch(() => {});
  }
  const msg = await target.send({ ...(await def.build(guild, cfg)), allowedMentions: { parse: [] } });
  await updateConfig(guild.id, { $set: { [`panels.${type}`]: { channelId: target.id, messageId: msg.id } } });
  if (def.after) await def.after(msg, guild, cfg);
  return msg;
}

/** Odświeża zapisane panele (np. po zmianie kursu). Błędy są ciche – panel mógł zostać usunięty. */
async function refresh(guild, ...types) {
  if (!guild) return;
  const cfg = await getConfig(guild.id, { fresh: true });
  for (const type of types) {
    const def = PANELS[type];
    const ref = cfg.panels?.[type];
    if (!def || !ref?.messageId) continue;
    const ch = guild.channels.cache.get(ref.channelId);
    const msg = await ch?.messages.fetch(ref.messageId).catch(() => null);
    if (!msg) continue;
    const payload = await Promise.resolve()
      .then(() => def.build(guild, cfg, msg))
      .catch((e) => console.error(`Panel ${type}:`, e.message));
    if (payload) await msg.edit(payload).catch((e) => console.error(`Panel ${type} (edycja):`, e.message));
  }
}

module.exports = { PANELS, postPanel, refresh };
