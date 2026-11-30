// 🎫 TICKETY – panel z kategoriami → formularz → prywatny kanał.
// Support: Przejmij / Zrealizowano (zakup do panelu klienta + auto-wysyłka z magazynu) / Zamknij (transkrypt).
// Przypomnienie „Halo, jesteś tam?” i auto-zamknięcie, zamknięcie po legit checku.
const { ChannelType, OverwriteType, PermissionFlagsBits, AttachmentBuilder } = require('../core/lib');
const config = require('../core/config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, link, select, ok, err, info, L, k, ph, SEP, EPH } = require('../ui/panel');
const { ez } = require('../ui/emoji');
const { nazwa } = require('../ui/stylize');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { przeslane, pobierzZdjecia } = require('../core/pliki');
const { renderTranscript, fetchAllMessages } = require('./transkrypt');

const db = store('tickety', { counter: 0, tickets: {} });
const KAT = config.tickets.categories;
const kat = (id) => KAT.find((c) => c.id === id) || KAT[0];
const VIEW = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks];

const staty = () => require('./statystyki');
const magazyn = () => require('./magazyn');
const ticket = (channelId) => {
  const t = db.data.tickets[channelId];
  return t && !t.closed ? t : null;
};
const produkt = (id) => config.items.find((x) => x.id === id) || null;

// ── panel ──
function panelTicketow() {
  return panel()
    .banner('tickets')
    .header('Tickety')
    .sep()
    .q(L('cart', '**Chcesz zakupić produkt** bądź **potrzebujesz pomocy** od __administracji__? Bądź __Twój produkt wygasł__ i chcesz go **wymienić**? Lub **coś innego**?'))
    .q(L('arrow', '**Skorzystaj** z menu __poniżej__ i wybierz odpowiednią kategorię, a my **zajmiemy się resztą**!'))
    .sep()
    .row(
      select(
        'tk:cat',
        ph('Wybierz odpowiednią kategorię...', 'ticket'),
        KAT.map((c) => ({ label: c.label, value: c.id, description: c.desc, emoji: c.emoji })),
      ),
    )
    .foot('Tickety');
}

// ── formularz ──
function formularz(catId, kategoriaProduktow) {
  const c = kat(catId);
  const tytul = `${ez(c.emoji)} ${c.label}`;
  if (c.id === 'zakup') {
    const pula = kategoriaProduktow ? config.items.filter((x) => x.cat.id === kategoriaProduktow) : config.items;
    return f.modal(
      `tk:open:zakup:${kategoriaProduktow || '0'}`,
      tytul,
      f.wybor(
        'Co kupujesz?',
        'produkt',
        pula.slice(0, 25).map((x) => ({
          label: x.name,
          value: x.id,
          description: `${u.money(x.price)}${x.stock ? ` • na stanie: ${magazyn().stan(x.id)} szt.` : ''}`,
          emoji: x.cat.emoji,
        })),
      ),
      f.pole('Ilość', 'ilosc', { max: 4, wartosc: '1' }),
      f.wybor(
        'Jak płacisz?',
        'platnosc',
        config.payments.map((p) => ({ label: `${p.name} (prowizja ${p.fee})`, value: p.name, emoji: p.emoji })),
      ),
      f.pole('Uwagi (opcjonalnie)', 'uwagi', { dlugie: true, max: 500, wymagane: false, placeholder: 'np. konto na maila, region, pytanie…' }),
    );
  }
  if (c.id === 'wymiana') {
    return f.modal(
      `tk:open:wymiana:0`,
      tytul,
      f.pole('Jaki produkt i kiedy kupiony?', 'zamowienie', { max: 150, placeholder: 'np. Netflix Premium 1M, 20.11' }),
      f.pole('Co się stało?', 'opis', { dlugie: true, max: 1000, placeholder: 'np. Konto się wylogowało i nie da się zalogować' }),
      f.zdjecia('Screen (opcjonalnie)', 'zdjecia', { max: 4 }),
    );
  }
  return f.modal(`tk:open:${c.id}:0`, tytul, f.pole('Opisz sprawę', 'opis', { dlugie: true, max: 1000, placeholder: 'Napisz, w czym możemy pomóc 🙂' }));
}

