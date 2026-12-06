// ❄️ WinterCode︲PROPOZYCJE – panel z przyciskiem zawsze na dole kanału, klient opisuje pomysł w okienku,
// karta propozycji ma głosy Za / Przeciw (przyciski – 1 głos na osobę, drugi klik cofa), a ekipa daje decyzję
// (Przyjmij / Odrzuć / Usuń + komentarz). Autor dostaje PV z decyzją. Wszystko w data/ideas.json – działa po restarcie.
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.ideas;
const C = () => require('../settings.js').get('ideas'); // config.js + zmiany z panelu „Ustawienia Bota”
const D = () => db.load('ideas');
const zapisz = () => db.save('ideas');

// tylko własna emotka (<:wc_x:id>) – zwykłego emoji nie wstawiamy wcale
const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const wiersz = (etykieta, wartosc, k) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const znajdz = (n) => D().list.find((p) => p.n === Number(n) && !p.deleted);
const mozeDodac = (member) => !C().onlyClients || ids.isStaff(member) || ids.isAdmin(member) || Boolean(member?.roles?.cache?.has(ids.roleId('client')));

// ───────────── panel (zawsze na dole kanału) ─────────────
function buildPanel() {
  return ui.panel({
    title: T().title,
    blocks: [[linia('idea', T().p1), '', ui.cta(C().onlyClients ? T().ctaClients : T().cta)].join('\n')],
    rows: [ui.buttons(ui.button('pp:new', T().button, ce('idea')))],
    banner: 'propozycje',
    footer: T().title,
  });
}
registry.register('ideas', () => buildPanel());

// ───────────── karta propozycji ─────────────
// krótki tekst w pigułce, dłuższy w bloku kodu (jak treść opinii)
const wartosc = (t) => {
  const jedna = String(t || '').replace(/\s+/g, ' ').trim();
  return jedna.length > 120 ? `\n\`\`\`\n${String(t).replace(/```/g, 'ˋˋˋ').trim().slice(0, 800)}\n\`\`\`` : ui.code(jedna);
};
const STATUS_IKONA = { open: 'time', accepted: 'ok', rejected: 'no' };
function buildKarta(p) {
  const otwarta = p.status === 'open';
  const dane = [
    wiersz('Autor', `<@${p.userId}>`, 'user'),
    wiersz('Za', ui.code(p.za.length), 'like'),
    wiersz('Przeciw', ui.code(p.przeciw.length), 'dislike'),
    wiersz('Status', ui.code(T().status[p.status] || p.status), STATUS_IKONA[p.status] || 'refresh'),
    p.by && !otwarta ? wiersz('Zdecydował', `<@${p.by}>`, 'shield') : null,
    p.komentarz && !otwarta ? wiersz('Komentarz', ui.code(p.komentarz), 'chat') : null,
  ].filter(Boolean);
  return ui.panel({
    title: `${T().cardTitle} #${p.n}`,
    blocks: [{ text: [wiersz('Tytuł', ui.code(ui.clean(p.tytul)), 'idea'), wiersz('Opis', wartosc(p.opis), 'review')].join('\n'), thumbnail: p.avatar }, 'sep', dane.join('\n')],
    rows: [
      ui.buttons(
        ui.button(`pp:up:${p.n}`, T().up, ce('like'), 'gray', !otwarta),
        ui.button(`pp:down:${p.n}`, T().down, ce('dislike'), 'gray', !otwarta),
        ui.button(`pp:admin:${p.n}`, T().manage, ce('settings')),
      ),
    ],
    footer: T().title,
  });
}

// ───────────── okienka ─────────────
const pole = (id, label, { styl = TextInputStyle.Short, min, max, wymagane = true, placeholder, wartosc } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane);
  if (min) i.setMinLength(min);
  if (max) i.setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc) i.setValue(String(wartosc).slice(0, max || 4000));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
const okienko = () =>
  new ModalBuilder()
    .setCustomId('pp:modal')
    .setTitle(T().modalTitle)
    .addLabelComponents(
      pole('tytul', 'Tytuł', { min: 3, max: 80, placeholder: 'np. Kanał z darmowymi skryptami' }),
      pole('opis', 'Opisz swój pomysł', { styl: TextInputStyle.Paragraph, min: 10, max: 800, placeholder: 'Co dodać i czemu to dobry pomysł?' }),
    );
