// Funkcja: Rozliczenia – saldo (partnerstwa, prowizje), prośby o wypłatę akceptowane przez administrację.
const { ButtonStyle, LabelBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const config = require('../../config');
const shop = require('../../database/shop');
const builder = require('../../utils/messageBuilder');
const ui = require('../../utils/components');
const f = require('../../utils/format');
const { ensurePanel } = require('../../utils/panels');
const { parseAmount } = require('../tickety/service');
const { paymentOptions } = require('../tickety/views');
const { replies, admin, sendTo } = require('../../utils/feature');

const TITLE = 'Rozliczenia';
const { err, ok } = replies(TITLE);
const cfg = () => config.settlements;

function panel(guild) {
  return builder.build({
    guild, title: TITLE,
    blocks: [[
      f.line(':pieniadze:', 'Realizujesz **partnerstwa** albo **sprzedajesz** w naszym sklepie?'),
      f.line(':strzalka_prawo:', '__Sprawdź__ saldo i wypłać zarobione środki.'),
    ].join('\n')],
    image: cfg().banner,
    rows: ui.buttonRows(
      ui.button({ id: 'rozliczenia:balance', text: 'Moje saldo', icon: 'portfel' }),
      ui.button({ id: 'rozliczenia:payout', text: 'Wypłać środki', icon: 'pieniadze' }),
    ),
  });
}

function balanceView(guild, userId) {
  const b = shop.balance(userId);
  const history = b.history.slice(-5).reverse();
  const blocks = [[
    f.title(':portfel:', 'Twoje saldo'),
    f.field(':pieniadze:', 'Zarobiono', f.money(b.earned)),
    f.field(':tak:', 'Wypłacono', f.money(b.paid)),
    f.field(':klepsydra:', 'W trakcie wypłaty', f.money(b.pending)),
    f.field(':portfel:', 'Do wypłaty', f.money(shop.available(userId))),
    f.hint(':info:', `Minimalna wypłata: ${f.money(cfg().minPayout)}.`),
  ].join('\n')];
  if (history.length) blocks.push([f.title(':paragon:', 'Ostatnie wpływy'), ...history.map((h) => f.line(':plus:', `__${f.money(h.amount)}__ · ${f.esc(f.truncate(h.reason, 50))} · ${f.ts(h.at, 'd')}`))].join('\n'));
  return builder.build({ guild, title: TITLE, ephemeral: true, blocks });
}

function payoutModal(available) {
  return new ModalBuilder().setCustomId('rozliczenia:request').setTitle(ui.label('Wypłata środków')).addLabelComponents(
    new LabelBuilder().setLabel('Kwota (zł)').setDescription(`Dostępne: ${f.money(available)}.`)
      .setTextInputComponent(new TextInputBuilder().setCustomId('kwota').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(10).setValue(f.number(available, 2).replace(/ /g, ''))),
    new LabelBuilder().setLabel('Metoda wypłaty').setDescription('Jak mamy przesłać pieniądze?')
      .setStringSelectMenuComponent(ui.modalSelect({ id: 'metoda', options: paymentOptions(config.paymentMethods[0]?.id).map((o) => ({ ...o, description: 'Wypłata tą metodą.' })) })),
    new LabelBuilder().setLabel('Dane do wypłaty').setDescription('Numer telefonu BLIK, e-mail PayPal albo adres portfela.')
      .setTextInputComponent(new TextInputBuilder().setCustomId('dane').setStyle(TextInputStyle.Short).setRequired(true).setMinLength(3).setMaxLength(120)),
  );
}

function requestView(guild, req) {
  const lines = [
    f.title(':pieniadze:', 'Prośba o wypłatę'),
    f.fieldRaw(':osoba:', 'Użytkownik', `<@${req.userId}>`),
    f.field(':cena:', 'Kwota', f.money(req.amount)),
    f.field(':portfel:', 'Metoda', shop.method(req.method)?.label ?? req.method),
    f.fieldRaw(':kopiuj:', 'Dane', f.code(req.details)),
    f.fieldRaw(':zegar:', 'Zgłoszono', f.ts(req.createdAt, 'f')),
  ];
  if (req.status !== 'pending') lines.push(f.fieldRaw(req.status === 'paid' ? ':tak:' : ':nie:', req.status === 'paid' ? 'Wypłacił(a)' : 'Odrzucił(a)', `<@${req.byId}> ${f.ts(req.resolvedAt, 'R')}`));
  const buttons = req.status === 'pending'
    ? [ui.button({ id: `rozliczenia:paid:${req.id}`, text: 'Wypłacono', icon: 'tak', style: ButtonStyle.Success }),
      ui.button({ id: `rozliczenia:reject:${req.id}`, text: 'Odrzuć', icon: 'nie', style: ButtonStyle.Danger })]
    : [ui.doneButton({ id: `rozliczenia:paid:${req.id}`, text: req.status === 'paid' ? 'Wypłacono' : 'Odrzucono' })];
  return builder.build({ guild, title: TITLE, blocks: [lines.join('\n')], rows: ui.buttonRows(buttons) });
}

const dmResult = (guild, req) => builder.build({
  guild, title: TITLE,
  blocks: [req.status === 'paid'
    ? `> :tak: ︲ Wypłata __${f.money(req.amount)}__ została **zrealizowana**.`
    : `> :nie: ︲ Wypłata __${f.money(req.amount)}__ została **odrzucona** – środki wróciły na saldo. Szczegóły uzyskasz w tickecie.`],
});

async function payout(interaction) {
  if (!cfg().requestsChannelId) return err(interaction, 'Wypłaty nie są jeszcze skonfigurowane. Napisz do administracji.');
  const available = shop.available(interaction.user.id);
  if (available < cfg().minPayout) return err(interaction, `Masz __${f.money(available)}__ do wypłaty. Minimalna wypłata to **${f.money(cfg().minPayout)}**.`);
  return interaction.showModal(payoutModal(available));
}

async function request(interaction) {
  const amount = parseAmount(interaction.fields.getTextInputValue('kwota'));
  const method = interaction.fields.getStringSelectValues('metoda')?.[0];
  const details = interaction.fields.getTextInputValue('dane').trim();
  const available = shop.available(interaction.user.id);
  if (amount === null) return err(interaction, 'Wpisz poprawną kwotę, np. `25,50`.');
  if (amount < cfg().minPayout) return err(interaction, `Minimalna wypłata to **${f.money(cfg().minPayout)}**.`);
  if (amount > available) return err(interaction, `Masz tylko __${f.money(available)}__ do wypłaty.`);
  if (!shop.method(method)) return err(interaction, 'Wybierz metodę wypłaty z listy.');

  const req = shop.requestPayout(interaction.user.id, amount, { method, details });
  const msg = await sendTo(interaction.client, cfg().requestsChannelId, requestView(interaction.guild, req));
  if (!msg) {
    shop.resolvePayout(req.id, 'rejected', 'system');
    return err(interaction, 'Nie udało się wysłać prośby do administracji. Spróbuj później.');
  }
  return ok(interaction, `Zgłoszono wypłatę __${f.money(amount)}__. Damy znać w wiadomości prywatnej.`);
}

async function resolve(interaction, [id], status) {
  if (!admin(interaction.member)) return err(interaction, 'Wypłaty rozpatruje tylko administracja.');
  const req = shop.resolvePayout(id, status, interaction.user.id);
  if (!req) return err(interaction, 'Ta prośba została już rozpatrzona.');
  await interaction.update(requestView(interaction.guild, req));
  const user = await interaction.client.users.fetch(req.userId).catch(() => null);
  await user?.send(dmResult(interaction.guild, req)).catch(() => {});
  return null;
}

module.exports = {
  name: 'rozliczenia',
  title: TITLE,
  views: { panel, balanceView, requestView },
  commands: [],
  interactions: {
    balance: (i) => i.reply(balanceView(i.guild, i.user.id)),
    payout,
    request,
    paid: (i, a) => resolve(i, a, 'paid'),
    reject: (i, a) => resolve(i, a, 'rejected'),
  },
  events: { botReady: (client) => ensurePanel(client, { key: 'rozliczenia', channelId: cfg().panelChannelId, payload: panel }) },
};
