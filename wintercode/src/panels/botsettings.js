// ❄️ WinterCode︲USTAWIENIA BOTA – panel na kanale „ustawienia bota” (tylko Właściciel i Zarząd): nagrody za boosty,
// nagrody i bonusy za zaproszenia, liczenie zaproszeń, propozycje, zarabianie na statusie. Zmiany zapisują się w data/settings.json
// i działają od razu – bez wchodzenia na hosting i bez restartu.
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder, RoleSelectMenuBuilder, UserSelectMenuBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const settings = require('../settings.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.settings;
const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const szara = (k, tekst) => (ce(k) ? `> -# ${ce(k)}${ui.sep()}${tekst}` : `> -# ${tekst}`);
const wiersz = (etykieta, wartosc, k) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const ph = (tekst) => `»${ui.sep()}${tekst}`;
const nagrodyZaproszen = () => (settings.get('invites').rewards || []).filter((r) => r?.ile && r?.rola);

// „ranga + kod -10%” / „samo podziękowanie” / „wyłączone”
function boostTxt() {
  const s = settings.get('boost');
  if (s.enabled === false) return 'wyłączone';
  return [s.rola && ids.roleId(s.rola) ? 'ranga' : null, s.proc > 0 ? `kod -${s.proc}%` : null].filter(Boolean).join(' + ') || 'samo podziękowanie';
}

// „10 pkt / godz.” / „wyłączone”
function earnTxt() {
  const s = settings.get('earn');
  return s.enabled === false ? 'wyłączone' : `${s.perHour} pkt / godz.`;
}
// „Developer, Pomocnik” / „zamknięta”
function rekrutacjaTxt() {
  const lista = require('./recruitment.js').otwarte();
  return lista.length ? lista.map((p) => p.name).join(', ') : 'zamknięta';
}
const nagrodyTxt = (lista) => (lista || []).map((r) => `${r.pkt}=${r.proc}`).join(', ');

// ───────────── panel ─────────────
function buildPanel() {
  const inv = settings.get('invites');
  const id = settings.get('ideas');
  return ui.panel({
    title: T().title,
    blocks: [
      [
        linia('settings', T().p1),
        '',
        wiersz('Nagrody Za Boosty', ui.code(boostTxt()), 'rocket'),
        wiersz('Nagrody Za Zaproszenia', ui.code(nagrodyZaproszen().length), 'invite'),
        wiersz('Fałszywe Konto', ui.code(`młodsze niż ${inv.fakeDays} dni`), 'warn'),
        wiersz('Propozycje', ui.code(id.onlyClients ? 'tylko klienci' : 'wszyscy'), 'idea'),
        wiersz('Zarabiaj Na Statusie', ui.code(earnTxt()), 'money'),
        wiersz('Rekrutacja', ui.code(rekrutacjaTxt()), 'users'),
        '',
        szara('arrow', T().cta),
      ].join('\n'),
    ],
    rows: [
      ui.select('us:menu', ph(T().placeholder), [
        { label: T().opt.boost, value: 'boost', emoji: ce('rocket') },
        { label: T().opt.invAdd, value: 'invAdd', emoji: ce('plus') },
        { label: T().opt.invDel, value: 'invDel', emoji: ce('minus') },
        { label: T().opt.bonus, value: 'bonus', emoji: ce('gift') },
        { label: T().opt.invites, value: 'invites', emoji: ce('invite') },
        { label: T().opt.ideas, value: 'ideas', emoji: ce('idea') },
        { label: T().opt.earn, value: 'earn', emoji: ce('money') },
        { label: T().opt.recruit, value: 'recruit', emoji: ce('users') },
      ]),
    ],
    footer: T().title,
  });
}
registry.register('botSettings', () => buildPanel());

// ───────────── okienka ─────────────
const tekst = (id, label, { wymagane = true, max = 10, placeholder, wartosc } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(TextInputStyle.Short).setRequired(wymagane).setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc !== undefined && wartosc !== null && wartosc !== '') i.setValue(String(wartosc));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
const opcja = (label, value, emoji, domyslna) => {
  const o = { label: `${ui.sep().trim()}${label}`, value };
  const em = ui.parseEmoji(emoji);
  if (em) o.emoji = em;
  if (domyslna) o.default = true;
  return o;
};
const takNie = (id, label, wartosc) =>
  new LabelBuilder().setLabel(label).setStringSelectMenuComponent(new StringSelectMenuBuilder().setCustomId(id).addOptions(opcja('Tak', 'tak', ce('ok'), wartosc), opcja('Nie', 'nie', ce('no'), !wartosc)));
const rangaPole = (id, label, { wymagana = true, domyslna } = {}) => {
  const r = new RoleSelectMenuBuilder().setCustomId(id).setMinValues(wymagana ? 1 : 0).setMaxValues(1).setRequired(wymagana);
  if (domyslna) r.setDefaultRoles(domyslna);
  return new LabelBuilder().setLabel(label).setRoleSelectMenuComponent(r);
};

function okienko(v) {
  if (v === 'boost') {
    const s = settings.get('boost');
    return new ModalBuilder()
      .setCustomId('us:boostm')
      .setTitle(T().opt.boost)
      .addLabelComponents(
        takNie('wl', 'Dziękować i dawać nagrody?', s.enabled !== false),
        rangaPole('rola', 'Ranga za boosta (opcjonalnie)', { wymagana: false, domyslna: s.rola && ids.roleId(s.rola) }),
        tekst('proc', 'Kod rabatowy na PV w % (0 = bez kodu)', { max: 2, wartosc: s.proc ?? 0 }),
        tekst('dni', 'Kod ważny ile dni?', { max: 3, wartosc: s.dni ?? 30 }),
        takNie('zabierz', 'Zabrać rangę po końcu boosta?', s.zabierz !== false),
      );
  }
  if (v === 'invAdd') {
    return new ModalBuilder()
      .setCustomId('us:invaddm')
      .setTitle(T().opt.invAdd)
      .addLabelComponents(tekst('ile', 'Ile prawdziwych zaproszeń?', { max: 4, placeholder: 'np. 5' }), rangaPole('rola', 'Jaka ranga?'));
  }
  if (v === 'bonus') {
    return new ModalBuilder()
      .setCustomId('us:bonusm')
      .setTitle(T().opt.bonus)
      .addLabelComponents(
        new LabelBuilder().setLabel('Komu?').setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('osoba').setMinValues(1).setMaxValues(1)),
        tekst('ile', 'Ile dodać? (np. 5, -2 albo 0 = wyzeruj)', { max: 5, placeholder: 'np. 5' }),
      );
  }
  if (v === 'invites') {
    const s = settings.get('invites');
    return new ModalBuilder()
      .setCustomId('us:invm')
      .setTitle(T().opt.invites)
      .addLabelComponents(
        tekst('fake', 'Konto młodsze niż ile dni = fałszywe?', { max: 3, wartosc: s.fakeDays }),
        tekst('top', 'Ile osób w topce?', { max: 2, wartosc: s.top }),
        takNie('nieznane', 'Info też, gdy nie wiadomo, kto zaprosił?', Boolean(s.showUnknown)),
      );
  }
  if (v === 'ideas') {
    const s = settings.get('ideas');
    return new ModalBuilder()
      .setCustomId('us:ideasm')
      .setTitle(T().opt.ideas)
      .addLabelComponents(takNie('klienci', 'Propozycje tylko od klientów?', s.onlyClients !== false), tekst('cooldown', 'Co ile minut kolejna propozycja?', { max: 4, wartosc: s.cooldownMin }));
  }
  if (v === 'earn') {
    const s = settings.get('earn');
    return new ModalBuilder()
      .setCustomId('us:earnm')
      .setTitle(T().opt.earn)
      .addLabelComponents(
        takNie('wl', 'Punkty za link w statusie?', s.enabled !== false),
        tekst('tekst', 'Co wpisać w status? (puste = link serwera)', { wymagane: false, max: 60, wartosc: s.tekst, placeholder: 'np. .gg/wintercode' }),
        tekst('pkt', 'Ile punktów za godzinę?', { max: 4, wartosc: s.perHour }),
        tekst('nagrody', 'Nagrody: punkty=rabat % (po przecinku)', { max: 100, wartosc: nagrodyTxt(s.rewards), placeholder: 'np. 100=5, 250=10, 500=15' }),
        rangaPole('rola', 'Ranga za link w statusie (opcjonalnie)', { wymagana: false, domyslna: s.rola && ids.roleId(s.rola) }),
      );
  }
  if (v === 'recruit') {
    const s = settings.get('recruitment');
    const pozycje = config.recruitment?.positions || [];
    return new ModalBuilder()
      .setCustomId('us:recruitm')
      .setTitle(T().opt.recruit)
      .addLabelComponents(
        new LabelBuilder()
          .setLabel('Na jakie stanowiska szukacie?')
          .setStringSelectMenuComponent(
            new StringSelectMenuBuilder()
              .setCustomId('pozycje')
              .setRequired(false)
              .setMinValues(0)
              .setMaxValues(Math.max(1, pozycje.length))
              .addOptions(pozycje.slice(0, 25).map((p) => opcja(p.name, p.id, ce(p.emoji), (s.open || []).includes(p.id)))),
          ),
        tekst('dni', 'Co ile dni można złożyć podanie?', { max: 3, wartosc: s.cooldownDays }),
      );
  }
  return null;
}

