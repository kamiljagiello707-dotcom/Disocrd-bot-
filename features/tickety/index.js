// Funkcja: Tickety – panel, formularze (też zakupy ze sklepu), prywatny kanał, obsługa,
// potwierdzanie zamówień, logi i transkrypt.
const { MessageFlags } = require('discord.js');
const config = require('../../config');
const db = require('../../database');
const shop = require('../../database/shop');
const f = require('../../utils/format');
const { ensurePanel } = require('../../utils/panels');
const { missingBotPermissions } = require('../../utils/permissions');
const { replies, staff, sendTo, resetMessage } = require('../../utils/feature');
const service = require('./service');
const views = require('./views');
const { buildTranscript } = require('./transcript');

const { TITLE } = views;
const { err, ok } = replies(TITLE);
const cfg = () => config.tickets;
const avatarOf = (user) => user.displayAvatarURL?.({ size: 128, extension: 'png' });

/**
 * Otwiera formularz zgłoszenia – używane przez panel ticketów i inne funkcje (sklep, regulamin,
 * blacklista, zaproszenia, partnerstwa). Zwraca true, gdy formularz został pokazany.
 */
async function startTicket(interaction, catId, prefill = {}) {
  if (!interaction.inGuild()) { await err(interaction, 'Zgłoszenie możesz otworzyć tylko na serwerze.'); return false; }
  const cat = service.category(catId);
  if (!cat) { await err(interaction, 'Ta kategoria już nie istnieje. Wybierz inną z listy.'); return false; }

  const banned = shop.blacklistEntry(interaction.user.id);
  if (banned && !cat.allowBlacklisted) {
    await err(interaction, `Jesteś na **blacklistcie** (powód: __${f.esc(banned.reason)}__). Możesz się od niej odwołać.`);
    return false;
  }
  const open = service.openTicketsOf(interaction.user.id);
  if (open.length >= cfg().maxOpenPerUser) {
    await err(interaction, `Masz już otwarte zgłoszenie: <#${open[0].channelId}>. Dokończ je, zanim otworzysz nowe.`);
    return false;
  }
  const parent = cfg().categoryId ? interaction.guild.channels.cache.get(cfg().categoryId) : null;
  const missing = missingBotPermissions(parent ?? interaction.guild, ['ManageChannels', 'ViewChannel', 'SendMessages']);
  if (missing.length) { await err(interaction, `Bot nie ma uprawnień: **${missing.join(', ')}**. Przekaż to administracji.`); return false; }

  await interaction.showModal(views.formModal(cat, prefill));
  return true;
}

async function open(interaction) {
  await startTicket(interaction, interaction.values[0]);
  return resetMessage(interaction, views.panel(interaction.guild));
}

function readValues(interaction, cat) {
  return Object.fromEntries(cat.fields.map((fl) => [
    fl.id,
    fl.type === 'payment' ? interaction.fields.getStringSelectValues(fl.id)?.[0] ?? '' : interaction.fields.getTextInputValue(fl.id) ?? '',
  ]));
}

async function form(interaction, [catId]) {
  const cat = service.category(catId);
  if (!cat) return err(interaction, 'Ta kategoria już nie istnieje. Wybierz inną z panelu.');
  if (shop.isBlacklisted(interaction.user.id) && !cat.allowBlacklisted) return err(interaction, 'Jesteś na **blacklistcie** – nie możesz otworzyć tego zgłoszenia.');

  const values = readValues(interaction, cat);
  const reported = cat.reportUser ? interaction.fields.getSelectedUsers('osoba')?.first() : null;
  const problem = service.validateForm(cat, values, { reportedId: reported?.id, reporterId: interaction.user.id, reportedIsBot: reported?.bot });
  if (problem) return err(interaction, problem);

  // Ponowne sprawdzenie i rezerwacja bez await pomiędzy – podwójne wysłanie formularza nie otworzy dwóch ticketów.
  const openList = service.openTicketsOf(interaction.user.id);
  if (openList.length >= cfg().maxOpenPerUser) return err(interaction, `Masz już otwarte zgłoszenie: <#${openList[0].channelId}>.`);
  const pendingKey = `pending-${interaction.user.id}`;
  service.saveTicket({ channelId: pendingKey, userId: interaction.user.id, status: 'pending' });

  const priorityId = cat.priority === false ? null : interaction.fields.getStringSelectValues('priorytet')?.[0];
  let ticket;
  let channel;
  try {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const number = service.nextNumber();
    channel = await service.createChannel(interaction.guild, { cat, number, user: interaction.user });
    ticket = {
      channelId: channel.id, number, userId: interaction.user.id, category: cat.id,
      priority: service.priority(priorityId).id, fields: values, reportedId: reported?.id ?? null,
      claimedBy: null, members: [], status: 'open', createdAt: Date.now(),
    };
    service.saveTicket(ticket); // zapis przed zwolnieniem rezerwacji
  } catch (e) {
    console.error('[tickety] Nie udało się utworzyć kanału:', e);
    return err(interaction, 'Nie udało się utworzyć kanału. Sprawdź, czy bot ma uprawnienie **Zarządzanie kanałami**, i spróbuj ponownie.');
  } finally {
    db.delete(`tickety:ticket:${pendingKey}`);
  }

  const pings = [{ user: ticket.userId }, ...config.roles.staff.map((role) => ({ role }))];
  const message = await channel.send(views.ticketMessage(interaction.guild, ticket, { avatar: avatarOf(interaction.user), pings }));
  ticket.messageId = message.id;
  service.saveTicket(ticket);

  await sendTo(interaction.client, cfg().logChannelId, views.logOpen(interaction.guild, ticket));
  return ok(interaction, `Utworzono zgłoszenie **#${f.pad(ticket.number)}**: <#${channel.id}>.`);
}

