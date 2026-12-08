// Funkcja: Tickety – panel z kategoriami, formularz, prywatny kanał, obsługa, logi i transkrypt.
const { MessageFlags } = require('discord.js');
const config = require('../../config');
const db = require('../../database');
const builder = require('../../utils/messageBuilder');
const f = require('../../utils/format');
const { respond } = require('../../utils/respond');
const { ensurePanel, forMessageEdit } = require('../../utils/panels');
const { isStaff, missingBotPermissions } = require('../../utils/permissions');
const service = require('./service');
const views = require('./views');
const { buildTranscript } = require('./transcript');

const { TITLE } = views;
const cfg = () => config.tickets;
const err = (i, text) => respond(i, builder.error(i.guild, text, TITLE));
const ok = (i, text) => respond(i, builder.success(i.guild, text, TITLE));
const staff = (member) => isStaff(member, cfg().staffRoleIds);

// Po wyborze z menu odświeżamy wiadomość, żeby wybór nie zostawał zaznaczony.
async function resetMessage(interaction, payload) {
  await interaction.message?.edit(forMessageEdit(interaction.message, payload)).catch(() => {});
}

const avatarOf = (user) => user.displayAvatarURL?.({ size: 128, extension: 'png' });

// ── Otwieranie ─────────────────────────────────────────────────────────
async function open(interaction) {
  if (!interaction.inGuild()) return err(interaction, 'Zgłoszenie możesz otworzyć tylko na serwerze.');
  const cat = service.category(interaction.values[0]);
  if (!cat) return err(interaction, 'Ta kategoria już nie istnieje. Wybierz inną z listy.');

  const open = service.openTicketsOf(interaction.user.id);
  if (open.length >= cfg().maxOpenPerUser) {
    await err(interaction, `Masz już otwarte zgłoszenie: <#${open[0].channelId}>. Dokończ je, zanim otworzysz nowe.`);
    return resetMessage(interaction, views.panel(interaction.guild));
  }

  const parent = cfg().categoryId ? interaction.guild.channels.cache.get(cfg().categoryId) : null;
  const missing = missingBotPermissions(parent ?? interaction.guild, ['ManageChannels', 'ViewChannel', 'SendMessages']);
  if (missing.length) {
    await err(interaction, `Bot nie ma uprawnień: **${missing.join(', ')}**. Przekaż to administracji.`);
    return resetMessage(interaction, views.panel(interaction.guild));
  }

  await interaction.showModal(views.formModal(cat));
  return resetMessage(interaction, views.panel(interaction.guild));
}

async function form(interaction, [catId]) {
  const cat = service.category(catId);
  if (!cat) return err(interaction, 'Ta kategoria już nie istnieje. Wybierz inną z panelu.');

  const values = Object.fromEntries(cat.fields.map((fl) => [fl.id, interaction.fields.getTextInputValue(fl.id) ?? '']));
  const reported = cat.reportUser ? interaction.fields.getSelectedUsers('osoba')?.first() : null;
  const problem = service.validateForm(cat, values, {
    reportedId: reported?.id, reporterId: interaction.user.id, reportedIsBot: reported?.bot,
  });
  if (problem) return err(interaction, problem);

  // Ponowne sprawdzenie i rezerwacja bez await pomiędzy – podwójne wysłanie formularza nie otworzy dwóch ticketów.
  const open = service.openTicketsOf(interaction.user.id);
  if (open.length >= cfg().maxOpenPerUser) return err(interaction, `Masz już otwarte zgłoszenie: <#${open[0].channelId}>.`);
  const pendingKey = `pending-${interaction.user.id}`;
  service.saveTicket({ channelId: pendingKey, userId: interaction.user.id, status: 'pending' });

  const priorityId = interaction.fields.getStringSelectValues('priorytet')?.[0];
  let ticket;
  let channel;
  try {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const number = service.nextNumber();
    channel = await service.createChannel(interaction.guild, { cat, number, user: interaction.user });
    ticket = {
      channelId: channel.id,
      number,
      userId: interaction.user.id,
      category: cat.id,
      priority: service.priority(priorityId).id,
      fields: values,
      reportedId: reported?.id ?? null,
      claimedBy: null,
      members: [],
      status: 'open',
      createdAt: Date.now(),
    };
    service.saveTicket(ticket); // zapis przed zwolnieniem rezerwacji
  } catch (e) {
    console.error('[tickety] Nie udało się utworzyć kanału:', e);
    return err(interaction, 'Nie udało się utworzyć kanału. Sprawdź, czy bot ma uprawnienie **Zarządzanie kanałami**, i spróbuj ponownie.');
  } finally {
    db.delete(`tickety:ticket:${pendingKey}`);
  }

  const pings = [{ user: ticket.userId }, ...cfg().staffRoleIds.map((role) => ({ role }))];
  const message = await channel.send(views.ticketMessage(interaction.guild, ticket, { avatar: avatarOf(interaction.user), pings }));
  ticket.messageId = message.id;
  service.saveTicket(ticket);

  await sendLog(interaction.client, views.logOpen(interaction.guild, ticket));
  return ok(interaction, `Utworzono zgłoszenie **#${f.pad(ticket.number)}**: <#${channel.id}>.`);
}

