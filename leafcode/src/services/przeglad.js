// 🍂 LeafCode︲SPRAWDŹ SERWER: szuka dziur w ustawieniach serwera. Każdy punkt: { nazwa, ok, co: zdanie, co jest nie tak, napraw: funkcja, gdy bot umie to poprawić sam }
const { PermissionFlagsBits: P, WebhookType, AutoModerationRuleTriggerType: T, AutoModerationRuleEventType: Z, AutoModerationActionType: K } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const straz = require('./straz.js');
const kopia = require('./kopia.js');
const { uprawnienia } = require('../setup.js');
const { Backup } = require('../db/models');

const POWOD = `${config.name} – ${config.texts.ochrona.check}`;
const POTRZEBNE = [
  [P.ViewAuditLog, 'Dziennik zdarzeń'], [P.ManageRoles, 'Zarządzanie rolami'], [P.ManageChannels, 'Zarządzanie kanałami'], [P.ManageGuild, 'Zarządzanie serwerem'], [P.ManageWebhooks, 'Webhooki'],
  [P.BanMembers, 'Banowanie'], [P.KickMembers, 'Wyrzucanie'], [P.ModerateMembers, 'Przerwy'], [P.ManageMessages, 'Zarządzanie wiadomościami'], [P.ManageNicknames, 'Zarządzanie nickami'],
];
const KLIENCI = ['legend', 'vip', 'booster', 'regular', 'client', 'member', 'blacklisted', 'scammer'];
const EKIPA = ['seller', 'sellerWrite', 'team', 'teamWrite', 'teamVoice', 'mod', 'admin', 'owner'];
const NAZWA = (co) => `${config.name}︲${co}`;
// reguły Discorda działają nawet wtedy, gdy bot jest wyłączony
const REGULY = [
  { nazwa: NAZWA('Wzmianki'), triggerType: T.MentionSpam, triggerMetadata: { mentionTotalLimit: 6, mentionRaidProtectionEnabled: true } },
  { nazwa: NAZWA('Spam'), triggerType: T.Spam },
];
const lista = (tab, max = 8) => `${tab.slice(0, max).join(' ')}${tab.length > max ? ` + ${tab.length - max}` : ''}`;

