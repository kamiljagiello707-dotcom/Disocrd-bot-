// 💧 FastBuy™︲REVIEWS: panel „Leave A Review” zawsze na dole kanału → okienko (treść, co poprawić, 3 oceny) → karta z awatarem,
// reakcja i licznik w nazwie kanału. Tylko klienci (ranga Client, zakończony zakup albo sprawdzenie sprzedawcy), 1 opinia na X h.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const liczniki = require('../services/liczniki.js');
const { Review, Counter, Ticket, SellerCheck } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const R = config.reviews;
const OCENY = [
  { id: 'quality', label: 'Service Quality', ikona: 'medal' },
  { id: 'time', label: 'Response Time', ikona: 'time' },
  { id: 'process', label: 'Transaction Process', ikona: 'handshake' },
];
const GWIAZDKI = [5, 4, 3, 2, 1].map((n) => ({ label: `${'⭐'.repeat(n)} ${n}/5`, value: n }));
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, rodzaj === 'err' ? undefined : 'Reviews');

registry.register('reviews', async () => {
  const tx = config.texts.reviews;
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'review')], rows: [ui.buttons(ui.button('rv:new', tx.button, e('pencil')))], banner: 'reviews', footer: 'Reviews' });
});

const karta = (r, user) =>
  ui.panel({
    title: 'Client Review',
    blocks: [
      {
        text: [
          ui.row('Author', `<@${r.userId}>`, e('user')),
          ui.row('Review', ui.code(r.text), e('chat')),
          r.improve ? ui.row('What We Can Improve', ui.code(r.improve), e('info')) : null,
          '',
          ...OCENY.map((o) => ui.row(o.label, ui.code(ui.stars(r.ratings[o.id])), e(o.ikona))),
        ].filter((x) => x !== null).join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
    ],
    footer: `Review #${r.number}`,
  });

async function czyKlient(member) {
  if (!R.clientsOnly || ids.isStaff(member) || ids.maRole(member, ['client'])) return true;
  const filtr = { guildId: member.guild.id };
  return Boolean((await Ticket.exists({ ...filtr, userId: member.id, realizedAt: { $ne: null } })) || (await SellerCheck.exists({ ...filtr, buyerId: member.id, verdict: { $ne: null } })));
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'new') {
    if (!(await czyKlient(i.member))) return i.reply(ODP('Only our **clients** can leave a __review__.', 'err'));
    const ost = await Review.findOne({ guildId: i.guildId, userId: i.user.id }).sort({ createdAt: -1 }).lean();
    const od = ost ? ost.createdAt.getTime() + R.cooldownH * 60 * 60 * 1000 : 0;
    if (od > Date.now()) return i.reply(ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(od / 1000) }), 'err'));
    return i.showModal(
      ui.modal('rv:form', 'Leave A Review', [
        { id: 'text', label: 'Your Review', style: 'paragraph', placeholder: 'e.g. Fast and professional service', min: 5, max: 500 },
        { id: 'improve', label: 'What Can We Improve? (Optional)', placeholder: 'e.g. More payment methods', required: false, max: 200 },
        ...OCENY.map((o) => ({ id: o.id, label: o.label, type: 'select', placeholder: 'Select a rating...', options: GWIAZDKI })),
      ]),
    );
  }
  if (akcja !== 'form') return null;
  const id = ids.channelId(i.guildId, 'reviews');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  const ratings = Object.fromEntries(OCENY.map((o) => [o.id, Number(ui.wartosc(i, o.id))]));
  if (Object.values(ratings).some((n) => !(n >= 1 && n <= 5))) return i.reply(ODP('Please select **every** rating from the __list__.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const number = await Counter.nastepny(`${i.guildId}:review`);
  const r = await Review.create({ guildId: i.guildId, number, userId: i.user.id, text: ui.wartosc(i, 'text'), improve: ui.wartosc(i, 'improve'), ratings, channelId: ch.id });
  const msg = await ch.send(karta(r, i.user));
  await Review.updateOne({ _id: r._id }, { messageId: msg.id });
  if (R.reaction) await msg.react(R.reaction).catch(() => {});
  sticky.poWiadomosci(ch, 'reviews', 1500);
  await liczniki.odswiez(i.guild, 'reviews');
  await log(i.guild, 'ogolne', `Review #${number}`, [ui.row('Author', kto(i.user)), ...OCENY.map((o) => ui.row(o.label, ui.code(ui.stars(ratings[o.id])))), ui.row('Message', msg.url)], { user: i.user });
  return i.editReply(ui.forEdit(ODP('**Thank you.** Your __review__ has been published.')));
}

// ktoś pisze na kanale opinii → panel wraca na dół; usunięta karta → znika z bazy i licznika
async function messageCreate(msg) {
  if (msg.guild && !msg.author?.bot && msg.channelId === ids.channelId(msg.guild.id, 'reviews')) sticky.poWiadomosci(msg.channel, 'reviews');
}
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'reviews')) return;
  if (await Review.findOneAndDelete({ guildId: msg.guild.id, messageId: msg.id })) await liczniki.odswiez(msg.guild, 'reviews');
}

module.exports = { name: 'opinie', prefix: 'rv', handle, events: { messageCreate, messageDelete } };
