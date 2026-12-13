// 🏴‍☠️ PiratShop︲PANEL KLIENTA (funkcja 1) – menu z 5 opcjami, wszystko prywatnie (widzi tylko klient):
//  • Twój Profil      – wydane, zamówienia, miejsce w topce, ranga + pasek do następnej, nick MC, ulubiony serwer, klient od
//  • Historia Zakupów – strony ◀ ▶ (kod, serwer, produkt, kwota, data)
//  • Topka Klientów   – top 10 + Twoje miejsce
//  • Twój Nick MC     – okienko z nickiem z gry (obsługa wie, komu wysłać zakup)
//  • Przenieś Dane    – klucz: Wygeneruj (stare konto) / Użyj (nowe konto) / Usuń
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const klienci = require('../services/klienci.js');
const rangi = require('../services/rangi.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.client;
const unix = (d) => Math.floor(new Date(d).getTime() / 1000);
const zamowien = (n) => ui.odm(n, 'zamówienie', 'zamówienia', 'zamówień');

// ───────────── panel na kanale ─────────────
const OPCJE = () => [
  { value: 'profil', label: T().profile, emoji: ui.e('user') },
  { value: 'historia', label: T().history, emoji: ui.e('scroll') },
  { value: 'topka', label: T().top, emoji: ui.e('crown') },
  { value: 'nick', label: T().nick, emoji: ui.e('kilof') },
  { value: 'przenies', label: T().transfer, emoji: ui.e('kotwica') },
];

function buildClientPanel() {
  return ui.panel({
    title: T().title,
    blocks: [`${ui.quote(ui.e('user'), T().p1)}\n${ui.cta(T().cta)}`],
    rows: [ui.select('kl:menu', T().placeholder, OPCJE())],
    banner: 'klient',
  });
}
registry.register('client', () => buildClientPanel());

// widok prywatny: ten sam nagłówek i stopka, bez banera
const prywatny = (title, blocks, rows = []) => ui.panel({ title, blocks, rows, footer: T().title, ephemeral: true });

// ───────────── Twój Profil ─────────────
async function buildProfil(guildId, user) {
  const p = await klienci.profil(guildId, user.id);
  const r = rangi.postep(p.spent);
  const skarbiec = [
    ui.row(ui.e('money'), 'Wydałeś Łącznie', ui.code(ui.zl(p.spent))),
    ui.row(ui.e('cart'), 'Zamówienia', ui.code(p.orders || 0)),
    ui.row(ui.e('crown'), 'Miejsce W Topce', ui.code(p.miejsce ? `#${p.miejsce}` : '—')),
  ];
  const ranga = [
    ui.row(ui.e('medal'), 'Twoja Ranga', ui.code(r.ranga ? r.ranga.name : 'brak')),
    r.next ? ui.row(ui.e('rocket'), 'Do Następnej Rangi', `${ui.code(ui.zl(r.brakuje))} . ${ui.code(r.next.name)}`) : ui.linia(ui.e('crown'), T().maxRank),
    r.next ? ui.linia(ui.e('chart'), ui.code(`${ui.pasek(r.postep)} ${Math.floor(Math.max(0, Math.min(1, r.postep)) * 100)}%`)) : null,
  ].filter(Boolean);
  const gra = [
    ui.row(ui.e('kilof'), 'Nick MC', ui.code(p.nickMc || T().noNick)),
    ui.row(ui.e('serwer'), 'Ulubiony Serwer', ui.code(p.ulubiony ? `${p.ulubiony.server} . ${zamowien(p.ulubiony.n)}` : '—')),
    ui.row(ui.e('calendar'), 'Klient Od', p.firstOrderAt ? ui.ts(unix(p.firstOrderAt), 'D') : ui.code('—')),
  ];
  return prywatny(
    T().profile,
    [{ text: `${ui.quote(ui.e('user'), T().profileP1)}\n\n${skarbiec.join('\n')}`, thumbnail: user.displayAvatarURL({ extension: 'png', size: 256 }) }, `${ranga.join('\n')}\n\n${gra.join('\n')}`],
    [ui.buttons(ui.button('kl:hist:0', T().history, ui.e('scroll')), ui.button('kl:nick', T().nick, ui.e('kilof')))],
  );
}

// ───────────── Historia Zakupów (strony) ─────────────
async function buildHistoria(guildId, userId, strona = 0) {
  const h = await klienci.historia(guildId, userId, strona);
  if (!h.lacznie) return prywatny(T().history, [ui.quote(ui.e('info'), T().noOrders)]);
  const lista = h.lista
    .map((o) => `> ${ui.code(o.code)} . ${ui.code(ui.tnij(o.server, 30))} . ${ui.code(ui.tnij(o.product, 40))} . ${ui.code(ui.zl(o.amount))} . ${ui.ts(unix(o.createdAt), 'd')}`)
    .join('\n');
  const nawigacja =
    h.stron > 1
      ? [
          ui.buttons(
            ui.button(`kl:hist:${h.strona - 1}`, 'Poprzednia', ui.e('left'), 'gray', h.strona === 0),
            ui.button('kl:hist:strona', `Strona ${h.strona + 1}/${h.stron}`, ui.e('scroll'), 'gray', true),
            ui.button(`kl:hist:${h.strona + 1}`, 'Następna', ui.e('right'), 'gray', h.strona >= h.stron - 1),
          ),
        ]
      : [];
  return prywatny(T().history, [`${ui.quote(ui.e('scroll'), T().historyP1)}\n\n${lista}`, ui.row(ui.e('cart'), 'Wszystkie Zakupy', ui.code(zamowien(h.lacznie)))], nawigacja);
}

// ───────────── Topka Klientów ─────────────
async function buildTopka(guildId, userId) {
  const top = await klienci.topka(guildId);
  if (!top.length) return prywatny(T().top, [ui.quote(ui.e('info'), T().noTop)]);
  const lista = top.map((k, i) => `> ${ui.code(`#${i + 1}`)} <@${k.userId}> . ${ui.code(ui.zl(k.spent))} . ${ui.code(zamowien(k.orders))}`).join('\n');
  const ja = top.findIndex((k) => k.userId === userId);
  let moje;
  if (ja >= 0) moje = ui.row(ui.e('medal'), 'Twoje Miejsce', `${ui.code(`#${ja + 1}`)} . ${ui.code(ui.zl(top[ja].spent))}`);
  else {
    const k = await klienci.klient(guildId, userId);
    const m = await klienci.miejsce(guildId, k?.spent);
    moje = m ? ui.row(ui.e('medal'), 'Twoje Miejsce', `${ui.code(`#${m}`)} . ${ui.code(ui.zl(k.spent))}`) : ui.row(ui.e('medal'), 'Twoje Miejsce', ui.code('jeszcze poza topką'));
  }
  return prywatny(T().top, [`${ui.quote(ui.e('crown'), T().topP1)}\n\n${lista}`, moje]);
}

// ───────────── Twój Nick MC (okienko) ─────────────
async function nickModal(guildId, userId) {
  const k = await klienci.klient(guildId, userId);
  const pole = new TextInputBuilder().setCustomId('nick').setStyle(TextInputStyle.Short).setRequired(true).setMinLength(3).setMaxLength(16).setPlaceholder('np. Steve_123');
  if (k?.nickMc) pole.setValue(k.nickMc);
  return new ModalBuilder()
    .setCustomId('kl:nickm')
    .setTitle(T().nick)
    .addLabelComponents(new LabelBuilder().setLabel('Nick z Minecrafta').setDescription('3-16 znaków: litery, cyfry i _').setTextInputComponent(pole));
}

// ───────────── Przenieś Dane ─────────────
async function buildPrzenies(guildId, userId) {
  const k = await klienci.klient(guildId, userId);
  const aktywny = k?.transfer && new Date(k.transfer.expiresAt) > new Date();
  return prywatny(
    T().transfer,
    [
      `${ui.quote(ui.e('kotwica'), `${T().transferP1}\n${T().transferP2}`)}\n\n${ui.row(ui.e('key'), 'Aktywny Klucz', aktywny ? `wygasa ${ui.ts(unix(k.transfer.expiresAt), 'R')}` : ui.code('brak'))}\n${ui.cta(ui.fill(T().transferWarn, { godz: config.klienci.kluczGodz || 24 }))}`,
    ],
    [ui.buttons(ui.button('kl:tgen', 'Wygeneruj Klucz', ui.e('key')), ui.button('kl:tuse', 'Użyj Klucza', ui.e('unlock')), ui.button('kl:tdel', 'Usuń Klucz', ui.e('trash')))],
  );
}

const kluczModal = () =>
  new ModalBuilder()
    .setCustomId('kl:tusem')
    .setTitle('Użyj Klucza')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Klucz ze starego konta')
        .setDescription('Format: XXXX-XXXX-XXXX-XXXX')
        .setTextInputComponent(new TextInputBuilder().setCustomId('klucz').setStyle(TextInputStyle.Short).setRequired(true).setMinLength(16).setMaxLength(24).setPlaceholder('np. ABCD-EFGH-JKMN-PQRS')),
    );

async function uzyjKlucza(interaction) {
  const { guild, user } = interaction;
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const w = await klienci.uzyjKlucz(guild.id, user.id, interaction.fields.getTextInputValue('klucz'));
  if (w.blad) return interaction.editReply(ui.forEdit(ui.notice(w.blad === 'ten_sam' ? T().keySelf : T().keyBad, 'err')));
  await rangi.sync(guild, user.id); // nowe konto: ranga + Klient (z „Level up!”)
  await rangi.sync(guild, w.stareId, { powiadom: false }); // stare konto: role zdjęte
  const stary = await interaction.client.users.fetch(w.stareId).catch(() => null);
  if (stary) await stary.send(ui.panel({ title: T().transfer, blocks: [ui.quote(ui.e('kotwica'), ui.fill(T().keyDm, { user: `<@${user.id}>` }))], footer: T().title })).catch(() => {});
  await log(guild, 'Przenieś Dane', [
    ui.row(ui.e('user'), 'Ze Starego Konta', `<@${w.stareId}> ${ui.code(w.stareId)}`),
    ui.row(ui.e('rocket'), 'Na Nowe Konto', `<@${user.id}> ${ui.code(user.id)}`),
    ui.row(ui.e('cart'), 'Przeniesione Zakupy', ui.code(`${zamowien(w.zakupy)} . ${ui.zl(w.klient?.spent)}`)),
  ]);
  registry.refreshSoon(guild, 'admin');
  return interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().keyDone, { zakupy: ui.code(zamowien(w.zakupy)) }), 'ok')));
}

