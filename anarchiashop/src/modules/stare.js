// ⚔️ AnarchiaShop︲STARE KANAŁY: /setup → „Usuń Stare Kanały” → bot pokazuje, co zniknie → potwierdzenie → stare znikają, a /setup stawia nowe.
// Nigdy nie rusza: otwartych ticketów, kanałów z historią sklepu (config.oldChannels.keep, jeśli coś w nich jest) i kanałów, których pilnuje Discord (serwer „Społeczność”).
// Lista do usunięcia siedzi w bazie (settings.oldChannels), więc przerwana w połowie (restart) robota sama się dokończy.
const config = require('../config.js');
const ui = require('../style/ui.js');
const state = require('../state.js');
const ids = require('../ids.js');
const dostep = require('../services/dostep.js');
const { setup, wCiszy, pracuje } = require('../setup.js');
const { log } = require('../logs.js');
const { Ticket, Price, LegitVote } = require('../db/models');
const { ChannelType } = require('../lib.js');

const { e } = ui;
const TX = config.texts.oldChannels;
const kanalow = (n) => ui.code(ui.odm(n, 'kanał', 'kanały', 'kanałów'));

// ───────────── co jest stare ─────────────
// kanał z historią = jest w nim coś poza panelem bota (nie da się sprawdzić → też zostaje)
async function maHistorie(guild, ch, klucz) {
  if (!config.oldChannels.keep.includes(klucz)) return false;
  if (klucz === 'legit') return Boolean(await LegitVote.exists({ guildId: guild.id })); // głosy wiszą na panelu jako reakcje
  const panele = new Set(Object.values(state.get(guild.id).panels).map((p) => p.messageId));
  const ostatnie = await ch.messages.fetch({ limit: 5 }).catch(() => null);
  return !ostatnie || ostatnie.some((m) => !panele.has(m.id));
}
// → { obce: kanały i kategorie spoza bota, nasze: kanały bota bez historii, zostaja: kanały bota z historią }
async function przejrzyj(guild) {
  const s = state.get(guild.id);
  const klucze = new Map(Object.entries(s.channels).map(([k, id]) => [id, k]));
  const kategorie = new Set([...Object.values(s.categories), ...Object.values(config.ids.categories)]);
  const [tickety, cenniki] = await Promise.all([Ticket.distinct('channelId', { guildId: guild.id, status: 'open' }), Price.distinct('channelId', { guildId: guild.id })]).then((x) => x.map((l) => new Set(l.filter(Boolean))));
  const nietykalne = new Set([guild.rulesChannelId, guild.publicUpdatesChannelId, guild.safetyAlertsChannelId, ...Object.values(config.ids.channels)].filter(Boolean));
  const out = { obce: [], nasze: [], zostaja: [] };
  for (const ch of guild.channels.cache.values()) {
    if (ch.isThread?.() || kategorie.has(ch.id) || tickety.has(ch.id)) continue;
    const nasz = klucze.has(ch.id) || cenniki.has(ch.id);
    if (nietykalne.has(ch.id)) nasz && out.zostaja.push(ch);
    else if (!nasz) out.obce.push(ch);
    else if (await maHistorie(guild, ch, klucze.get(ch.id))) out.zostaja.push(ch);
    else out.nasze.push(ch);
  }
  return { ...out, tickety: tickety.size };
}