async function sendLog(client, payload) {
  if (!cfg().logChannelId) return;
  const channel = await client.channels.fetch(cfg().logChannelId).catch(() => null);
  if (channel?.isTextBased?.()) await channel.send(payload).catch((e) => console.warn('[tickety] Log:', e.message));
}

// ── Zarządzanie ────────────────────────────────────────────────────────
function ticketView(interaction, ticket) {
  const author = interaction.guild.members.cache.get(ticket.userId)?.user ?? interaction.client.users.cache.get(ticket.userId);
  return views.ticketMessage(interaction.guild, ticket, { avatar: author ? avatarOf(author) : undefined });
}

async function manage(interaction) {
  const ticket = service.getTicket(interaction.channelId);
  const action = interaction.values[0];
  if (!ticket || ticket.status === 'closed') return err(interaction, 'To zgłoszenie już nie istnieje.');
  const isStaff = staff(interaction.member);

  if (action !== 'close' && !isStaff) {
    await err(interaction, 'Ta opcja jest tylko dla obsługi.');
    return resetMessage(interaction, ticketView(interaction, ticket));
  }

  if (action === 'claim') {
    if (ticket.claimedBy) {
      await err(interaction, `To zgłoszenie obsługuje już <@${ticket.claimedBy}>.`);
      return resetMessage(interaction, ticketView(interaction, ticket));
    }
    const updated = service.updateTicket(ticket.channelId, (t) => ({ ...t, claimedBy: interaction.user.id }));
    await interaction.update(ticketView(interaction, updated));
    return interaction.channel.send(views.notice(interaction.guild, [f.line(':support:', `<@${interaction.user.id}> zajmuje się tym zgłoszeniem.`)]));
  }

  if (action === 'add' || action === 'remove') {
    await interaction.showModal(views.memberModal(action, ticket.channelId));
    return resetMessage(interaction, ticketView(interaction, ticket));
  }

  if (action === 'close') {
    if (interaction.user.id !== ticket.userId && !isStaff) {
      await err(interaction, 'Zgłoszenie może zamknąć tylko jego autor albo obsługa.');
      return resetMessage(interaction, ticketView(interaction, ticket));
    }
    if (ticket.status === 'closing') {
      await err(interaction, 'To zgłoszenie jest już zamykane.');
      return resetMessage(interaction, ticketView(interaction, ticket));
    }
    await interaction.showModal(views.closeModal(ticket.channelId));
    return resetMessage(interaction, ticketView(interaction, ticket));
  }

  return err(interaction, 'Nieznana opcja. Wybierz inną z listy.');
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
  if (missingBotPermissions(channel, ['ManageRoles']).length) {
    return err(interaction, 'Bot nie może zmieniać uprawnień tego kanału. Przekaż to administracji.');
  }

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
  if (interaction.user.id !== ticket.userId && !staff(interaction.member)) {
    return err(interaction, 'Zgłoszenie może zamknąć tylko jego autor albo obsługa.');
  }
  if (ticket.status === 'closing') return err(interaction, 'To zgłoszenie jest już zamykane.');

  const reason = (interaction.fields.getTextInputValue('powod') || '').trim() || 'Nie podano powodu.';
  // Zmiana stanu przed pierwszym await – blokuje podwójne zamknięcie.
  const closing = service.updateTicket(channelId, (t) => ({
    ...t, status: 'closing', closedBy: interaction.user.id, closeReason: reason, closedAt: Date.now(),
  }));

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

  await sendLog(interaction.client, views.logClose(interaction.guild, closing, transcript));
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
  commands: [],
  interactions: {
    open,
    form,
    manage,
    add: (i, args) => memberChange(i, args, 'add'),
    remove: (i, args) => memberChange(i, args, 'remove'),
    close,
  },
  events: {
    botReady: (client) => ensurePanel(client, { key: 'tickety', channelId: cfg().panelChannelId, payload: views.panel }),
    channelDelete,
  },
};
