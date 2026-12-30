// 🐒 JungleExchange︲SERWER ZAPASOWY (#serwer·zapasowy): przycisk z zaproszeniem na drugi serwer i licznik osób, które już tam są.
// Link wkleja Panel Ownera → Serwer Zapasowy. Bot sprawdza go co godzinę: odświeża licznik, a gdy zaproszenie przestanie działać, zdejmuje je z panelu i daje znać na #logi·serwera.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const ustawienia = require('../services/ustawienia.js');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.backup;
const CO_ILE = 60 * 60 * 1000;
const KOD = /^(?:https?:\/\/)?(?:www\.)?(?:discord\.gg\/|discord(?:app)?\.com\/invite\/)?([\w-]{2,64})\/?(?:\?\S*)?$/i;
const NIE_ISTNIEJE = 10006; // Discord: „Unknown Invite”
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const zapis = (guildId) => ustawienia.wez(guildId, 'backup'); // { code, members } albo null

registry.register('backup', async (guild) => {
  const z = zapis(guild.id);
  return ui.panel({
    title: TX.title,
    blocks: [z ? ui.zaczepka(TX, 'tarcza') : ui.linia(e('tarcza'), TX.empty)], // bez linku nie ma w co kliknąć
    rows: [
      ui.buttons(z ? ui.linkButton(`https://discord.gg/${z.code}`, TX.button, e('link')) : ui.button('bk:soon', TX.soon, e('zegar'), 'gray', true)),
      z?.members ? ui.buttons(ui.button('bk:n', ui.fill(TX.members, { n: ui.odm(z.members, 'osoba', 'osoby', 'osób') }), e('osoby'), 'gray', true)) : null,
    ],
    banner: 'backup',
    footer: TX.title,
  });
});

// Panel Ownera → Serwer Zapasowy (puste pole = link znika z panelu)
const okienko = (guildId) => {
  const z = zapis(guildId);
  return ui.modal('bk:linkM', TX.title, [{ id: 'link', label: TX.label, placeholder: 'np. https://discord.gg/abc123', description: 'Najlepiej takie, które nie wygasa (puste = usuń link)', value: z ? `https://discord.gg/${z.code}` : '', required: false, max: 120 }]);
};
async function zapisz(i) {
  const wpis = ui.wartosc(i, 'link');
  await i.deferReply({ flags: ui.EPH });
  const koniec = (tresc, rodzaj) => i.editReply(ui.forReply(ODP(tresc, rodzaj)));
  const kto = ui.row('Zmienia', `<@${i.user.id}>`, e('korona'));
  if (!wpis) {
    if (zapis(i.guildId)) {
      await ustawienia.ustaw(i.guildId, 'backup', null);
      registry.refreshSoon(i.guild, 'backup', 1000);
      await log(i.guild, 'serwer', TX.title, [ui.row('Zaproszenie', ui.code('Usunięte'), e('link')), kto], { user: i.user });
    }
    return koniec(TX.removed);
  }
  const kod = KOD.exec(wpis)?.[1];
  const inv = kod && (await i.client.fetchInvite(kod).catch(() => null));
  if (!inv?.guild) return koniec(TX.badLink, 'err');
  if (inv.guild.id === i.guildId) return koniec(TX.same, 'err');
  await ustawienia.ustaw(i.guildId, 'backup', { code: inv.code, members: inv.memberCount || 0 });
  registry.refreshSoon(i.guild, 'backup', 1000);
  await log(i.guild, 'serwer', TX.title, [ui.row('Zaproszenie', ui.code(`discord.gg/${inv.code}`), e('link')), ui.row('Serwer', ui.code(inv.guild.name), e('info')), kto], { user: i.user });
  const wygasa = inv.expiresAt ? `\n${ui.fill(TX.expires, { when: ui.ts(inv.expiresAt) })}` : '';
  return koniec(ui.fill(TX.saved, { channel: ids.channelMention(i.guildId, 'backup') }) + wygasa);
}

const sprawdzone = new Map(); // guildId → kiedy (po restarcie od razu)
async function tick(guild) {
  const z = zapis(guild.id);
  if (!z || Date.now() - (sprawdzone.get(guild.id) || 0) < CO_ILE) return;
  sprawdzone.set(guild.id, Date.now());
  const inv = await guild.client.fetchInvite(z.code).catch((err) => (err.code === NIE_ISTNIEJE ? 'brak' : null));
  if (!inv || zapis(guild.id)?.code !== z.code) return; // chwilowy błąd Discorda albo ktoś właśnie zmienił link
  if (inv === 'brak') {
    await ustawienia.ustaw(guild.id, 'backup', null);
    await log(guild, 'serwer', TX.title, [ui.quote(TX.dead, e('uwaga')), ui.row('Zaproszenie', ui.code(`discord.gg/${z.code}`), e('link'))]);
  } else if (inv.memberCount && inv.memberCount !== z.members) await ustawienia.ustaw(guild.id, 'backup', { ...z, members: inv.memberCount });
  else return;
  registry.refreshSoon(guild, 'backup', 1000);
}

async function handle(i) {
  if (i.customId !== 'bk:linkM') return null;
  return ids.isBoss(i.member) ? zapisz(i) : i.reply(ODP(config.texts.errors.noOwner, 'err'));
}

module.exports = { name: 'serwer zapasowy', prefix: 'bk', handle, tick, okienko };