async function blokada(userId) {
  const otwarte = [];
  for (const t of Object.values(db.data.tickets).filter((x) => !x.closed && x.ownerId === userId)) {
    if (await client.channels.fetch(t.channelId).catch(() => null)) otwarte.push(t);
    else {
      t.closed = true;
      db.save();
    }
  }
  if (otwarte.length >= (config.tickets.maxOpen || 1)) return `Spokojnie, **już masz** otwarty ticket 👉 ${otwarte.map((t) => `<#${t.channelId}>`).join(', ')} – __tam__ na Ciebie czekamy!`;
  return null;
}

async function otworzFormularz(i, catId, kategoriaProduktow) {
  const powod = await blokada(i.user.id);
  if (powod) return i.reply(info(powod, 'Ticket'));
  return i.showModal(formularz(catId, kategoriaProduktow));
}

async function kategoriaTicketow(guild) {
  const id = m.kategoriaId('tickety');
  const found = id && (await guild.channels.fetch(id).catch(() => null));
  if (found) return found;
  const sup = m.rolaId('support');
  const cat = await guild.channels.create({
    name: '🎫 TICKETY',
    type: ChannelType.GuildCategory,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: client.user.id, type: OverwriteType.Member, allow: [...VIEW, PermissionFlagsBits.ManageChannels] },
      ...(sup ? [{ id: sup, type: OverwriteType.Role, allow: VIEW }] : []),
    ],
  });
  m.setup.data.categories.tickety = cat.id;
  m.setup.save();
  return cat;
}

// ── wiadomość powitalna w tickecie ──
function powitanie(t) {
  const c = kat(t.cat);
  const sup = m.rolaId('support');
  const it = t.item ? produkt(t.item) : null;
  const P = panel()
    .banner('tickets')
    .allow({ users: [t.ownerId], roles: sup ? [sup] : [] })
    .header('Ticket')
    .sep()
    .section(
      [
        L('hand', `**Siema** <@${t.ownerId}>! 👋 **Dzięki** za __zgłoszenie__.`),
        L('clock', `Support już **leci do Ciebie** – zwykle odpisujemy w __kilka minut__ ⏳${sup ? ` <@&${sup}>` : ''}`),
        L('pencil', 'W międzyczasie napisz, **czego dokładnie potrzebujesz**.'),
      ],
      t.avatar,
    )
    .sep()
    .q(
      L(c.emoji, `**Kategoria:** ${k(c.label)}`),
      it ? L('cart', `**Produkt:** ${k(it.name)}`) : null,
      it ? L('box', `**Ilość:** ${k(`${t.qty} szt.`)}`) : null,
      it ? L('money', `**Do zapłaty:** ${k(u.money(t.amount))}`) : null,
      t.payment ? L('card', `**Płatność:** ${k(t.payment)}`) : null,
      t.zamowienie ? L('search', `**Produkt / zamówienie:** ${k(t.zamowienie)}`) : null,
      t.opis ? L('pencil', `**Opis:** ${k(t.opis)}`) : null,
      t.uwagi ? L('pencil', `**Uwagi:** ${k(t.uwagi)}`) : null,
    )
    .sep()
    .q(
      L('user', `**Obsługuje:** ${t.claimedBy ? `<@${t.claimedBy}>` : k('czeka na support')}`),
      L('info', `**Status:** ${k(t.done ? 'Zrealizowane ✅' : 'W trakcie ⏳')}`),
    )
    .sep()
    .row(
      btn('tk:claim', t.claimedBy ? 'Przejęty' : 'Przejmij', 'user', 'Secondary', Boolean(t.claimedBy)),
      btn('tk:done', t.done ? 'Zrealizowane' : 'Zrealizowano', 'check', 'Success', Boolean(t.done)),
      btn('tk:close', 'Zamknij', 'lock', 'Danger'),
    )
    .row(
      select('tk:manage', ph('Zarządzaj ticketem (support)...', 'gear'), [
        { label: 'Dodaj osobę', value: 'add', description: 'Wpuść kogoś do ticketu', emoji: '➕' },
        { label: 'Usuń osobę', value: 'remove', description: 'Wyrzuć kogoś z ticketu', emoji: '➖' },
        { label: 'Wezwij klienta', value: 'summon', description: 'Wiadomość na PV z linkiem', emoji: '📩' },
        { label: 'Halo, jesteś tam?', value: 'ping', description: 'Przypomnienie + start auto-zamknięcia', emoji: '👀' },
      ]),
    );
  return P.foot(`Ticket #${u.pad(t.num)}`);
}

