// 🍊 OrangeStore︲ZAMKNIJ SERWER (Panel Ownera → Ochrona Serwera): nikt poza zarządem nie pisze na czatach i nie gada na głosowych, a zaproszenia i weryfikacja stoją.
// Tickety działają dalej, żeby klienci nie zostali bez pomocy. Uprawnienia sprzed zamknięcia siedzą w bazie, więc „Otwórz Serwer” oddaje dokładnie takie, jakie były.
const { PermissionFlagsBits: P } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');

const { e } = ui;
const TX = config.texts.ochrona;
const DOBA = 24 * 60 * 60 * 1000;
const STOP = P.SendMessages | P.SendMessagesInThreads | P.CreatePublicThreads | P.CreatePrivateThreads | P.AddReactions | P.Connect;
const CZATY = config.categories.flatMap((k) => k.channels).filter((c) => ['write', 'vipWrite', 'voice', 'vipVoice'].includes(c.type)).map((c) => c.key);
const dane = (guildId) => state.get(guildId).settings.zamek || null; // { since, by, until, przed: { kanał: [{ id, allow, deny }] }, msg }
const trwa = (guildId) => Boolean(dane(guildId));
const naBity = (o) => ({ id: o.id, type: o.type ?? 0, allow: BigInt(o.allow.bitfield ?? o.allow), deny: BigInt(o.deny.bitfield ?? o.deny) });

// zaproszenia i PV wstrzymuje sam Discord, najwyżej na dobę – potem tick to przedłuża
const wstrzymaj = (guild, until) => guild.setIncidentActions({ invitesDisabledUntil: until ? new Date(until) : null, dmsDisabledUntil: until ? new Date(until) : null }).catch((err) => console.error('⚠️ Zamknij Serwer (zaproszenia):', err.message));

// zamyka to, co jest jeszcze otwarte → { przed: to, co było na tych kanałach, zapisz: funkcja zmieniająca uprawnienia }
function plan(guild) {
  const zarzad = new Set(['owner', 'coowner', 'admin'].map((k) => ids.roleId(guild.id, k)).filter(Boolean));
  const kanaly = CZATY.map((k) => guild.channels.cache.get(ids.channelId(guild.id, k))).filter(Boolean);
  // na każdym kanale: rangi, które mogą pisać albo wejść
  const otwarte = (ch) => [...ch.permissionOverwrites.cache.filter((o) => o.type === 0 && !zarzad.has(o.id) && o.allow.bitfield & STOP).values()];
  const przed = Object.fromEntries(kanaly.map((ch) => [ch.id, otwarte(ch).map((o) => ({ id: o.id, allow: String(o.allow.bitfield), deny: String(o.deny.bitfield) }))]).filter(([, l]) => l.length));
  const zapisz = async () => {
    let bledy = 0;
    for (const ch of kanaly.filter((c) => przed[c.id])) {
      const zle = new Set(przed[ch.id].map((o) => o.id));
      const nowe = [...ch.permissionOverwrites.cache.values()].map(naBity).map((o) => (zle.has(o.id) ? { ...o, allow: o.allow & ~STOP, deny: o.deny | STOP } : o));
      await ch.permissionOverwrites.set(nowe, TX.lock).catch(() => (bledy += 1));
    }
    return bledy;
  };
  return { przed, zapisz };
}
async function zamknij(guild, by) {
  if (trwa(guild.id)) return false;
  const { przed, zapisz } = plan(guild);
  const until = Date.now() + DOBA - 60000;
  await state.ustaw(guild.id, 'settings', 'zamek', { since: Date.now(), by: by.id, until, przed }); // najpierw do bazy – po restarcie w połowie „Otwórz Serwer” i tak wszystko odda
  await wstrzymaj(guild, until);
  const bledy = await zapisz();
  const czat = guild.channels.cache.get(ids.channelId(guild.id, 'chat'));
  const msg = await czat?.send(ui.info([ui.quote(TX.lockChat, e('klodka'))], { title: 'Zamknięty Serwer', footer: 'Czat' })).catch(() => null);
  if (msg) await state.ustaw(guild.id, 'settings', 'zamek', { ...dane(guild.id), msg: { channelId: czat.id, messageId: msg.id } });
  return { bledy };
}
// /setup wgrał zwykłe uprawnienia, a serwer dalej ma być zamknięty
async function domknij(guild) {
  const z = dane(guild.id);
  if (!z) return;
  const { przed, zapisz } = plan(guild);
  for (const [id, lista] of Object.entries(przed)) z.przed[id] = [...lista, ...(z.przed[id] || []).filter((o) => !lista.some((n) => n.id === o.id))];
  await state.ustaw(guild.id, 'settings', 'zamek', z);
  await zapisz();
}
async function otworz(guild, raid = false) {
  const z = dane(guild.id);
  if (!z) return false;
  let bledy = 0;
  for (const [id, lista] of Object.entries(z.przed)) {
    const ch = guild.channels.cache.get(id);
    if (!ch) continue;
    const stare = lista.filter((o) => guild.roles.cache.has(o.id)).map(naBity);
    const reszta = [...ch.permissionOverwrites.cache.values()].map(naBity).filter((o) => !stare.some((s) => s.id === o.id));
    await ch.permissionOverwrites.set([...reszta, ...stare], TX.unlock).catch(() => (bledy += 1));
  }
  if (!raid) await wstrzymaj(guild, null); // Tryb RAID trwa → zaproszenia puści on
  const ch = z.msg && guild.channels.cache.get(z.msg.channelId);
  const msg = ch && (await ch.messages.fetch(z.msg.messageId).catch(() => null));
  if (msg) await msg.delete().catch(() => {});
  await state.usun(guild.id, 'settings', 'zamek');
  return { od: z.since, bledy };
}
async function tick(guild) {
  const z = dane(guild.id);
  if (!z || z.until - Date.now() > DOBA / 12) return;
  const until = Date.now() + DOBA - 60000;
  await wstrzymaj(guild, until);
  await state.ustaw(guild.id, 'settings', 'zamek', { ...z, until });
}

module.exports = { trwa, zamknij, domknij, otworz, tick };
