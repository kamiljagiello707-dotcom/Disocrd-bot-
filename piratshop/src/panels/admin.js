// 🏴‍☠️ PiratShop︲PANEL ZARZĄDZANIA (kanał obsługi) – zakupy klientów bez komend:
//  • Dodaj Zakup      – okienko: klient, kwota, serwer, produkt, nick MC → profil, ranga, topka i PV liczą się same
//  • Anuluj Zakup     – po kodzie (PS-0001) – klient przeliczony od nowa, ranga może spaść
//  • Sprawdź Klienta  – karta klienta z ostatnimi zamówieniami
//  • Statystyki       – dziś / 7 dni / 30 dni / łącznie, top serwery, top obsługa
//  • Odśwież Panele   – przemaluj panele na serwerze
// Dostęp: Administracja albo Sprzedawca. Każda akcja ląduje w logach.
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, UserSelectMenuBuilder, StringSelectMenuBuilder, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const klienci = require('../services/klienci.js');
const rangi = require('../services/rangi.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.admin;
const E = () => config.texts.errors;
const unix = (d) => Math.floor(new Date(d).getTime() / 1000);
const zamowien = (n) => ui.odm(n, 'zamówienie', 'zamówienia', 'zamówień');
const sumaTxt = (s) => `${zamowien(s.n)} . ${ui.zl(s.kwota)}`;
const INNY = '__inny';

// ───────────── panel na kanale obsługi ─────────────
const OPCJE = () => [
  { value: 'add', label: T().add, emoji: ui.e('plus') },
  { value: 'cancel', label: T().cancel, emoji: ui.e('no') },
  { value: 'check', label: T().check, emoji: ui.e('search') },
  { value: 'stats', label: T().stats, emoji: ui.e('chart') },
  { value: 'refresh', label: T().refresh, emoji: ui.e('refresh') },
];

async function buildAdmin(guild) {
  const s = await klienci.statystyki(guild.id);
  return ui.panel({
    title: T().title,
    blocks: [
      `${ui.quote(ui.e('settings'), T().p1)}\n\n${[
        ui.row(ui.e('users'), 'Klienci', ui.code(s.klienci)),
        ui.row(ui.e('money'), 'Obrót Łącznie', ui.code(sumaTxt(s.lacznie))),
        ui.row(ui.e('calendar'), 'Dzisiaj', ui.code(sumaTxt(s.dzis))),
        ui.row(ui.e('chart'), '7 Dni', ui.code(sumaTxt(s.tydzien))),
      ].join('\n')}\n${ui.cta(ui.fill(T().cta, { czas: ui.ts(ui.now(), 'R') }))}`,
    ],
    rows: [ui.select('ad:menu', T().placeholder, OPCJE())],
    banner: 'admin',
  });
}
registry.register('admin', (guild) => buildAdmin(guild));

const prywatny = (title, blocks, rows = []) => ui.panel({ title, blocks, rows, footer: T().title, ephemeral: true });

// ───────────── okienka ─────────────
const tekst = (id, label, { opis, placeholder, max = 100, min, wymagane = true, styl = TextInputStyle.Short } = {}) => {
  const pole = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
  if (min) pole.setMinLength(min);
  if (placeholder) pole.setPlaceholder(placeholder);
  const l = new LabelBuilder().setLabel(ui.tnij(label, 45)).setTextInputComponent(pole);
  if (opis) l.setDescription(ui.tnij(opis, 100));
  return l;
};
const klientPole = (label = 'Klient') => new LabelBuilder().setLabel(label).setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('klient').setMinValues(1).setMaxValues(1).setPlaceholder('Wybierz klienta...'));

function addModal() {
  const serwery = [...new Set(config.serwery || [])].slice(0, 24).map((s) => ({ label: ui.tnij(s, 100), value: ui.tnij(s, 100) }));
  const menu = new StringSelectMenuBuilder()
    .setCustomId('serwer')
    .setPlaceholder('Wybierz serwer / tryb...')
    .addOptions(...serwery, { label: 'Inny serwer', value: INNY });
  return new ModalBuilder()
    .setCustomId('ad:addm')
    .setTitle(T().add)
    .addLabelComponents(
      klientPole(),
      tekst('kwota', `Kwota (${config.currency})`, { placeholder: 'np. 25 albo 19,99', max: 12 }),
      new LabelBuilder().setLabel('Serwer').setStringSelectMenuComponent(menu),
      tekst('produkt', 'Produkt', { placeholder: 'np. 1M $ / Elytra / Ranga VIP', max: 80 }),
      tekst('nick', 'Nick MC (opcjonalnie)', { opis: 'Pusty = nick z profilu klienta', placeholder: 'np. Steve_123', max: 16, wymagane: false }),
    );
}
const cancelModal = () => new ModalBuilder().setCustomId('ad:cancelm').setTitle(T().cancel).addLabelComponents(tekst('kod', 'Kod zamówienia', { opis: 'Znajdziesz go w historii klienta i w logach', placeholder: 'np. PS-0001', max: 15 }));
const checkModal = () => new ModalBuilder().setCustomId('ad:checkm').setTitle(T().check).addLabelComponents(klientPole('Kogo sprawdzić?'));