// ── Zarządzanie ────────────────────────────────────────────────────────
function ticketView(interaction, ticket) {
  const author = interaction.guild.members.cache.get(ticket.userId)?.user ?? interaction.client.users.cache.get(ticket.userId);
  return views.ticketMessage(interaction.guild, ticket, { avatar: author ? avatarOf(author) : undefined });
}

async function refreshTicketMessage(interaction, ticket) {
  const channel = interaction.guild.channels.cache.get(ticket.channelId);
  const message = ticket.messageId ? await channel?.messages?.fetch(ticket.messageId).catch(() => null) : null;
  await message?.edit(ticketView(interaction, ticket)).catch(() => {});
}

async function manage(interaction) {
  const ticket = service.getTicket(interaction.channelId);
  const action = interaction.values[0];
  if (!ticket || ticket.status === 'closed') return err(interaction, 'To zgłoszenie już nie istnieje.');
  const isStaff = staff(interaction.member);
  const done = () => resetMessage(interaction, ticketView(interaction, ticket));

  if (action !== 'close' && !isStaff) { await err(interaction, 'Ta opcja jest tylko dla obsługi.'); return done(); }

  if (action === 'claim') {
    if (ticket.claimedBy) { await err(interaction, `To zgłoszenie obsługuje już <@${ticket.claimedBy}>.`); return done(); }
    const updated = service.updateTicket(ticket.channelId, (t) => ({ ...t, claimedBy: interaction.user.id }));
    await interaction.update(ticketView(interaction, updated));
    return interaction.channel.send(views.notice(interaction.guild, [f.line(':support:', `<@${interaction.user.id}> zajmuje się tym zgłoszeniem.`)]));
  }
  if (action === 'confirm') {
    if (ticket.orderId) { await err(interaction, 'Zamówienie z tego zgłoszenia jest już potwierdzone.'); return done(); }
    await interaction.showModal(views.confirmModal(ticket));
    return done();
  }
  if (action === 'add' || action === 'remove') {
    await interaction.showModal(views.memberModal(action, ticket.channelId));
    return done();
  }
  if (action === 'close') {
    if (interaction.user.id !== ticket.userId && !isStaff) { await err(interaction, 'Zgłoszenie może zamknąć tylko jego autor albo obsługa.'); return done(); }
    if (ticket.status === 'closing') { await err(interaction, 'To zgłoszenie jest już zamykane.'); return done(); }
    await interaction.showModal(views.closeModal(ticket.channelId));
    return done();
  }
  return err(interaction, 'Nieznana opcja. Wybierz inną z listy.');
}

async function confirm(interaction, [channelId]) {
  const ticket = service.getTicket(channelId);
  if (!ticket || ticket.status !== 'open') return err(interaction, 'To zgłoszenie jest zamknięte albo nie istnieje.');
  if (!staff(interaction.member)) return err(interaction, 'Ta opcja jest tylko dla obsługi.');
  if (ticket.orderId) return err(interaction, 'Zamówienie z tego zgłoszenia jest już potwierdzone.');

  const productName = interaction.fields.getTextInputValue('produkt').trim();
  const qtyText = interaction.fields.getTextInputValue('ilosc').trim();
  const amount = service.parseAmount(interaction.fields.getTextInputValue('kwota'));
  const methodId = interaction.fields.getStringSelectValues('metoda')?.[0];
  if (!/^\d{1,3}$/.test(qtyText) || Number(qtyText) < 1) return err(interaction, 'Ilość musi być liczbą od 1 do 999.');
  if (amount === null || amount <= 0) return err(interaction, 'Wpisz poprawną kwotę, np. `19,99`.');
  if (!shop.method(methodId)) return err(interaction, 'Wybierz metodę płatności z listy.');

  // Blokada podwójnego potwierdzenia przed pierwszym await.
  service.updateTicket(channelId, (t) => ({ ...t, orderId: 'pending' }));
  const order = shop.addOrder({
    clientId: ticket.userId, sellerId: interaction.user.id, product: productName,
    productId: shop.productByName(productName)?.id ?? null, qty: Number(qtyText), amount, method: methodId, ticketNumber: ticket.number,
  });
  const updated = service.updateTicket(channelId, (t) => ({ ...t, orderId: order.id }));

  await require('../panelklienta/service').applyClientRank(interaction.guild, ticket.userId);
  const channel = interaction.guild.channels.cache.get(channelId) ?? interaction.channel;
  await channel.send(views.orderConfirmed(interaction.guild, order));
  await refreshTicketMessage(interaction, updated);
  return ok(interaction, `Zapisano zamówienie: **${f.esc(productName)}** za __${f.money(amount)}__.`);
}