// ───────────── usuwanie (zawsze w wCiszy – logi serwera nie zasypią kanału) ─────────────
async function dokoncz(guild, powiedz) {
  const z = state.get(guild.id).settings.oldChannels; // { ids, fresh, byId }
  if (!z) return null;
  // najpierw kanały, potem kategorie
  const lista = z.ids.map((id) => guild.channels.cache.get(id)).filter(Boolean).sort((a, b) => (a.type === ChannelType.GuildCategory) - (b.type === ChannelType.GuildCategory));
  const zle = [];
  for (const ch of lista)
    await ch.delete(`${config.name} – stare kanały`).catch((err) => {
      if (err.code === 10003 || err.status === 404) return; // ktoś był szybszy
      console.error(`⚠️ Stary kanał ${ch.name}:`, err.message);
      zle.push(ch.id);
    });
  const w = z.fresh ? await setup(guild) : null;
  await state.usun(guild.id, 'settings', 'oldChannels');
  const wiersze = [
    ui.row('Usunięte', kanalow(z.ids.length - zle.length), e('minus')),
    w ? ui.row('Nowe', kanalow(w.kanaly), e('plus')) : null,
    zle.length ? ui.row('Nie Dało Się Usunąć', zle.slice(0, 10).map((id) => `<#${id}>`).join(' '), e('uwaga')) : null,
  ].filter(Boolean);
  const url = ids.channelUrl(guild.id, 'ownerPanel');
  const wynik = (ephemeral) => ui.panel({ title: 'Nowe Kanały', blocks: [[ui.quote(w ? TX.done : TX.doneOnly, e('tak')), '', ...wiersze].join('\n')], rows: url ? [ui.buttons(ui.linkButton(url, config.texts.owner.title, e('korona')))] : [], footer: 'Setup', ephemeral });
  await powiedz?.(wynik(true)).catch(() => {}); // kanał, na którym ktoś kliknął, mógł właśnie zniknąć – dlatego to samo leci na PV
  const osoba = await guild.client.users.fetch(z.byId).catch(() => null);
  await osoba?.send(wynik(false)).catch(() => {});
  return log(guild, 'serwer', 'Nowe Kanały', [...wiersze, ui.row('Zleca', `<@${z.byId}>`, e('osoba'))], { user: osoba });
}
async function onReady(client) {
  for (const gid of state.guildIds()) {
    const guild = client.guilds.cache.get(gid);
    if (guild && state.get(gid).settings.oldChannels) await wCiszy(guild, () => dokoncz(guild));
  }
}

// ───────────── przyciski (su:list, su:all, su:foreign) ─────────────
async function handle(i) {
  const odmowa = dostep.odmowa({ dostep: 'setup' }, i.member);
  if (odmowa) return i.reply(ui.notice(config.texts.errors[odmowa], 'err'));
  if (pracuje(i.guildId)) return i.reply(ui.notice(TX.busy, 'info'));
  const co = i.customId.split(':')[1];
  if (co === 'list') {
    await i.deferReply({ flags: ui.EPH });
    const p = await przejrzyj(i.guild);
    if (!p.nasze.length && !p.obce.length) return i.editReply(ui.forReply(ui.notice(TX.none, 'info')));
    const nazwy = p.obce.map((c) => ui.code(ui.tnij(c.name, 40)));
    return i.editReply(ui.forReply(ui.panel({
      title: TX.title,
      blocks: [[
        ui.quote(TX.body, e('uwaga')),
        '',
        ui.row('Do Usunięcia', kanalow(p.nasze.length + p.obce.length), e('kosz')),
        nazwy.length ? ui.row('Spoza Bota', `${nazwy.slice(0, 15).join(' ')}${nazwy.length > 15 ? ` + ${nazwy.length - 15}` : ''}`, e('hashtag')) : null,
        p.zostaja.length || p.tickety ? ui.row('Zostają', [...p.zostaja.map((c) => `<#${c.id}>`), p.tickety ? ui.code(ui.odm(p.tickety, 'otwarty ticket', 'otwarte tickety', 'otwartych ticketów')) : ''].filter(Boolean).join(' '), e('klodka')) : null,
      ].filter((x) => x !== null).join('\n')],
      rows: ui.stack(ui.button('su:all', TX.all, e('kosz'), 'red'), p.obce.length ? ui.button('su:foreign', TX.foreign, e('hashtag')) : null),
      footer: 'Setup',
      color: ui.KOLORY.err,
      ephemeral: true,
    })));
  }
  if (!['all', 'foreign'].includes(co)) return null;
  return wCiszy(i.guild, async () => {
    await i.update(ui.forEdit(ui.notice(TX.working, 'info')));
    const p = await przejrzyj(i.guild); // liczone jeszcze raz – od otwarcia listy mógł ktoś otworzyć ticket albo wystawić legit checka
    const lista = [...p.obce, ...(co === 'all' ? p.nasze : [])];
    if (!lista.length) return i.editReply(ui.forEdit(ui.notice(TX.none, 'info')));
    await state.ustaw(i.guildId, 'settings', 'oldChannels', { ids: lista.map((c) => c.id), fresh: co === 'all', byId: i.user.id });
    return dokoncz(i.guild, (x) => i.editReply(ui.forEdit(x)));
  });
}

module.exports = { name: 'stare kanały', prefix: 'su', handle, onReady };
