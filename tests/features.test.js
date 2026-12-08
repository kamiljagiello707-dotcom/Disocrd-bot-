const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

process.env.DB_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'botdb-')), 'db.json');

const { MessageFlags } = require('discord.js');
const config = require('../config');
const db = require('../database');
const { loadFeatures, collectCommands } = require('../handlers/loader');
const { createRouter } = require('../handlers/router');
const verifyService = require('../features/weryfikacja/service');
const m = require('./mocks');

const features = loadFeatures();
const route = createRouter(features, collectCommands(features));

const ephemeralReply = (i) => {
  const deferredEphemeral = i.responses.some((r) => r.type === 'defer' && r.o?.flags & MessageFlags.Ephemeral);
  const p = m.lastResponse(i);
  return p && (m.isEphemeral(p) || deferredEphemeral);
};
const lastText = (i) => m.textOf(m.lastResponse(i));

// ── Środowisko ticketów ────────────────────────────────────────────────
function ticketEnv(opts = {}) {
  db.reset();
  const guild = m.makeGuild(opts);
  const staffRole = m.makeRole(guild, 'Obsługa', 10);
  const log = m.makeChannel(guild, 'logi');
  const panelCh = m.makeChannel(guild, 'tickety');
  Object.assign(config.tickets, { logChannelId: log.id, panelChannelId: panelCh.id, categoryId: '', closeDelaySeconds: 0 });
  config.roles.staff = [staffRole.id];
  config.roles.admin = [staffRole.id];
  const author = m.makeMember(guild, m.makeUser('jan'));
  const staff = m.makeMember(guild, m.makeUser('ola'), { roles: [staffRole] });
  const stranger = m.makeMember(guild, m.makeUser('obcy'));
  guild.client.users.cache.set(author.id, author.user);
  const panelMsg = m.makeMessage(panelCh, {});
  return { guild, staffRole, log, panelCh, panelMsg, author, staff, stranger };
}

async function openTicket(env, member = env.author, cat = 'pomoc', text = { temat: 'Nie widzę kanału', opis: 'Po wejściu nie widzę kanału ogólnego.' }, extra = {}) {
  const sel = m.makeInteraction({ guild: env.guild, member, customId: 'tickety:open', values: [cat], message: env.panelMsg });
  await route(sel);
  const form = m.makeInteraction({ guild: env.guild, member, customId: `tickety:form:${cat}`, kind: 'modal', fields: { text, selects: { priorytet: ['wysoki'] }, ...extra } });
  await route(form);
  const channel = [...env.guild.channels.cache.values()].find((c) => c.options?.name?.startsWith(cat));
  return { sel, form, channel };
}