function okienkoDecyzji(p) {
  const opcje = ['accepted', 'rejected', 'open', 'del'].map((v) => ({
    label: ui.tnij(`${ui.sep()}${T().opt[v]}`, 100),
    value: v,
    emoji: ui.parseEmoji(ce({ accepted: 'ok', rejected: 'no', open: 'refresh', del: 'minus' }[v])),
    default: v === p.status,
  }));
  return new ModalBuilder()
    .setCustomId(`pp:decide:${p.n}`)
    .setTitle(`${T().cardTitle} #${p.n}`)
    .addLabelComponents(
      new LabelBuilder().setLabel(T().decisionLabel).setStringSelectMenuComponent(new StringSelectMenuBuilder().setCustomId('decyzja').addOptions(opcje.map((o) => (o.emoji ? o : { label: o.label, value: o.value, default: o.default })))),
      pole('komentarz', T().commentLabel, { wymagane: false, max: 200, placeholder: 'np. Dodamy w przyszłym tygodniu', wartosc: p.komentarz }),
    );
}

// ───────────── PV do autora po decyzji ─────────────
async function powiadomAutora(guild, p, msgUrl) {
  if (C().dmAuthor === false || p.status === 'open') return;
  const user = await guild.client.users.fetch(p.userId).catch(() => null);
  if (!user) return;
  const dane = [
    wiersz('Propozycja', ui.code(ui.clean(p.tytul)), 'idea'),
    wiersz('Status', ui.code(T().status[p.status]), STATUS_IKONA[p.status]),
    p.komentarz ? wiersz('Komentarz', ui.code(p.komentarz), 'chat') : null,
  ].filter(Boolean);
  const karta = ui.panel({
    title: T().dmTitle,
    blocks: [[linia('idea', ui.fill(T().dmP1, { marka: ui.marka() })), '', ...dane].join('\n')],
    rows: msgUrl ? [ui.buttons(ui.linkButton(msgUrl, T().see, ce('search')))] : [],
    footer: T().title,
  });
  await user.send(karta).catch(() => {}); // zamknięte PV – trudno
}

