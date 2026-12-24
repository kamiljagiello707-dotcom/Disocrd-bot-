// Test 2: tickety, middleman, rekrutacja, opinie, reakcje, wypłaty, eventy, zadania, polowanie,
// happy hour, raport dzienny, blacklista, oszuści, dane klienta, panel admina, panel klienta, lobby, zaproszenia
const { start } = require('./harness');

(async () => {
  const { H, R, M, expect, results, errors, out, repl } = await start();
  const { users: u, guild } = H;
  const models = R('models');
  const { updateConfig } = R('database/guildConfig');
  const ok = (i, label) => expect(!i.unexpected && !i.errors.length && !/"description":"❌ ︲/.test(i.text()), label, [i.text().slice(0, 800), ...i.errors].join(' | '));
  const denied = (i, label) => expect(/❌/.test(i.text()) && !i.unexpected && !i.errors.length, label, i.text().slice(0, 400) + i.errors.join('|'));

  await H.cmd(u.owner, 'setup');
  let cfg = await H.cfg();
  await guild.members.cache.get(u.staff.id).roles.add(cfg.roles.exchanger);
  await guild.members.cache.get(u.mm.id).roles.add(cfg.roles.middleman);
  await guild.members.cache.get(u.support.id).roles.add(cfg.roles.support);
  await updateConfig(guild.id, { $set: { 'settings.closeDelaySeconds': 0 } });
  await H.cmd(u.owner, 'platforma', { sub: 'dodaj', klucz: 'srv', nazwa: 'Serwer Alfa' });
  await H.cmd(u.owner, 'metoda', { sub: 'dodaj', klucz: 'blik', nazwa: 'BLIK' });
  await H.cmd(u.owner, 'kurs', { sub: 'ustaw', platforma: 'srv', kierunek: 'sell', kurs: 0.8 });
  await H.cmd(u.owner, 'prowizja', { sub: 'ustaw', platforma: 'srv', kierunek: 'sell', procent: 10 });

  out('▶ tickety');
  const tkPanel = H.lastMsg(await H.channel('ticket'));
  let i = await H.select(u.c1, 'tk:open', ['help'], tkPanel);
  ok(i, 'ticket: wybór kategorii');
  expect(i.modal?.custom_id === 'tk:form:help', 'ticket: formularz', i.modal?.custom_id);
  i = await H.modal(u.c1, 'tk:form:help', { topic: 'Pomoc z wymianą', description: 'Nie wiem jak zacząć wymianę, pomóżcie.' }, { message: tkPanel });
  ok(i, 'ticket: utworzony');
  let t = await models.Ticket.findOne({ ownerId: u.c1.id, type: 'ticket' }).lean();
  const tkCh = guild.channels.cache.get(t?.channelId);
  expect(tkCh, 'ticket: kanał');
  i = await H.select(u.c1, 'tk:open', ['other'], tkPanel);
  denied(i, 'ticket: limit otwartych ticketów');
  i = await H.cmd(u.c2, 'ticket', { sub: 'przejmij', channel: tkCh });
  denied(i, '/ticket przejmij – klient nie może');
  i = await H.cmd(u.support, 'ticket', { sub: 'przejmij', channel: tkCh });
  ok(i, '/ticket przejmij – support');
  i = await H.button(u.staff, `tk:claim:${t._id}`, H.lastMsg(tkCh), { channel: tkCh });
  denied(i, 'ticket: drugie przejęcie zablokowane');
  i = await H.cmd(u.c1, 'ticket', { sub: 'dodaj', uzytkownik: u.c2, channel: tkCh });
  ok(i, '/ticket dodaj');
  expect(tkCh.overwrites.has(u.c2.id), 'ticket: osoba dodana do kanału');
  i = await H.button(u.c1, `tk:add:${t._id}`, H.lastMsg(tkCh), { channel: tkCh });
  ok(i, 'ticket: przycisk dodaj');
  i = await H.select(u.support, `tk:adduser:${t._id}`, [u.c3.id], i.lastMessage, { channel: tkCh });
  ok(i, 'ticket: dodanie z menu');
  i = await H.cmd(u.support, 'ticket', { sub: 'usun', uzytkownik: u.c2, channel: tkCh });
  ok(i, '/ticket usun');
  i = await H.button(u.support, `tk:transcript:${t._id}`, H.lastMsg(tkCh), { channel: tkCh });
  ok(i, 'ticket: transkrypt');
  i = await H.cmd(u.c1, 'ticket', { sub: 'zamknij', powod: 'Rozwiązane', channel: tkCh });
  ok(i, '/ticket zamknij');
  await H.sleep(30);
  expect(!guild.channels.cache.has(tkCh.id), 'ticket: kanał usunięty');
  expect(u.c1.dms.some((m) => m.files?.length), 'ticket: transkrypt w DM');
  i = await H.cmd(u.c1, 'ticket', { sub: 'zamknij' });
  denied(i, '/ticket poza kanałem ticketu');
  // przyciskowe zamknięcie z powodem
  i = await H.select(u.c2, 'tk:open', ['exchange'], tkPanel);
  i = await H.modal(u.c2, 'tk:form:exchange', { topic: 'Wymiana', description: 'Pytanie o kurs wymiany.' }, { message: tkPanel });
  ok(i, 'ticket 2: utworzony');
  t = await models.Ticket.findOne({ ownerId: u.c2.id, type: 'ticket' }).lean();
  const tk2 = guild.channels.cache.get(t.channelId);
  i = await H.button(u.c2, `tk:close:${t._id}`, H.lastMsg(tk2), { channel: tk2 });
  ok(i, 'ticket 2: zamknij → potwierdzenie');
  i = await H.button(u.c2, `tk:closereason:${t._id}`, i.lastMessage, { channel: tk2 });
  ok(i, 'ticket 2: formularz powodu');
  i = await H.modal(u.c2, `tk:reason:${t._id}`, { reason: 'Już wiem' }, { channel: tk2 });
  ok(i, 'ticket 2: zamknięty z powodem');

  out('▶ middleman');
  const mmPanel = H.lastMsg(await H.channel('middleman'));
  i = await H.button(u.c1, 'mm:open', mmPanel);
  ok(i, 'middleman: formularz');
  i = await H.modal(u.c1, 'mm:form', { other: { users: [u.c1] }, subject: 'Konto', value: '100 PLN', details: '' }, { message: mmPanel });
  denied(i, 'middleman: nie z samym sobą');
  i = await H.modal(u.c1, 'mm:form', { other: { users: [u.c2] }, subject: 'Konto w grze za 100 PLN', value: '100 PLN', details: 'Szczegóły' }, { message: mmPanel });
  ok(i, 'middleman: zgłoszenie');
  let r = await models.MiddlemanRequest.findOne({ requesterId: u.c1.id }).lean();
  const mmCh = guild.channels.cache.get(r.channelId);
  expect(mmCh && mmCh.overwrites.has(u.c2.id), 'middleman: kanał z obiema stronami');
  const mmMsg = mmCh.messages.cache.get(r.messageId);
  expect(H.findId(mmMsg, 'mm:assign'), 'middleman: lista dostępnych middlemanów', JSON.stringify(H.ids(mmMsg)));
  i = await H.select(u.c3, `mm:assign:${r._id}`, [u.mm.id], mmMsg);
  denied(i, 'middleman: osoba spoza wymiany nie wybiera middlemana');
  i = await H.select(u.c1, `mm:assign:${r._id}`, [u.mm.id], mmMsg);
  ok(i, 'middleman: strona wybiera middlemana');
  i = await H.select(u.c2, `mm:assign:${r._id}`, [u.mm.id], mmMsg);
  denied(i, 'middleman: ponowne przypisanie zablokowane');
  i = await H.button(u.c1, `mm:start:${r._id}`, mmMsg);
  denied(i, 'middleman: strona nie rozpoczyna');
  i = await H.button(u.mm, `mm:start:${r._id}`, mmMsg);
  ok(i, 'middleman: start');
  i = await H.button(u.c3, `mm:confirm:${r._id}`, mmMsg);
  denied(i, 'middleman: obcy nie potwierdza');
  for (const who of [u.c1, u.c2]) {
    i = await H.button(who, `mm:confirm:${r._id}`, mmMsg);
    ok(i, `middleman: potwierdzenie ${who.username}`);
  }
  r = await models.MiddlemanRequest.findById(r._id).lean();
  expect(r.status === 'in_progress', 'middleman: bez potwierdzenia middlemana nadal trwa', r.status);
  i = await H.button(u.c1, `mm:confirm:${r._id}`, mmMsg);
  denied(i, 'middleman: podwójne potwierdzenie');
  i = await H.button(u.mm, `mm:confirm:${r._id}`, mmMsg);
  ok(i, 'middleman: potwierdzenie middlemana');
  r = await models.MiddlemanRequest.findById(r._id).lean();
  expect(r.status === 'completed', 'middleman: zakończona', r.status);
  i = await H.cmd(u.mm, 'middleman', { sub: 'lista' });
  ok(i, '/middleman lista');
  i = await H.cmd(u.c2, 'middleman', { sub: 'info', numer: r.number });
  ok(i, '/middleman info (strona)');
  i = await H.cmd(u.c3, 'middleman', { sub: 'info', numer: r.number });
  denied(i, '/middleman info (obcy)');
  i = await H.button(u.c2, `mm:history:${r._id}`, mmMsg);
  ok(i, 'middleman: historia');
  i = await H.button(u.c2, `mm:close:${r._id}`, mmMsg, { channel: mmCh });
  ok(i, 'middleman: zamknięcie kanału');
  // anulowanie
  i = await H.modal(u.c3, 'mm:form', { other: { users: [u.c1] }, subject: 'Test', value: '5 PLN', details: '' }, { message: mmPanel });
  r = await models.MiddlemanRequest.findOne({ requesterId: u.c3.id }).lean();
  i = await H.button(u.c3, `mm:cancel:${r._id}`, null, { channel: guild.channels.cache.get(r.channelId) });
  ok(i, 'middleman: anuluj → formularz');
  i = await H.modal(u.c3, `mm:cancelform:${r._id}`, { reason: 'rezygnuję' }, { channel: guild.channels.cache.get(r.channelId) });
  ok(i, 'middleman: anulowane');

  out('▶ rekrutacja');
  const rcPanel = H.lastMsg(await H.channel('recruitment'));
  i = await H.button(u.c3, 'rc:apply', rcPanel);
  ok(i, 'rekrutacja: formularz');
  const posField = i.modal?.components?.find((c) => c.component?.custom_id === 'position');
  i = await H.modal(u.c3, 'rc:form', { nick: 'Kandydat', age: '19', experience: 'Rok jako support.', position: posField?.component?.options ? ['Support'] : 'Support', why: 'Lubię pomagać ludziom.' }, { message: rcPanel });
  ok(i, 'rekrutacja: wysłana');
  const app = await models.Ticket.findOne({ type: 'recruitment', ownerId: u.c3.id }).lean();
  expect(app?.status === 'pending', 'rekrutacja: zapis');
  i = await H.button(u.support, `rc:accept:${app._id}`, null);
  denied(i, 'rekrutacja: support nie rozpatruje');
  i = await H.button(u.owner, `rc:accept:${app._id}`, null);
  ok(i, 'rekrutacja: formularz decyzji');
  i = await H.modal(u.owner, `rc:decide:accept:${app._id}`, { note: 'Witamy w zespole!' });
  ok(i, 'rekrutacja: przyjęty');
  i = await H.modal(u.owner, `rc:decide:reject:${app._id}`, { note: '' });
  denied(i, 'rekrutacja: druga decyzja zablokowana');
  expect(u.c3.dms.some((m) => /Witamy/.test(JSON.stringify(m.embeds))), 'rekrutacja: DM do kandydata');

  out('▶ opinie i reakcje');
  i = await H.cmd(u.c1, 'opinia', { sub: 'wystaw' });
  ok(i, '/opinia wystaw → formularz');
  i = await H.modal(u.c1, 'rv:form', { rating: ['5'], content: 'Super obsługa, szybko i bezpiecznie!', suggestion: 'Więcej eventów' });
  ok(i, 'opinia: dodana');
  i = await H.button(u.c1, 'rv:open', H.lastMsg(await H.channel('reviews')));
  denied(i, 'opinia: odstęp czasowy');
  const rv = await models.Review.findOne({}).lean();
  i = await H.cmd(u.owner, 'opinia', { sub: 'ukryj', numer: rv.number });
  ok(i, '/opinia ukryj');
  const reactCh = await H.channel('reactions');
  cfg = await H.cfg();
  const reactMsg = reactCh.messages.cache.get(cfg.panels.reakcje.messageId);
  expect(reactMsg?.reactions.cache.size === 4, 'reakcje: bot dodał reakcje');
  const rkey = [...reactMsg.reactions.cache.keys()][0];
  reactMsg.reactions.cache.get(rkey).count += 2;
  await R('systems/reactions').onReaction(reactMsg.reactions.cache.get(rkey));
  await H.sleep(2300);
  expect(/`2`/.test(JSON.stringify(reactMsg.embeds)), 'reakcje: licznik odświeżony', JSON.stringify(reactMsg.embeds).slice(0, 400));

  out('▶ wypłaty');
  i = await H.cmd(u.staff, 'wyplata', { sub: 'utworz' });
  denied(i, 'wyplata: tylko administracja');
  i = await H.cmd(u.owner, 'wyplata', { sub: 'utworz' });
  ok(i, '/wyplata utworz → formularz');
  i = await H.modal(u.owner, 'po:form', { user: { users: [u.c2] }, amount: 'abc', method: 'BLIK', reason: 'Nagroda' });
  denied(i, 'wyplata: zła kwota');
  i = await H.modal(u.owner, 'po:form', { user: { users: [u.c2] }, amount: '50', method: 'BLIK', reason: 'Nagroda za konkurs' });
  ok(i, 'wyplata: utworzona');
  let p = await models.Payout.findOne({ userId: u.c2.id }).lean();
  expect(p.status === 'pending' && p.amount === 5000, 'wyplata: pending 50 zł');
  i = await H.button(u.owner, `po:done:${p._id}`, null);
  ok(i, 'wyplata: pytanie o realizację');
  i = await H.button(u.owner, `po:doneok:${p._id}`, i.lastMessage);
  denied(i, 'wyplata: nie można zrealizować bez zatwierdzenia');
  i = await H.button(u.owner, `po:approve:${p._id}`, null);
  ok(i, 'wyplata: zatwierdzona');
  i = await H.button(u.owner, `po:done:${p._id}`, null);
  const doneMsg = i.lastMessage;
  const [d1, d2] = await Promise.all([H.button(u.owner, `po:doneok:${p._id}`, doneMsg), H.button(u.owner, `po:doneok:${p._id}`, doneMsg)]);
  p = await models.Payout.findById(p._id).lean();
  expect(p.status === 'completed', 'wyplata: zrealizowana');
  const ptx = await models.Transaction.countDocuments({ key: new RegExp(String(p._id)) });
  expect(ptx === 1, 'wyplata: jedna transakcja mimo podwójnego kliknięcia', ptx + d1.text().slice(0, 100) + d2.text().slice(0, 100));
  expect(u.c2.dms.length > 0, 'wyplata: DM do odbiorcy');
  i = await H.cmd(u.owner, 'wyplata', { sub: 'info', numer: p.number });
  ok(i, '/wyplata info');
  i = await H.cmd(u.owner, 'wyplata', { sub: 'lista' });
  ok(i, '/wyplata lista');
  i = await H.modal(u.owner, 'po:form', { user: { users: [u.c1] }, amount: '10', method: 'BLIK', reason: 'Test odrzucenia' });
  p = await models.Payout.findOne({ userId: u.c1.id }).lean();
  i = await H.button(u.owner, `po:reject:${p._id}`, null);
  ok(i, 'wyplata: odrzuć → formularz');
  i = await H.modal(u.owner, `po:rejectform:${p._id}`, { reason: 'Błędne dane' });
  ok(i, 'wyplata: odrzucona');
  i = await H.button(u.owner, `po:history:${p._id}`, null);
  ok(i, 'wyplata: historia');

  out('▶ eventy');
  i = await H.cmd(u.owner, 'event', { sub: 'utworz', zwyciezcy: 2, kwota: 25 });
  ok(i, '/event utworz → formularz');
  const evtForm = i.modal.custom_id;
  expect(evtForm === 'evt:createform:2:2500', 'event: parametry w formularzu', evtForm);
  i = await H.modal(u.owner, evtForm, { name: 'Zimowy konkurs', description: 'Wygraj nagrody!', prize: '25 PLN', start: '01.01.2020 10:00', end: '31.12.2099 10:00' });
  ok(i, 'event: utworzony (start w przeszłości → od razu aktywny)');
  let ev = await models.Event.findOne({}).lean();
  expect(ev.status === 'active' && ev.messageId, 'event: aktywny z ogłoszeniem', ev.status);
  i = await H.modal(u.owner, evtForm, { name: 'Zły', description: '', prize: '', start: '32.13.2026 10:00', end: '01.01.2027 10:00' });
  denied(i, 'event: walidacja daty');
  const evMsg = guild.channels.cache.get(ev.channelId).messages.cache.get(ev.messageId);
  for (const who of [u.c1, u.c2, u.c3]) {
    i = await H.button(who, `evt:join:${ev._id}`, evMsg);
    ok(i, `event: dołącza ${who.username}`);
  }
  i = await H.button(u.c1, `evt:join:${ev._id}`, evMsg);
  denied(i, 'event: podwójne dołączenie');
  i = await H.button(u.c3, `evt:leave:${ev._id}`, evMsg);
  ok(i, 'event: wypisanie');
  i = await H.cmd(u.owner, 'event', { sub: 'edytuj', numer: ev.number });
  ok(i, '/event edytuj → formularz');
  i = await H.modal(u.owner, `evt:editform:${ev._id}`, { name: 'Zimowy konkurs 2', description: 'x', prize: '25 PLN', start: '01.01.2020 10:00', end: '31.12.2099 10:00' });
  ok(i, 'event: edycja');
  i = await H.cmd(u.owner, 'event', { sub: 'lista' });
  ok(i, '/event lista');
  i = await H.cmd(u.owner, 'event', { sub: 'zakoncz', numer: ev.number });
  ok(i, '/event zakoncz');
  ev = await models.Event.findById(ev._id).lean();
  expect(ev.status === 'ended' && ev.winners.length === 2, 'event: 2 zwycięzców', JSON.stringify(ev.winners));
  const evPayouts = await models.Payout.countDocuments({ source: 'event' });
  expect(evPayouts === 2, 'event: wypłaty dla zwycięzców (do zatwierdzenia)', evPayouts);
  i = await H.cmd(u.owner, 'event', { sub: 'zakoncz', numer: ev.number });
  denied(i, 'event: drugie zakończenie zablokowane');
  expect((await models.Payout.countDocuments({ source: 'event' })) === 2, 'event: brak podwójnych wypłat');
  // event zaplanowany + panel zarządzania + start przez harmonogram
  i = await H.modal(u.owner, 'evt:createform:1:0', { name: 'Przyszły', description: '', prize: '', start: '01.01.2099 10:00', end: '02.01.2099 10:00' });
  ok(i, 'event: zaplanowany');
  const ev2 = await models.Event.findOne({ name: 'Przyszły' }).lean();
  i = await H.button(u.owner, 'evt:manage', null);
  ok(i, 'event: panel zarządzania');
  i = await H.select(u.owner, 'evt:pick', [String(ev2._id)], i.lastMessage);
  ok(i, 'event: wybór');
  i = await H.button(u.owner, `evt:start:${ev2._id}`, i.message);
  ok(i, 'event: start z panelu');
  i = await H.button(u.owner, `evt:cancel:${ev2._id}`, i.message);
  ok(i, 'event: anulowany');
  i = await H.cmd(u.owner, 'event', { sub: 'start', numer: ev2.number });
  denied(i, 'event: start anulowanego');

  out('▶ zadania');
  i = await H.cmd(u.owner, 'zadanie', { sub: 'dodaj', typ: 'messages', tytul: 'Pogaduszki', cel: 3, punkty: 5, czas: '7d' });
  ok(i, '/zadanie dodaj (wiadomości)');
  i = await H.cmd(u.owner, 'zadanie', { sub: 'dodaj', typ: 'manual', tytul: 'Specjalne', cel: 1, kwota: 10, nagroda: 'Ranga' });
  ok(i, '/zadanie dodaj (ręczne)');
  i = await H.cmd(u.owner, 'zadanie', { sub: 'dodaj', typ: 'invites', tytul: 'Zaproś', cel: 1, punkty: 1, czas: 'zle' });
  denied(i, 'zadanie: walidacja czasu');
  const chat = await H.channel('chat');
  const sendChat = async (user, content) => {
    const m = new M.FakeMessage(chat, { content }, user);
    m.mentions = { users: new Map(), roles: new Map(), everyone: false };
    m.webhookId = null;
    m.system = false;
    chat.messages.cache.set(m.id, m);
    await R('events/messageCreate').execute(m);
    return m;
  };
  for (let k = 0; k < 3; k++) await sendChat(u.c2, `wiadomość ${k}`);
  const tsk = await models.Task.findOne({ title: 'Pogaduszki' }).lean();
  const prog = await models.TaskProgress.findOne({ taskId: tsk._id, userId: u.c2.id }).lean();
  expect(prog?.completedAt, 'zadanie: ukończone po 3 wiadomościach', JSON.stringify(prog));
  let c2 = await models.User.findOne({ userId: u.c2.id }).lean();
  expect(c2.huntPoints === 5, 'zadanie: nagroda (punkty) raz', c2.huntPoints);
  for (let k = 0; k < 2; k++) await sendChat(u.c2, `jeszcze ${k}`);
  c2 = await models.User.findOne({ userId: u.c2.id }).lean();
  expect(c2.huntPoints === 5, 'zadanie: brak podwójnej nagrody', c2.huntPoints);
  const manual = await models.Task.findOne({ title: 'Specjalne' }).lean();
  i = await H.cmd(u.owner, 'zadanie', { sub: 'zalicz', numer: manual.number, uzytkownik: u.c1 });
  ok(i, '/zadanie zalicz');
  i = await H.cmd(u.owner, 'zadanie', { sub: 'zalicz', numer: manual.number, uzytkownik: u.c1 });
  denied(i, 'zadanie: podwójne zaliczenie');
  expect((await models.Payout.countDocuments({ source: 'task' })) === 1, 'zadanie: wypłata nagrody do zatwierdzenia');
  i = await H.cmd(u.c2, 'zadanie', { sub: 'postep' });
  ok(i, '/zadanie postep');
  i = await H.button(u.c2, 'ts:progress', null);
  ok(i, 'zadania: przycisk postępu');
  i = await H.cmd(u.c2, 'zadanie', { sub: 'lista' });
  ok(i, '/zadanie lista');
  i = await H.cmd(u.owner, 'zadanie', { sub: 'zakoncz', numer: manual.number });
  ok(i, '/zadanie zakoncz');

  out('▶ polowanie');
  i = await H.cmd(u.owner, 'polowanie', { sub: 'start', interwal: 10, punkty: 5, czas: '1h' });
  ok(i, '/polowanie start');
  i = await H.cmd(u.owner, 'polowanie', { sub: 'spawn' });
  ok(i, '/polowanie spawn');
  cfg = await H.cfg();
  const spawnMsg = (await H.channel('hunt')).messages.cache.get(cfg.hunt.spawn.messageId);
  const catchId = H.findId(spawnMsg, 'hn:catch');
  expect(catchId, 'polowanie: przycisk złap');
  const [h1, h2] = await Promise.all([H.button(u.c1, catchId, spawnMsg), H.button(u.c3, catchId, spawnMsg)]);
  const caught = [h1, h2].filter((x) => /✅/.test(x.text())).length;
  expect(caught === 1, 'polowanie: tylko jedna osoba łapie', h1.text().slice(0, 200) + h2.text().slice(0, 200));
  i = await H.cmd(u.owner, 'polowanie', { sub: 'punkty', uzytkownik: u.c3, ilosc: 7, powod: 'bonus' });
  ok(i, '/polowanie punkty');
  i = await H.cmd(u.c1, 'polowanie', { sub: 'ranking' });
  ok(i, '/polowanie ranking');
  i = await H.button(u.c1, 'hn:me', null);
  ok(i, 'polowanie: moje punkty');
  i = await H.cmd(u.owner, 'polowanie', { sub: 'stop' });
  ok(i, '/polowanie stop');

  out('▶ happy hour i kalkulacja');
  i = await H.cmd(u.owner, 'happyhour', { sub: 'start', minuty: 30, prowizja: 1 });
  ok(i, '/happyhour start');
  cfg = await H.cfg();
  expect(cfg.happyHour.active && cfg.happyHour.activePercent === 1, 'happy hour: aktywny 1%');
  const offer = await R('systems/pricing').getOffer(cfg, 'srv', 'sell');
  const calc = R('systems/pricing').calculate(cfg, offer, 10000);
  expect(calc.commissionAmount === 100, 'happy hour: prowizja 1% w wyliczeniu', JSON.stringify(calc));
  i = await H.cmd(u.owner, 'happyhour', { sub: 'status' });
  ok(i, '/happyhour status');
  i = await H.cmd(u.owner, 'happyhour', { sub: 'stop' });
  ok(i, '/happyhour stop');
  cfg = await H.cfg();
  expect(!cfg.happyHour.active, 'happy hour: zakończony – wraca standard');
  i = await H.cmd(u.owner, 'happyhour', { sub: 'ustaw', wlaczony: true, start: '00:00', koniec: '23:59', prowizja: 2, platformy: 'srv' });
  ok(i, '/happyhour ustaw');
  cfg = await H.cfg();
  expect(cfg.happyHour.active && cfg.happyHour.activePercent === 2, 'happy hour: harmonogram aktywny', JSON.stringify(cfg.happyHour));
  i = await H.cmd(u.owner, 'happyhour', { sub: 'ustaw', wlaczony: true, platformy: 'nieznana' });
  denied(i, 'happy hour: nieznana platforma');
  i = await H.cmd(u.owner, 'happyhour', { sub: 'stop' });
  ok(i, 'happy hour: stop w trakcie harmonogramu');
  await R('systems/scheduler').runGuild(guild);
  cfg = await H.cfg();
  expect(!cfg.happyHour.active, 'happy hour: stop nie jest cofany przez harmonogram', JSON.stringify(cfg.happyHour));
  await H.cmd(u.owner, 'happyhour', { sub: 'ustaw', wlaczony: false });

  out('▶ raport dzienny');
  const { fmtHHMM, minuteOfDay } = R('utils/time');
  await updateConfig(guild.id, { $set: { 'settings.dailyReportTime': fmtHHMM(minuteOfDay()), 'settings.lastDailyReport': '' } });
  const dailyCh = await H.channel('dailyLc');
  const before = dailyCh.messages.cache.size;
  await Promise.all([R('systems/scheduler').runGuild(guild), R('systems/scheduler').runGuild(guild)]);
  await R('systems/scheduler').runGuild(guild);
  expect(dailyCh.messages.cache.size === before + 1, 'raport dzienny: wysłany dokładnie raz', `${before} → ${dailyCh.messages.cache.size}`);
  i = await H.cmd(u.owner, 'raport', {});
  ok(i, '/raport');
  i = await H.cmd(u.owner, 'raport', { dzien: '01.01.2026', opublikuj: true });
  ok(i, '/raport opublikuj');
  i = await H.cmd(u.owner, 'raport', { dzien: 'wczoraj' });
  denied(i, '/raport zła data');

  out('▶ blacklista i oszuści');
  i = await H.cmd(u.owner, 'blacklista', { sub: 'dodaj', uzytkownik: u.c3, powod: 'Próba oszustwa' });
  ok(i, '/blacklista dodaj');
  expect(guild.members.cache.get(u.c3.id).roles.cache.has(cfg.roles.blacklisted), 'blacklista: rola nadana');
  i = await H.cmd(u.c3, 'wymiana', { sub: 'start' });
  denied(i, 'blacklista: blokuje wymianę');
  i = await H.select(u.c3, 'tk:open', ['help'], H.lastMsg(await H.channel('ticket')));
  denied(i, 'blacklista: blokuje ticket');
  i = await H.cmd(u.c1, 'blacklista', { sub: 'sprawdz', uzytkownik: u.c3 });
  ok(i, '/blacklista sprawdz');
  expect(/jest na blackliście/.test(i.text()), 'blacklista sprawdz: wynik');
  i = await H.button(u.c1, 'bl:check', null);
  ok(i, 'blacklista: przycisk sprawdź');
  i = await H.select(u.c1, 'bl:checkuser', [u.c3.id], i.lastMessage);
  ok(i, 'blacklista: wybór osoby');
  i = await H.cmd(u.c1, 'blacklista', { sub: 'lista' });
  denied(i, '/blacklista lista – klient nie może');
  i = await H.cmd(u.support, 'blacklista', { sub: 'lista' });
  ok(i, '/blacklista lista – support');
  i = await H.cmd(u.support, 'blacklista', { sub: 'historia', uzytkownik: u.c3 });
  ok(i, '/blacklista historia');
  i = await H.cmd(u.owner, 'blacklista', { sub: 'usun', uzytkownik: u.c3, powod: 'Wyjaśnione' });
  ok(i, '/blacklista usun');
  expect(!guild.members.cache.get(u.c3.id).roles.cache.has(cfg.roles.blacklisted), 'blacklista: rola zdjęta');
  i = await H.cmd(u.c1, 'oszust', { sub: 'zglos' });
  ok(i, '/oszust zglos → formularz');
  i = await H.modal(u.c1, 'sc:form', { suspect: { users: [u.c2] }, description: 'Nie wysłał środków po otrzymaniu płatności.', evidence: 'to nie link' });
  denied(i, 'oszust: dowody muszą być linkami');
  i = await H.modal(u.c1, 'sc:form', { suspect: { users: [u.c2] }, description: 'Nie wysłał środków po otrzymaniu płatności.', evidence: 'https://imgur.com/a/abc\nhttps://imgur.com/a/def' });
  ok(i, 'oszust: zgłoszenie');
  const sc = await models.ScamReport.findOne({}).lean();
  const scamsCh = await H.channel('scammers');
  expect(scamsCh.messages.cache.size === 1, 'oszust: brak publikacji przed weryfikacją (tylko panel)', scamsCh.messages.cache.size);
  i = await H.button(u.c2, `sc:approve:${sc._id}`, null);
  denied(i, 'oszust: klient nie weryfikuje');
  i = await H.button(u.support, `sc:approve:${sc._id}`, null);
  ok(i, 'oszust: formularz publikacji');
  i = await H.modal(u.support, `sc:approveform:${sc._id}`, { summary: 'Oszustwo przy wymianie – nie wysłał środków.', blacklist: ['yes'] });
  ok(i, 'oszust: zatwierdzony');
  expect(scamsCh.messages.cache.size === 2, 'oszust: opublikowany po weryfikacji');
  const pub = JSON.stringify(H.lastMsg(scamsCh).embeds);
  expect(!pub.includes('imgur'), 'oszust: publikacja bez dowodów/linków prywatnych', pub.slice(0, 300));
  expect(await R('systems/blacklist').isBlacklisted(guild.id, u.c2.id), 'oszust: dodany do blacklisty');
  i = await H.modal(u.support, `sc:rejectform:${sc._id}`, { note: '' });
  denied(i, 'oszust: drugie rozpatrzenie zablokowane');
  i = await H.cmd(u.support, 'oszust', { sub: 'lista', status: 'approved' });
  ok(i, '/oszust lista');
  await H.cmd(u.owner, 'blacklista', { sub: 'usun', uzytkownik: u.c2 });

  out('▶ dane klienta');
  i = await H.cmd(u.c1, 'dane', { sub: 'edytuj' });
  ok(i, '/dane edytuj → formularz');
  i = await H.modal(u.c1, 'cd:form', { method: ['blik'], account: 'moje haslo: tajne123', holder: '', nick: '', notes: '' });
  denied(i, 'dane: blokada haseł');
  i = await H.modal(u.c1, 'cd:form', { method: ['blik'], account: 'PL61 1090 1014 0000 0712 1981 2874', holder: 'Jan Kowalski', nick: 'jan', notes: '' });
  ok(i, 'dane: zapisane (IBAN)');
  const raw = await models.User.findOne({ userId: u.c1.id }).lean();
  expect(raw.data.encrypted && !raw.data.encrypted.includes('1090'), 'dane: zaszyfrowane w bazie');
  i = await H.cmd(u.c1, 'dane', { sub: 'moje' });
  ok(i, '/dane moje');
  expect(!/1090 1014/.test(i.text()), 'dane: widok klienta zamaskowany', i.text().slice(0, 500));
  i = await H.cmd(u.c2, 'dane', { sub: 'podglad', uzytkownik: u.c1 });
  denied(i, '/dane podglad – klient nie może');
  i = await H.cmd(u.staff, 'dane', { sub: 'podglad', uzytkownik: u.c1 });
  ok(i, '/dane podglad – obsługa');
  expect(/PL61/.test(i.text()), 'dane: pełny podgląd dla obsługi');
  const viewLog = await models.AuditLog.findOne({ action: 'Podgląd danych klienta' }).lean();
  expect(viewLog, 'dane: podgląd zalogowany');
  i = await H.button(u.c1, 'cd:view', null);
  ok(i, 'dane: przycisk podgląd');
  i = await H.button(u.c1, 'cd:delete', null);
  ok(i, 'dane: usuń → potwierdzenie');
  i = await H.button(u.c1, 'cd:deleteok', i.lastMessage);
  ok(i, 'dane: usunięte');
  i = await H.cmd(u.c1, 'dane', { sub: 'usun' });
  denied(i, '/dane usun bez danych');

  out('▶ panel admina');
  i = await H.cmd(u.c1, 'admin', { sub: 'panel' });
  denied(i, '/admin – klient nie może');
  i = await H.cmd(u.owner, 'admin', { sub: 'panel' });
  ok(i, '/admin panel');
  const admMsg = i.lastMessage;
  for (const s of R('systems/admin').SECTIONS) {
    i = await H.select(u.owner, 'adm:section', [s.value], admMsg);
    ok(i, `admin: sekcja ${s.value}`);
  }
  i = await H.button(u.owner, 'adm:refresh', admMsg);
  ok(i, 'admin: odśwież panele');
  for (const b of ['branding', 'settings', 'rules', 'reactions']) {
    i = await H.button(u.owner, `adm:${b}`, admMsg);
    ok(i, `admin: formularz ${b}`);
    expect(i.modal, `admin: modal ${b}`);
  }
  i = await H.modal(u.owner, 'adm:brandingform', { name: 'Frost', emoji: '❄️', color: 'zzz', footer: 'x', banner: '' });
  denied(i, 'admin: walidacja koloru');
  i = await H.modal(u.owner, 'adm:brandingform', { name: 'Frost', emoji: '🧊', color: '#22d3ee', footer: 'Frost Exchange', banner: 'https://example.com/b.png' });
  ok(i, 'admin: branding zapisany');
  cfg = await H.cfg();
  expect(cfg.branding.name === 'FROST' && cfg.branding.color === 0x22d3ee, 'admin: branding w bazie');
  expect(/FROST/.test(JSON.stringify(H.lastMsg(await H.channel('exchange')).embeds)), 'admin: panele mają nowy wygląd');
  i = await H.modal(u.owner, 'adm:settingsform', { tickets: '2', exchanges: '3', report: '22:00', review: '12', positions: 'Support, Middleman' });
  ok(i, 'admin: ustawienia');
  i = await H.modal(u.owner, 'adm:settingsform', { tickets: '99', exchanges: '3', report: '22:00', review: '12', positions: '' });
  denied(i, 'admin: walidacja ustawień');
  i = await H.modal(u.owner, 'adm:rulesform', { rules: '**1.** Nowy regulamin @everyone' });
  ok(i, 'admin: regulamin');
  expect(/Nowy regulamin/.test(JSON.stringify(H.lastMsg(await H.channel('rules')).embeds)), 'admin: panel regulaminu odświeżony');
  i = await H.modal(u.owner, 'adm:reactionsform', { title: 'oceń nas', description: 'Kliknij', options: '🔥 | Ogień\n✅ | Polecam' });
  ok(i, 'admin: reakcje');
  cfg = await H.cfg();
  const newReact = (await H.channel('reactions')).messages.cache.get(cfg.panels.reakcje.messageId);
  expect(newReact?.reactions.cache.size === 2, 'admin: nowy panel reakcji z 2 reakcjami');
  i = await H.modal(u.owner, 'adm:reactionsform', { title: 'x', description: '', options: 'zle | x' });
  denied(i, 'admin: walidacja reakcji');
  i = await H.cmd(u.owner, 'admin', { sub: 'kanal', klucz: 'chat', kanal: H.general });
  ok(i, '/admin kanal');
  i = await H.cmd(u.owner, 'admin', { sub: 'kanal', klucz: 'exchange', kanal: H.general });
  ok(i, '/admin kanal z panelem');
  expect(H.general.messages.cache.size >= 1, 'admin kanal: panel wysłany na nowy kanał');
  i = await H.cmd(u.owner, 'admin', { sub: 'kanal', klucz: 'catLobby', kanal: H.general });
  denied(i, '/admin kanal: kategoria wymaga kategorii');
  i = await H.auto(u.owner, 'admin', { sub: 'kanal', focused: { name: 'klucz', value: 'log' } });
  expect(i.choices?.some((c) => c.value === 'logs'), 'admin: autocomplete kanałów');
  const role = await guild.roles.create({ name: 'Nowa VIP' });
  i = await H.cmd(u.owner, 'admin', { sub: 'rola', klucz: 'support', rola: role });
  ok(i, '/admin rola');
  i = await H.cmd(u.owner, 'admin', { group: 'ranga', sub: 'dodaj', nazwa: 'Mistrz', wymiany: 100, obrot: 50000, emoji: '🏆', rola: role });
  ok(i, '/admin ranga dodaj');
  i = await H.cmd(u.owner, 'admin', { group: 'ranga', sub: 'dodaj', nazwa: 'Mistrz', wymiany: 1, obrot: 1 });
  denied(i, '/admin ranga: duplikat');
  i = await H.cmd(u.owner, 'admin', { group: 'ranga', sub: 'lista' });
  ok(i, '/admin ranga lista');
  i = await H.cmd(u.owner, 'admin', { group: 'ranga', sub: 'usun', nazwa: 'Mistrz' });
  ok(i, '/admin ranga usun');
  for (const [sub, vals] of [
    ['antyspam', { wlaczony: true, wiadomosci: 5, sekundy: 5, wzmianki: 3, wyciszenie: 2 }],
    ['poziomy', { wlaczone: true, xp_min: 5, xp_max: 10, cooldown: 5 }],
    ['powitania', { wlaczone: true }],
    ['logi', {}],
    ['branding', {}],
    ['regulamin', {}],
    ['ustawienia', {}],
    ['reakcje', {}],
  ]) {
    i = await H.cmd(u.owner, 'admin', { sub, ...vals });
    ok(i, `/admin ${sub}`);
  }
  i = await H.cmd(u.owner, 'admin', { sub: 'poziomy', wlaczone: true, xp_min: 50, xp_max: 10 });
  denied(i, '/admin poziomy: min > max');
  expect((await models.AuditLog.countDocuments({})) > 30, 'audyt: czynności administracyjne zapisane');

  out('▶ anty-spam i poziomy');
  await updateConfig(guild.id, { $set: { 'settings.levels.cooldownSeconds': 5 } });
  for (let k = 0; k < 6; k++) await sendChat(u.c1, `spam ${k}`);
  expect(guild.members.cache.get(u.c1.id).timeouts.length === 1, 'anty-spam: wyciszenie po floodzie', guild.members.cache.get(u.c1.id).timeouts.length);
  await updateConfig(guild.id, { $set: { 'settings.levels.cooldownSeconds': 5, 'settings.levels.xpMin': 200, 'settings.levels.xpMax': 200 } });
  await sendChat(u.staff, 'pierwsza wiadomość');
  const lvl = await models.User.findOne({ userId: u.staff.id }).lean();
  expect(lvl.level >= 1, 'poziomy: awans', JSON.stringify(lvl));
  expect([...(await H.channel('chat')).messages.cache.values()].some((m) => /poziom/.test(JSON.stringify(m.embeds))), 'poziomy: ogłoszenie awansu (na kanale ustawionym jako chat)');

  out('▶ panel klienta, lobby, zaproszenia, społeczność');
  const cpPanel = H.lastMsg(await H.channel('clientPanel'));
  for (const v of ['profile', 'history', 'active', 'ranking', 'discounts']) {
    i = await H.select(u.c1, 'cp:menu', [v], cpPanel);
    ok(i, `panel klienta: ${v}`);
  }
  i = await H.button(u.c1, 'cp:hist:1', i.lastMessage);
  ok(i, 'panel klienta: strona historii');
  const rulesPanel = H.lastMsg(await H.channel('rules'));
  i = await H.button(u.c2, 'rl:accept', rulesPanel);
  ok(i, 'regulamin: akceptacja');
  expect(guild.members.cache.get(u.c2.id).roles.cache.has(cfg.roles.verified), 'regulamin: rola Zweryfikowany');
  i = await H.button(u.c2, 'rl:accept', rulesPanel);
  denied(i, 'regulamin: druga akceptacja');
  // zaproszenia
  guild.inviteList.set('abc', { code: 'abc', uses: 0, inviter: u.c1 });
  await R('systems/invites').cacheGuild(guild);
  const newbie = new M.FakeUser(H.client, { username: 'newbie' });
  guild.addMember(newbie);
  guild.inviteList.set('abc', { code: 'abc', uses: 1, inviter: u.c1 });
  await R('events/guildMemberAdd').execute(guild.members.cache.get(newbie.id));
  const inv = await models.Invite.findOne({ userId: newbie.id }).lean();
  expect(inv?.inviterId === u.c1.id && !inv.fake, 'zaproszenia: rozpoznany zapraszający', JSON.stringify(inv));
  expect([...(await H.channel('welcome')).messages.cache.values()].length === 1, 'lobby: powitanie');
  const fresh = new M.FakeUser(H.client, { username: 'fresh', ageDays: 1 });
  guild.addMember(fresh);
  guild.inviteList.set('abc', { code: 'abc', uses: 2, inviter: u.c1 });
  await R('events/guildMemberAdd').execute(guild.members.cache.get(fresh.id));
  expect((await models.Invite.findOne({ userId: fresh.id }).lean())?.fake, 'zaproszenia: nowe konto oznaczone');
  await R('events/guildMemberRemove').execute(guild.members.cache.get(newbie.id));
  expect((await models.Invite.findOne({ userId: newbie.id }).lean())?.left, 'zaproszenia: wyjście zapisane');
  i = await H.cmd(u.c1, 'zaproszenia', { sub: 'sprawdz' });
  ok(i, '/zaproszenia sprawdz');
  i = await H.cmd(u.c1, 'zaproszenia', { sub: 'ranking' });
  ok(i, '/zaproszenia ranking');
  i = await H.button(u.c1, 'iv:me', null);
  ok(i, 'zaproszenia: przycisk');
  i = await H.button(u.c1, 'iv:top', null);
  ok(i, 'zaproszenia: ranking przycisk');
  for (const [name, vals] of [
    ['profil', {}],
    ['profil', { uzytkownik: u.c2 }],
    ['serwer', {}],
    ['statystyki', {}],
    ['poziom', {}],
    ['ranking', { typ: 'clients' }],
    ['ranking', { typ: 'levels' }],
    ['ranking', { typ: 'hunt' }],
    ['ranking', { typ: 'invites' }],
    ['pomoc', {}],
    ['legitcheck', { sub: 'lista' }],
    ['panel', { typ: 'kalendarz' }],
  ]) {
    i = await H.cmd(name === 'legitcheck' || name === 'panel' ? u.owner : u.c1, name, vals);
    ok(i, `/${name} ${Object.keys(vals).join(',')}`);
  }
  i = await H.cmd(u.owner, 'pomoc', {});
  expect(/administracji/.test(i.text()), '/pomoc: sekcja admina dla admina');
  i = await H.cmd(u.c1, 'legitcheck', { sub: 'usun', numer: 1 });
  denied(i, '/legitcheck usun – klient');
  i = await H.cmd(u.owner, 'legitcheck', { sub: 'usun', numer: 999 });
  denied(i, '/legitcheck usun – brak');
  i = await H.button(u.c1, 'dc:check', null);
  ok(i, 'zniżki: sprawdź kod');
  i = await H.modal(u.c1, 'dc:checkform', { code: 'BRAK' });
  denied(i, 'zniżki: nieistniejący kod');
  i = await H.button(u.c1, 'hn:top', null);
  ok(i, 'polowanie: ranking przycisk');

  out('▶ start bota (ready) i przeładowanie po restarcie');
  await R('events/ready').execute(H.client);
  expect(H.client.application.description.includes('WinterCode × monkey'), 'ready: opis bota ustawiony', H.client.application.description);
  expect(guild.emojis.cache.size === 3, 'ready: 3 emotki wgrane');
  expect(/osób na serwerze/.test(H.client.activity?.t), 'ready: status', H.client.activity?.t);
  R('database/guildConfig').clearConfigCache();
  cfg = await H.cfg(false);
  expect(cfg.branding.name === 'FROST' && cfg.platforms.length === 1, 'restart: konfiguracja z MongoDB');

  const unexpectedErrors = errors.filter((e) => !/Opis bota/.test(e));
  const viol = [...new Set(require('./mock').log.violations)];
  expect(!viol.length, 'limity Discord API', viol.slice(0, 20).join('\n'));
  out(`\nWynik: ${results.pass} ✓  ${results.fail} ✗`);
  if (unexpectedErrors.length) out('Błędy w konsoli:\n' + unexpectedErrors.slice(0, 20).join('\n---\n'));
  await require('mongoose').disconnect();
  await repl.stop();
  process.exit(results.fail ? 1 : 0);
})().catch((e) => {
  process.stdout.write('CRASH ' + e.stack + '\n');
  process.exit(2);
});