test('tickety: panel → formularz → kanał z pingami, log i odpowiedź ephemeral', async () => {
  const env = ticketEnv();
  const { sel, form, channel } = await openTicket(env);
  assert.equal(sel.modal.custom_id, 'tickety:form:pomoc');
  assert.equal(env.panelMsg.edits.length, 1, 'panel odświeżony po wyborze');
  assert.ok(channel, 'kanał utworzony');
  assert.match(channel.options.name, /^pomoc-0001-jan$/);
  const welcome = channel.sent[0];
  assert.equal(welcome.components[0].toJSON().content, `<@${env.author.id}> <@&${env.staffRole.id}>`);
  assert.match(m.textOf(welcome), /Zgłoszenie #0001/);
  assert.match(m.textOf(welcome), /\*\*Priorytet:\*\* __Wysoki__/);
  assert.equal(env.log.sent.length, 1);
  assert.ok(ephemeralReply(form));
  assert.match(lastText(form), /✅ ︲ Utworzono zgłoszenie \*\*#0001\*\*/);
});

test('tickety: limit otwartych zgłoszeń + ponowne wysłanie formularza', async () => {
  const env = ticketEnv();
  await openTicket(env);
  const sel = m.makeInteraction({ guild: env.guild, member: env.author, customId: 'tickety:open', values: ['reklamacja'], message: env.panelMsg });
  await route(sel);
  assert.equal(sel.modal, null);
  assert.match(lastText(sel), /Masz już otwarte zgłoszenie/);
  const again = m.makeInteraction({ guild: env.guild, member: env.author, customId: 'tickety:form:pomoc', kind: 'modal', fields: { text: { temat: 'abc', opis: 'x'.repeat(20) } } });
  await route(again);
  assert.match(lastText(again), /Masz już otwarte zgłoszenie/);
  assert.equal([...env.guild.channels.cache.values()].filter((c) => c.options).length, 1);
});

test('tickety: zła wartość w formularzu (zaproszenie, ilość, za krótki opis)', async () => {
  const env = ticketEnv();
  const bad = m.makeInteraction({ guild: env.guild, member: env.author, customId: 'tickety:form:partnerstwo', kind: 'modal', fields: { text: { zaproszenie: 'https://google.com', osoby: '150', opis: 'Proponuję partnerstwo serwerów.' } } });
  await route(bad);
  assert.ok(ephemeralReply(bad));
  assert.match(lastText(bad), /❌ ︲ Pole \*\*Zaproszenie na serwer\*\* musi zawierać zaproszenie/);

  const qty = m.makeInteraction({ guild: env.guild, member: env.author, customId: 'tickety:form:zakup', kind: 'modal', fields: { text: { produkt: 'Nitro Boost 1M', ilosc: 'dwa' }, selects: { metoda: ['blik'] } } });
  await route(qty);
  assert.match(lastText(qty), /Pole \*\*Ilość\*\* musi być liczbą/);

  const short = m.makeInteraction({ guild: env.guild, member: env.author, customId: 'tickety:form:pomoc', kind: 'modal', fields: { text: { temat: 'abc', opis: 'krótko' } } });
  await route(short);
  assert.match(lastText(short), /co najmniej 10 znaków/);
  assert.equal([...env.guild.channels.cache.values()].filter((c) => c.options).length, 0);

  const ok = m.makeInteraction({ guild: env.guild, member: env.author, customId: 'tickety:form:partnerstwo', kind: 'modal', fields: { text: { zaproszenie: 'discord.gg/abc123', osoby: '150', opis: 'Proponuję partnerstwo serwerów.' } } });
  await route(ok);
  assert.match(lastText(ok), /Utworzono zgłoszenie/);
});

test('tickety: brak uprawnień bota', async () => {
  const env = ticketEnv({ botPerms: ['ViewChannel', 'SendMessages'] });
  const sel = m.makeInteraction({ guild: env.guild, member: env.author, customId: 'tickety:open', values: ['pomoc'], message: env.panelMsg });
  await route(sel);
  assert.equal(sel.modal, null);
  assert.match(lastText(sel), /Bot nie ma uprawnień: \*\*Zarządzanie kanałami\*\*/);
});

test('tickety: obcy klika opcje obsługi, przejęcie i ponowne przejęcie', async () => {
  const env = ticketEnv();
  const { channel } = await openTicket(env);
  const ticketMsg = channel.messages.list[0];
  const mk = (member, value) => m.makeInteraction({ guild: env.guild, member, customId: 'tickety:manage', values: [value], channel, message: ticketMsg });

  const foreign = mk(env.stranger, 'claim');
  await route(foreign);
  assert.ok(ephemeralReply(foreign));
  assert.match(lastText(foreign), /tylko dla obsługi/);
  assert.equal(ticketMsg.edits.length, 1, 'menu zresetowane po wyborze');

  const claim = mk(env.staff, 'claim');
  await route(claim);
  assert.equal(claim.updates.length, 1);
  assert.match(m.textOf(claim.updates[0]), new RegExp(`\\*\\*Obsługuje:\\*\\* <@${env.staff.id}>`));

  const again = mk(env.staff, 'claim');
  await route(again);
  assert.match(lastText(again), /obsługuje już/);

  const closeByStranger = mk(env.stranger, 'close');
  await route(closeByStranger);
  assert.match(lastText(closeByStranger), /tylko jego autor albo obsługa/);
});

test('tickety: dodawanie/usuwanie osób (uprawnienia, duplikaty)', async () => {
  const env = ticketEnv();
  const { channel } = await openTicket(env);
  const mk = (member, action, user) => m.makeInteraction({ guild: env.guild, member, customId: `tickety:${action}:${channel.id}`, kind: 'modal', channel, fields: { users: { osoba: user } } });

  const byStranger = mk(env.stranger, 'add', env.stranger.user);
  await route(byStranger);
  assert.match(lastText(byStranger), /tylko dla obsługi/);

  const add = mk(env.staff, 'add', env.stranger.user);
  await route(add);
  assert.match(lastText(add), /Dodano/);
  assert.ok(channel.overwrites.has(env.stranger.id));

  const dup = mk(env.staff, 'add', env.stranger.user);
  await route(dup);
  assert.match(lastText(dup), /ma już dostęp/);

  const removeAuthor = mk(env.staff, 'remove', env.author.user);
  await route(removeAuthor);
  assert.match(lastText(removeAuthor), /Nie można usunąć autora/);

  const remove = mk(env.staff, 'remove', env.stranger.user);
  await route(remove);
  assert.ok(!channel.overwrites.has(env.stranger.id));
});

test('tickety: zamknięcie z transkryptem, DM, podwójne zamknięcie', async () => {
  const env = ticketEnv();
  const { channel } = await openTicket(env);
  const mk = (member) => m.makeInteraction({ guild: env.guild, member, customId: `tickety:close:${channel.id}`, kind: 'modal', channel, fields: { text: { powod: 'Rozwiązane **od razu**' } } });

  const close = mk(env.author);
  await route(close);
  assert.match(m.textOf(close.responses[0].p), /zostanie zamknięte/);
  assert.match(m.textOf(close.responses[0].p), /Rozwiązane \\\*\\\*od razu\\\*\\\*/, 'tekst użytkownika jest escapowany');
  const closeLog = env.log.sent.at(-1);
  assert.equal(closeLog.files.length, 1, 'transkrypt w logu');
  assert.match(m.textOf(closeLog), /Zamknięto zgłoszenie #0001/);
  assert.equal(env.author.user.dms.length, 1);

  const twice = mk(env.author);
  await route(twice);
  assert.ok(ephemeralReply(twice));
  assert.match(lastText(twice), /już nie istnieje|już zamykane/);

  await new Promise((r) => setTimeout(r, 5));
  assert.ok(channel.deleted);
  // Po zamknięciu można otworzyć nowe zgłoszenie.
  const { channel: second } = await openTicket(env);
  assert.match(second.options.name, /0002/);
});

test('router: nieaktualna akcja i wyjątek w funkcji → błąd ephemeral', async () => {
  const env = ticketEnv();
  const unknown = m.makeInteraction({ guild: env.guild, member: env.author, customId: 'nieistnieje:x' });
  await route(unknown);
  assert.ok(ephemeralReply(unknown));
  assert.match(lastText(unknown), /nieaktualna/);

  const broken = m.makeInteraction({ guild: env.guild, member: env.author, customId: 'tickety:manage', values: ['claim'], channel: null });
  broken.channelId = undefined;
  await route(broken);
  assert.match(lastText(broken), /już nie istnieje/);

  const crash = m.makeInteraction({ guild: env.guild, member: env.author, customId: 'tickety:form:pomoc', kind: 'modal' });
  await route(crash); // brak fields → wyjątek
  assert.match(lastText(crash), /Coś poszło nie tak/);
});

// ── Weryfikacja ────────────────────────────────────────────────────────
function verifyEnv({ botPosition = 50, minAge = 0 } = {}) {
  db.reset();
  verifyService.reset();
  const guild = m.makeGuild({ botPosition });
  const verified = m.makeRole(guild, 'Zweryfikowany', 20);
  const unverified = m.makeRole(guild, 'Niezweryfikowany', 5);
  const log = m.makeChannel(guild, 'logi-weryfikacji');
  Object.assign(config.verification, { verifiedRoleId: verified.id, unverifiedRoleId: unverified.id, logChannelId: log.id, minAccountAgeDays: minAge, maxAttempts: 3, cooldownSeconds: 60 });
  const user = m.makeMember(guild, m.makeUser('nowy', { createdAt: Date.now() - 2 * 86400000 }), { roles: [unverified] });
  return { guild, verified, unverified, log, user };
}

async function startVerify(env) {
  const i = m.makeInteraction({ guild: env.guild, member: env.user, customId: 'weryfikacja:start' });
  await route(i);
  return i;
}
const submit = (env, token, wynik, regulamin = 'tak') => m.makeInteraction({ guild: env.guild, member: env.user, customId: `weryfikacja:answer:${token}`, kind: 'modal', fields: { text: { wynik }, selects: { regulamin: [regulamin] } } });

test('weryfikacja: poprawna odpowiedź → rola, zdjęcie roli, log, sukces; ponowne kliknięcie', async () => {
  const env = verifyEnv();
  const start = await startVerify(env);
  assert.match(start.modal.custom_id, /^weryfikacja:answer:/);
  const ch = verifyService.challenges.get(env.user.id);
  const ok = submit(env, ch.token, String(ch.answer));
  await route(ok);
  assert.ok(env.user.roles.cache.has(env.verified.id));
  assert.ok(!env.user.roles.cache.has(env.unverified.id));
  assert.equal(env.log.sent.length, 1);
  assert.ok(ephemeralReply(ok));
  assert.match(lastText(ok), /✅ ︲ Weryfikacja zakończona/);

  const again = await startVerify(env);
  assert.equal(again.modal, null);
  assert.match(lastText(again), /Jesteś już zweryfikowany/);
  const resubmit = submit(env, ch.token, String(ch.answer));
  await route(resubmit);
  assert.match(lastText(resubmit), /Jesteś już zweryfikowany/);
  assert.equal(env.log.sent.length, 1);
});

test('weryfikacja: zła wartość, brak liczby, brak akceptacji, wygasłe zadanie, blokada', async () => {
  const env = verifyEnv();
  await startVerify(env);
  let ch = verifyService.challenges.get(env.user.id);

  const notNumber = submit(env, ch.token, 'dwanaście');
  await route(notNumber);
  assert.match(lastText(notNumber), /Wpisz samą liczbę/);

  const rules = submit(env, ch.token, String(ch.answer), 'nie');
  await route(rules);
  assert.match(lastText(rules), /Bez akceptacji regulaminu/);

  const expired = submit(env, 'zlytoken', String(ch.answer));
  await route(expired);
  assert.match(lastText(expired), /Zadanie wygasło/);

  for (const left of [2, 1]) {
    await startVerify(env);
    ch = verifyService.challenges.get(env.user.id);
    const wrong = submit(env, ch.token, String(ch.answer + 1));
    await route(wrong);
    assert.match(lastText(wrong), new RegExp(`Zostało prób: \\*\\*${left}\\*\\*`));
  }
  await startVerify(env);
  ch = verifyService.challenges.get(env.user.id);
  const third = submit(env, ch.token, String(ch.answer + 1));
  await route(third);
  assert.match(lastText(third), /Za dużo błędnych odpowiedzi/);
  const blocked = await startVerify(env);
  assert.equal(blocked.modal, null);
  assert.match(lastText(blocked), /Za dużo błędnych odpowiedzi/);
  assert.ok(!env.user.roles.cache.has(env.verified.id));
});

test('weryfikacja: brak uprawnień bota (rola za wysoko), brak konfiguracji, za młode konto', async () => {
  let env = verifyEnv({ botPosition: 15 });
  let i = await startVerify(env);
  assert.equal(i.modal, null);
  assert.match(lastText(i), /Bot nie może nadać roli/);

  env = verifyEnv();
  config.verification.verifiedRoleId = '';
  i = await startVerify(env);
  assert.match(lastText(i), /nie jest jeszcze skonfigurowana/);

  env = verifyEnv({ minAge: 7 });
  i = await startVerify(env);
  assert.match(lastText(i), /konto jest za młode/);
});

test('weryfikacja: rola Niezweryfikowany po wejściu na serwer', async () => {
  const env = verifyEnv();
  config.guildId = env.guild.id;
  const newbie = m.makeMember(env.guild, m.makeUser('świeży'));
  await features.get('weryfikacja').events.guildMemberAdd(newbie);
  assert.ok(newbie.roles.cache.has(env.unverified.id));
  config.guildId = '';
});

test('panele: wysłanie i odświeżenie przy starcie', async () => {
  const env = ticketEnv();
  const { ensurePanel } = require('../utils/panels');
  const views = require('../features/tickety/views');
  const first = await ensurePanel(env.guild.client, { key: 'tickety', channelId: env.panelCh.id, payload: views.panel });
  assert.equal(env.panelCh.sent.length, 1);
  await ensurePanel(env.guild.client, { key: 'tickety', channelId: env.panelCh.id, payload: views.panel });
  assert.equal(env.panelCh.sent.length, 1, 'drugi start edytuje zamiast wysyłać');
  assert.equal(first.edits.length, 1);
});
