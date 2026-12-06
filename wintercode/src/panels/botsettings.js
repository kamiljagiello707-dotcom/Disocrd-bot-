// ❄️ WinterCode︲USTAWIENIA BOTA – panel na kanale „ustawienia bota” (tylko Właściciel i Zarząd): nagrody za boosty,
// nagrody i bonusy za zaproszenia, liczenie zaproszeń, propozycje, aktualizacje. Zmiany zapisują się w data/settings.json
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
const akt = () => require('../aktualizacje.js'); // późny require – aktualizacje same pytają o ustawienia
const nagrodyZaproszen = () => (settings.get('invites').rewards || []).filter((r) => r?.ile && r?.rola);

// „ranga + kod -10%” / „samo podziękowanie” / „wyłączone”
function boostTxt() {
  const s = settings.get('boost');
  if (s.enabled === false) return 'wyłączone';
  return [s.rola && ids.roleId(s.rola) ? 'ranga' : null, s.proc > 0 ? `kod -${s.proc}%` : null].filter(Boolean).join(' + ') || 'samo podziękowanie';
}

// „auto · d27ff03” / „auto · jest nowa!” / „ręcznie · d27ff03”
function aktTxt() {
  const i = akt().info();
  if (!i.wlaczone) return 'wyłączone';
  return [i.auto ? 'auto' : 'ręcznie', i.nowa ? 'jest nowa!' : akt().krotki(i.installed)].filter(Boolean).join(' · ');
}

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
        wiersz('Aktualizacje', ui.code(aktTxt()), 'refresh'),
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
        { label: T().opt.update, value: 'update', emoji: ce('refresh') },
      ]),
    ],
    footer: T().title,
  });
}
registry.register('botSettings', () => buildPanel());

// ───────────── aktualizacje (prywatny widok) ─────────────
function buildAktualizacje(i = akt().info()) {
  const wersja = (v) => (v?.sha ? `${ui.code(akt().krotki(v))} ${ui.ts(v.date, 'R')}` : ui.code('nieznana'));
  const auto = !i.wlaczone ? 'wyłączone w pliku' : i.auto ? `co ${i.checkMin} min` : 'wyłączone';
  return ui.panel({
    title: T().updTitle,
    blocks: [
      [
        linia('refresh', T().updP1),
        '',
        wiersz('Twoja Wersja', wersja(i.installed), 'bot'),
        wiersz('Najnowsza', i.nowa ? wersja(i.latest) : ui.code(i.latest ? 'masz najnowszą' : 'jeszcze nie sprawdzone'), 'rocket'),
        wiersz('Auto Aktualizacje', ui.code(auto), 'time'),
        wiersz('Sprawdzone', i.lastCheck ? ui.ts(i.lastCheck, 'R') : ui.code('jeszcze nie'), 'search'),
        i.blad ? wiersz('Błąd', ui.code(ui.tnij(i.blad, 80)), 'warn') : null,
        '',
        szara('arrow', i.nowa ? T().updCtaNew : T().updCta),
      ]
        .filter((x) => x !== null)
        .join('\n'),
    ],
    rows: [
      ui.buttons(
        ui.button('us:updgo', T().updGo, ce('rocket'), 'gray', !i.nowa || i.pending || !i.wlaczone),
        ui.button('us:updcheck', T().updCheck, ce('refresh'), 'gray', !i.wlaczone),
        ui.button('us:updauto', i.auto ? T().updAutoOff : T().updAutoOn, ce(i.auto ? 'lock' : 'unlock'), 'gray', !i.wlaczone),
      ),
    ],
    footer: T().updTitle,
    ephemeral: true,
  });
}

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
  return null;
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
    } else if (v === 'update') await interaction.reply(buildAktualizacje());
    else await interaction.showModal(okienko(v));
    return registry.reset(interaction, 'botSettings');
  }

  if (akcja === 'updcheck') {
    await interaction.deferUpdate();
    await akt().sprawdz();
    await interaction.editReply(ui.forEdit(buildAktualizacje()));
    return registry.refresh(interaction.client, 'botSettings');
  }

  if (akcja === 'updauto') {
    const wl = !akt().info().auto;
    settings.set('update', { auto: wl });
    await interaction.update(ui.forEdit(buildAktualizacje()));
    await registry.refresh(interaction.client, 'botSettings');
    return log(interaction.guild, 'Ustawienia: Aktualizacje', [ui.row(ui.e('refresh'), 'Auto', ui.code(wl ? 'włączone' : 'wyłączone')), ui.row(ui.e('support'), 'Kto', `<@${interaction.user.id}>`)]).catch(() => {});
  }

  if (akcja === 'updgo') {
    if (akt().info().pending) return interaction.reply(ui.notice(T().updBusy, 'info'));
    await interaction.update(ui.forEdit(ui.notice(T().updWorking, 'info')));
    const i = await akt().sprawdz();
    if (!i.nowa) return interaction.editReply(ui.forEdit(i.blad ? ui.notice(ui.fill(T().updFail, { powod: ui.code(ui.tnij(i.blad, 80)) }), 'err') : ui.notice(T().updLatest, 'ok')));
    const w = await akt().wykonaj(interaction.client, { przez: interaction.user.id });
    const tekst =
      w.status === 'gotowe' ? (w.restart ? T().updDone : T().updManual) : w.status === 'aktualna' ? T().updLatest : w.status === 'trwa' ? T().updBusy : ui.fill(T().updFail, { powod: ui.code(ui.tnij(w.powod || 'nieznany błąd', 80)) });
    await interaction.editReply(ui.forEdit(ui.notice(tekst, w.status === 'blad' ? 'err' : 'ok'))).catch(() => {});
    return w.status === 'aktualna' ? registry.refresh(interaction.client, 'botSettings') : null;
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

  if (akcja === 'ideasm') {
    const cd = liczba(interaction, 'cooldown');
    if (cd === null || cd < 0 || cd > 10080) return zla(interaction, 'Co ile minut');
    const s = settings.set('ideas', { onlyClients: tak(interaction, 'klienci'), cooldownMin: cd });
    await registry.refresh(interaction.client, 'ideas'); // panel propozycji mówi, kto może dodawać
    return zapisano(interaction, 'Propozycje', [ui.row(ui.e('idea'), 'Kto Dodaje', ui.code(s.onlyClients ? 'tylko klienci' : 'wszyscy')), ui.row(ui.e('time'), 'Co Ile', ui.code(`${cd} min`))]);
  }
  return null;
}

module.exports = { buildPanel, buildAktualizacje, handle };
