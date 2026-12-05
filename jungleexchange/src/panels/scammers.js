// 🌿 JungleExchange ˈ OSZUŚCI – lista oszustów: karta każdego oszusta na kanale, panel zawsze na dole („Sprawdź Osobę” / „Zgłoś Oszusta”),
// licznik w nazwie kanału, ban/kick przy dodaniu i przy wejściu na serwer, ostrzeżenie w tickecie, szukanie po ID / nicku / mailu / numerze
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const counters = require('../counters.js');
const { log } = require('../logs.js');

const T = () => config.texts.scammers;
const S = () => db.load('scammers');
const zapisz = () => db.save('scammers');
const lista = () => Object.values(S().list).sort((a, b) => b.num - a.num);
const wpis = (id) => S().list[id] || null;
const czyOszust = (userId) => (userId ? lista().find((x) => x.userId === userId) || null : null);
const ID = /\b(\d{17,20})\b/;

counters.register('scammers', () => lista().length);

// szukanie: ID → dokładnie, a tekst (min. 3 znaki) → nick / tag / mail / numer / adres
function znajdz(tekst) {
  const q = String(tekst || '').trim();
  const id = ID.exec(q)?.[1];
  if (id) return lista().filter((x) => x.userId === id);
  const n = q.toLowerCase().replace(/^@/, '');
  if (n.length < 3) return [];
  return lista().filter((x) => [x.tag, x.nick, x.dane].some((v) => v && String(v).toLowerCase().includes(n)));
}

// ───────────── panel (zawsze na dole kanału) ─────────────
function buildScammersPanel() {
  const ostatni = lista()[0];
  return ui.panel({
    title: T().title,
    blocks: [
      ui.quote(ui.e('ban'), T().p1),
      [ui.row(ui.e('users'), 'Na Liście', ui.code(ui.odm(lista().length, 'osoba', 'osoby', 'osób'))), ostatni ? ui.row(ui.e('time'), 'Ostatnio Dodany', ui.ts(ostatni.at, 'R')) : null].filter(Boolean).join('\n'),
      ui.cta(T().cta),
    ],
    rows: [
      ui.select('sc:menu', T().placeholder, [
        { label: 'Sprawdź Osobę', value: 'check', emoji: ui.e('search') },
        { label: 'Zgłoś Oszusta', value: 'report', emoji: ui.e('warn') },
      ]),
    ],
    banner: 'oszusci',
    footer: T().footer,
  });
}
registry.register('scammers', () => buildScammersPanel());

let stickyTimer = null;
function przyklejPanel(client) {
  clearTimeout(stickyTimer);
  stickyTimer = setTimeout(async () => {
    const ch = ids.channelId('scammers') && (await client.channels.fetch(ids.channelId('scammers')).catch(() => null));
    if (!ch) return;
    const panele = db.load('panels');
    const stary = panele.scammers?.channelId === ch.id && (await ch.messages.fetch(panele.scammers.messageId).catch(() => null));
    const nowy = await ch.send(buildScammersPanel()).catch(() => null);
    if (!nowy) return;
    if (stary) await stary.delete().catch(() => {});
    panele.scammers = { channelId: ch.id, messageId: nowy.id };
    db.save('panels');
  }, (config.scammers.stickyDelay ?? 3) * 1000);
}

// ───────────── karta oszusta ─────────────
function linieKarty(x) {
  const osoba = [
    ui.sekcja(ui.e('user'), 'Informacje O Oszuście:'),
    x.userId ? ui.listRow('Ping', `<@${x.userId}>`) : null,
    ui.listRow('TAG', ui.code(x.tag || x.nick || 'nieznany')),
    x.userId ? ui.listRow('ID Użytkownika', ui.code(x.userId)) : null,
  ].filter(Boolean);
  const szczegoly = [
    ui.sekcja(ui.e('info'), 'Szczegóły:'),
    ui.listRow('Numer Na Liście', ui.code(`#${x.num}`)),
    x.kwota ? ui.listRow('Na Ile Oszukał', ui.code(x.kwota)) : null,
    x.dane ? ui.listRow('Mail / Numer / Adres', ui.code(x.dane)) : null,
    ui.listRow('Dodano', ui.ts(x.at, 'R')),
  ].filter(Boolean);
  return { osoba: osoba.join('\n'), szczegoly: `${szczegoly.join('\n')}\n${ui.quote(ui.e('pencil'), '**Co Zrobił:**')}\n\`\`\`\n${String(x.powod || '—').replace(/```/g, 'ˋˋˋ').slice(0, 900)}\n\`\`\`` };
}
function buildKarta(x) {
  const { osoba, szczegoly } = linieKarty(x);
  return ui.panel({
    title: T().cardTitle,
    blocks: [ui.quote(ui.e('warn'), '**Uważaj** na tę osobę - __nie wymieniaj__ z nią **niczego**!'), x.avatar ? { text: osoba, thumbnail: x.avatar } : osoba, 'sep', szczegoly],
    footer: T().footer,
  });
}