// ───────────── Dodaj Zakup ─────────────
async function dodaj(interaction) {
  const { guild } = interaction;
  const user = interaction.fields.getSelectedUsers('klient')?.first();
  if (!user || user.bot) return interaction.reply(ui.notice(T().badUser, 'err'));
  const amount = klienci.grosze(interaction.fields.getTextInputValue('kwota'));
  if (!amount) return interaction.reply(ui.notice(ui.fill(T().badAmount, { max: ui.code(ui.kwota(config.klienci.maxKwota || 100000)) }), 'err'));
  const wybor = interaction.fields.getStringSelectValues('serwer')?.[0];
  const server = !wybor || wybor === INNY ? 'Inny' : wybor;
  const product = interaction.fields.getTextInputValue('produkt').trim();
  const nickWpisany = (interaction.fields.getTextInputValue('nick') || '').trim();
  if (!product) return interaction.reply(ui.notice('Ups - **wpisz** __produkt__.', 'err'));
  if (nickWpisany && !klienci.poprawnyNick(nickWpisany)) return interaction.reply(ui.notice(config.texts.client.nickBad, 'err'));

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const { order, klient } = await klienci.dodajZakup({ guildId: guild.id, userId: user.id, amount, server, product, nickMc: nickWpisany || null, createdBy: interaction.user.id });
  const awans = await rangi.sync(guild, user.id);
  const nick = order.nickMc || klient?.nickMc;
  const wiersze = [
    ui.row(ui.e('number'), 'Kod', ui.code(order.code)),
    ui.row(ui.e('serwer'), 'Serwer', ui.code(order.server)),
    ui.row(ui.e('package'), 'Produkt', ui.code(order.product)),
    ui.row(ui.e('money'), 'Kwota', ui.code(ui.zl(order.amount))),
    nick ? ui.row(ui.e('kilof'), 'Nick MC', ui.code(nick)) : null,
  ].filter(Boolean);
  if (config.klienci.powiadomKlienta !== false)
    await user
      .send(
        ui.panel({
          title: 'Nowy Zakup',
          blocks: [`${ui.quote(ui.e('cart'), ui.fill(T().newOrderDm, { kod: ui.code(order.code), panel: ids.channelMention(guild.id, 'client', '**Panelu Klienta**') }))}\n\n${wiersze.join('\n')}`],
          footer: 'Nowy Zakup',
        }),
      )
      .catch(() => {}); // zamknięte PV – zakup i tak zapisany
  await log(guild, 'Nowy Zakup', [
    ui.row(ui.e('user'), 'Klient', `<@${user.id}> ${ui.code(user.id)}`),
    ...wiersze,
    ui.row(ui.e('settings'), 'Dodał', `<@${interaction.user.id}>`),
    ui.row(ui.e('chart'), 'Klient Wydał Łącznie', ui.code(`${ui.zl(klient?.spent)} . ${zamowien(klient?.orders || 0)}`)),
    awans ? ui.row(ui.e('rocket'), 'Nowa Ranga', ui.code(awans.name)) : null,
  ]);
  registry.refreshSoon(guild, 'admin');
  return interaction.editReply(
    ui.forEdit(ui.notice(`${ui.fill(T().added, { kod: ui.code(order.code), user: `<@${user.id}>`, kwota: ui.code(ui.zl(order.amount)) })}${awans ? ` Nowa ranga: ${ui.code(awans.name)}!` : ''}`, 'ok')),
  );
}

// ───────────── Anuluj Zakup ─────────────
async function anuluj(interaction) {
  const { guild } = interaction;
  const kod = interaction.fields.getTextInputValue('kod');
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const w = await klienci.anulujZakup({ guildId: guild.id, code: kod, cancelledBy: interaction.user.id });
  if (!w) return interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().notFound, { kod: ui.code(klienci.normalizujKod(kod) || kod) }), 'err')));
  await rangi.sync(guild, w.order.userId, { powiadom: false });
  await log(guild, 'Zakup Anulowany', [
    ui.row(ui.e('number'), 'Kod', ui.code(w.order.code)),
    ui.row(ui.e('user'), 'Klient', `<@${w.order.userId}>`),
    ui.row(ui.e('package'), 'Produkt', ui.code(`${w.order.server} . ${w.order.product}`)),
    ui.row(ui.e('money'), 'Kwota', ui.code(ui.zl(w.order.amount))),
    ui.row(ui.e('settings'), 'Anulował', `<@${interaction.user.id}>`),
  ]);
  registry.refreshSoon(guild, 'admin');
  return interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().cancelled, { kod: ui.code(w.order.code), kwota: ui.code(ui.zl(w.order.amount)), user: `<@${w.order.userId}>` }), 'ok')));
}

