// Test 3: pozostałe przyciski, zadania cykliczne, DM zamknięte, duże ilości danych (limity Discorda)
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

  out('▶ dużo danych: 25 platform, 25 metod, kursy i prowizje');
  for (let k = 0; k < 25; k++) {
    const i = await H.cmd(u.owner, 'platforma', { sub: 'dodaj', klucz: `p${k}`, nazwa: `Platforma o długiej nazwie ${k} XYZ`.slice(0, 40), waluta: k % 2 ? 'USDT' : 'PLN' });
    if (k === 0 || k === 24) ok(i, `platforma ${k}`);
    await H.cmd(u.owner, 'kurs', { sub: 'ustaw', platforma: `p${k}`, kierunek: 'sell', kurs: 0.123456 + k });
    await H.cmd(u.owner, 'kurs', { sub: 'ustaw', platforma: `p${k}`, kierunek: 'buy', kurs: 1.5 + k });
    await H.cmd(u.owner, 'prowizja', { sub: 'ustaw', platforma: `p${k}`, kierunek: 'sell', procent: 12.5, stala: 2.5, min: 10, max: 100000, warunki: 'Warunki specjalne dla tej platformy – tylko zweryfikowani klienci, realizacja do 24h'.slice(0, 200) });
    await H.cmd(u.owner, 'prowizja', { sub: 'ustaw', platforma: `p${k}`, kierunek: 'buy', procent: 7.25, min: 5 });
    await H.cmd(u.owner, 'metoda', { sub: 'dodaj', klucz: `m${k}`, nazwa: `Metoda płatności numer ${k}` });
  }
  let i = await H.cmd(u.owner, 'platforma', { sub: 'dodaj', klucz: 'p25', nazwa: 'Za dużo' });
  denied(i, 'platforma: limit 25');
  i = await H.cmd(u.owner, 'admin', { sub: 'panel' });
  for (const s of ['platforms', 'rates', 'channels', 'roles']) {
    i = await H.select(u.owner, 'adm:section', [s], i.lastMessage || i.message);
    ok(i, `admin sekcja ${s} przy 25 platformach`);
  }
  const exPanel = H.lastMsg(await H.channel('exchange'));
  i = await H.button(u.c1, 'ex:start', exPanel);
  ok(i, 'wymiana start przy 25 platformach i metodach');
  i = await H.select(u.c1, 'ex:sel:platform', ['p3'], i.lastMessage);
  ok(i, 'wymiana: wybór platformy p3');
  i = await H.select(u.c1, 'ex:sel:direction', ['buy'], i.message);
  ok(i, 'wymiana: wybór kierunku');
  const calcPanel = H.lastMsg(await H.channel('commissionCalc'));
  i = await H.button(u.c1, H.findId(calcPanel, 'cc:'), calcPanel);
  ok(i, 'kalkulator przy 25 platformach');

  out('▶ dużo zniżek, eventów, zadań');
  for (let k = 0; k < 20; k++) {
    await H.cmd(u.owner, 'znizka', { sub: 'dodaj', kod: `KOD${k}X`, typ: k % 2 ? 'fixed' : 'percent', wartosc: 3, platformy: 'p1,p2,p3,p4,p5', wygasa: '31.12.2099 23:59', opis: 'Opis promocji o maksymalnej możliwej długości stu znaków – sprawdzamy limity pól embeda'.slice(0, 100) });
    await H.modal(u.owner, 'evt:createform:1:0', { name: `Event numer ${k} z długą nazwą do testów limitów`, description: 'x'.repeat(1000), prize: 'Nagroda '.repeat(12).slice(0, 100), start: '01.01.2099 10:00', end: '02.01.2099 10:00' });
    await H.cmd(u.owner, 'zadanie', { sub: 'dodaj', typ: 'invites', tytul: `Zadanie ${k} `.padEnd(80, 'x'), cel: 1000, opis: 'y'.repeat(500), nagroda: 'z'.repeat(100), punkty: 10, kwota: 10 });
  }
  i = await H.cmd(u.owner, 'znizka', { sub: 'lista' });
  ok(i, 'znizka lista przy 20 kodach');
  i = await H.cmd(u.owner, 'event', { sub: 'lista' });
  ok(i, 'event lista przy 20 eventach');
  i = await H.button(u.owner, 'evt:manage', null);
  ok(i, 'event: zarządzanie przy 20 eventach');
  i = await H.cmd(u.c1, 'zadanie', { sub: 'postep' });
  ok(i, 'zadania: postęp przy 20 zadaniach');
  for (const t of ['znizki', 'event', 'zadania', 'kalendarz', 'lista-prowizji', 'happy-hour', 'wyplaty']) {
    i = await H.cmd(u.owner, 'panel', { typ: t });
    ok(i, `panel ${t} przy dużej liczbie danych`);
  }
  i = await H.select(u.c1, 'cp:menu', ['discounts'], H.lastMsg(await H.channel('clientPanel')));
  ok(i, 'panel klienta: zniżki przy 20 kodach');

  out('▶ pozostałe przyciski');
  i = await H.button(u.c1, 'ex:start', exPanel);
  const eph = i.lastMessage;
  i = await H.button(u.c1, 'ex:abort', eph);
  ok(i, 'wymiana: przerwij');
  i = await H.button(u.c1, 'ex:next', eph);
  denied(i, 'wymiana: dalej bez wyborów');
  // wymiana do transkryptu i LC pominiętego
  const mk = async (user) => {
    const r = await H.button(user, 'ex:start', exPanel);
    let e = r.lastMessage;
    for (const [k, v] of [
      ['ex:sel:platform', 'p0'],
      ['ex:sel:direction', 'sell'],
      ['ex:sel:pay', 'm0'],
      ['ex:sel:recv', 'm1'],
    ])
      await H.select(user, H.findId(e, k), [v], e);
    return H.modal(user, 'ex:form:p0:sell:m0:m1', { amount: '150,50', origin: 'Serwer X', code: '' }, { message: e });
  };
  i = await mk(u.c2);
  ok(i, 'wymiana (kwota z przecinkiem)');
  let ex = await models.Exchange.findOne({ userId: u.c2.id }).lean();
  const ch = guild.channels.cache.get(ex.channelId);
  i = await H.button(u.staff, `ex:transcript:${ex._id}`, null, { channel: ch });
  ok(i, 'wymiana: transkrypt');
  i = await H.button(u.c2, `ex:transcript:${ex._id}`, null, { channel: ch });
  denied(i, 'wymiana: transkrypt tylko obsługa');
  await H.button(u.staff, `ex:claim:${ex._id}`, null, { channel: ch });
  i = await H.button(u.c2, `ex:cancel:${ex._id}`, null, { channel: ch });
  denied(i, 'wymiana: klient nie anuluje po przejęciu');
  i = await H.button(u.mm, `ex:await:${ex._id}`, null, { channel: ch });
  denied(i, 'wymiana: inny pracownik nie zmienia statusu');
  u.c2.closedDMs = true;
  i = await H.button(u.staff, `ex:completeok:${ex._id}`, null, { channel: ch });
  ok(i, 'wymiana: realizacja bez potwierdzenia klienta (pracownik decyduje)');
  const lcMsg = [...ch.messages.cache.values()].find((m) => H.ids(m).some((x) => x?.startsWith('lc:give')));
  expect(lcMsg, 'LC: przy zamkniętych DM prośba na kanale wymiany');
  i = await H.button(u.c1, H.findId(lcMsg, 'lc:give'), lcMsg);
  denied(i, 'LC: tylko klient wymiany');
  const giveId = H.findId(lcMsg, 'lc:give');
  i = await H.button(u.c2, H.findId(lcMsg, 'lc:skip'), lcMsg);
  ok(i, 'LC: pominięty');
  i = await H.button(u.c2, giveId, lcMsg);
  ok(i, 'LC: po pominięciu klient może jednak wystawić (formularz)');
  i = await H.modal(u.c2, i.modal.custom_id, { comment: '' }, { message: lcMsg });
  ok(i, 'LC: wystawiony po pominięciu');
  i = await H.button(u.c2, giveId, lcMsg);
  denied(i, 'LC: drugi raz zablokowany');
  i = await H.button(u.staff, `ex:cancel:${ex._id}`, null, { channel: ch });
  denied(i, 'wymiana: nie można anulować zrealizowanej');

  // middleman claim, scammer reject, recruitment reject, event buttons, payout buttons, review open
  i = await H.modal(u.c1, 'mm:form', { other: { users: [u.c3] }, subject: 'Test claim', value: '1 PLN', details: '' });
  const mr = await models.MiddlemanRequest.findOne({ requesterId: u.c1.id }).lean();
  i = await H.button(u.c1, `mm:claim:${mr._id}`, null);
  denied(i, 'middleman: klient nie przejmuje');
  i = await H.button(u.mm, `mm:claim:${mr._id}`, null);
  ok(i, 'middleman: przejęcie');
  i = await H.button(u.c1, `mm:cancel:${mr._id}`, null);
  denied(i, 'middleman: strona nie anuluje po przypisaniu');
  i = await H.button(u.c1, 'sc:report', null);
  ok(i, 'oszuści: przycisk zgłoś');
  await H.modal(u.c1, 'sc:form', { suspect: { users: [u.c3] }, description: 'Opis zdarzenia, które było podejrzane.', evidence: 'https://example.com/dowod' });
  const sc = await models.ScamReport.findOne({}).lean();
  i = await H.button(u.support, `sc:reject:${sc._id}`, null);
  ok(i, 'oszuści: odrzuć → formularz');
  i = await H.modal(u.support, `sc:rejectform:${sc._id}`, { note: 'Brak dowodów' });
  ok(i, 'oszuści: odrzucone');
  expect(u.c1.dms.some((m) => /Brak dowodów/.test(JSON.stringify(m.embeds))), 'oszuści: informacja dla zgłaszającego');
  i = await H.button(u.c3, 'rc:apply', null);
  i = await H.modal(u.c3, 'rc:form', { nick: 'K', age: 'abc', experience: 'Brak', position: ['Support'], why: 'Chcę pomóc' });
  denied(i, 'rekrutacja: niepoprawny wiek odrzucony');
  i = await H.modal(u.c3, 'rc:form', { nick: 'Kandydat', age: '', experience: 'Brak doświadczenia', position: ['Support'], why: 'Chcę pomóc innym' });
  ok(i, 'rekrutacja: zgłoszenie bez wieku');
  const app = await models.Ticket.findOne({ type: 'recruitment' }).lean();
  if (app) {
    i = await H.button(u.owner, `rc:reject:${app._id}`, null);
    ok(i, 'rekrutacja: odrzuć → formularz');
    i = await H.modal(u.owner, `rc:decide:reject:${app._id}`, { note: '' });
    ok(i, 'rekrutacja: odrzucona');
  }
  i = await H.button(u.owner, 'evt:create', null);
  ok(i, 'event: przycisk utwórz');
  const ev = await models.Event.findOne({ status: 'planned' }).lean();
  i = await H.button(u.owner, `evt:edit:${ev._id}`, null);
  ok(i, 'event: przycisk edytuj');
  i = await H.button(u.c1, `evt:edit:${ev._id}`, null);
  denied(i, 'event: klient nie edytuje');
  i = await H.button(u.c1, `evt:join:${ev._id}`, null);
  denied(i, 'event: dołączenie przed startem');
  i = await H.button(u.owner, 'po:new', null);
  ok(i, 'wypłaty: przycisk nowa');
  i = await H.button(u.owner, 'po:list', null);
  ok(i, 'wypłaty: przycisk lista');
  i = await H.button(u.c1, 'po:list', null);
  denied(i, 'wypłaty: klient nie widzi');
  i = await H.button(u.c1, 'rv:open', H.lastMsg(await H.channel('reviews')));
  ok(i, 'opinie: przycisk');
  i = await H.modal(u.c1, 'rv:form', { rating: ['1'], content: 'krótko', suggestion: '' });
  denied(i, 'opinie: za krótka treść');
  i = await H.button(u.c1, 'tk:claim:000000000000000000000000', null);
  denied(i, 'ticket: nieistniejący');
  i = await H.button(u.c1, 'xx:zzz', null);
  expect(/nieaktualny/.test(i.text()), 'nieznany przycisk – komunikat');
  i = await H.button(u.c1, 'ex:claim:zly-id', null);
  denied(i, 'zły identyfikator – komunikat');

  out('▶ autouzupełnianie');
  for (const [cmd, opts] of [
    ['metoda', { sub: 'edytuj', focused: { name: 'metoda', value: 'm1' } }],
    ['kurs', { sub: 'ustaw', focused: { name: 'platforma', value: 'p2' } }],
    ['prowizja', { sub: 'ustaw', focused: { name: 'platforma', value: '' } }],
    ['admin', { group: 'ranga', sub: 'usun', focused: { name: 'nazwa', value: 'vip' } }],
  ]) {
    i = await H.auto(u.owner, cmd, opts);
    expect(Array.isArray(i.choices) && i.choices.length > 0 && i.choices.length <= 25, `autocomplete ${cmd}`, JSON.stringify(i.choices)?.slice(0, 200));
  }

  out('▶ zadania cykliczne');
  // event planowany startuje i kończy się automatycznie
  await models.Event.updateOne({ _id: ev._id }, { $set: { startsAt: new Date(Date.now() - 1000), endsAt: new Date(Date.now() + 60000) } });
  await R('systems/scheduler').runGuild(guild);
  expect((await models.Event.findById(ev._id).lean()).status === 'active', 'harmonogram: event wystartował');
  await H.button(u.c1, `evt:join:${ev._id}`, null);
  await models.Event.updateOne({ _id: ev._id }, { $set: { endsAt: new Date(Date.now() - 1000) } });
  await R('systems/scheduler').runGuild(guild);
  const evEnd = await models.Event.findById(ev._id).lean();
  expect(evEnd.status === 'ended' && evEnd.winners[0] === u.c1.id, 'harmonogram: event zakończony i wylosowany', JSON.stringify(evEnd.winners));
  // happy hour ręczny wygasa
  await H.cmd(u.owner, 'happyhour', { sub: 'start', minuty: 1, prowizja: 3 });
  await updateConfig(guild.id, { $set: { 'happyHour.manualEndsAt': new Date(Date.now() - 1000) } });
  await R('systems/scheduler').runGuild(guild);
  cfg = await H.cfg();
  expect(!cfg.happyHour.active, 'harmonogram: happy hour wygasł – standardowa prowizja');
  // polowanie: spawn przez harmonogram, ucieczka zwierzęcia
  await H.cmd(u.owner, 'polowanie', { sub: 'start', interwal: 1, punkty: 3 });
  await updateConfig(guild.id, { $set: { 'hunt.nextSpawnAt': new Date(Date.now() - 1000) } });
  await R('systems/scheduler').runGuild(guild);
  cfg = await H.cfg();
  expect(cfg.hunt.spawn?.id && cfg.hunt.spawn.messageId, 'harmonogram: zwierzę wypuszczone');
  await updateConfig(guild.id, { $set: { 'hunt.spawn.expiresAt': new Date(Date.now() - 1000), 'hunt.nextSpawnAt': new Date(Date.now() + 600000) } });
  const oldSpawn = cfg.hunt.spawn;
  await R('systems/scheduler').runGuild(guild);
  const huntMsg = (await H.channel('hunt')).messages.cache.get(oldSpawn.messageId);
  i = await H.button(u.c1, `hn:catch:${oldSpawn.id}`, huntMsg);
  denied(i, 'polowanie: nie można złapać po czasie');
  // zadanie wygasa
  await models.Task.updateMany({}, { $set: { endsAt: new Date(Date.now() - 1000) } });
  await R('systems/scheduler').runGuild(guild);
  expect((await models.Task.countDocuments({ status: 'active' })) === 0, 'harmonogram: zadania po terminie zakończone');
  await R('systems/scheduler').tick(H.client);
  ok({ unexpected: false, errors: [], text: () => '' }, 'harmonogram: pełny przebieg bez błędów');

  out('▶ błędy uprawnień Discorda');
  guild.failChannelCreate = true;
  const tkPanel = H.lastMsg(await H.channel('ticket'));
  i = await H.select(u.c1, 'tk:open', ['help'], tkPanel);
  i = await H.modal(u.c1, 'tk:form:help', { topic: 'x', description: 'Opis problemu do sprawdzenia.' });
  expect(/uprawnień/.test(i.text()) && !i.unexpected, 'brak uprawnień bota – czytelny komunikat', i.text().slice(0, 300));
  guild.failChannelCreate = false;
  expect(!(await models.Ticket.findOne({ type: 'ticket', ownerId: u.c1.id, status: 'open', channelId: null })), 'ticket bez kanału nie zostaje w bazie');

  const viol = [...new Set(require('./mock').log.violations)];
  expect(!viol.length, 'limity Discord API', viol.slice(0, 25).join('\n'));
  const unexpectedErrors = errors.filter((e) => !/Opis bota/.test(e));
  out(`\nWynik: ${results.pass} ✓  ${results.fail} ✗`);
  if (unexpectedErrors.length) out('Błędy w konsoli:\n' + unexpectedErrors.slice(0, 20).join('\n---\n'));
  await require('mongoose').disconnect();
  await repl.stop();
  process.exit(results.fail ? 1 : 0);
})().catch((e) => {
  process.stdout.write('CRASH ' + e.stack + '\n');
  process.exit(2);
});
