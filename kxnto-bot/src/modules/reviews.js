// 💙 kxnto™︲OPINIE: panel „Wystaw Opinię” zawsze na dole kanału → okienko (Treść, Co poprawić, 3 oceny z listy) →
// karta opinii z awatarem (Twórca, Treść, Co możemy poprawić + oceny: Jakość Projektu, Czas Realizacji, Przebieg Transakcji),
// reakcja 💙, licznik w nazwie kanału. Tylko klienci (rola Klient albo zrealizowane zlecenie), 1 opinia na X h.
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
  { id: 'jakosc', label: 'Jakość Projektu' },
  { id: 'czas', label: 'Czas Realizacji' },
  { id: 'przebieg', label: 'Przebieg Transakcji' },
];
const GWIAZDKI = [5, 4, 3, 2, 1].map((n) => ({ label: `${'⭐'.repeat(n)} ${n}/5`, value: String(n) }));

async function panelOpinii() {
  const tx = config.texts.reviews;
  return ui.panel({
    title: tx.title,
    blocks: [[ui.quote(tx.lines[0], e('review')), ui.quote(tx.lines[1], e('heart')), '', ui.cta(tx.lines[2])].join('\n')],
    rows: ui.stack(ui.button('op:wystaw', tx.button, e('pencil'))),
    banner: 'opinie',
    footer: 'Wystaw Opinię',
  });
}
registry.register('reviews', panelOpinii);

// karta opinii: dane klienta + treść z awatarem, pusta linia, 3 oceny w pigułkach
const KARTA_OCENY = [
  { id: 'czas', label: 'Czas Realizacji', ikona: 'time' },
  { id: 'przebieg', label: 'Przebieg Transakcji', ikona: 'chart' },
  { id: 'jakosc', label: 'Jakość Projektu', ikona: 'package' },
];
function kartaOpinii(r, user) {
  return ui.panel({
    title: 'Opinia',
    blocks: [
      {
        text: [
          ui.row('Twórca Opinii', `<@${r.userId}>`, e('user')),
          ui.row('Treść', ui.code(r.text), e('pencil')),
          ui.row('Co możemy poprawić', ui.code(r.improve || 'Brak'), e('info')),
          '',
          ...KARTA_OCENY.map((o) => ui.row(o.label, ui.code(ui.stars(r.ratings[o.id])), e(o.ikona))),
        ].join('\n'),
        thumbnail: user?.displayAvatarURL?.({ size: 256 }) || undefined,
      },
    ],
    banner: 'opinie',
    footer: 'Opinia Klientów',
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
    if (!(await czyKlient(i.member))) return i.reply(ui.notice('**Opinie** wystawiają tylko __klienci__ - zamów __projekt__ i **wracaj**!', 'err', 'Opinie'));
    const ost = await Review.findOne({ guildId: i.guildId, userId: i.user.id }).sort({ createdAt: -1 }).lean();
    const kiedy = ost && ost.createdAt.getTime() + R.cooldownH * 60 * 60 * 1000;
    if (kiedy && kiedy > Date.now()) return i.reply(ui.notice(ui.fill(config.texts.errors.cooldown, { kiedy: ui.ts(kiedy / 1000) }), 'err'));
    return i.showModal(
      ui.modal('op:wystawM', 'Wystaw Opinię', [
        { id: 'tresc', label: 'Treść Opinii', style: 'paragraph', placeholder: 'np. Bot gotowy w 3 dni, wszystko śmiga!', min: 5, max: 500 },
        { id: 'popraw', label: 'Co Możemy Poprawić? (Opcjonalnie)', placeholder: 'np. Więcej terminów w weekendy', required: false, max: 200 },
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