async function odswiez(t) {
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  if (ch && t.msgId) await ch.messages.edit(t.msgId, { ...powitanie(t).edit(), allowedMentions: { parse: [] } }).catch(() => {});
  return ch;
}

// ── tworzenie ──
async function utworz(i, catId) {
  await i.deferReply({ flags: EPH });
  const powod = await blokada(i.user.id);
  if (powod) return i.editReply(info(powod, 'Ticket'));
  const c = kat(catId);
  const t = {
    num: db.data.counter + 1,
    cat: c.id,
    ownerId: i.user.id,
    ownerTag: i.user.username,
    avatar: i.user.displayAvatarURL({ size: 256, extension: 'png' }),
    createdAt: u.now(),
    lastMsg: u.now(),
    claimedBy: null,
    done: false,
    added: [],
  };
  if (c.id === 'zakup') {
    const it = produkt(f.wybrane(i, 'produkt')[0]);
    const qty = Math.max(1, Math.min(999, parseInt(f.tekst(i, 'ilosc'), 10) || 0));
    if (!it) return i.editReply(err('Ups, coś tu nie gra 😅 – wybierz __produkt__ z listy.'));
    if (!parseInt(f.tekst(i, 'ilosc'), 10)) return i.editReply(err('Ups, coś tu nie gra 😅 – ilość wpisz jako __liczbę__, np. `1`.'));
    Object.assign(t, { item: it.id, qty, amount: Math.round(it.price * qty * 100) / 100, payment: f.wybrane(i, 'platnosc')[0] || '', uwagi: f.tekst(i, 'uwagi') });
  } else Object.assign(t, { zamowienie: f.tekst(i, 'zamowienie'), opis: f.tekst(i, 'opis') });

  const guild = i.guild;
  const parent = await kategoriaTicketow(guild).catch((e) => console.error('Kategoria ticketów:', e.message));
  const sup = m.rolaId('support');
  const channel = await guild.channels
    .create({
      name: `${ez(c.emoji)}・${c.id}-${u.slug(i.user.username)}`,
      type: ChannelType.GuildText,
      ...(parent ? { parent: parent.id } : {}),
      topic: `${c.label} • ${i.user.username} (${i.user.id}) • Ticket #${u.pad(t.num)}`,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
        { id: client.user.id, type: OverwriteType.Member, allow: [...VIEW, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages] },
        { id: i.user.id, type: OverwriteType.Member, allow: VIEW },
        ...(sup ? [{ id: sup, type: OverwriteType.Role, allow: [...VIEW, PermissionFlagsBits.ManageMessages] }] : []),
      ],
    })
    .catch((e) => e);
  if (channel instanceof Error) return i.editReply(err(`Ups, **coś się wysypało** 😬 Bot potrzebuje uprawnienia __Zarządzanie kanałami__ (${k(channel.message)}).`));
  db.data.counter = t.num;
  t.channelId = channel.id;
  const msg = await channel.send(powitanie(t).msg());
  t.msgId = msg.id;
  msg.pin().catch(() => {});
  const fotki = przeslane(i, 'zdjecia');
  if (fotki.length) {
    const { files } = await pobierzZdjecia(fotki, `screen-${t.num}`, guild);
    if (files.length) await channel.send({ ...panel().q(L('search', '**Screeny** od __klienta__:')).gallery(files.map((x) => `attachment://${x.name}`)).msg(), files }).catch(() => {});
  }
  db.data.tickets[channel.id] = t;
  db.save();
  staty().dodaj('tickets');
  console.log(`🎫 Ticket #${u.pad(t.num)} (${c.label}) od ${t.ownerTag}`);
  return i.editReply(
    ok(`**Gotowe!** 🎫 Twój ticket czeka tutaj 👉 <#${channel.id}>`, 'Ticket', (P) => P.sep().row(link(`https://discord.com/channels/${guild.id}/${channel.id}`, 'Przejdź do ticketu', 'ticket'))),
  );
}

