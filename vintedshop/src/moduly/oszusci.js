// 🚨 OSZUŚCI – społeczność zgłasza (z dowodami), zespół zatwierdza / odrzuca, ostrzeżenie trafia na kanał
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, link, ok, err, info, L, k, EPH } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { przeslane, pobierzZdjecia, linkiZWiadomosci } = require('../core/pliki');
const { naDole } = require('../core/nadole');
const { AttachmentBuilder } = require('../core/lib');

const db = store('oszusci', { counter: 0, reports: {} });
const zatwierdzone = () => Object.values(db.data.reports).filter((r) => r.status === 'zatwierdzone');

function szukaj(userId, tekst) {
  const q = String(tekst || '').toLowerCase().trim();
  return zatwierdzone().filter((r) => (userId && r.targetId === userId) || (q.length >= 3 && [r.targetText, r.vinted, r.targetTag].some((x) => x && String(x).toLowerCase().includes(q))));
}
const inneZgloszenia = (r) => zatwierdzone().filter((x) => x.num !== r.num && ((r.targetId && x.targetId === r.targetId) || (r.vinted && x.vinted === r.vinted))).length;
const kto = (r) => [r.targetId ? `<@${r.targetId}> (${k(r.targetTag || r.targetId)})` : null, r.targetText && r.targetText !== r.vinted ? k(r.targetText) : null].filter(Boolean).join(' • ') || k('—');

function panelOszustow() {
  const lista = zatwierdzone().sort((a, b) => b.at - a.at);
  return panel()
    .banner('scams')
    .header('Oszuści')
    .sep()
    .q(L('siren', '**Ktoś Cię** oszukał na __Vinted__ albo na Discordzie? **Zgłoś go** – sprawdzimy __dowody__ i **ostrzeżemy** innych!'))
    .q(L('chart', `**Potwierdzone** zgłoszenia: ${k(lista.length)}${lista[0] ? ` • ostatnie <t:${lista[0].at}:R>` : ''}`))
    .q(L('arrow', '**Zanim** zapłacisz komuś spoza serwera – **sprawdź** go __poniżej__!'))
    .sep()
    .row(btn('os:report', 'Zgłoś oszusta', 'siren', 'Danger'), btn('os:check', 'Sprawdź osobę', 'search'))
    .foot('Oszuści');
}

function kartaDoSprawdzenia(r) {
  const P = panel()
    .header(`Zgłoszenie #${u.pad(r.num)}`, 'siren')
    .sep()
    .q(
      L('user', `**Zgłasza:** <@${r.reporterId}>`),
      L('ban', `**Kogo:** ${kto(r)}`),
      r.vinted ? L('vinted', `**Profil Vinted:** ${k(r.vinted)}`) : null,
      r.loss ? L('money', `**Strata:** ${k(r.loss)}`) : null,
      L('pencil', `**Co się stało:** ${k(r.desc)}`),
      inneZgloszenia(r) ? L('warn', `Ta osoba ma już ${k(inneZgloszenia(r))} potwierdzone zgłoszenia!`) : null,
    );
  if (r.status === 'oczekuje') P.sep().row(btn(`os:ok:${r.num}`, 'Zatwierdź i opublikuj', 'check', 'Success'), btn(`os:no:${r.num}`, 'Odrzuć', 'cross', 'Danger'));
  else P.q(r.status === 'zatwierdzone' ? L('check', `**Zatwierdził(a):** <@${r.reviewedBy}> • <t:${r.reviewedAt}:R>`) : L('cross', `**Odrzucił(a):** <@${r.reviewedBy}> • ${k(r.reason || 'brak powodu')}`));
  if (r.proofs?.length) P.sep().gallery(r.proofs.map((x) => `attachment://${x}`));
  return P.foot('Zgłoszenia');
}

function ostrzezenie(r, avatar) {
  const P = panel()
    .header('Uwaga – oszust', 'siren')
    .sep()
    .section([L('ban', `**Kto:** ${kto(r)}`), r.vinted ? L('vinted', `**Profil Vinted:** ${k(r.vinted)}`) : null, r.loss ? L('money', `**Strata:** ${k(r.loss)}`) : null], avatar)
    .sep()
    .q(L('pencil', `**Co się stało:** ${k(r.desc)}`), inneZgloszenia(r) ? L('warn', `**To już** ${k(`${inneZgloszenia(r) + 1}.`)} zgłoszenie tej osoby!`) : null, L('check', `Zgłoszenie **sprawdzone** przez __zespół__ • <t:${r.reviewedAt || r.at}:d>`));
  if (r.proofs?.length) P.sep().gallery(r.proofs.map((x) => `attachment://${x}`));
  return P.foot(`Oszust #${u.pad(r.num)}`);
}