// ban / kick wg configu – zwraca opis do komunikatów
async function ukarz(guild, userId, powod) {
  const akcja = config.scammers.action;
  if (!userId || akcja === 'nic') return 'zostaje na serwerze (akcja: `nic`)';
  if (akcja === 'ban') {
    const ok = await guild.members
      .ban(userId, { reason: `Lista oszustów: ${String(powod || '').slice(0, 200)}` })
      .then(() => true)
      .catch(() => false);
    return ok ? 'dostał **bana** 🔨 (nie wejdzie już na serwer)' : 'bana **nie dało się dać** - sprawdź uprawnienia bota';
  }
  const m = await guild.members.fetch(userId).catch(() => null);
  if (!m) return 'nie ma go na serwerze';
  return (await m.kick(`Lista oszustów: ${String(powod || '').slice(0, 200)}`).then(() => true).catch(() => false)) ? 'został **wyrzucony** z serwera 👢' : '**nie dało się** go wyrzucić - sprawdź uprawnienia bota';
}

// ───────────── dodawanie i usuwanie ─────────────
async function dodaj(guild, { userId = null, nick = '', powod = '', kwota = '', dane = '', by, reporterId = null, ticketId = null }) {
  const u = userId ? await guild.client.users.fetch(userId).catch(() => null) : null;
  const d = S();
  d.counter += 1;
  const x = {
    id: `${Date.now().toString(36)}${d.counter}`,
    num: d.counter,
    userId: userId || null,
    tag: u?.username || nick || null,
    nick: nick || null,
    avatar: u ? u.displayAvatarURL({ extension: 'png', size: 256 }) : null,
    powod: String(powod || '').slice(0, 900),
    kwota: String(kwota || '').slice(0, 40) || null,
    dane: String(dane || '').slice(0, 200) || null,
    by,
    reporterId,
    ticketId,
    at: ui.now(),
    messageId: null,
  };
  d.list[x.id] = x;
  zapisz();
  // karta na kanale + panel z powrotem na dół + licznik w nazwie
  const ch = config.scammers.postCards && ids.channelId('scammers') && (await guild.channels.fetch(ids.channelId('scammers')).catch(() => null));
  if (ch) {
    const msg = await ch.send(buildKarta(x)).catch((e) => console.error('⚠️ Karta oszusta:', e.message));
    if (msg) {
      x.messageId = msg.id;
      x.channelId = ch.id;
      zapisz();
    }
    przyklejPanel(guild.client);
  } else await registry.refresh(guild.client, 'scammers');
  counters.odswiez(guild.client, 'scammers');
  const akcja = await ukarz(guild, x.userId, x.powod);
  await log(guild, 'Nowy Oszust Na Liście', [
    ui.row(ui.e('ban'), 'Numer', ui.code(`#${x.num}`)),
    ui.row(ui.e('user'), 'Oszust', `${x.userId ? `<@${x.userId}> ` : ''}${ui.code(x.tag || 'nieznany')}`),
    reporterId ? ui.row(ui.e('warn'), 'Zgłosił', `<@${reporterId}>`) : null,
    ticketId ? ui.row(ui.e('ticket'), 'Ticket', ui.code(ticketId)) : null,
    ui.row(ui.e('hammer'), 'Akcja', akcja),
    ui.row(ui.e('claim'), 'Dodał', `<@${by}>`),
  ].filter(Boolean));
  return { ...x, akcja };
}

