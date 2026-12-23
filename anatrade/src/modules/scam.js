// 🧨 Anatrade™︲ZGŁOŚ OSZUSTA (#oszuści i menu ticketów): okienko (kto, co się stało, na ile, dowody) → ticket „Zgłoszenie”, który widzi
// tylko moderacja → „Przyjmij Zgłoszenie” (karta na #oszuści z tymi samymi dowodami + ranga Oszust) albo „Odrzuć”. Odpowiedź idzie na PV.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const tickets = require('./tickets.js');
const blacklist = require('./blacklist.js');
const proofy = require('../services/proofy.js');
const { ScamReport } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const zgloszenie = (t) => ScamReport.findOne({ guildId: t.guildId, code: t.refId }).lean();

tickets.rejestrujTyp('oszust', {
  pokaz: (i) =>
    i.showModal(
      ui.modal('os:form', 'Zgłoś Oszusta', [
        { id: 'kto', label: 'ID Albo Nick Tej Osoby', placeholder: 'np. 123456789012345678', max: 60 },
        { id: 'co', label: 'Co Się Stało?', style: 'paragraph', placeholder: 'np. wysłałem 100 PLN, a kaska nie doszła', max: 900 },
        { id: 'ile', label: 'Na Ile? (Opcjonalnie)', placeholder: 'np. 100 PLN', required: false, max: 40 },
        { id: 'dowody', label: 'Dowody', type: 'file', maxValues: 10 },
      ]),
    ),
  przyciski: async (t) => ((await zgloszenie(t))?.status === 'open' ? [ui.button('os:ok', 'Przyjmij Zgłoszenie', e('tak')), ui.button('os:no', 'Odrzuć Zgłoszenie', e('wyjscie'))] : []),
});

async function zFormularza(i) {
  const v = (id) => String(ui.wartosc(i, id) || '').trim();
  const kto = ui.clean(v('kto'));
  const suspectId = blacklist.czyteId(kto);
  let proofs = [];
  const wynik = await tickets.zalozZFormularza(i, 'oszust', async () => {
    if (suspectId === i.user.id) return { stop: '**Siebie** nie __zgłosisz__.' };
    if (!kto || !v('co')) return { stop: '**Uzupełnij** wszystkie __pola__.' };
    const code = ui.kodDuzy(8);
    proofs = await proofy.zapisz(i.guild, 'Dowody - Zgłoszenie', [ui.row('Zgłasza', `<@${i.user.id}>`, e('osoba')), ui.row('Kogo', suspectId ? `<@${suspectId}> ${ui.code(suspectId)}` : ui.code(kto), e('uwaga'))], ui.pliki(i, 'dowody'), { user: i.user });
    await ScamReport.create({ guildId: i.guildId, code, reporterId: i.user.id, suspectId, suspectTag: suspectId ? '' : kto, description: v('co').slice(0, 1000), amountText: v('ile').slice(0, 40), proofs });
    const answers = [{ label: 'Kto', value: kto }, { label: 'Co Się Stało', value: v('co') }, v('ile') ? { label: 'Na Ile', value: v('ile') } : null];
    return { answers: answers.filter(Boolean), refId: code, cofnij: () => ScamReport.deleteOne({ guildId: i.guildId, code }) };
  });
  // dowody od razu na tickecie – nikt nie musi ich szukać
  const galeria = wynik && (await proofy.widok(i.guild, proofs, 'Dowody'));
  if (galeria) await wynik.channel.send({ ...galeria, flags: ui.V2 }).catch((err) => console.error('⚠️ Dowody na tickecie:', err.message));
}