async function odswiezKarte(r) {
  const ch = r.reviewMsg && (await client.channels.fetch(r.reviewMsg.channelId).catch(() => null));
  if (ch) await ch.messages.edit(r.reviewMsg.messageId, kartaDoSprawdzenia(r).edit()).catch(() => {});
}

const zespol = (i) => (m.isStaff(i.member) ? null : i.reply(err('Hola hola 😅 – zgłoszenia sprawdza **tylko __administracja__**.')));

module.exports = {
  id: 'os',
  db,
  szukaj,
  panelOszustow,
  buttons: {
    report: (i) => {
      if (require('./blacklista').naBliscie(i.user.id)) return i.reply(err('Ojj, osoby z **__blacklisty__** nie wysyłają zgłoszeń ⛔'));
      const czeka = Object.values(db.data.reports).filter((r) => r.reporterId === i.user.id && r.status === 'oczekuje').length;
      if (czeka >= 3) return i.reply(err('Spokojnie 😅 Masz już **3 zgłoszenia** czekające na __decyzję__ – daj nam chwilę!'));
      return i.showModal(
        f.modal(
          'os:m',
          '🚨 Zgłoś oszusta',
          f.osoba('Kogo zgłaszasz? (jeśli jest na serwerze)', 'osoba'),
          f.pole('Nick / ID / link do profilu Vinted', 'kto', { max: 200, placeholder: 'np. vinted.pl/member/12345-nick' }),
          f.pole('Co się stało?', 'opis', { dlugie: true, max: 1200, min: 20, placeholder: 'Co kupowałeś, ile zapłaciłeś, co się stało…' }),
          f.pole('Ile straciłeś? (opcjonalnie)', 'strata', { max: 30, wymagane: false, placeholder: 'np. 150 PLN' }),
          f.zdjecia('Dowody (screeny)', 'dowody', { wymagane: true, max: 8, opis: 'Rozmowa, potwierdzenie przelewu, profil…' }),
        ),
      );
    },
    check: (i) => require('./blacklista').buttons.check(i),
    ok: async (i, num) => {
      if (zespol(i)) return null;
      const r = db.data.reports[num];
      if (!r || r.status !== 'oczekuje') return i.reply(info('To zgłoszenie jest **już ogarnięte** 👍', 'Zgłoszenia'));
      await i.deferUpdate();
      Object.assign(r, { status: 'zatwierdzone', reviewedBy: i.user.id, reviewedAt: u.now() });
      const urls = await linkiZWiadomosci(client, r.reviewMsg.channelId, r.reviewMsg.messageId);
      const files = [];
      for (const [n, url] of urls.entries()) {
        const res = await fetch(url).catch(() => null);
        if (res?.ok) files.push(new AttachmentBuilder(Buffer.from(await res.arrayBuffer()), { name: r.proofs[n] || `dowod-${n + 1}.png` }));
      }
      const ch = (await m.kanal(i.guild, 'oszusci')) || i.channel;
      const target = r.targetId ? await client.users.fetch(r.targetId).catch(() => null) : null;
      const P = ostrzezenie(r, target?.displayAvatarURL({ size: 256, extension: 'png' })).msg();
      const msg = await ch.send({ ...P, files: [...P.files, ...files] }).catch((e) => e);
      if (!(msg instanceof Error)) {
        r.publicMsg = { channelId: ch.id, messageId: msg.id };
        naDole(ch, () => panelOszustow().msg(), '"custom_id":"os:report"', 1500);
      }
      db.save();
      await odswiezKarte(r);
      const reporter = await client.users.fetch(r.reporterId).catch(() => null);
      reporter
        ?.send(
          panel()
            .header('Zgłoszenie zatwierdzone')
            .sep()
            .q(L('check', `**Dzięki**, że ostrzegasz __innych__! 💙 Twoje zgłoszenie ${k(`#${u.pad(r.num)}`)} jest już **na kanale**.`))
            .sep()
            .row(r.publicMsg ? link(`https://discord.com/channels/${i.guildId}/${r.publicMsg.channelId}/${r.publicMsg.messageId}`, 'Zobacz ostrzeżenie', 'siren') : null)
            .foot('Zgłoszenia')
            .msg(),
        )
        .catch(() => {});
      return i.followUp(msg instanceof Error ? ok('Zatwierdzone, ale **nie wysłało się** na kanał 😬', 'Zgłoszenia') : ok(`Ostrzeżenie ${k(`#${u.pad(r.num)}`)} **poszło** na kanał 🚨`, 'Zgłoszenia', (X) => X.sep().row(link(msg.url, 'Zobacz ostrzeżenie', 'siren'))));
    },
    no: (i, num) => {
      if (zespol(i)) return null;
      const r = db.data.reports[num];
      if (!r || r.status !== 'oczekuje') return i.reply(info('To zgłoszenie jest **już ogarnięte** 👍', 'Zgłoszenia'));
      return i.showModal(f.modal(`os:nom:${num}`, `❌ Odrzuć #${u.pad(r.num)}`, f.pole('Powód (zobaczy go zgłaszający)', 'powod', { dlugie: true, max: 300, placeholder: 'np. Za mało dowodów – brak potwierdzenia płatności' })));
    },
  },
  modals: {
    m: async (i) => {
      await i.deferReply({ flags: EPH });
      const ch = await m.kanal(i.guild, 'zgloszenia');
      if (!ch) return i.editReply(err('Zgłoszenia **nie są** jeszcze __ustawione__ 😅 Daj znać administracji.'));
      const target = f.wybranaOsoba(i, 'osoba');
      if (target?.id === i.user.id) return i.editReply(err('Siebie **nie zgłosisz** 😅'));
      const ktoTxt = f.tekst(i, 'kto');
      const num = db.data.counter + 1;
      const { files } = await pobierzZdjecia(przeslane(i, 'dowody'), `zgloszenie-${num}`, i.guild);
      if (!files.length) return i.editReply(err('Ups, coś tu nie gra 😅 – dodaj przynajmniej **jeden screen** z __dowodem__.'));
      const r = {
        num,
        guildId: i.guildId,
        reporterId: i.user.id,
        targetId: target?.id || (u.isId(ktoTxt) ? ktoTxt : null),
        targetTag: target?.username || null,
        targetText: ktoTxt,
        vinted: /vinted\./i.test(ktoTxt) ? ktoTxt : '',
        desc: f.tekst(i, 'opis'),
        loss: f.tekst(i, 'strata'),
        proofs: files.map((x) => x.name),
        status: 'oczekuje',
        at: u.now(),
      };
      const P = kartaDoSprawdzenia(r).msg();
      const msg = await ch.send({ ...P, files: [...P.files, ...files] }).catch((e) => e);
      if (msg instanceof Error) return i.editReply(err('Ups, **coś się wysypało** 😬 Spróbuj __za chwilę__.'));
      const sup = m.rolaId('support');
      if (sup) ch.send(panel().allow({ roles: [sup] }).q(L('bell', `<@&${sup}> **Nowe zgłoszenie** ${k(`#${u.pad(num)}`)} do __sprawdzenia__ ⬆️`)).msg()).catch(() => {});
      db.data.counter = num;
      r.reviewMsg = { channelId: ch.id, messageId: msg.id };
      db.data.reports[num] = r;
      db.save();
      return i.editReply(ok(`Zgłoszenie ${k(`#${u.pad(num)}`)} **poszło** do zespołu 🚨 Dostaniesz __PV__, jak ktoś je sprawdzi!`, 'Zgłoszenia'));
    },
    nom: async (i, num) => {
      if (zespol(i)) return null;
      const r = db.data.reports[num];
      if (!r || r.status !== 'oczekuje') return i.reply(info('To zgłoszenie jest **już ogarnięte** 👍', 'Zgłoszenia'));
      Object.assign(r, { status: 'odrzucone', reviewedBy: i.user.id, reviewedAt: u.now(), reason: f.tekst(i, 'powod') });
      db.save();
      await odswiezKarte(r);
      const reporter = await client.users.fetch(r.reporterId).catch(() => null);
      reporter
        ?.send(panel().header('Zgłoszenie odrzucone').sep().q(L('cross', `Zgłoszenie ${k(`#${u.pad(r.num)}`)} __odrzucone__ 😕`), L('pencil', `**Powód:** ${k(r.reason)}`), L('arrow', 'Masz **więcej dowodów**? Wyślij __nowe zgłoszenie__!')).foot('Zgłoszenia').msg())
        .catch(() => {});
      return i.reply(ok(`Odrzucone – zgłaszający **dostał** powód na __PV__.`, 'Zgłoszenia'));
    },
  },
};
