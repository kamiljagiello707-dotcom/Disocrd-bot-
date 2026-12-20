// 🎮 TanieGierki︲OPINIE: panel „Wystaw Opinię” zawsze na dole kanału → okienko (Treść, Co poprawić, 3 oceny z listy) →
// karta opinii z awatarem (Twórca, Treść, Co możemy poprawić + oceny: Jakość Gierek, Czas Realizacji, Przebieg Transakcji),
// reakcja 💙, licznik w nazwie kanału. Tylko klienci (rola Klient albo zrealizowany zakup), 1 opinia na X h.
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
const OCENY = [
  { id: 'jakosc', label: 'Jakość Gierek' },
  { id: 'czas', label: 'Czas Realizacji' },
  { id: 'przebieg', label: 'Przebieg Transakcji' },
];
const GWIAZDKI = [5, 4, 3, 2, 1].map((n) => ({ label: `${'⭐'.repeat(n)} ${n}/5`, value: String(n) }));

async function panelOpinii() {
  const tx = config.texts.reviews;
  return ui.panel({
    title: tx.title,
    blocks: [[ui.quote(tx.lines.join('\n'), e('review')), '', ui.cta(tx.cta)].join('\n')],
    rows: ui.stack(ui.button('op:wystaw', tx.button, e('pencil'))),
    banner: 'opinie',
    footer: 'Opinie',
  });
}
registry.register('reviews', panelOpinii);

function kartaOpinii(r, user) {
  const srednia = (r.ratings.jakosc + r.ratings.czas + r.ratings.przebieg) / 3;
  return ui.panel({
    title: `Opinia #${r.number}`,
    blocks: [
      {
        text: [
          ui.sekcja(e('review'), 'Informacje O Opinii:'),
          ui.row('Twórca Opinii', `<@${r.userId}>`),
          ui.row('Treść Opinii', ui.code(r.text)),
          r.improve ? ui.row('Co Możemy Poprawić', ui.code(r.improve)) : null,
        ]
          .filter(Boolean)
          .join('\n'),
        thumbnail: user?.displayAvatarURL?.({ size: 256 }) || undefined,
      },
      'sep',
      [ui.sekcja(e('star'), 'Oceny:'), ...OCENY.map((o) => ui.row(o.label, ui.code(ui.stars(r.ratings[o.id])))), ui.row('Średnia', ui.code(`${srednia.toFixed(1)}/5`))].join('\n'),
    ],
    footer: 'Opinie',
  });
}

async function czyKlient(member) {
  if (!R.clientsOnly || ids.isStaff(member)) return true;
  if (ids.maRole(member, ['client'])) return true;
  return Boolean(await Ticket.exists({ guildId: member.guild.id, userId: member.id, realizedAt: { $ne: null } }));
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'wystaw') {
    if (!(await czyKlient(i.member))) return i.reply(ui.notice('**Opinie** wystawiają tylko __klienci__ - kup gierkę i **wracaj**!', 'err', 'Opinie'));
    const ost = await Review.findOne({ guildId: i.guildId, userId: i.user.id }).sort({ createdAt: -1 }).lean();
    const kiedy = ost && ost.createdAt.getTime() + R.cooldownH * 60 * 60 * 1000;
    if (kiedy && kiedy > Date.now()) return i.reply(ui.notice(ui.fill(config.texts.errors.cooldown, { kiedy: ui.ts(kiedy / 1000) }), 'err'));
    return i.showModal(
      ui.modal('op:wystawM', 'Wystaw Opinię', [
        { id: 'tresc', label: 'Treść Opinii', style: 'paragraph', placeholder: 'np. ETS2 w 5 minut, wszystko śmiga!', min: 5, max: 500 },
        { id: 'popraw', label: 'Co Możemy Poprawić? (Opcjonalnie)', placeholder: 'np. Więcej DLC do ETS2', required: false, max: 200 },
        ...OCENY.map((o) => ({ id: o.id, label: o.label, type: 'select', placeholder: 'Wybierz ocenę...', options: GWIAZDKI })),
      ]),
    );
  }
  if (akcja === 'wystawM') {
    const id = ids.channelId(i.guildId, 'reviews');
    const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
    if (!ch) return i.reply(ui.notice(config.texts.errors.notSetup, 'err'));
    const ratings = {};
    for (const o of OCENY) {
      const n = parseInt(ui.wartosc(i, o.id), 10);
      if (!n || n < 1 || n > 5) return i.reply(ui.notice('Ups! **Oceny** wybierz z listy __1-5__.', 'err'));
      ratings[o.id] = n;
    }
    await i.deferReply({ flags: ui.EPH });
    const number = await Counter.nastepny(`${i.guildId}:review`);
    const r = await Review.create({ guildId: i.guildId, number, userId: i.user.id, text: ui.wartosc(i, 'tresc'), improve: ui.wartosc(i, 'popraw'), ratings, channelId: ch.id });
    const msg = await ch.send(kartaOpinii(r, i.user));
    await Review.updateOne({ _id: r._id }, { messageId: msg.id });
    await msg.react(R.reaction).catch(() => {});
    sticky.poWiadomosci(ch, 'reviews', 1500);
    await liczniki.odswiez(i.guild, 'reviews');
    await log(i.guild, 'ogolne', `Opinia #${number}`, [ui.row('Osoba', kto(i.user)), ...OCENY.map((o) => ui.row(o.label, ui.code(ui.stars(ratings[o.id])))), ui.row('Wiadomość', msg.url)], { user: i.user });
    return i.editReply(ui.forEdit(ui.notice(`**Dzięki wielkie** za __opinię__! To dla nas **serio dużo** znaczy. Wisi tutaj ${msg.url}`, 'ok', 'Opinie')));
  }
  return null;
}

// ktoś pisze na kanale opinii → panel wraca na dół; usunięta karta → znika z bazy i licznika
async function messageCreate(msg) {
  if (!msg.guild || msg.author?.bot) return; // karty opinii bot przykleja sam
  if (msg.channelId === ids.channelId(msg.guild.id, 'reviews')) sticky.poWiadomosci(msg.channel, 'reviews');
}
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'reviews')) return;
  const r = await Review.findOneAndDelete({ guildId: msg.guild.id, messageId: msg.id });
  if (r) await liczniki.odswiez(msg.guild, 'reviews');
}

module.exports = { name: 'opinie', prefix: 'op', handle, events: { messageCreate, messageDelete }, kartaOpinii };