// ── zamykanie ──
function dmZamkniety(t) {
  return panel()
    .header('Ticket zamknięty')
    .sep()
    .q(
      L('hand', `**Hejka!** Twój ticket na **${nazwa()}™** został __zamknięty__.`),
      L('info', `**Powód:** ${k(t.reason || 'brak')}`),
      L('calendar', `**Otwarty:** <t:${t.createdAt}:F>`),
    )
    .q(L('arrow', 'Coś jeszcze? **Wbijaj śmiało** na serwer – **zawsze pomożemy** 😉'))
    .foot('Tickety');
}

async function zamknij(channel, t, { byId, reason, delay = 5000 }) {
  if (t.closing) return;
  t.closing = true;
  t.closedBy = byId;
  t.reason = reason || 'brak';
  t.closedAt = u.now();
  const messages = await fetchAllMessages(channel).catch(() => []);
  const html = renderTranscript({
    guild: channel.guild,
    channel,
    messages,
    ownerId: t.ownerId,
    ownerTag: t.ownerTag,
    title: `Ticket #${u.pad(t.num)}`,
    stats: [
      ['Kategoria', kat(t.cat).label],
      ['Klient', t.ownerTag],
      ['Produkt', t.item ? produkt(t.item)?.name || t.item : '—'],
      ['Status', t.done ? `Zrealizowane • ${u.money(t.amount)}` : 'Niezrealizowane'],
    ],
    footer: `Powód zamknięcia: ${t.reason}`,
  });
  const name = `ticket-${u.pad(t.num)}.html`;
  const plik = () => new AttachmentBuilder(Buffer.from(html, 'utf8'), { name });
  t.closed = true;
  db.save();
  const user = await client.users.fetch(t.ownerId).catch(() => null);
  if (user) {
    const P = dmZamkniety(t);
    P.attach(plik());
    await user.send(P.msg()).catch(() => {});
  }
  const log = await m.kanal(channel.guild, 'logi');
  if (log) {
    const P = panel()
      .header('Ticket zamknięty')
      .sep()
      .q(
        L('user', `**Klient:** <@${t.ownerId}> (${k(t.ownerTag)})`),
        L('ticket', `**Ticket:** ${k(`#${u.pad(t.num)} • ${kat(t.cat).label}`)}`),
        L('lock', `**Zamknął:** ${t.closedBy === client.user.id ? k('bot (automatycznie)') : `<@${t.closedBy}>`}`),
        L('info', `**Powód:** ${k(t.reason)}`),
        t.done ? L('money', `**Zrealizowane:** ${k(u.money(t.amount))}`) : null,
      );
    P.attach(plik());
    await log.send(P.foot('Logi').msg()).catch(() => {});
  }
  console.log(`🔒 Ticket #${u.pad(t.num)} zamknięty (${t.reason})`);
  setTimeout(() => channel.delete(`Ticket #${u.pad(t.num)} zamknięty`).catch(() => {}), delay);
}

// „Halo, jesteś tam?” + auto-zamknięcie (co 30 s z harmonogramu)
async function wiadomoscHalo(ch, t) {
  const kiedy = u.now() + (config.tickets.closeAfterReminderHours || 2) * 3600;
  t.reminded = u.now();
  db.save();
  return ch
    .send(
      panel()
        .allow({ users: [t.ownerId] })
        .header('Ticket')
        .sep()
        .q(L('eyes', `<@${t.ownerId}> **Halo, jesteś tam?** 👀 Jak nic nie napiszesz __<t:${kiedy}:R>__, ticket **zamknie się sam**.`))
        .foot('Tickety')
        .msg(),
    )
    .catch(() => {});
}
async function sprawdz() {
  const teraz = u.now();
  for (const t of Object.values(db.data.tickets)) {
    if (t.closed || t.closing) continue;
    const ch = await client.channels.fetch(t.channelId).catch((e) => (e.code === 10003 ? 'brak' : null));
    if (ch === 'brak') {
      t.closed = true;
      db.save();
      continue;
    }
    if (!ch) continue;
    if (!t.reminded && teraz - t.lastMsg > (config.tickets.remindAfterHours || 12) * 3600) await wiadomoscHalo(ch, t);
    else if (t.reminded && teraz - t.reminded > (config.tickets.closeAfterReminderHours || 2) * 3600) await zamknij(ch, t, { byId: client.user.id, reason: 'Brak odpowiedzi', delay: 3000 });
  }
}

// każda wiadomość w tickecie resetuje licznik do przypomnienia
function aktywnosc(msg) {
  const t = ticket(msg.channelId);
  if (!t || msg.author.bot) return;
  t.lastMsg = u.now();
  t.reminded = null;
  if (!t.claimedBy && msg.author.id !== t.ownerId && m.isStaff(msg.member)) {
    t.claimedBy = msg.author.id;
    odswiez(t);
  }
  db.save();
}

// klient wystawił legit check → ticket z realizacją zamyka się sam
async function poLegicie(msg) {
  const t = Object.values(db.data.tickets).find((x) => !x.closed && !x.closing && x.done && x.ownerId === msg.author.id);
  if (!t) return;
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  if (!ch) return;
  await ch
    .send(panel().header('Legit check').sep().q(L('check', `**Dzięki** za __legit checka__ <@${t.ownerId}>! 🧡 ${msg.url}`), L('lock', `**Zamykamy** ticket za ${k('10 s')}. Dzięki, że __wpadłeś__ – do zobaczenia! 👋`)).foot('Tickety').msg())
    .catch(() => {});
  return zamknij(ch, t, { byId: client.user.id, reason: 'Wystawiono legit check ✅', delay: 10000 });
}

// ── obsługa ──
const wTickecie = (i) => {
  const t = ticket(i.channelId);
  if (!t) i.reply(err('Ups, to **nie jest** aktywny ticket 😅'));
  return t;
};
const support = (i) => {
  if (m.isStaff(i.member)) return true;
  i.reply(err('Hola hola 😅 – to **tylko dla __administracji__**.'));
  return false;
};

module.exports = {
  id: 'tk',
  db,
  panelTicketow,
  otworzFormularz,
  kategoriaTicketow,
  sprawdz,
  aktywnosc,
  poLegicie,
  zamknij,

  selects: {
    cat: (i) => {
      i.message?.edit(panelTicketow().edit()).catch(() => {});
      return otworzFormularz(i, i.values[0]);
    },
    manage: async (i) => {
      const t = wTickecie(i);
      if (!t || !support(i)) return null;
      const v = i.values[0];
      i.message?.edit({ ...powitanie(t).edit(), allowedMentions: { parse: [] } }).catch(() => {});
      if (v === 'add' || v === 'remove') return i.showModal(f.modal(`tk:${v}m`, v === 'add' ? '➕ Dodaj osobę' : '➖ Usuń osobę', f.osoba('Osoba', 'osoba', { wymagane: true })));
      if (v === 'ping') {
        await wiadomoscHalo(i.channel, t);
        return i.reply(ok('Przypomnienie **poszło** 👀 Jak klient nie odpisze – ticket __zamknie się sam__.'));
      }
      if (v === 'summon') {
        const user = await client.users.fetch(t.ownerId).catch(() => null);
        const sent = await user
          ?.send(
            panel()
              .header('Ticket')
              .sep()
              .q(L('bell', `**Hejka!** Support **${nazwa()}™** czeka na Ciebie w __tickecie__ ${k(`#${u.pad(t.num)}`)} 👀`))
              .sep()
              .row(link(`https://discord.com/channels/${i.guildId}/${t.channelId}`, 'Przejdź do ticketu', 'ticket'))
              .foot('Tickety')
              .msg(),
          )
          .then(() => true)
          .catch(() => false);
        return i.reply(sent ? ok('Klient **dostał** wiadomość na __PV__ 📩') : err('Klient ma **zablokowane** wiadomości __prywatne__ 😕'));
      }
      return null;
    },
  },

  buttons: {
    claim: async (i) => {
      const t = wTickecie(i);
      if (!t || !support(i)) return null;
      t.claimedBy = i.user.id;
      db.save();
      await i.update({ ...powitanie(t).edit(), allowedMentions: { parse: [] } });
      return i.channel.send(panel().allow({ users: [t.ownerId] }).q(L('user', `<@${i.user.id}> **przejął** Twój ticket – od teraz __on się Tobą zajmie__ 😎`)).msg()).catch(() => {});
    },
    done: (i) => {
      const t = wTickecie(i);
      if (!t || !support(i)) return null;
      const it = t.item ? produkt(t.item) : null;
      const zMagazynu = it?.stock && magazyn().stan(it.id) > 0;
      return i.showModal(
        f.modal(
          'tk:donem',
          '✅ Zrealizowano',
          f.wybor(
            'Produkt',
            'produkt',
            config.items.slice(0, 25).map((x) => ({ label: x.name, value: x.id, description: u.money(x.price), emoji: x.cat.emoji, default: x.id === t.item })),
          ),
          f.pole('Ilość', 'ilosc', { max: 4, wartosc: String(t.qty || 1) }),
          f.pole('Kwota (PLN)', 'kwota', { max: 12, wartosc: t.amount ? t.amount.toFixed(2) : '' }),
          f.wybor('Wysłać produkt z magazynu?', 'wysylka', [
            { label: 'Tak – auto-wysyłka na PV', value: 'tak', emoji: '📦', default: Boolean(zMagazynu) },
            { label: 'Nie – wydam ręcznie', value: 'nie', emoji: '✋', default: !zMagazynu },
          ]),
        ),
      );
    },
    close: (i) => {
      const t = wTickecie(i);
      if (!t) return null;
      if (i.user.id !== t.ownerId && !m.isStaff(i.member)) return i.reply(err('Hola hola 😅 – ticket zamyka __klient__ albo **support**.'));
      return i.showModal(f.modal('tk:closem', '🔒 Zamknij ticket', f.pole('Powód (opcjonalnie)', 'powod', { max: 200, wymagane: false, placeholder: 'np. Zamówienie zrealizowane ✅' })));
    },
  },

  modals: {
    open: (i, catId) => utworz(i, catId),
    closem: async (i) => {
      const t = wTickecie(i);
      if (!t) return null;
      await i.reply(panel().q(L('lock', `**Zamykamy** ticket za ${k('5 s')}. Dzięki, że __wpadłeś__ – do zobaczenia! 👋`)).msg());
      return zamknij(i.channel, t, { byId: i.user.id, reason: f.tekst(i, 'powod') || (i.user.id === t.ownerId ? 'Zamknięty przez klienta' : 'Zamknięty przez support') });
    },
    donem: async (i) => {
      const t = wTickecie(i);
      if (!t || !support(i)) return null;
      const it = produkt(f.wybrane(i, 'produkt')[0]);
      const qty = parseInt(f.tekst(i, 'ilosc'), 10);
      const kwota = u.parseMoney(f.tekst(i, 'kwota'));
      if (!it || !qty || qty < 1) return i.reply(err('Ups, coś tu nie gra 😅 – wybierz __produkt__ i wpisz **ilość** jako liczbę.'));
      if (!kwota) return i.reply(err('Ups, coś tu nie gra 😅 – kwotę wpisz jak __25.00__.'));
      await i.deferReply();
      Object.assign(t, { done: true, doneAt: u.now(), item: it.id, qty, amount: kwota, claimedBy: t.claimedBy || i.user.id });
      db.save();
      await require('./klient').dodajZakup(i.guild, { userId: t.ownerId, amount: kwota, product: `${qty > 1 ? `${qty}x ` : ''}${it.name}`, ticket: t.num, by: i.user.id });
      staty().dodaj('done');
      staty().dodaj('obrot', kwota);
      // auto-wysyłka z magazynu
      let wysylka = null;
      if (f.wybrane(i, 'wysylka')[0] === 'tak' && it.stock) {
        const kody = magazyn().wydaj(it.id, qty, t.ownerId);
        if (kody.length) {
          const user = await client.users.fetch(t.ownerId).catch(() => null);
          const dm = await user
            ?.send(magazyn().kartaProduktu(it, kody).msg())
            .then(() => true)
            .catch(() => false);
          if (!dm) await i.channel.send(magazyn().kartaProduktu(it, kody).allow({ users: [t.ownerId] }).msg()).catch(() => {});
          wysylka = `${dm ? '📩 Produkt **wysłany** na __PV__' : '📦 PV zablokowane – produkt **wrzucony** __tutaj__'} (${k(`${kody.length} szt.`)})${kody.length < qty ? ` • ⚠️ brakło ${k(`${qty - kody.length} szt.`)} – __dowydaj ręcznie__` : ''}`;
        } else wysylka = `⚠️ **Brak** na stanie – __wydaj ręcznie__`;
      }
      const op = m.kanalId('opinie');
      const lc = m.kanalId('legit');
      await i.editReply(
        panel()
          .allow({ users: [t.ownerId] })
          .header('Zrealizowano')
          .sep()
          .q(
            L('check', `<@${t.ownerId}> **Zamówienie zrealizowane!** ✅ Dzięki za __zakup__ 🧡`),
            L('cart', `**Produkt:** ${k(`${qty}x ${it.name}`)} • **Kwota:** ${k(u.money(kwota))}`),
            wysylka ? L('box', wysylka) : null,
          )
          .q(L('star', `Będzie nam **mega miło**, jak zostawisz __opinię__${op ? ` na <#${op}>` : ''} i __legit checka__${lc ? ` na <#${lc}>` : ''}!`))
          .sep()
          .row(op ? link(`https://discord.com/channels/${i.guildId}/${op}`, 'Wystaw opinię', 'star') : null, lc ? link(`https://discord.com/channels/${i.guildId}/${lc}`, 'Legit check', 'check') : null)
          .foot('Tickety')
          .msg(),
      );
      return odswiez(t);
    },
    addm: async (i) => {
      const t = wTickecie(i);
      if (!t || !support(i)) return null;
      const user = f.wybranaOsoba(i, 'osoba');
      if (!user) return i.reply(err('Ups, wybierz __osobę__ 😅'));
      await i.channel.permissionOverwrites.edit(user.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true });
      t.added = [...new Set([...(t.added || []), user.id])];
      db.save();
      return i.reply(panel().allow({ users: [user.id] }).q(L('users', `**Dodano** <@${user.id}> do __ticketu__ 👋`)).msg());
    },
    removem: async (i) => {
      const t = wTickecie(i);
      if (!t || !support(i)) return null;
      const user = f.wybranaOsoba(i, 'osoba');
      if (!user || user.id === t.ownerId) return i.reply(err('Hola hola 😅 – klienta **nie wyrzucisz** z jego __ticketu__.'));
      await i.channel.permissionOverwrites.delete(user.id).catch(() => {});
      t.added = (t.added || []).filter((x) => x !== user.id);
      db.save();
      return i.reply(panel().q(L('users', `**Usunięto** <@${user.id}> z __ticketu__.`)).msg());
    },
  },
};
