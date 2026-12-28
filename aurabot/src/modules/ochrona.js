// 🔮 Aurabot︲🛡️ ochrona (AutoMod Discorda + Anty RAID) i logi serwera
const { AutoModerationRuleTriggerType: T, AutoModerationRuleEventType: E, AutoModerationActionType: A, AutoModerationRuleKeywordPresetType: K, PermissionFlagsBits: P, AuditLogEvent } = require('../lib.js');
const kanaly = require('../kanaly.js');
const serwery = require('../serwery.js');
const { log, zKomendy } = require('../log.js');

// ───────────── 🛡️ OCHRONA ─────────────
const kom = (t) => ({ type: A.BlockMessage, metadata: { customMessage: t } });
const REGULY = {
  zaproszenia: ['Reklama Serwerów', 'Linki do innych serwerów znikają', () => ({ triggerType: T.Keyword, triggerMetadata: { regexPatterns: ['(?i)(discord\\.gg|discord(app)?\\.com/invite|dsc\\.gg)/[\\w-]+'] }, actions: [kom('Reklamy innych serwerów tu nie wpadają.'), { type: A.Timeout, metadata: { durationSeconds: 300 } }] })],
  linki: ['Wszystkie Linki', 'Linki wkleja tylko ekipa', () => ({ triggerType: T.Keyword, triggerMetadata: { keywordFilter: ['*http://*', '*https://*'] }, actions: [kom('Linki wkleja tylko ekipa.')] })],
  scam: ['Oszustwa', 'Fałszywe nitro i prezenty', () => ({ triggerType: T.Keyword, triggerMetadata: { regexPatterns: ['(?i)(free|darmow\\w*)\\s+(nitro|robux|v-?bucks)\\s*(http|www|\\.)', '(?i)steamcommun\\w*\\.(ru|com\\.ru|link|gift)', '(?i)(dlscord|discorcl|disc0rd|discord-?(gift|nitro))\\.\\w+'] }, actions: [kom('To wygląda na oszustwo.'), { type: A.Timeout, metadata: { durationSeconds: 3600 } }] })],
  spam: ['Spam', 'Treści, które Discord zna jako spam', () => ({ triggerType: T.Spam, actions: [kom('Wolniej, to wygląda na spam.')] })],
  pingi: ['Masowe Pingi', 'Więcej niż 5 osób w wiadomości', () => ({ triggerType: T.MentionSpam, triggerMetadata: { mentionTotalLimit: 5, mentionRaidProtectionEnabled: true }, actions: [kom('Za dużo pingów naraz.'), { type: A.Timeout, metadata: { durationSeconds: 600 } }] })],
  slowa: ['Obraźliwe Słowa', 'Obelgi i treści 18+', () => ({ triggerType: T.KeywordPreset, triggerMetadata: { presets: [K.SexualContent, K.Slurs] }, actions: [kom('Trochę milej poproszę.')] })],
  raid: ['Anty RAID', 'Fala wejść = przerwa w zaproszeniach', null],
};
const NAZWA = 'Aurabot';
const wejscia = new Map();
const alarm = new Map(); // serwer → do kiedy zaproszenia stoją (kolejne wejścia z tej samej fali nie robią drugiego alarmu)
const ochrona = {
  key: 'ochrona', nazwa: 'Ochrona', ikona: 'tarcza', opis: 'Anty reklama, spam, scam i RAID', dzial: 'serwer', tytul: 'Ochrona', kanal: null, bezAI: true,
  wzor: () => ({ co: ['zaproszenia', 'scam', 'spam', 'pingi', 'raid'] }), oczysc: (r) => ({ co: [...new Set([].concat(r.co || []).filter((x) => REGULY[x]))] }),
  pola: (d) => [{ id: 'co', label: 'Co Blokujemy?', ile: 7, required: false, opcje: Object.entries(REGULY).map(([value, [label, description]]) => ({ value, label, description, default: d.co.includes(value) })) }], zPol: (get) => ({ co: get('co') }),
  panel: (c, d) => c.ui.info(Object.entries(REGULY).filter(([k]) => d.co.includes(k)).map(([, [n, o]]) => c.ui.row(n, o)), { title: 'Ochrona' }),
  async wlacz(c) {
    const { guild, g } = c;
    if (!guild.members.me.permissions.has(P.ManageGuild)) throw Object.assign(new Error('Ochrona wymaga uprawnienia'), { dlaOsoby: '**Daj** mi uprawnienie __Zarządzanie serwerem__, bez niego **ochrona** nie ruszy.' });
    const chce = g.moduly.ochrona.dane.co;
    const jest = await guild.autoModerationRules.fetch();
    const zwolnione = kanaly.roleEkipy(guild, g).slice(0, 20);
    for (const [k, [n, , rob]] of Object.entries(REGULY)) {
      if (!rob) continue;
      const nazwa = `${NAZWA}︲${n}`;
      const stara = jest.find((r) => r.name === nazwa);
      if (!chce.includes(k)) { await stara?.delete().catch(() => {}); continue; }
      const dane = { name: nazwa, eventType: E.MessageSend, enabled: true, exemptRoles: zwolnione, ...rob() };
      // Discord pozwala na jedną regułę „spam”, „pingi” i „słowa” na serwer – gdy ktoś już taką ma, zostawiamy jego
      await (stara ? stara.edit({ enabled: true, exemptRoles: zwolnione, actions: dane.actions, triggerMetadata: dane.triggerMetadata }) : guild.autoModerationRules.create(dane)).catch((err) => console.error(`⚠️ AutoMod (${n}):`, err.message));
    }
  },
  async wylacz(c) { for (const r of (await c.guild.autoModerationRules.fetch().catch(() => new Map())).values()) if (r.name.startsWith(`${NAZWA}︲`)) await r.delete().catch(() => {}); },
  events: {
    // 8 wejść w 10 sekund → zaproszenia stoją na godzinę
    async guildMemberAdd(c, m) {
      const { guild, g, ui } = c;
      if (!g.moduly.ochrona.dane.co.includes('raid')) return;
      const l = [...(wejscia.get(guild.id) || []), Date.now()].filter((t) => t > Date.now() - 10e3);
      wejscia.set(guild.id, l);
      if (l.length < 8 || Math.max(alarm.get(guild.id) || 0, g.moduly.ochrona.raid || 0) > Date.now()) return;
      alarm.set(guild.id, Date.now() + 3600e3);
      await serwery.ustaw(guild, { 'moduly.ochrona.raid': Date.now() + 3600e3 });
      const ok = await guild.setIncidentActions({ invitesDisabledUntil: new Date(Date.now() + 3600e3) }).then(() => true, () => false);
      await log(guild, 'Fala Wejść', [ui.row('Ile Osób', ui.code(`${l.length} w 10 s`)), ui.row('Co Robię', ok ? `zaproszenia wracają ${ui.ts(Date.now() + 3600e3)}` : 'brakuje mi uprawnień do wstrzymania zaproszeń'), ui.row('Ostatnia Osoba', `<@${m.id}>`)], { ikona: 'uwaga', color: ui.KOLORY.err });
    },
  },
};