// ───────────── Sprawdź Klienta ─────────────
async function buildKarta(guildId, user) {
  const p = await klienci.profil(guildId, user.id);
  const r = rangi.postep(p.spent);
  const ostatnie = await klienci.ostatnieZamowienia(guildId, user.id, 5);
  const dane = [
    ui.row(ui.e('user'), 'Klient', `<@${user.id}> ${ui.code(user.id)}`),
    ui.row(ui.e('money'), 'Wydał Łącznie', ui.code(`${ui.zl(p.spent)} . ${zamowien(p.orders || 0)}`)),
    ui.row(ui.e('medal'), 'Ranga', ui.code(`${r.ranga ? r.ranga.name : 'brak'}${p.miejsce ? ` . #${p.miejsce} w topce` : ''}`)),
    ui.row(ui.e('kilof'), 'Nick MC', ui.code(p.nickMc || 'brak')),
    ui.row(ui.e('calendar'), 'Klient Od', p.firstOrderAt ? ui.ts(unix(p.firstOrderAt), 'D') : ui.code('—')),
    p.transferredFrom?.length ? ui.row(ui.e('kotwica'), 'Dane Przeniesione Z', p.transferredFrom.map((id) => ui.code(id)).join(' . ')) : null,
  ].filter(Boolean);
  const lista = ostatnie.length
    ? ostatnie.map((o) => `> ${ui.code(o.code)} . ${ui.code(ui.tnij(`${o.server} . ${o.product}`, 50))} . ${ui.code(ui.zl(o.amount))} . ${ui.ts(unix(o.createdAt), 'd')}${o.status === 'anulowane' ? ` . ${ui.code('anulowane')}` : ''}`).join('\n')
    : ui.linia(ui.e('info'), 'Brak zamówień.');
  return prywatny('Karta Klienta', [{ text: dane.join('\n'), thumbnail: user.displayAvatarURL({ extension: 'png', size: 256 }) }, `${ui.sekcja(ui.e('scroll'), 'Ostatnie Zamówienia')}\n${lista}`]);
}

// ───────────── Statystyki ─────────────
async function buildStaty(guildId) {
  const s = await klienci.statystyki(guildId);
  const okresy = [
    ui.row(ui.e('calendar'), 'Dzisiaj', ui.code(sumaTxt(s.dzis))),
    ui.row(ui.e('time'), '7 Dni', ui.code(sumaTxt(s.tydzien))),
    ui.row(ui.e('calendar'), '30 Dni', ui.code(sumaTxt(s.miesiac))),
    ui.row(ui.e('chart'), 'Łącznie', ui.code(sumaTxt(s.lacznie))),
  ];
  const reszta = [
    ui.row(ui.e('money'), 'Średnie Zamówienie', ui.code(ui.zl(s.srednia))),
    ui.row(ui.e('users'), 'Klienci', ui.code(s.klienci)),
    ui.row(ui.e('no'), 'Anulowane', ui.code(s.anulowane)),
  ];
  const serwery = s.serwery.length ? s.serwery.map((x, i) => `> ${ui.code(`#${i + 1}`)} ${ui.code(x._id)} . ${ui.code(sumaTxt(x))}`).join('\n') : ui.linia(ui.e('info'), 'Brak danych.');
  const obsluga = s.obsluga.length ? s.obsluga.map((x, i) => `> ${ui.code(`#${i + 1}`)} <@${x._id}> . ${ui.code(sumaTxt(x))}`).join('\n') : ui.linia(ui.e('info'), 'Brak danych.');
  return prywatny('Statystyki', [okresy.join('\n'), reszta.join('\n'), `${ui.sekcja(ui.e('serwer'), 'Top Serwery')}\n${serwery}`, `${ui.sekcja(ui.e('crown'), 'Top Obsługa')}\n${obsluga}`]);
}

// ───────────── obsługa kliknięć ─────────────
async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (!ids.isStaff(interaction.member)) {
    const odp = ui.notice(E().noPerm, 'err');
    await interaction.reply(odp);
    if (akcja === 'menu') await registry.reset(interaction, 'admin');
    return null;
  }
  const { guild } = interaction;

  if (akcja === 'menu') {
    const v = interaction.values?.[0];
    if (v === 'add') await interaction.showModal(addModal());
    else if (v === 'cancel') await interaction.showModal(cancelModal());
    else if (v === 'check') await interaction.showModal(checkModal());
    else if (v === 'stats') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await interaction.editReply(ui.forEdit(await buildStaty(guild.id)));
    } else if (v === 'refresh') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      for (const k of Object.keys(require('../state.js').get(guild.id).panels)) if (k !== 'admin') await registry.refresh(guild, k).catch(() => {});
      await interaction.editReply(ui.forEdit(ui.notice(T().refreshed, 'ok')));
    }
    return registry.reset(interaction, 'admin'); // świeże liczby + placeholder wraca
  }
  if (akcja === 'addm') return dodaj(interaction);
  if (akcja === 'cancelm') return anuluj(interaction);
  if (akcja === 'checkm') {
    const user = interaction.fields.getSelectedUsers('klient')?.first();
    if (!user) return interaction.reply(ui.notice(T().badUser, 'err'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    return interaction.editReply(ui.forEdit(await buildKarta(guild.id, user)));
  }
  return null;
}

module.exports = { buildAdmin, buildKarta, buildStaty, addModal, handle };