// decyzja: atomowo po statusie, więc dwie osoby naraz nie rozpatrzą tego samego zgłoszenia
async function decyzja(i, t, { przyjete, userId, powod }) {
  const r = await ScamReport.findOneAndUpdate({ guildId: i.guildId, code: t.refId, status: 'open' }, { status: przyjete ? 'accepted' : 'rejected', decidedBy: i.user.id, ...(userId ? { suspectId: userId } : {}) }, { new: true }).lean();
  if (!r) return i.reply(ODP('To zgłoszenie jest już **rozpatrzone**.', 'info'));
  await i.deferReply({ flags: ui.EPH });
  const tytul = przyjete ? 'Zgłoszenie Przyjęte' : 'Zgłoszenie Odrzucone';
  if (przyjete) {
    const user = await i.client.users.fetch(userId).catch(() => null);
    await blacklist.dodaj(i.guild, { kind: 'oszust', user, userId, tag: user?.username || r.suspectTag, reason: ui.tnij(ui.clean(r.description), 400), gotowe: r.proofs, byId: i.user.id });
  } else await log(i.guild, 'kary', tytul, [ui.row('Zgłasza', `<@${r.reporterId}>`, e('osoba')), ui.row('Kogo', r.suspectId ? `<@${r.suspectId}>` : ui.code(r.suspectTag), e('uwaga')), ui.row('Powód', ui.code(powod), e('info')), ui.row('Decyzja', `<@${i.user.id}>`, e('korona'))]);
  const zdanie = przyjete ? '**Dzięki** za zgłoszenie! Ta osoba jest już na __liście oszustów__.' : '**Sprawdziliśmy** Twoje zgłoszenie i __nie możemy__ go przyjąć.';
  const zglasza = await i.client.users.fetch(r.reporterId).catch(() => null);
  await zglasza?.send(ui.panel({ title: tytul, small: true, blocks: [[ui.quote(zdanie, e(przyjete ? 'tak' : 'nie')), powod ? `\n${ui.row('Powód', ui.code(powod), e('info'))}` : null].filter(Boolean).join('\n')], footer: 'Zgłoszenie' })).catch(() => {});
  await tickets.odswiezPodsumowanie(i.guild, t); // przyciski decyzji znikają
  await tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: tytul, delaySec: 60 });
  return i.editReply(ui.forEdit(ODP(przyjete ? '**Zgłoszenie** jest __przyjęte__.' : '**Zgłoszenie** jest __odrzucone__.')));
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'zglos') return tickets.pokazFormularz(i, 'oszust');
  if (akcja === 'form') return zFormularza(i);
  const t = await tickets.zKanalu(i.channelId);
  if (!t || t.type !== 'oszust') return i.reply(ODP('Ten ticket jest **już zamknięty**.', 'err'));
  if (!ids.isMod(i.member) || (i.user.id === t.userId && !ids.isAdmin(i.member))) return i.reply(ODP(config.texts.errors.noMod, 'err'));
  if (tickets.cudzy(i.member, t)) return i.reply(ODP(`Tym ticketem **zajmuje się** <@${t.claimedBy}>.`, 'err'));
  const r = await zgloszenie(t);
  if (r?.status !== 'open') return i.reply(ODP('To zgłoszenie jest już **rozpatrzone**.', 'info'));
  if (akcja === 'no') return i.showModal(ui.modal('os:noM', 'Odrzuć Zgłoszenie', [{ id: 'powod', label: 'Powód', style: 'paragraph', placeholder: 'np. za mało dowodów', max: 300 }]));
  if (akcja === 'noM') return decyzja(i, t, { przyjete: false, powod: ui.clean(ui.wartosc(i, 'powod')) });
  // na listę trafia konto, więc bez ID trzeba je dopisać
  if (akcja === 'ok' && !r.suspectId) return i.showModal(ui.modal('os:okM', 'Przyjmij Zgłoszenie', [{ id: 'id', label: 'ID Oszusta', placeholder: 'np. 123456789012345678', min: 17, max: 25 }]));
  if (akcja === 'ok' || akcja === 'okM') {
    const userId = akcja === 'ok' ? r.suspectId : blacklist.czyteId(ui.wartosc(i, 'id'));
    if (!userId) return i.reply(ODP('To **nie jest** __ID__.', 'err'));
    const m = await i.guild.members.fetch(userId).catch(() => null);
    if (m && ids.isTeam(m)) return i.reply(ODP('Ta osoba jest w **naszym zespole**. Najpierw zabierz jej __rangę__.', 'err'));
    return decyzja(i, t, { przyjete: true, userId });
  }
  return null;
}

module.exports = { name: 'zgłoszenia oszustów', prefix: 'os', handle };