// ───────────── obsługa kliknięć ─────────────
async function handle(interaction) {
  const [, akcja, arg] = interaction.customId.split(':');
  const { guild, user } = interaction;
  const gid = guild.id;

  if (akcja === 'menu') {
    const v = interaction.values?.[0];
    if (v === 'nick') await interaction.showModal(await nickModal(gid, user.id));
    else {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const widok = v === 'profil' ? await buildProfil(gid, user) : v === 'historia' ? await buildHistoria(gid, user.id) : v === 'topka' ? await buildTopka(gid, user.id) : v === 'przenies' ? await buildPrzenies(gid, user.id) : null;
      await interaction.editReply(ui.forEdit(widok || ui.notice(config.texts.errors.generic, 'err')));
    }
    return registry.reset(interaction, 'client'); // placeholder wraca – można wybrać to samo jeszcze raz
  }
  if (akcja === 'hist') {
    const strona = Number(arg);
    if (!Number.isInteger(strona)) return null;
    await interaction.deferUpdate();
    return interaction.editReply(ui.forEdit(await buildHistoria(gid, user.id, strona)));
  }
  if (akcja === 'nick') return interaction.showModal(await nickModal(gid, user.id));
  if (akcja === 'nickm') {
    const nick = interaction.fields.getTextInputValue('nick');
    const k = await klienci.ustawNick(gid, user.id, nick);
    if (!k) return interaction.reply(ui.notice(T().nickBad, 'err'));
    return interaction.reply(ui.notice(ui.fill(T().nickSaved, { nick: ui.code(k.nickMc) }), 'ok'));
  }
  if (akcja === 'tgen') {
    const w = await klienci.generujKlucz(gid, user.id);
    if (w.blad) return interaction.reply(ui.notice(T().keyNothing, 'info'));
    return interaction.reply(
      prywatny(T().transfer, [`${ui.quote(ui.e('key'), T().keyNew)}\n\`\`\`\n${w.klucz}\n\`\`\`\n${ui.row(ui.e('time'), 'Wygasa', ui.ts(unix(w.expiresAt), 'R'))}\n${ui.cta(ui.fill(T().transferWarn, { godz: config.klienci.kluczGodz || 24 }))}`]),
    );
  }
  if (akcja === 'tuse') return interaction.showModal(kluczModal());
  if (akcja === 'tusem') return uzyjKlucza(interaction);
  if (akcja === 'tdel') {
    const ok = await klienci.usunKlucz(gid, user.id);
    return interaction.reply(ui.notice(ok ? T().keyDeleted : T().keyNone, ok ? 'ok' : 'info'));
  }
  return null;
}

module.exports = { buildClientPanel, buildProfil, buildHistoria, buildTopka, buildPrzenies, handle, kanal: (gid) => ids.channelMention(gid, 'client') };