// ───────────── 🗂️ LOGI ─────────────
const zAudytu = async (guild, type, id) => { const l = await guild.fetchAuditLogs({ type, limit: 3 }).catch(() => null); return l?.entries.find((x) => x.targetId === id && Date.now() - x.createdTimestamp < 8000)?.executor || null; };
const logi = {
  key: 'logi', nazwa: 'Logi', ikona: 'folder', opis: 'Kto co zrobił na serwerze', dzial: 'serwer', tytul: 'Logi', bezPanelu: true, bezAI: true,
  wzor: () => ({}), oczysc: () => ({}), panel: (c) => c.ui.info([c.ui.quote('**Wiadomości**, wejścia, kary, role i **kanały** - wszystko na __jednym kanale__!', c.ui.e('folder'))], { title: 'Logi' }),
  events: {
    async messageDelete(c, m) {
      if (m.partial || m.author?.bot || !m.content) return;
      const { ui } = c;
      await log(c.guild, 'Usunięta Wiadomość', [ui.row('Autor', `<@${m.author.id}>`), ui.row('Kanał', `<#${m.channelId}>`), ui.row('Treść', ui.code(ui.tnij(m.content, 1000)))], { ikona: 'kosz', user: m.author });
    },
    async messageUpdate(c, a, b) {
      if (a.partial || b.author?.bot || !b.content || a.content === b.content) return;
      const { ui } = c;
      await log(c.guild, 'Zmieniona Wiadomość', [ui.row('Autor', `<@${b.author.id}>`), ui.row('Kanał', b.url), ui.row('Przed', ui.code(ui.tnij(a.content || '—', 700))), ui.row('Po', ui.code(ui.tnij(b.content, 700)))], { ikona: 'olowek', user: b.author });
    },
    async guildMemberAdd(c, m) { const { ui } = c; await log(c.guild, 'Nowa Osoba', [ui.row('Osoba', `<@${m.id}> ${ui.code(m.user.username)}`), ui.row('Konto Z', ui.ts(m.user.createdAt))], { ikona: 'plus', user: m.user }); },
    async guildMemberRemove(c, m) { const { ui } = c; await log(c.guild, 'Wyjście', [ui.row('Osoba', `<@${m.id}> ${ui.code(m.user.username)}`), m.joinedAt ? ui.row('Z Nami Od', ui.ts(m.joinedAt)) : null], { ikona: 'wyjscie', user: m.user }); },
    async guildBanAdd(c, b) { if (zKomendy.delete(b.user.id)) return; const { ui } = c; const kto = await zAudytu(c.guild, AuditLogEvent.MemberBanAdd, b.user.id); await log(c.guild, 'Ban', [ui.row('Osoba', `<@${b.user.id}> ${ui.code(b.user.username)}`), kto ? ui.row('Banuje', `<@${kto.id}>`) : null, b.reason ? ui.row('Powód', ui.code(b.reason)) : null], { ikona: 'mlotek', user: b.user }); },
    async guildBanRemove(c, b) { const { ui } = c; await log(c.guild, 'Zdjęty Ban', [ui.row('Osoba', `<@${b.user.id}> ${ui.code(b.user.username)}`)], { ikona: 'tak', user: b.user }); },
    async guildMemberUpdate(c, a, b) {
      if (a.partial) return;
      const { ui } = c;
      const [dod, zdj] = [b.roles.cache.filter((r) => !a.roles.cache.has(r.id)), a.roles.cache.filter((r) => !b.roles.cache.has(r.id))];
      if (!dod.size && !zdj.size) return;
      const kto = await zAudytu(c.guild, AuditLogEvent.MemberRoleUpdate, b.id);
      if (kto?.id === c.guild.client.user.id) return; // to, co robi sam bot, ma już swoje logi
      await log(c.guild, 'Zmiana Ról', [ui.row('Osoba', `<@${b.id}>`), dod.size ? ui.row('Dodane', dod.map((r) => `<@&${r.id}>`).join(' ')) : null, zdj.size ? ui.row('Zdjęte', zdj.map((r) => `<@&${r.id}>`).join(' ')) : null, kto ? ui.row('Zmienia', `<@${kto.id}>`) : null], { ikona: 'osoby', user: b.user });
    },
    async channelDelete(c, k) { const { ui } = c; const kto = await zAudytu(c.guild, AuditLogEvent.ChannelDelete, k.id); if (kto && kto.id !== c.guild.client.user.id) await log(c.guild, 'Usunięty Kanał', [ui.row('Kanał', ui.code(k.name)), ui.row('Usuwa', `<@${kto.id}>`)], { ikona: 'kosz' }); },
    async roleDelete(c, r) { const { ui } = c; const kto = await zAudytu(c.guild, AuditLogEvent.RoleDelete, r.id); if (kto && kto.id !== c.guild.client.user.id) await log(c.guild, 'Usunięta Rola', [ui.row('Rola', ui.code(r.name)), ui.row('Usuwa', `<@${kto.id}>`)], { ikona: 'kosz' }); },
  },
};
module.exports = [ochrona, logi];
