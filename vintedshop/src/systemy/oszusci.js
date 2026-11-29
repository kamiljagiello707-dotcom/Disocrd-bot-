// 🚨 OSZUŚCI – społeczność zgłasza, zespół sprawdza dowody, zatwierdzone ostrzeżenia trafiają na kanał
const config = require('../../config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, link, ok, okLink, err, info, C, EPH } = require('../core/ui');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { przeslane, pobierzZdjecia, linkiZWiadomosci } = require('../core/pliki');
const { naDole } = require('../core/nadole');
const { AttachmentBuilder } = require('../core/lib');

const db = store('oszusci', { counter: 0, reports: {} });
const zatwierdzone = () => Object.values(db.data.reports).filter((r) => r.status === 'zatwierdzone');

// szukanie po ID / nicku / linku
function szukaj(userId, tekst) {
  const q = String(tekst || '')
    .toLowerCase()
    .trim();
  return zatwierdzone().filter(
    (r) =>
      (userId && r.targetId === userId) ||
      (q.length >= 3 && [r.targetText, r.vinted, r.targetTag].some((x) => x && String(x).toLowerCase().includes(q))),
  );
}
const ileZgloszen = (r) => zatwierdzone().filter((x) => x.num !== r.num && ((r.targetId && x.targetId === r.targetId) || (r.vinted && x.vinted && x.vinted === r.vinted))).length;

const kto = (r) =>
  [r.targetId ? `<@${r.targetId}> (\`${u.clean(r.targetTag || r.targetId, 40)}\`)` : null, r.targetText && r.targetText !== r.vinted ? `\`${u.clean(r.targetText, 80)}\`` : null]
    .filter(Boolean)
    .join(' • ');

function panelOszustow() {
  const lista = zatwierdzone();
  const ostatnie = lista.sort((a, b) => b.at - a.at)[0];
  return panel(C.orange)
    .banner('oszusci')
    .title('🚨', 'Oszuści', `${config.shopName} • społeczność ostrzega społeczność`)
    .sep()
    .text(
      'Ktoś Cię oszukał na **Vinted** albo na Discordzie? Zgłoś go – zespół sprawdzi dowody i ostrzeże innych.',
      '🔍 Zanim kupisz od kogoś spoza serwera – **sprawdź go tutaj**.',
    )
    .text(`📊 **Potwierdzone zgłoszenia:** ${lista.length}${ostatnie ? `  •  ostatnie <t:${ostatnie.at}:R>` : ''}`)
    .row(btn('os:report', 'Zgłoś oszusta', '🚨', 'Danger'), btn('os:check', 'Sprawdź osobę', '🔍', 'Primary'))
    .foot('fałszywe zgłoszenie = blacklista');
}

// karta do sprawdzenia przez zespół
function kartaDoSprawdzenia(r) {
  const kolor = { oczekuje: C.warn, zatwierdzone: C.ok, odrzucone: C.dark }[r.status];
  const P = panel(kolor).text(
    `## 📥 Zgłoszenie oszusta︱#${u.pad(r.num)}`,
    `**Zgłasza:** <@${r.reporterId}>`,
    `**Kogo:** ${kto(r) || '—'}`,
    r.vinted ? `**Profil Vinted:** ${u.clean(r.vinted, 200)}` : null,
    r.loss ? `**💸 Strata:** ${u.clean(r.loss, 40)}` : null,
  );
  P.sep().text('**Co się stało:**', u.quote(r.desc, 1200));
  if (r.proofs?.length) P.gallery(r.proofs.map((x) => `attachment://${x}`));
  const inne = ileZgloszen(r);
  if (inne) P.text(`⚠️ Ta osoba ma już **${inne}** ${u.plural(inne, 'potwierdzone zgłoszenie', 'potwierdzone zgłoszenia', 'potwierdzonych zgłoszeń')}.`);
  P.sep();
  if (r.status === 'oczekuje') P.row(btn(`os:ok:${r.num}`, 'Zatwierdź i opublikuj', '✅', 'Success'), btn(`os:no:${r.num}`, 'Odrzuć', '❌', 'Danger'));
  else P.text(r.status === 'zatwierdzone' ? `✅ **Zatwierdził(a):** <@${r.reviewedBy}> <t:${r.reviewedAt}:R>` : `❌ **Odrzucił(a):** <@${r.reviewedBy}> <t:${r.reviewedAt}:R>\n> ${u.clean(r.reason || 'brak powodu', 300)}`);
  return P.text(`-# 🚨 zgłoszono <t:${r.at}:R>`);
}

// publiczne ostrzeżenie
function ostrzezenie(r, targetAvatar) {
  const inne = ileZgloszen(r);
  const P = panel(C.danger).section(
    [`## 🚨 Uwaga – oszust︱#${u.pad(r.num)}`, `**Kto:** ${kto(r) || '—'}`, r.vinted ? `**Profil Vinted:** ${u.clean(r.vinted, 200)}` : null],
    targetAvatar,
  );
  P.sep().text('**Co się stało:**', u.quote(r.desc, 1000), r.loss ? `**💸 Strata:** ${u.clean(r.loss, 40)}` : null, inne ? `⚠️ **To już ${inne + 1}. zgłoszenie tej osoby!**` : null);
  if (r.proofs?.length) P.gallery(r.proofs.map((x) => `attachment://${x}`));
  return P.text(`-# ✅ Zgłoszenie sprawdzone przez zespół • <t:${r.reviewedAt || r.at}:d>`);
}

async function odswiezKarte(r) {
  if (!r.reviewMsg) return;
  const ch = await client.channels.fetch(r.reviewMsg.channelId).catch(() => null);
  if (ch) await ch.messages.edit(r.reviewMsg.messageId, kartaDoSprawdzenia(r).edit()).catch(() => {});
}

module.exports = {
  id: 'os',
  db,
  szukaj,
  panelOszustow,

  buttons: {
    report: (i) => {
      if (require('./blacklista').naBliscie(i.user.id)) return i.reply(err('Osoby z blacklisty nie mogą wysyłać zgłoszeń.'));
      const czeka = Object.values(db.data.reports).filter((r) => r.reporterId === i.user.id && r.status === 'oczekuje').length;
      if (czeka >= 3) return i.reply(err('Masz już 3 zgłoszenia czekające na sprawdzenie – poczekaj na decyzję zespołu 🙏'));
      return i.showModal(
        f.modal(
          'os:m',
          '🚨 Zgłoś oszusta',
          f.osoba('Kogo zgłaszasz? (jeśli jest na serwerze)', 'osoba'),
          f.pole('Nick / ID / link do profilu Vinted', 'kto', { max: 200, placeholder: 'np. vinted.pl/member/12345-nick' }),
          f.pole('Co się stało?', 'opis', { dlugie: true, max: 1200, min: 20, placeholder: 'Opisz dokładnie: co kupowałeś, ile zapłaciłeś, co się stało…' }),
          f.pole('Ile straciłeś? (opcjonalnie)', 'strata', { max: 30, wymagane: false, placeholder: 'np. 150 zł' }),
          f.zdjecia('Dowody (screeny)', 'dowody', { wymagane: true, max: 8, opis: 'Rozmowa, potwierdzenie przelewu, profil…' }),
        ),
      );
    },
    check: (i) => require('./blacklista').buttons.check(i),
    ok: async (i, num) => {
      if (!m.isStaff(i.member)) return i.reply(err('Zgłoszenia sprawdza zespół.'));
      const r = db.data.reports[num];
      if (!r || r.status !== 'oczekuje') return i.reply(info('To zgłoszenie jest już rozpatrzone.'));
      await i.deferUpdate();
      Object.assign(r, { status: 'zatwierdzone', reviewedBy: i.user.id, reviewedAt: u.now() });
      // dowody: pobieramy z karty zespołu i publikujemy razem z ostrzeżeniem
      const urls = await linkiZWiadomosci(client, r.reviewMsg.channelId, r.reviewMsg.messageId);
      const files = [];
      for (const [n, url] of urls.entries()) {
        const res = await fetch(url).catch(() => null);
        if (res?.ok) files.push(new AttachmentBuilder(Buffer.from(await res.arrayBuffer()), { name: r.proofs[n] || `dowod-${n + 1}.png` }));
      }
      const ch = (await m.kanal(i.guild, 'oszusci')) || i.channel;
      const target = r.targetId ? await client.users.fetch(r.targetId).catch(() => null) : null;
      const msg = await ch.send({ ...ostrzezenie(r, target?.displayAvatarURL({ size: 256, extension: 'png' })).msg(), files }).catch((e) => e);
      if (!(msg instanceof Error)) {
        r.publicMsg = { channelId: ch.id, messageId: msg.id };
        naDole(ch, () => panelOszustow().msg(), '"custom_id":"os:report"', 1500);
      }
      db.save();
      await odswiezKarte(r);
      const reporter = await client.users.fetch(r.reporterId).catch(() => null);
      reporter
        ?.send(
          panel(C.ok)
            .text(`### ✅ Twoje zgłoszenie #${u.pad(r.num)} zostało zatwierdzone`, 'Dzięki, że ostrzegasz innych 💙 Ostrzeżenie jest już na kanale z oszustami.')
            .row(r.publicMsg ? link(`https://discord.com/channels/${i.guildId}/${r.publicMsg.channelId}/${r.publicMsg.messageId}`, 'Zobacz ostrzeżenie', '🚨') : null)
            .foot('zgłoszenia oszustów')
            .msg(),
        )
        .catch(() => {});
      return i.followUp(msg instanceof Error ? ok(`Zgłoszenie #${u.pad(r.num)} zatwierdzone, ale nie udało się wysłać ostrzeżenia na kanał.`) : okLink('Ostrzeżenie jest już na kanale, a zgłaszający dostał PV.', `Zgłoszenie #${u.pad(r.num)} opublikowane`, msg.url, 'Zobacz ostrzeżenie', '🚨'));
    },
    no: (i, num) => {
      if (!m.isStaff(i.member)) return i.reply(err('Zgłoszenia sprawdza zespół.'));
      const r = db.data.reports[num];
      if (!r || r.status !== 'oczekuje') return i.reply(info('To zgłoszenie jest już rozpatrzone.'));
      return i.showModal(f.modal(`os:nom:${num}`, `❌ Odrzuć zgłoszenie #${u.pad(r.num)}`, f.pole('Powód (zobaczy go zgłaszający)', 'powod', { dlugie: true, max: 300, placeholder: 'np. Za mało dowodów – brak potwierdzenia płatności' })));
    },
  },

  modals: {
    m: async (i) => {
      await i.deferReply({ flags: EPH });
      const ch = await m.kanal(i.guild, 'zgloszenia');
      if (!ch) return i.editReply(err('Zgłoszenia nie są jeszcze ustawione – daj znać administracji.'));
      const target = f.wybranaOsoba(i, 'osoba');
      if (target?.id === i.user.id) return i.editReply(err('Siebie nie zgłosisz 😅'));
      const ktoTxt = f.tekst(i, 'kto');
      const num = db.data.counter + 1;
      const { files } = await pobierzZdjecia(przeslane(i, 'dowody'), `zgloszenie-${num}`, i.guild);
      if (!files.length) return i.editReply(err('Dodaj przynajmniej jeden screen z dowodem (JPG/PNG).'));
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
      const staff = m.staffRoleIds();
      const msg = await ch.send({ ...kartaDoSprawdzenia(r).msg(), files }).catch((e) => e);
      if (msg instanceof Error) return i.editReply(err(`Nie udało się wysłać zgłoszenia (\`${msg.message}\`).`));
      if (staff.length) {
        ch.send(panel(C.warn).allow({ roles: staff }).text(`🔔 ${staff.map((x) => `<@&${x}>`).join(' ')} nowe zgłoszenie #${u.pad(num)} do sprawdzenia ⬆️`).msg()).catch(() => {});
      }
      db.data.counter = num;
      r.reviewMsg = { channelId: ch.id, messageId: msg.id };
      db.data.reports[num] = r;
      db.save();
      console.log(`🚨 Zgłoszenie oszusta #${u.pad(num)} od ${i.user.username}`);
      return i.editReply(ok(`Zgłoszenie **#${u.pad(num)}** trafiło do zespołu. Dostaniesz PV, gdy ktoś je sprawdzi 🙏`, 'Zgłoszenie wysłane'));
    },
    nom: async (i, num) => {
      if (!m.isStaff(i.member)) return i.reply(err('Zgłoszenia sprawdza zespół.'));
      const r = db.data.reports[num];
      if (!r || r.status !== 'oczekuje') return i.reply(info('To zgłoszenie jest już rozpatrzone.'));
      Object.assign(r, { status: 'odrzucone', reviewedBy: i.user.id, reviewedAt: u.now(), reason: f.tekst(i, 'powod') });
      db.save();
      await odswiezKarte(r);
      const reporter = await client.users.fetch(r.reporterId).catch(() => null);
      reporter
        ?.send(panel(C.dark).text(`### ❌ Zgłoszenie #${u.pad(r.num)} odrzucone`, `**Powód:** ${u.clean(r.reason, 300)}`, '-# Masz więcej dowodów? Wyślij nowe zgłoszenie.').foot('zgłoszenia oszustów').msg())
        .catch(() => {});
      return i.reply(ok(`Odrzucono zgłoszenie #${u.pad(r.num)} – zgłaszający dostał PV z powodem.`));
    },
  },
};
