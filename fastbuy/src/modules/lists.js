// 💧 FastBuy™︲SCAMMERS i BLACKLIST: panele na dole kanałów z kartami, „View Evidence”, komendy /scammer i /blacklist
// oraz okienka z Admin Panel (dodaj / usuń). Cała logika wpisów siedzi w services/lists.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const listy = require('../services/lists.js');
const identity = require('../services/identity.js');
const proofy = require('../services/proofy.js');
const { ListEntry } = require('../db/models');

const { e } = ui;
const { LISTY } = listy;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

registry.register('scam', async () => {
  const tx = config.texts.scam;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'pirate')],
    rows: [ui.buttons(ui.button('sc:new', tx.button, e('pirate')), ui.button('ck:find', tx.quick, e('search')))],
    banner: 'scammers',
    footer: 'Scammers',
  });
});
registry.register('blacklist', async () => {
  const tx = config.texts.blacklist;
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'ban')], rows: [ui.buttons(ui.button('ck:find', tx.button, e('search')))], banner: 'blacklist', footer: 'Blacklist' });
});

// ───────────── DODAJ / USUŃ (komendy i Admin Panel) ─────────────
async function dodaj(i, kind, { user = null, tekst = '', reason, pliki = [] }) {
  if (!ids.isVerifier(i.member)) return i.reply(ODP(config.texts.errors.noVerifier, 'err'));
  if (!user && !tekst) return i.reply(ODP('Please select a **person** or enter their __details__.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const osoba = user ? { id: user.id, user } : await identity.znajdzWTekscie(i.guild, tekst);
  const zakaz = osoba.id === i.user.id ? 'You **cannot** add __yourself__ to a list.' : await listy.nieWolno(i.guild, osoba.id);
  if (zakaz) return i.editReply(ui.forEdit(ODP(zakaz, 'err')));
  const tag = osoba.user?.username || identity.publicznie(tekst);
  const proofs = await proofy.zapisz(i.guild, `${LISTY[kind].nazwa} Evidence`, [ui.row('Person', listy.osoba({ userId: osoba.id, tag })), ui.row('Reason', ui.code(reason)), ui.row('Added By', `<@${i.user.id}>`)], pliki, { user: osoba.user });
  const { nowy } = await listy.dodaj(i.guild, kind, { userId: osoba.id, tag, tekst, reason, proofs, byId: i.user.id });
  const kto = listy.osoba({ userId: osoba.id, tag });
  return i.editReply(ui.forEdit(ODP(nowy ? `${kto} has been **added to** the __${LISTY[kind].jako}__.` : `The **entry** for ${kto} has been __updated__.`, 'ok', LISTY[kind].nazwa)));
}
// q = ID wpisu z podpowiedzi komendy albo dowolny tekst (ID, nick, telefon, link)
async function usun(i, kind, { user = null, q = '', reason = '' }) {
  if (!ids.isVerifier(i.member)) return i.reply(ODP(config.texts.errors.noVerifier, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const filtr = { guildId: i.guildId, ...(kind ? { kind } : {}) };
  const poId = /^[a-f0-9]{24}$/.test(q) && (await ListEntry.findOne({ ...filtr, _id: q }).lean());
  const id = user?.id || (await identity.znajdzWTekscie(i.guild, q)).id;
  const wpisy = poId ? [poId] : await ListEntry.find({ ...filtr, $or: [{ keys: { $in: identity.klucze(q) } }, { userId: id || 'none' }] }).lean();
  const usuniete = [];
  for (const w of wpisy) if (await listy.usun(i.guild, w, { byId: i.user.id, powod: ui.clean(reason) })) usuniete.push(w);
  if (!usuniete.length) return i.editReply(ui.forEdit(ODP('This person **is not** on the __list__.', 'err')));
  return i.editReply(ui.forEdit(ODP(`${listy.osoba(usuniete[0])} has been **removed** from the __${[...new Set(usuniete.map((w) => LISTY[w.kind].jako))].join('__ and __')}__.`, 'ok', LISTY[usuniete[0].kind].nazwa)));
}

// okienka z Admin Panel
const LISTA = () => ({ id: 'kind', label: 'List', type: 'select', placeholder: 'Select a list...', options: Object.entries(LISTY).map(([value, L]) => ({ label: L.nazwa, value, emoji: e(L.ikona) })) });
const oknoDodaj = () =>
  ui.modal('ls:addM', 'Add To A List', [
    LISTA(),
    { id: 'who', label: 'Discord ID, Username, Phone Or Link', placeholder: 'e.g. 123456789012345678, +48 123 456 789', max: 200 },
    { id: 'reason', label: 'Reason (Public)', style: 'paragraph', placeholder: 'e.g. Took the payment and blocked the buyer', max: 400 },
    { id: 'proofs', label: 'Evidence (Optional)', type: 'file', required: false, maxValues: 10 },
  ]);
const oknoUsun = () =>
  ui.modal('ls:delM', 'Remove From A List', [
    { id: 'who', label: 'Discord ID, Username, Phone Or Link', placeholder: 'e.g. 123456789012345678', max: 100 },
    { id: 'reason', label: 'Reason (Optional)', placeholder: 'e.g. The issue has been resolved', required: false, max: 200 },
  ]);

async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');
  if (akcja === 'ev') {
    await i.deferReply({ flags: ui.EPH });
    const w = await ListEntry.findById(a1).lean().catch(() => null);
    const p = w && (await proofy.widok(i.guild, w.proofs, 'Evidence'));
    return i.editReply(ui.forEdit(p || ODP('This evidence is **no longer available**.', 'err')));
  }
  if (!ids.isVerifier(i.member)) return i.reply(ODP(config.texts.errors.noVerifier, 'err'));
  if (akcja === 'addM') return dodaj(i, ui.wartosc(i, 'kind'), { tekst: ui.wartosc(i, 'who'), reason: ui.wartosc(i, 'reason'), pliki: ui.pliki(i, 'proofs') });
  if (akcja === 'delM') return usun(i, null, { q: ui.wartosc(i, 'who'), reason: ui.wartosc(i, 'reason') });
  return null;
}

// ───────────── /scammer i /blacklist (wspólna budowa komendy) ─────────────
function komenda(kind) {
  const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
  const L = LISTY[kind];
  const data = new SlashCommandBuilder()
    .setName(kind)
    .setDescription(`Manage the ${L.jako}`)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addSubcommand((s) =>
      s
        .setName('add')
        .setDescription(`Add a person to the ${L.jako}`)
        .addStringOption((o) => o.setName('reason').setDescription('Public reason').setRequired(true).setMaxLength(400))
        .addUserOption((o) => o.setName('user').setDescription('Discord user'))
        .addStringOption((o) => o.setName('details').setDescription('Username, phone number, bank account or link').setMaxLength(200))
        .addAttachmentOption((o) => o.setName('evidence1').setDescription('Evidence'))
        .addAttachmentOption((o) => o.setName('evidence2').setDescription('Evidence'))
        .addAttachmentOption((o) => o.setName('evidence3').setDescription('Evidence')),
    )
    .addSubcommand((s) =>
      s
        .setName('remove')
        .setDescription(`Remove a person from the ${L.jako}`)
        .addStringOption((o) => o.setName('person').setDescription('Person on the list').setRequired(true).setAutocomplete(true))
        .addStringOption((o) => o.setName('reason').setDescription('Reason').setMaxLength(200)),
    );
  return {
    data,
    execute: (i) => {
      if (i.options.getSubcommand() === 'remove') return usun(i, kind, { q: i.options.getString('person'), reason: i.options.getString('reason') || '' });
      const pliki = ['evidence1', 'evidence2', 'evidence3'].map((n) => i.options.getAttachment(n)).filter(Boolean).map((a) => ({ url: a.url, name: a.name, size: a.size }));
      return dodaj(i, kind, { user: i.options.getUser('user'), tekst: i.options.getString('details') || '', reason: i.options.getString('reason'), pliki });
    },
    autocomplete: async (i) => {
      const q = String(i.options.getFocused() || '').toLowerCase();
      const lista = ids.isVerifier(i.member) ? await ListEntry.find({ guildId: i.guildId, kind }).sort({ createdAt: -1 }).limit(200).lean() : [];
      return i.respond(lista.filter((w) => [w.tag, w.userId, w.reason].some((x) => String(x || '').toLowerCase().includes(q))).slice(0, 25).map((w) => ({ name: ui.tnij(`${w.tag || w.userId} - ${w.reason}`, 100), value: String(w._id) })));
    },
  };
}

module.exports = { name: 'listy', prefix: 'ls', handle, komenda, oknoDodaj, oknoUsun };
