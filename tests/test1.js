// Test 1: instalacja, konfiguracja, pełny cykl wymiany, zniżki, legit check
const { start } = require('./harness');

(async () => {
  const { H, R, expect, results, errors, out, repl } = await start();
  const { users: u, guild } = H;
  const models = R('models');
  const ok = (i, label) => expect(!i.unexpected && !i.errors.length && !/"description":"❌ ︲/.test(i.text()), label, [i.text(), ...i.errors].join(' | '));
  const notErr = (i) => !/❌/.test(i.text());

  out('▶ /setup');
  let i = await H.cmd(u.c1, 'setup');
  expect(/tylko dla administracji/.test(i.text()), 'setup: odmowa dla klienta');
  i = await H.cmd(u.owner, 'setup');
  ok(i, 'setup działa');
  let cfg = await H.cfg();
  expect(Object.keys(cfg.channels).length >= 38, 'setup: kanały i kategorie zapisane', Object.keys(cfg.channels).length);
  expect(Object.keys(cfg.roles).length === 7, 'setup: role zapisane');
  expect(cfg.ranks.every((r) => r.roleId), 'setup: role rang');
  const panelCount = Object.keys(cfg.panels || {}).length;
  expect(panelCount === 21, 'setup: 21 paneli wysłanych', panelCount + ' ' + i.text());
  // drugi /setup nie duplikuje
  const chCount = guild.channels.cache.size;
  i = await H.cmd(u.owner, 'setup');
  ok(i, 'setup ponownie');
  expect(guild.channels.cache.size === chCount, 'setup: brak duplikatów kanałów');

  // role obsługi
  cfg = await H.cfg();
  await guild.members.cache.get(u.staff.id).roles.add(cfg.roles.exchanger);
  await guild.members.cache.get(u.mm.id).roles.add(cfg.roles.middleman);
  await guild.members.cache.get(u.support.id).roles.add(cfg.roles.support);

  out('▶ konfiguracja platform, metod, kursów, prowizji');
  i = await H.cmd(u.c1, 'platforma', { sub: 'dodaj', klucz: 'x', nazwa: 'X' });
  expect(/tylko dla administracji/.test(i.text()), 'platforma: odmowa dla klienta');
  i = await H.cmd(u.owner, 'platforma', { sub: 'dodaj', klucz: 'Zly Klucz', nazwa: 'X' });
  expect(/Klucz może/.test(i.text()), 'platforma: walidacja klucza');
  i = await H.cmd(u.owner, 'platforma', { sub: 'dodaj', klucz: 'srv', nazwa: 'Serwer Alfa', emoji: '💎', waluta: 'pln' });
  ok(i, 'platforma dodaj');
  i = await H.cmd(u.owner, 'platforma', { sub: 'dodaj', klucz: 'srv', nazwa: 'Dup' });
  expect(/już istnieje/.test(i.text()), 'platforma: duplikat');
  i = await H.cmd(u.owner, 'platforma', { sub: 'dodaj', klucz: 'coin', nazwa: 'Coin', waluta: 'USDT' });
  ok(i, 'platforma dodaj 2');
  i = await H.cmd(u.owner, 'platforma', { sub: 'edytuj', platforma: 'coin', nazwa: 'Coin Pro', aktywna: true });
  ok(i, 'platforma edytuj');
  cfg = await H.cfg();
  expect(cfg.platforms.find((p) => p.key === 'coin').name === 'Coin Pro', 'platforma edytuj zapisane');
  i = await H.auto(u.owner, 'platforma', { sub: 'edytuj', focused: { name: 'platforma', value: 'co' } });
  expect(i.choices?.length === 1 && i.choices[0].value === 'coin', 'autocomplete platform', JSON.stringify(i.choices));
  i = await H.cmd(u.owner, 'metoda', { sub: 'dodaj', klucz: 'blik', nazwa: 'BLIK', emoji: '📱' });
  ok(i, 'metoda dodaj');
  i = await H.cmd(u.owner, 'metoda', { sub: 'dodaj', klucz: 'bank', nazwa: 'Przelew bankowy' });
  ok(i, 'metoda dodaj 2');
  i = await H.cmd(u.owner, 'metoda', { sub: 'edytuj', metoda: 'bank', emoji: '🏦' });
  ok(i, 'metoda edytuj');
  i = await H.cmd(u.owner, 'metoda', { sub: 'lista' });
  ok(i, 'metoda lista');
  i = await H.cmd(u.owner, 'kurs', { sub: 'ustaw', platforma: 'srv', kierunek: 'sell', kurs: 0.8 });
  ok(i, 'kurs ustaw');
  i = await H.cmd(u.owner, 'kurs', { sub: 'ustaw', platforma: 'coin', kierunek: 'buy', kurs: 0.25 });
  ok(i, 'kurs ustaw 2');
  i = await H.cmd(u.owner, 'prowizja', { sub: 'ustaw', platforma: 'srv', kierunek: 'sell', procent: 10, stala: 1, min: 10, max: 1000, warunki: 'Tylko zweryfikowani' });
  ok(i, 'prowizja ustaw');
  i = await H.cmd(u.owner, 'prowizja', { sub: 'ustaw', platforma: 'srv', kierunek: 'sell', procent: 10, min: 100, max: 10 });
  expect(/nie może być większa/.test(i.text()), 'prowizja: walidacja min/max');
  i = await H.cmd(u.owner, 'kurs', { sub: 'lista' });
  ok(i, 'kurs lista');
  expect(/Serwer Alfa/.test(i.text()), 'kurs lista zawiera platformę');
  const listCh = await H.channel('commissionList');
  const listMsg = H.lastMsg(listCh);
  expect(/Serwer Alfa/.test(JSON.stringify(listMsg.embeds)), 'panel listy prowizji odświeżony', JSON.stringify(listMsg.embeds).slice(0, 400));

  out('▶ kalkulator prowizji');
  const calcMsg = H.lastMsg(await H.channel('commissionCalc'));
  const ccOpen = H.findId(calcMsg, 'cc:');
  i = await H.button(u.c1, ccOpen, calcMsg);
  ok(i, 'kalkulator: start');
  let eph = i.lastMessage;
  for (const [key, val] of [
    ['cc:sel:platform', 'srv'],
    ['cc:sel:direction', 'sell'],
  ]) {
    const id = H.findId(eph, key);
    if (!expect(id, `kalkulator: menu ${key}`, JSON.stringify(H.ids(eph)))) break;
    i = await H.select(u.c1, id, [val], eph);
    ok(i, `kalkulator: wybór ${key}`);
  }
  const ccNext = H.findId(eph, 'cc:next');
  i = await H.button(u.c1, ccNext, eph);
  ok(i, 'kalkulator: dalej → formularz');
  expect(i.modal?.custom_id?.startsWith('cc:form'), 'kalkulator: modal', JSON.stringify(i.modal)?.slice(0, 200));
  i = await H.modal(u.c1, i.modal.custom_id, { amount: '100', code: '' }, { message: eph });
  ok(i, 'kalkulator: wynik');
  expect(/71,00/.test(i.text()) || /71/.test(i.text()), 'kalkulator: 100 − 10% − 1 = 89 → 89×0.8 = 71,20', i.text().slice(0, 1500));

  out('▶ wymiana: pełny cykl');
  const exPanel = H.lastMsg(await H.channel('exchange'));
  i = await H.button(u.c1, 'ex:start', exPanel);
  ok(i, 'wymiana: start');
  eph = i.lastMessage;
  for (const [key, val] of [
    ['ex:sel:platform', 'srv'],
    ['ex:sel:direction', 'sell'],
    ['ex:sel:pay', 'blik'],
    ['ex:sel:recv', 'bank'],
  ]) {
    const id = H.findId(eph, key);
    if (!expect(id, `wymiana: menu ${key}`, JSON.stringify(H.ids(eph)))) break;
    i = await H.select(u.c1, id, [val], eph);
    ok(i, `wymiana: wybór ${key}`);
  }
  i = await H.button(u.c1, 'ex:next', eph);
  ok(i, 'wymiana: dalej');
  const exForm = i.modal?.custom_id;
  expect(exForm === 'ex:form:srv:sell:blik:bank', 'wymiana: modal z wyborami', exForm);
  i = await H.modal(u.c1, exForm, { amount: '5', origin: 'Serwer Alfa', code: '' }, { message: eph });
  expect(/min/i.test(i.text()) && !i.unexpected, 'wymiana: kwota poniżej minimum odrzucona', i.text().slice(0, 500));
  i = await H.modal(u.c1, exForm, { amount: '100', origin: 'Serwer Alfa', code: 'NIEMA' }, { message: eph });
  expect(/nie istnieje/.test(i.text()), 'wymiana: zły kod rabatowy', i.text().slice(0, 300));
  i = await H.modal(u.c1, exForm, { amount: '100', origin: 'Serwer Alfa', code: '' }, { message: eph });
  ok(i, 'wymiana: utworzona');
  let ex = await models.Exchange.findOne({ userId: u.c1.id }).lean();
  expect(ex && ex.status === 'pending', 'wymiana: zapis w bazie');
  expect(ex.commissionAmount === 1100 && ex.receiveAmount === 7120, 'wymiana: wyliczenia (prowizja 11 zł, otrzyma 71,20)', JSON.stringify({ c: ex.commissionAmount, r: ex.receiveAmount }));
  const exCh = guild.channels.cache.get(ex.channelId);
  expect(exCh, 'wymiana: kanał prywatny');
  expect(exCh?.overwrites.has(u.c1.id), 'wymiana: klient ma dostęp');
  const exMsg = exCh.messages.cache.get(ex.messageId);
  expect(exMsg, 'wymiana: wiadomość w kanale');
  const queue = await H.channel('staffQueue');
  expect(queue.messages.cache.get(ex.staffMessageId), 'wymiana: zgłoszenie w kolejce obsługi');

  // klient nie może przejąć / zrealizować
  i = await H.button(u.c1, `ex:claim:${ex._id}`, exMsg);
  expect(/Tylko obsługa/.test(i.text()), 'wymiana: klient nie może przejąć');
  i = await H.button(u.c1, `ex:complete:${ex._id}`, exMsg);
  expect(/❌/.test(i.text()) && !i.unexpected, 'wymiana: klient nie może zrealizować');
  i = await H.button(u.staff, `ex:complete:${ex._id}`, exMsg);
  expect(/nie można teraz/.test(i.text()), 'wymiana: nie można zrealizować przed przejęciem', i.text().slice(0, 300));
  i = await H.button(u.staff, `ex:claim:${ex._id}`, exMsg);
  ok(i, 'wymiana: obsługa przejmuje');
  i = await H.button(u.mm, `ex:claim:${ex._id}`, exMsg);
  expect(/❌/.test(i.text()), 'wymiana: drugie przejęcie zablokowane', i.text().slice(0, 300));
  i = await H.button(u.staff, `ex:data:${ex._id}`, exMsg);
  ok(i, 'wymiana: podgląd danych (brak)');
  i = await H.button(u.staff, `ex:await:${ex._id}`, exMsg);
  ok(i, 'wymiana: oczekuje na potwierdzenie');
  i = await H.button(u.c2, `ex:clientok:${ex._id}`, exMsg);
  expect(/Tylko klient/.test(i.text()), 'wymiana: obcy nie potwierdza');
  i = await H.button(u.c1, `ex:clientok:${ex._id}`, exMsg);
  ok(i, 'wymiana: klient potwierdza');
  i = await H.button(u.staff, `ex:complete:${ex._id}`, exMsg);
  ok(i, 'wymiana: pytanie o potwierdzenie realizacji');
  const confirmMsg = i.lastMessage;
  const okId = H.findId(confirmMsg, 'ex:completeok');
  // dwa równoległe kliknięcia – tylko jedno może zrealizować
  const [a, b] = await Promise.all([H.button(u.staff, okId, confirmMsg), H.button(u.staff, okId, confirmMsg)]);
  ex = await models.Exchange.findById(ex._id).lean();
  expect(ex.status === 'completed', 'wymiana: zrealizowana', ex.status);
  const tx = await models.Transaction.countDocuments({});
  expect(tx === 1, 'wymiana: dokładnie jedna transakcja mimo podwójnego kliknięcia', tx + ' ' + a.text().slice(0, 200) + b.text().slice(0, 200));
  const usr = await models.User.findOne({ userId: u.c1.id }).lean();
  expect(usr.exchangesCount === 1 && usr.volume === ex.volume, 'wymiana: statystyki klienta raz', JSON.stringify(usr));
  expect(guild.members.cache.get(u.c1.id).roles.cache.has(cfg.roles.client), 'wymiana: rola Klient nadana');
  const feed = await H.channel('exchangesFeed');
  const feedTxt = JSON.stringify([...feed.messages.cache.values()].map((m) => m.embeds));
  expect(feed.messages.cache.size === 1, 'wymiana: publikacja na kanale wymian klientów');
  expect(!feedTxt.includes(u.c1.id) && !feedTxt.includes('client1'), 'wymiana: feed bez danych klienta', feedTxt.slice(0, 500));

  out('▶ legit check');
  const dm = u.c1.dms.find((m) => H.ids(m).some((x) => x?.startsWith('lc:give')));
  expect(dm, 'LC: prośba w DM', JSON.stringify(u.c1.dms.map((m) => H.ids(m))));
  if (dm) {
    const giveId = H.findId(dm, 'lc:give');
    i = await H.button(u.c1, giveId, dm, { dm: true });
    ok(i, 'LC: formularz z DM');
    const lcForm = i.modal?.custom_id;
    i = await H.modal(u.c1, lcForm, { comment: 'Szybko i sprawnie, polecam!' }, { message: dm, dm: true });
    ok(i, 'LC: wystawiony');
    i = await H.modal(u.c1, lcForm, { comment: 'drugi raz' }, { message: dm, dm: true });
    expect(/❌/.test(i.text()) && !i.unexpected, 'LC: drugi raz zablokowany', i.text().slice(0, 300));
    const lcCount = await models.LegitCheck.countDocuments({});
    expect(lcCount === 1, 'LC: jeden w bazie');
    const lcCh = await H.channel('legitChecks');
    expect(lcCh.messages.cache.size === 1, 'LC: opublikowany');
  }

  out('▶ zamknięcie kanału wymiany');
  await R('database/guildConfig').updateConfig(guild.id, { $set: { 'settings.closeDelaySeconds': 0 } });
  i = await H.button(u.c1, `ex:close:${ex._id}`, exMsg, { channel: exCh });
  ok(i, 'wymiana: zamknięcie');
  await H.sleep(50);
  expect(!guild.channels.cache.has(exCh.id), 'wymiana: kanał usunięty');
  const logs = await H.channel('logs');
  expect([...logs.messages.cache.values()].some((m) => m.files?.length), 'wymiana: transkrypt w logach');

  out('▶ zniżki');
  i = await H.cmd(u.owner, 'znizka', { sub: 'dodaj', kod: 'zima10', typ: 'percent', wartosc: 5, limit: 1, opis: 'Zimowa promka' });
  ok(i, 'znizka dodaj');
  i = await H.cmd(u.owner, 'znizka', { sub: 'dodaj', kod: 'ZIMA10', typ: 'percent', wartosc: 5 });
  expect(/już istnieje/.test(i.text()), 'znizka: duplikat');
  i = await H.cmd(u.owner, 'znizka', { sub: 'dodaj', kod: 'VIP5', typ: 'fixed', wartosc: 5, uzytkownik: u.c2, wygasa: '31.12.2099 23:59', platformy: 'srv' });
  ok(i, 'znizka dodaj prywatna');
  i = await H.cmd(u.owner, 'znizka', { sub: 'edytuj', kod: 'VIP5', na_osobe: 2 });
  ok(i, 'znizka edytuj');
  i = await H.auto(u.owner, 'znizka', { sub: 'info', focused: { name: 'kod', value: 'vi' } });
  expect(i.choices?.[0]?.value === 'VIP5', 'znizka autocomplete');
  // klient 2: wymiana z kodem ZIMA10
  const makeExchange = async (user, code, amount = '200') => {
    const r = await H.button(user, 'ex:start', exPanel);
    let e = r.lastMessage;
    if (!H.findId(e, 'ex:sel:')) return r;
    for (const [key, val] of [
      ['ex:sel:platform', 'srv'],
      ['ex:sel:direction', 'sell'],
      ['ex:sel:pay', 'blik'],
      ['ex:sel:recv', 'bank'],
    ]) await H.select(user, H.findId(e, key), [val], e);
    return H.modal(user, 'ex:form:srv:sell:blik:bank', { amount, origin: 'test', code }, { message: e });
  };
  i = await makeExchange(u.c2, 'zima10');
  ok(i, 'wymiana z kodem');
  let ex2 = await models.Exchange.findOne({ userId: u.c2.id }).sort({ createdAt: -1 }).lean();
  expect(ex2.discountCode === 'ZIMA10' && ex2.commissionPercent === 5, 'zniżka: prowizja obniżona do 5%', JSON.stringify({ c: ex2.discountCode, p: ex2.commissionPercent }));
  let d = await models.Discount.findOne({ code: 'ZIMA10' }).lean();
  expect(d.uses === 1 && d.usage[0].status === 'reserved', 'zniżka: zarezerwowana');
  i = await makeExchange(u.c3, 'ZIMA10');
  expect(/maksymalną liczbę|wykorzystany/.test(i.text()), 'zniżka: limit użyć', i.text().slice(0, 300));
  i = await makeExchange(u.c3, 'VIP5');
  expect(/nie jest przypisany/.test(i.text()), 'zniżka: kod prywatny dla innej osoby', i.text().slice(0, 300));
  // anulowanie zwalnia kod
  const ex2Ch = guild.channels.cache.get(ex2.channelId);
  const ex2Msg = ex2Ch.messages.cache.get(ex2.messageId);
  i = await H.button(u.c2, `ex:cancel:${ex2._id}`, ex2Msg);
  ok(i, 'wymiana: anuluj → formularz');
  i = await H.modal(u.c2, `ex:cancelform:${ex2._id}`, { reason: 'zmiana planów' }, { channel: ex2Ch });
  ok(i, 'wymiana: anulowana');
  d = await models.Discount.findOne({ code: 'ZIMA10' }).lean();
  expect(d.uses === 0 && d.usage[0].status === 'released', 'zniżka: zwolniona po anulowaniu', JSON.stringify(d.usage));
  ex2 = await models.Exchange.findById(ex2._id).lean();
  expect(ex2.status === 'cancelled', 'wymiana: status anulowana');
  i = await H.cmd(u.owner, 'znizka', { sub: 'info', kod: 'ZIMA10' });
  ok(i, 'znizka info');
  expect(/zwolniony/.test(i.text()), 'znizka info: historia użyć');
  i = await H.cmd(u.owner, 'znizka', { sub: 'lista' });
  ok(i, 'znizka lista');
  i = await H.cmd(u.owner, 'znizka', { sub: 'usun', kod: 'VIP5' });
  ok(i, 'znizka usun');
  i = await H.cmd(u.owner, 'znizka', { sub: 'edytuj', kod: 'VIP5', aktywny: true });
  ok(i, 'znizka ponowne włączenie');

  // limit otwartych wymian
  await makeExchange(u.c3, '');
  await makeExchange(u.c3, '');
  i = await makeExchange(u.c3, '');
  expect(/limit/.test(i.text()), 'wymiana: limit otwartych wymian', i.text().slice(0, 300));

  i = await H.cmd(u.staff, 'wymiana', { sub: 'lista' });
  ok(i, '/wymiana lista (obsługa)');
  expect(/OTWARTE WYMIANY/.test(i.text()), '/wymiana lista – widok obsługi');
  i = await H.cmd(u.c1, 'wymiana', { sub: 'lista' });
  ok(i, '/wymiana lista (klient)');
  i = await H.cmd(u.c1, 'wymiana', { sub: 'info', numer: 1 });
  ok(i, '/wymiana info (własna)');
  i = await H.cmd(u.c2, 'wymiana', { sub: 'info', numer: 1 });
  expect(/Nie znaleziono/.test(i.text()), '/wymiana info cudzej zablokowane');
  i = await H.cmd(u.c1, 'wymiana', { sub: 'start' });
  ok(i, '/wymiana start');

  // platforma usuń usuwa kursy
  i = await H.cmd(u.owner, 'kurs', { sub: 'usun', platforma: 'coin', kierunek: 'buy' });
  ok(i, 'kurs usun');
  i = await H.cmd(u.owner, 'prowizja', { sub: 'usun', platforma: 'srv', kierunek: 'buy' });
  expect(/nie była ustawiona/.test(i.text()), 'prowizja usun nieistniejącej');
  i = await H.cmd(u.owner, 'platforma', { sub: 'usun', platforma: 'coin' });
  ok(i, 'platforma usun');
  i = await H.cmd(u.owner, 'metoda', { sub: 'usun', metoda: 'bank' });
  ok(i, 'metoda usun');
  i = await H.cmd(u.owner, 'metoda', { sub: 'dodaj', klucz: 'bank', nazwa: 'Przelew' });
  ok(i, 'metoda ponownie');

  const unexpectedErrors = errors.filter((e) => !/Opis bota/.test(e));
  const viol = [...new Set(require('./mock').log.violations)];
  expect(!viol.length, 'limity Discord API', viol.slice(0, 20).join('\n'));
  out(`\nWynik: ${results.pass} ✓  ${results.fail} ✗`);
  if (unexpectedErrors.length) out('Błędy w konsoli:\n' + unexpectedErrors.slice(0, 15).join('\n---\n'));
  await require('mongoose').disconnect();
  await repl.stop();
  process.exit(results.fail ? 1 : 0);
})().catch((e) => {
  console.log = console.info;
  process.stdout.write('CRASH ' + e.stack + '\n');
  process.exit(2);
});