// wspólne dla /oszust dodaj i przycisku w tickecie: sprawdza pola i odpisuje
async function dodajZFormularza(interaction, { id, nick, powod, kwota, dane, reporterId = null, ticketId = null }) {
  const userId = id ? ID.exec(id)?.[1] : null;
  if (id && !userId) {
    await interaction.reply(ui.notice('Ups, coś tu nie gra 😅 - **ID** to __17-20 cyfr__ (PPM na osobę → Kopiuj ID).', 'err'));
    return null;
  }
  if (!userId && !nick) {
    await interaction.reply(ui.notice('Wpisz **ID** albo __nick__ oszusta - bez tego nie da się go __znaleźć__ 🤔', 'err'));
    return null;
  }
  const jest = userId && czyOszust(userId);
  if (jest) {
    await interaction.reply(ui.notice(`Ta osoba **już jest** na liście jako ${ui.code(`#${jest.num}`)} ✅`, 'info'));
    return null;
  }
  await interaction.deferReply({ flags: ui.EPH });
  const x = await dodaj(interaction.guild, { userId, nick, powod, kwota, dane, by: interaction.user.id, reporterId, ticketId });
  await interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().added, { akcja: `${ui.code(`#${x.num}`)} ${x.akcja}` }), 'ok')));
  return x;
}

async function usun(guild, tekst, by) {
  const q = String(tekst || '').trim().replace(/^#/, '');
  const x = /^\d{1,6}$/.test(q) ? lista().find((y) => y.num === Number(q)) : znajdz(q)[0];
  if (!x) return null;
  delete S().list[x.id];
  zapisz();
  if (x.messageId) {
    const ch = await guild.channels.fetch(x.channelId).catch(() => null);
    const msg = ch && (await ch.messages.fetch(x.messageId).catch(() => null));
    if (msg) await msg.delete().catch(() => {});
  }
  if (x.userId && config.scammers.action === 'ban') await guild.bans.remove(x.userId, 'Usunięty z listy oszustów').catch(() => {});
  await registry.refresh(guild.client, 'scammers');
  counters.odswiez(guild.client, 'scammers');
  await log(guild, 'Usunięty Z Listy Oszustów', [ui.row(ui.e('ban'), 'Numer', ui.code(`#${x.num}`)), ui.row(ui.e('user'), 'Osoba', `${x.userId ? `<@${x.userId}> ` : ''}${ui.code(x.tag || 'nieznany')}`), ui.row(ui.e('claim'), 'Usunął', `<@${by}>`)]);
  return x;
}

// oszust z listy wchodzi na serwer → ban / kick + alert w logach
async function onJoin(member) {
  const x = czyOszust(member.id);
  if (!x) return false;
  const akcja = await ukarz(member.guild, member.id, x.powod);
  await log(member.guild, 'Oszust Na Serwerze!', [ui.quote(ui.e('warn'), ui.fill(T().joinAlert, { akcja })), ui.row(ui.e('user'), 'Osoba', `<@${member.id}> ${ui.code(member.user?.username || member.id)}`), ui.row(ui.e('ban'), 'Numer Na Liście', ui.code(`#${x.num}`))]);
  return true;
}

// ───────────── sprawdzanie (prywatnie) ─────────────
function buildWynik(q) {
  const wyniki = znajdz(q);
  if (!wyniki.length)
    return ui.panel({ title: 'Sprawdzanie', blocks: [ui.quote(ui.e('ok'), T().clean), ui.row(ui.e('search'), 'Szukałeś', ui.code(q))], footer: T().footer, ephemeral: true });
  const bloki = [ui.quote(ui.e('warn'), T().found)];
  for (const x of wyniki.slice(0, 3)) {
    const { osoba, szczegoly } = linieKarty(x);
    bloki.push('sep', x.avatar ? { text: osoba, thumbnail: x.avatar } : osoba, szczegoly);
  }
  if (wyniki.length > 3) bloki.push(ui.quote(ui.e('info'), `**I jeszcze** ${ui.code(wyniki.length - 3)} - wpisz __dokładniej__, kogo szukasz.`));
  return ui.panel({ title: 'Sprawdzanie', blocks: bloki, footer: T().footer, ephemeral: true });
}
function buildLista() {
  const l = lista();
  return ui.panel({
    title: 'Lista Oszustów',
    blocks: [l.length ? l.slice(0, 20).map((x) => ui.quote(ui.e('ban'), `${ui.code(`#${x.num}`)} ${x.userId ? `<@${x.userId}> ` : ''}${ui.code(x.tag || 'nieznany')} . ${ui.ts(x.at, 'R')}`)).join('\n') : ui.quote(ui.e('ok'), '**Lista** jest __pusta__ - oby tak zostało! 💚')],
    footer: T().footer,
    ephemeral: true,
  });
}

// ───────────── interakcje sc:* ─────────────
async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja === 'menu') {
    const v = interaction.values[0];
    if (v === 'check') {
      await interaction.showModal(
        new ModalBuilder()
          .setCustomId('sc:checkm')
          .setTitle('Sprawdź Osobę')
          .addLabelComponents(
            new LabelBuilder()
              .setLabel('Kogo sprawdzić?')
              .setDescription('ID, nick, mail PayPal, numer albo adres portfela')
              .setTextInputComponent(new TextInputBuilder().setCustomId('kto').setStyle(TextInputStyle.Short).setRequired(true).setMinLength(3).setMaxLength(100).setPlaceholder('np. 123456789012345678 albo nick')),
          ),
      );
    } else if (v === 'report') await require('./tickets.js').openTicketModal(interaction, 'oszust');
    return registry.reset(interaction, 'scammers');
  }
  if (akcja === 'checkm') return interaction.reply(buildWynik(interaction.fields.getTextInputValue('kto')));
  return null;
}

module.exports = { lista, wpis, czyOszust, znajdz, dodaj, dodajZFormularza, usun, onJoin, ukarz, buildScammersPanel, buildKarta, buildWynik, buildLista, handle };