async function sprawdz(guild) {
  const me = guild.members.me;
  const admin = me.permissions.has(P.Administrator);
  const wynik = [];
  const dodaj = (nazwa, ok, co, napraw) => wynik.push({ nazwa, ok: Boolean(ok), co, napraw: ok ? null : napraw });

  const wyzej = guild.roles.cache.filter((r) => r.position > me.roles.highest.position && !r.managed);
  dodaj('Rola bota', !wyzej.size, 'Przesuń **rolę bota** na samą górę listy ról.');
  const brak = admin ? [] : POTRZEBNE.filter(([b]) => !me.permissions.has(b)).map(([, n]) => ui.code(n));
  dodaj('Uprawnienia bota', !brak.length, `Nadaj roli bota uprawnienie **Administrator**. Brakuje: ${lista(brak)}`);

  // zwykłe rangi z groźnymi uprawnieniami
  const zwykle = [guild.roles.everyone, ...KLIENCI.map((k) => guild.roles.cache.get(ids.roleId(guild.id, k)))].filter(Boolean);
  const grozne = zwykle.filter((r) => r.permissions.bitfield & straz.GROZNE);
  dodaj('Rangi klientów', !grozne.length, `Role klientów mają **zbyt szerokie uprawnienia**: ${lista(grozne.map((r) => (r.id === guild.id ? '@everyone' : `<@&${r.id}>`)))}`, async () => {
    for (const r of grozne) await r.setPermissions(r.permissions.bitfield & ~straz.GROZNE, POWOD);
  });
  const zKim = (roles) => roles.map((k) => ids.roleId(guild.id, k)).filter(Boolean);
  const obcy = new Set([guild.id, ...zKim(['member', 'client', 'regular', 'vip', 'legend'])]);
  const widac = [];
  for (const def of config.categories.flatMap((k) => k.channels).filter((c) => EKIPA.includes(c.type))) {
    const ch = guild.channels.cache.get(ids.channelId(guild.id, def.key));
    if (!ch) continue;
    const zakryty = ch.permissionOverwrites.cache.get(guild.id)?.deny.has(P.ViewChannel);
    if (!zakryty || ch.permissionOverwrites.cache.some((o) => obcy.has(o.id) && o.allow.has(P.ViewChannel))) widac.push({ ch, def });
  }
  dodaj('Kanały zespołu', !widac.length, `Klienci widzą **kanały zespołu**: ${lista(widac.map(({ ch }) => `<#${ch.id}>`))}`, async () => {
    const role = Object.fromEntries(config.roles.map((r) => [r.key, ids.roleId(guild.id, r.key)]));
    for (const { ch, def } of widac) await ch.permissionOverwrites.set(uprawnienia(guild, def.type, role, guild.client.user.id), POWOD);
  });

  // ustawienia serwera
  dodaj('2FA dla zespołu', guild.mfaLevel > 0, 'Włącz **2FA dla moderacji** w ustawieniach serwera, w sekcji bezpieczeństwa.');
  dodaj('Weryfikacja Discorda', guild.verificationLevel >= 2, 'Poziom **weryfikacji Discorda** jest zbyt niski.', () => guild.setVerificationLevel(2, POWOD));
  dodaj('Filtr zdjęć', guild.explicitContentFilter >= 2, '**Filtr zdjęć** nie obejmuje wszystkich osób.', () => guild.setExplicitContentFilter(2, POWOD));
  const reguly = await guild.autoModerationRules.fetch().catch(() => null);
  const bezReguly = reguly ? REGULY.filter((r) => !reguly.some((x) => x.enabled && x.triggerType === r.triggerType)) : [];
  dodaj('AutoMod Discorda', !bezReguly.length, '**AutoMod Discorda** nie blokuje spamu i masowych wzmianek.', async () => {
    const wolno = zKim(['owner', 'coowner', 'admin', 'mod', 'support', 'helper', 'trial', 'middleman', 'seller']);
    for (const { nazwa, ...r } of bezReguly) {
      const jest = reguly.find((x) => x.triggerType === r.triggerType);
      if (jest) await jest.edit({ enabled: true, reason: POWOD });
      else await guild.autoModerationRules.create({ ...r, name: nazwa, eventType: Z.MessageSend, enabled: true, exemptRoles: wolno, actions: [{ type: K.BlockMessage }], reason: POWOD });
    }
  });

  // kto może najwięcej
  const zAdminem = guild.members.cache.filter((m) => m.permissions.has(P.Administrator) && !straz.pomijany(guild, m.id));
  dodaj('Administratorzy', !zAdminem.size, `Uprawnienie **Administrator** mają osoby spoza listy zaufanych: ${lista(zAdminem.map((m) => `<@${m.id}>`))}`);
  const webhooki = [...((await guild.fetchWebhooks().catch(() => null))?.values() || [])].filter((w) => w.type === WebhookType.Incoming && !w.applicationId && !straz.pomijany(guild, w.owner?.id));
  dodaj('Webhooki', !webhooki.length, `**Obce webhooki** na kanałach: ${lista([...new Set(webhooki.map((w) => `<#${w.channelId}>`))])}`);
  dodaj('Kopia serwera', await Backup.exists({ guildId: guild.id }), '**Brak** kopii serwera.', () => kopia.zrob(guild));
  return wynik;
}
// → ile poprawiło, ile nie wyszło
async function napraw(guild) {
  const w = { ok: 0, zle: 0 };
  for (const p of (await sprawdz(guild)).filter((x) => x.napraw))
    await p.napraw().then(() => (w.ok += 1), (err) => {
      console.error(`⚠️ ${p.nazwa}:`, err.message);
      w.zle += 1;
    });
  return w;
}

module.exports = { sprawdz, napraw };