// nagrody z tekstu „100=5, 250=10” → [{ pkt: 100, proc: 5 }, …] (zły format → null)
function nagrodyZ(txt) {
  const czesci = String(txt || '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
  const lista = [];
  for (const c of czesci) {
    const m = /^(\d+)\s*(?:pkt)?\s*[=:]\s*(\d+)\s*%?$/i.exec(c);
    if (!m) return null;
    const pkt = Number(m[1]);
    const proc = Number(m[2]);
    if (pkt < 1 || proc < 1 || proc > (config.codes?.maxPercent || 90)) return null;
    lista.push({ pkt, proc });
  }
  return lista.length && lista.length <= 10 ? lista.sort((a, b) => a.pkt - b.pkt) : null;
}

// ───────────── obsługa us:* ─────────────
const mozeUstawiac = (m) => ids.isAdmin(m) || (config.codes?.roles || ['owner', 'admin']).some((k) => ids.roleId(k) && m?.roles?.cache?.has(ids.roleId(k)));
const liczba = (interaction, id) => {
  const t = String(interaction.fields.getTextInputValue(id) || '').replace(/[%+\s]/g, '').trim();
  return /^-?\d+$/.test(t) ? Number(t) : null;
};
const tak = (interaction, id) => (interaction.fields.getStringSelectValues(id)?.[0] || 'tak') === 'tak';
const zla = (interaction, pole) => interaction.reply(ui.notice(ui.fill(T().badNumber, { pole }), 'err'));
async function zapisano(interaction, co, wiersze = []) {
  await interaction.reply(ui.notice(T().saved, 'ok'));
  await registry.refresh(interaction.client, 'botSettings');
  return log(interaction.guild, `Ustawienia: ${co}`, [...wiersze, ui.row(ui.e('support'), 'Kto', `<@${interaction.user.id}>`)]).catch(() => {});
}

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (!mozeUstawiac(interaction.member)) return interaction.reply(ui.notice(T().noPerm, 'err'));

  if (akcja === 'menu') {
    const v = interaction.values[0];
    if (v === 'invDel') {
      const lista = nagrodyZaproszen();
      await interaction.reply(
        lista.length
          ? { ...ui.maly(linia('minus', T().pickReward), { rows: [ui.select('us:invdel', ph(T().pickPlaceholder), lista.map((r, i) => ({ label: `${interaction.guild.roles.cache.get(ids.roleId(r.rola))?.name || r.rola} - ${r.ile} zaproszeń`, value: String(i) })))] }), flags: ui.EPH }
          : ui.notice(T().noRewards, 'info'),
      );
    } else await interaction.showModal(okienko(v));
    return registry.reset(interaction, 'botSettings');
  }

  if (akcja === 'boostm') {
    const proc = liczba(interaction, 'proc');
    const dni = liczba(interaction, 'dni');
    if (proc === null || proc < 0 || proc > (config.codes?.maxPercent || 90)) return zla(interaction, 'Kod rabatowy');
    if (dni === null || dni < 1 || dni > 365) return zla(interaction, 'Ważny ile dni');
    const rola = interaction.fields.getSelectedRoles('rola')?.first()?.id || '';
    const s = settings.set('boost', { enabled: tak(interaction, 'wl'), rola, proc, dni, zabierz: tak(interaction, 'zabierz') });
    return zapisano(interaction, 'Boosty', [ui.row(ui.e('rocket'), 'Nagrody', ui.code(boostTxt())), ui.row(ui.e('gift'), 'Ranga', s.rola ? `<@&${s.rola}>` : ui.code('brak'))]);
  }

  if (akcja === 'invaddm') {
    const ile = liczba(interaction, 'ile');
    const rola = interaction.fields.getSelectedRoles('rola')?.first();
    if (ile === null || ile < 1) return zla(interaction, 'Ile zaproszeń');
    if (!rola) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    const lista = [...nagrodyZaproszen().filter((r) => ids.roleId(r.rola) !== rola.id), { ile, rola: rola.id }].sort((a, b) => a.ile - b.ile);
    settings.set('invites', { rewards: lista });
    await interaction.reply(ui.notice(ui.fill(T().rewardAdded, { rola: `<@&${rola.id}>`, ile }), 'ok'));
    await registry.refresh(interaction.client, 'botSettings');
    // ci, co już mają tyle zaproszeń, dostają rangę od razu
    const invites = require('./invites.js');
    const ch = ids.channelId('invites') && (await interaction.guild.channels.fetch(ids.channelId('invites')).catch(() => null));
    for (const x of invites.ranking().filter((r) => r.n >= ile)) await invites.nagrody(interaction.guild, x.id, ch).catch(() => {});
    return log(interaction.guild, 'Ustawienia: Nagroda Za Zaproszenia', [ui.row(ui.e('gift'), 'Ranga', `<@&${rola.id}>`), ui.row(ui.e('invite'), 'Za', ui.code(`${ile} zaproszeń`)), ui.row(ui.e('support'), 'Kto', `<@${interaction.user.id}>`)]).catch(() => {});
  }

  if (akcja === 'invdel') {
    const lista = nagrodyZaproszen();
    const r = lista[Number(interaction.values[0])];
    if (!r) return interaction.update(ui.forEdit(ui.notice(T().noRewards, 'info')));
    settings.set('invites', { rewards: lista.filter((x) => x !== r) });
    await interaction.update(ui.forEdit(ui.notice(ui.fill(T().rewardDeleted, { rola: `<@&${ids.roleId(r.rola)}>` }), 'ok')));
    await registry.refresh(interaction.client, 'botSettings');
    return log(interaction.guild, 'Ustawienia: Nagroda Usunięta', [ui.row(ui.e('gift'), 'Ranga', `<@&${ids.roleId(r.rola)}>`), ui.row(ui.e('support'), 'Kto', `<@${interaction.user.id}>`)]).catch(() => {});
  }

  if (akcja === 'bonusm') {
    const u = interaction.fields.getSelectedUsers('osoba')?.first();
    const ile = liczba(interaction, 'ile');
    if (!u) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    if (ile === null || Math.abs(ile) > 10000) return zla(interaction, 'Ile dodać');
    const invites = require('./invites.js');
    const d = db.load('invites');
    d.bonus ||= {};
    d.bonus[u.id] = ile === 0 ? 0 : (d.bonus[u.id] || 0) + ile;
    if (!d.bonus[u.id]) delete d.bonus[u.id];
    db.save('invites');
    const st = invites.staty(u.id);
    await interaction.reply(ui.notice(ui.fill(T().bonusOk, { user: `<@${u.id}>`, bonus: ui.code(st.bonus > 0 ? `+${st.bonus}` : st.bonus), razem: ui.code(st.prawdziwe) }), 'ok'));
    const ch = ids.channelId('invites') && (await interaction.guild.channels.fetch(ids.channelId('invites')).catch(() => null));
    await invites.nagrody(interaction.guild, u.id, ch).catch(() => {});
    return log(interaction.guild, 'Ustawienia: Bonus Zaproszeń', [ui.row(ui.e('user'), 'Komu', `<@${u.id}>`), ui.row(ui.e('gift'), 'Bonus', ui.code(st.bonus)), ui.row(ui.e('invite'), 'Razem', ui.code(st.prawdziwe)), ui.row(ui.e('support'), 'Kto', `<@${interaction.user.id}>`)]).catch(() => {});
  }

  if (akcja === 'invm') {
    const fake = liczba(interaction, 'fake');
    const top = liczba(interaction, 'top');
    if (fake === null || fake < 0 || fake > 365) return zla(interaction, 'Fałszywe konto');
    if (top === null || top < 3 || top > 25) return zla(interaction, 'Topka (3-25)');
    settings.set('invites', { fakeDays: fake, top, showUnknown: tak(interaction, 'nieznane') });
    return zapisano(interaction, 'Zaproszenia', [ui.row(ui.e('warn'), 'Fałszywe Konto', ui.code(`< ${fake} dni`)), ui.row(ui.e('medal'), 'Topka', ui.code(top))]);
  }

  if (akcja === 'earnm') {
    const pkt = liczba(interaction, 'pkt');
    if (pkt === null || pkt < 1 || pkt > 1000) return zla(interaction, 'Punkty za godzinę');
    const rewards = nagrodyZ(interaction.fields.getTextInputValue('nagrody'));
    if (!rewards) return interaction.reply(ui.notice(T().badRewards, 'err'));
    const tekstStatusu = String(interaction.fields.getTextInputValue('tekst') || '').trim().slice(0, 60);
    const rola = interaction.fields.getSelectedRoles('rola')?.first()?.id || '';
    const s = settings.set('earn', { enabled: tak(interaction, 'wl'), tekst: tekstStatusu, perHour: pkt, rewards, rola });
    await registry.refresh(interaction.client, 'earn'); // panel „Zarabiaj Na Statusie” pokazuje nowe zasady
    const earn = require('./earn.js');
    return zapisano(interaction, 'Zarabiaj Na Statusie', [
      ui.row(ui.e('money'), 'Punkty', ui.code(earnTxt())),
      ui.row(ui.e('invite'), 'W Statusie', ui.code(earn.frazaTxt(interaction.guild))),
      ui.row(ui.e('gift'), 'Nagrody', ui.code(nagrodyTxt(s.rewards))),
      ui.row(ui.e('crown'), 'Ranga', s.rola ? `<@&${s.rola}>` : ui.code('brak')),
    ]);
  }

  if (akcja === 'recruitm') {
    const dni = liczba(interaction, 'dni');
    if (dni === null || dni < 0 || dni > 365) return zla(interaction, 'Co ile dni');
    const znane = (config.recruitment?.positions || []).map((p) => p.id);
    const open = (interaction.fields.getStringSelectValues('pozycje') || []).filter((id) => znane.includes(id));
    settings.set('recruitment', { open, cooldownDays: dni });
    await registry.refresh(interaction.client, 'recruitment'); // panel rekrutacji pokazuje nowe stanowiska
    return zapisano(interaction, 'Rekrutacja', [ui.row(ui.e('users'), 'Szukamy', ui.code(rekrutacjaTxt())), ui.row(ui.e('time'), 'Co Ile', ui.code(`${dni} dni`))]);
  }

  if (akcja === 'ideasm') {
    const cd = liczba(interaction, 'cooldown');
    if (cd === null || cd < 0 || cd > 10080) return zla(interaction, 'Co ile minut');
    const s = settings.set('ideas', { onlyClients: tak(interaction, 'klienci'), cooldownMin: cd });
    await registry.refresh(interaction.client, 'ideas'); // panel propozycji mówi, kto może dodawać
    return zapisano(interaction, 'Propozycje', [ui.row(ui.e('idea'), 'Kto Dodaje', ui.code(s.onlyClients ? 'tylko klienci' : 'wszyscy')), ui.row(ui.e('time'), 'Co Ile', ui.code(`${cd} min`))]);
  }
  return null;
}

module.exports = { buildPanel, handle };