// ───────────── obsługa pp:* ─────────────
async function handle(interaction) {
  const [, akcja, nr] = interaction.customId.split(':');
  const d = D();
  const uid = interaction.user.id;

  if (akcja === 'new') {
    if (!mozeDodac(interaction.member)) return interaction.reply(ui.notice(T().onlyClients, 'err'));
    const za = (d.last?.[uid] || 0) + (C().cooldownMin ?? 30) * 60;
    if (za > ui.now() && !ids.isStaff(interaction.member) && !ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(ui.fill(T().cooldown, { czas: ui.ts(za, 'R') }), 'info'));
    return interaction.showModal(okienko());
  }

  if (akcja === 'modal') {
    if (!mozeDodac(interaction.member)) return interaction.reply(ui.notice(T().onlyClients, 'err'));
    await interaction.deferReply({ flags: ui.EPH });
    const p = {
      n: (d.counter || 0) + 1,
      userId: uid,
      tag: interaction.user.username,
      avatar: interaction.user.displayAvatarURL({ extension: 'png', size: 256 }),
      tytul: String(interaction.fields.getTextInputValue('tytul') || '').trim().slice(0, 80),
      opis: String(interaction.fields.getTextInputValue('opis') || '').trim().slice(0, 800),
      za: [],
      przeciw: [],
      status: 'open',
      at: ui.now(),
    };
    const chId = ids.channelId('ideas');
    const ch = (chId && (await interaction.guild.channels.fetch(chId).catch(() => null))) || interaction.channel;
    const msg = await ch.send(buildKarta(p)).catch((e) => console.error('⚠️ Propozycja:', e.message));
    if (!msg) return interaction.editReply(ui.forEdit(ui.notice(config.texts.errors.generic, 'err')));
    p.channelId = ch.id;
    p.messageId = msg.id;
    d.counter = p.n;
    d.list = [...d.list, p].slice(-2000);
    d.last = { ...(d.last || {}), [uid]: p.at };
    zapisz();
    registry.przyklej(ch, 'ideas', C().stickyDelay ?? 3);
    await interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().sent, { kanal: `<#${ch.id}>` }), 'ok')));
    return log(interaction.guild, 'Nowa Propozycja', [
      ui.row(ui.e('list'), 'Numer', ui.code(`#${p.n}`)),
      ui.row(ui.e('user'), 'Kto', `<@${uid}> ${ui.code(p.tag)}`),
      ui.row(ui.e('idea'), 'Tytuł', ui.code(p.tytul)),
    ]);
  }

  const p = znajdz(nr);
  if (!p) return interaction.reply(ui.notice(T().gone, 'err'));

  // głos: drugi klik w to samo = cofnięcie, klik w drugie = zmiana głosu
  if (akcja === 'up' || akcja === 'down') {
    if (p.status !== 'open') return interaction.reply(ui.notice(T().closed, 'info'));
    const [moje, drugie] = akcja === 'up' ? ['za', 'przeciw'] : ['przeciw', 'za'];
    p[drugie] = p[drugie].filter((x) => x !== uid);
    p[moje] = p[moje].includes(uid) ? p[moje].filter((x) => x !== uid) : [...p[moje], uid];
    zapisz();
    return interaction.update(ui.forEdit(buildKarta(p)));
  }

  if (akcja === 'admin') {
    if (!ids.isStaff(interaction.member) && !ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(T().noPerm, 'err'));
    return interaction.showModal(okienkoDecyzji(p));
  }

  if (akcja === 'decide') {
    if (!ids.isStaff(interaction.member) && !ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(T().noPerm, 'err'));
    await interaction.deferReply({ flags: ui.EPH });
    const decyzja = interaction.fields.getStringSelectValues('decyzja')?.[0] || 'open';
    const ch = await interaction.guild.channels.fetch(p.channelId).catch(() => null);
    const msg = ch && (await ch.messages.fetch(p.messageId).catch(() => null));
    if (decyzja === 'del') {
      d.list = d.list.filter((x) => x !== p); // całkiem znika z bazy
      zapisz();
      if (msg) await msg.delete().catch(() => {});
      await interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().deleted, { n: p.n }), 'ok')));
      return log(interaction.guild, 'Usunięta Propozycja', [ui.row(ui.e('list'), 'Numer', ui.code(`#${p.n}`)), ui.row(ui.e('shield'), 'Kto', `<@${uid}>`)]);
    }
    const byla = p.status;
    p.status = ['accepted', 'rejected', 'open'].includes(decyzja) ? decyzja : 'open';
    p.by = p.status === 'open' ? null : uid;
    p.komentarz = String(interaction.fields.getTextInputValue('komentarz') || '').trim().slice(0, 200) || null;
    zapisz();
    if (msg) await msg.edit(ui.forEdit(buildKarta(p))).catch(() => {});
    const url = `https://discord.com/channels/${interaction.guild.id}/${p.channelId}/${p.messageId}`;
    if (byla !== p.status) await powiadomAutora(interaction.guild, p, msg ? url : null);
    await interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().decided, { n: p.n, status: ui.code(T().status[p.status]) }), 'ok')));
    return log(interaction.guild, 'Decyzja Propozycji', [
      ui.row(ui.e('list'), 'Numer', ui.code(`#${p.n}`)),
      ui.row(ui.e('refresh'), 'Status', ui.code(T().status[p.status])),
      ui.row(ui.e('shield'), 'Kto', `<@${uid}>`),
    ]);
  }
  return null;
}

// wiadomość na kanale propozycji (np. ktoś z ekipy coś napisał) → panel wraca na dół
function onMessage(msg) {
  if (msg.author?.bot || !msg.channelId || msg.channelId !== ids.channelId('ideas')) return;
  registry.przyklej(msg.channel, 'ideas', C().stickyDelay ?? 3);
}

module.exports = { buildPanel, buildKarta, handle, onMessage };
