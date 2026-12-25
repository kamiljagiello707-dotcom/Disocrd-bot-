// 🔮 WizardShop︲OPINIE: panel „Wystaw Opinię” zawsze na dole kanału → okienko (treść, co poprawić, 3 oceny) → karta z awatarem,
// reakcje bota i licznik w nazwie kanału. Tylko klienci (ranga Klient albo zrealizowane zamówienie), 1 opinia na X h.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const liczniki = require('../services/liczniki.js');
const { Review, Counter, Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const R = config.reviews;
const STOPKA = 'Opinie Klientów';
const OCENY = [
  { id: 'quality', label: 'Jakość Produktów', ikona: 'koszyk' },
  { id: 'time', label: 'Czas Realizacji', ikona: 'kalendarz' },
  { id: 'process', label: 'Przebieg Transakcji', ikona: 'zegar' },
];
const GWIAZDKI = [5, 4, 3, 2, 1].map((n) => ({ label: `${'⭐'.repeat(n)} ${n}/5`, value: n }));
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

registry.register('reviews', async () => {
  const tx = config.texts.reviews;
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'opinie')], rows: [ui.buttons(ui.button('rv:new', tx.button, e('olowek')))], banner: 'reviews', footer: STOPKA });
});

const oceny = (ratings) => OCENY.map((o) => ui.row(o.label, ui.code(ui.stars(ratings[o.id])), e(o.ikona)));
const karta = (r, user) =>
  ui.panel({
    title: 'Opinia',
    blocks: [
      {
        text: [ui.row('Twórca Opinii', `<@${r.userId}>`, e('osoba')), ui.row('Treść', ui.gruby(r.text), e('olowek')), r.improve ? ui.row('Co możemy poprawić', ui.gruby(r.improve), e('info')) : null].concat('', oceny(r.ratings)).filter((x) => x !== null).join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
    ],
    banner: 'reviews',
    footer: STOPKA,
  });

async function czyKlient(member) {
  if (!R.clientsOnly || ids.isStaff(member) || ids.maRole(member, ['client'])) return true;
  return Boolean(await Ticket.exists({ guildId: member.guild.id, userId: member.id, realizedAt: { $ne: null }, refundedAt: null }));
}

// dlaczego ta osoba nie wystawi teraz opinii (null = może) – sprawdzane przy otwarciu okienka i jeszcze raz przy wysłaniu
async function odmowa(i) {
  if (!(await czyKlient(i.member))) return '**Opinię** wystawisz po pierwszym __zamówieniu__.';
  const ost = await Review.findOne({ guildId: i.guildId, userId: i.user.id }).sort({ createdAt: -1 }).lean();
  const od = ost ? ost.createdAt.getTime() + R.cooldownH * 60 * 60 * 1000 : 0;
  return od > Date.now() ? ui.fill(config.texts.errors.cooldown, { when: ui.ts(od / 1000) }) : null;
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja !== 'new' && akcja !== 'form') return null;
  const stop = await odmowa(i);
  if (stop) return i.reply(ODP(stop, 'err'));
  if (akcja === 'new') {
    return i.showModal(
      ui.modal('rv:form', 'Wystaw Opinię', [
        { id: 'text', label: 'Twoja Opinia', style: 'paragraph', placeholder: 'np. nitro było u mnie w 5 minut, polecam', min: 5, max: 500 },
        { id: 'improve', label: 'Co Możemy Poprawić? (Opcjonalnie)', placeholder: 'np. więcej metod płatności', required: false, max: 200 },
        ...OCENY.map((o) => ({ id: o.id, label: o.label, type: 'select', placeholder: 'Wybierz ocenę...', options: GWIAZDKI })),
      ]),
    );
  }
  const id = ids.channelId(i.guildId, 'reviews');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  const ratings = Object.fromEntries(OCENY.map((o) => [o.id, Number(ui.wartosc(i, o.id))]));
  if (Object.values(ratings).some((n) => !(n >= 1 && n <= 5))) return i.reply(ODP('**Wybierz** wszystkie __oceny__ z listy.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const number = await Counter.nastepny(`${i.guildId}:review`);
  const r = await Review.create({ guildId: i.guildId, number, userId: i.user.id, text: ui.wartosc(i, 'text'), improve: ui.wartosc(i, 'improve'), ratings, channelId: ch.id });
  const msg = await ch.send(karta(r, i.user));
  await Review.updateOne({ _id: r._id }, { messageId: msg.id });
  for (const k of R.reactions) await msg.react(e(k)).catch(() => {});
  sticky.poWiadomosci(ch, 'reviews', 1500);
  await liczniki.odswiez(i.guild, 'reviews');
  await log(i.guild, 'lc', `Opinia #${number}`, [ui.row('Klient', kto(i.user), e('osoba')), ...oceny(ratings), ui.row('Wiadomość', msg.url, e('link'))], { user: i.user });
  return i.editReply(ui.forReply(ODP('**Dzięki wielkie** za __opinię__! To dla nas **serio dużo** znaczy.')));
}

// ktoś pisze na kanale opinii → panel wraca na dół; usunięta karta → znika z bazy i licznika
async function messageCreate(msg) {
  if (msg.guild && !msg.author?.bot && msg.channelId === ids.channelId(msg.guild.id, 'reviews')) sticky.poWiadomosci(msg.channel, 'reviews');
}
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'reviews')) return;
  if (!(await Review.findOneAndDelete({ guildId: msg.guild.id, messageId: msg.id }))) return;
  await liczniki.odswiez(msg.guild, 'reviews');
}

module.exports = { name: 'opinie', prefix: 'rv', handle, events: { messageCreate, messageDelete } };