async function memberChange(interaction, [channelId], action) {
  const ticket = service.getTicket(channelId);
  if (!ticket || ticket.status !== 'open') return err(interaction, 'To zgłoszenie jest zamknięte albo nie istnieje.');
  if (!staff(interaction.member)) return err(interaction, 'Ta opcja jest tylko dla obsługi.');

  const user = interaction.fields.getSelectedUsers('osoba')?.first();
  if (!user) return err(interaction, 'Wybierz osobę z listy.');
  if (user.bot) return err(interaction, 'Botów nie można dodawać ani usuwać ze zgłoszeń.');
  if (user.id === ticket.userId) return err(interaction, action === 'add' ? 'To autor zgłoszenia – ma już dostęp.' : 'Nie można usunąć autora zgłoszenia.');

  const channel = interaction.guild.channels.cache.get(channelId) ?? interaction.channel;
  if (missingBotPermissions(channel, ['ManageRoles']).length) return err(interaction, 'Bot nie może zmieniać uprawnień tego kanału. Przekaż to administracji.');

  const has = ticket.members.includes(user.id);
  if (action === 'add') {
    if (has) return err(interaction, `<@${user.id}> ma już dostęp do zgłoszenia.`);
    await service.addMember(channel, user.id);
    service.updateTicket(channelId, (t) => ({ ...t, members: [...t.members, user.id] }));
  } else {
    if (!has) return err(interaction, `<@${user.id}> nie został(a) dodany(-a) do tego zgłoszenia.`);
    await service.removeMember(channel, user.id);
    service.updateTicket(channelId, (t) => ({ ...t, members: t.members.filter((id) => id !== user.id) }));
  }

  await channel.send(views.notice(interaction.guild, [
    f.fieldRaw(action === 'add' ? ':plus:' : ':osoby:', action === 'add' ? 'Dodano' : 'Usunięto', `<@${user.id}>`),
    f.fieldRaw(':support:', 'Przez', `<@${interaction.user.id}>`),
  ]));
  return ok(interaction, action === 'add' ? `Dodano <@${user.id}> do zgłoszenia.` : `Usunięto <@${user.id}> ze zgłoszenia.`);
}

async function close(interaction, [channelId]) {
  const ticket = service.getTicket(channelId);
  if (!ticket || ticket.status === 'closed') return err(interaction, 'To zgłoszenie już nie istnieje.');
  if (interaction.user.id !== ticket.userId && !staff(interaction.member)) return err(interaction, 'Zgłoszenie może zamknąć tylko jego autor albo obsługa.');
  if (ticket.status === 'closing') return err(interaction, 'To zgłoszenie jest już zamykane.');

  const reason = (interaction.fields.getTextInputValue('powod') || '').trim() || 'Nie podano powodu.';
  const closing = service.updateTicket(channelId, (t) => ({ ...t, status: 'closing', closedBy: interaction.user.id, closeReason: reason, closedAt: Date.now() }));

  const delay = cfg().closeDelaySeconds ?? 5;
  await interaction.reply(views.notice(interaction.guild, [
    f.line(':klodka_zamknieta:', `Zgłoszenie zostanie zamknięte ${f.ts(Date.now() + delay * 1000, 'R')}.`),
    f.field(':olowek:', 'Powód', f.esc(reason)),
  ]));

  const channel = interaction.guild.channels.cache.get(channelId) ?? interaction.channel;
  let transcript = null;
  try {
    transcript = buildTranscript(channel, await service.fetchHistory(channel));
  } catch (e) {
    console.warn('[tickety] Transkrypt:', e.message);
  }

  await sendTo(interaction.client, cfg().logChannelId, views.logClose(interaction.guild, closing, transcript));
  if (cfg().sendTranscriptDm) {
    const author = await interaction.client.users.fetch(ticket.userId).catch(() => null);
    await author?.send(views.dmClosed(interaction.guild, closing, transcript)).catch(() => {});
  }
  service.updateTicket(channelId, (t) => ({ ...t, status: 'closed' }));
  setTimeout(() => channel.delete(`Zgłoszenie #${f.pad(ticket.number)} zamknięte`).catch(() => {}), delay * 1000);
}

// Usunięty ręcznie kanał nie blokuje limitu otwartych zgłoszeń.
function channelDelete(channel) {
  const ticket = service.getTicket(channel.id);
  if (ticket && ticket.status !== 'closed') service.updateTicket(channel.id, (t) => ({ ...t, status: 'closed', closedAt: Date.now() }));
}

module.exports = {
  name: 'tickety',
  title: TITLE,
  startTicket,
  commands: [],
  interactions: {
    open, form, manage, confirm, close,
    add: (i, args) => memberChange(i, args, 'add'),
    remove: (i, args) => memberChange(i, args, 'remove'),
  },
  events: {
    botReady: (client) => ensurePanel(client, { key: 'tickety', channelId: cfg().panelChannelId, payload: views.panel }),
    channelDelete,
  },
};
