// 👋 POWITANIE + ✅ WERYFIKACJA (jedno kliknięcie, blokada świeżych kont) + 📜 REGULAMIN
const config = require('../core/config');
const { panel, btn, ok, err, info, L, k, SEP } = require('../ui/panel');
const { e } = require('../ui/emoji');
const { nazwa } = require('../ui/stylize');
const m = require('../core/miejsca');

const kan = (key) => (m.kanalId(key) ? `<#${m.kanalId(key)}>` : null);

function panelWeryfikacji() {
  return panel()
    .banner('verify')
    .header('Weryfikacja')
    .sep()
    .q(
      L('shield', '**Siema!** Zanim zaczniesz **zakupy** – kliknij przycisk __poniżej__ i **odblokuj** cały serwer 🔓'),
      L('info', 'Dzięki temu wiemy, że **nie jesteś botem** 🤖 – to __jedno kliknięcie__!'),
    )
    .q(L('rules', `**Klikając** akceptujesz __regulamin__${kan('regulamin') ? ` z ${kan('regulamin')}` : ''}.`))
    .sep()
    .row(btn('wf:ok', 'Kliknij, aby się zweryfikować!', 'check', 'Success'))
    .foot('Weryfikacja');
}

function panelRegulaminu() {
  return panel()
    .banner('rules')
    .header('Regulamin')
    .sep()
    .q(L('rules', '**Przeczytaj**, zanim zaczniesz – zajmie Ci to __minutę__ ⏳'))
    .q((config.rules || []).map((r, n) => `${e(r.emoji)} ${SEP} **${n + 1}. ${r.title}** – ${r.text}`))
    .q(L('arrow', kan('weryfikacja') ? `**Wszystko jasne?** Wbijaj na ${kan('weryfikacja')} i __odblokuj__ serwer!` : '**Wszystko jasne?** To **lecimy** z zakupami! 🛍️'))
    .foot('Regulamin');
}

function powitanie(member) {
  return panel()
    .banner('welcome')
    .allow({ users: [member.id] })
    .header('Witamy')
    .sep()
    .section(
      [
        L('wave', `**Siema** <@${member.id}>! 👋 **Witaj** na __${nazwa()}™__!`),
        L('users', `Jesteś naszym ${k(`${member.guild.memberCount}.`)} członkiem 🎉`),
        L('calendar', `**Konto** założone: <t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`),
      ],
      member.user.displayAvatarURL({ size: 256, extension: 'png' }),
    )
    .sep()
    .q(
      kan('weryfikacja') ? L('shield', `**Zacznij** od ${kan('weryfikacja')} – jedno __kliknięcie__ i lecimy!`) : null,
      kan('katalog') ? L('basket', `**Potem** zajrzyj do ${kan('katalog')} – co chwilę __nowy drop__ 🔥`) : null,
      kan('tickety') ? L('ticket', `**Masz pytanie?** Wbijaj na ${kan('tickety')}!`) : null,
    )
    .foot('Witamy');
}

module.exports = {
  id: 'wf',
  panelWeryfikacji,
  panelRegulaminu,
  powitanie,
  buttons: {
    ok: async (i) => {
      const role = m.rolaId('zweryfikowany');
      const dalej = kan('katalog') ? `\n${L('basket', `Zajrzyj teraz do ${kan('katalog')} 🛍️`)}` : '';
      if (!role) return i.reply(ok(`**Gotowe!** Witamy na __pokładzie__ 🎉${dalej}`, 'Weryfikacja'));
      if (i.member.roles.cache.has(role)) return i.reply(info(`**Spokojnie**, już jesteś __zweryfikowany__ 😉${dalej}`, 'Weryfikacja'));
      const dni = (Date.now() - i.user.createdTimestamp) / 86400000;
      const min = config.verification?.minAccountDays || 0;
      if (dni < min) return i.reply(err(`Ojj, Twoje konto jest **za świeże** 😕 Minimum to ${k(`${min} dni`)} – napisz do __administracji__, to **ogarniemy**!`, 'Weryfikacja'));
      const res = await i.member.roles.add(role).catch(() => null);
      if (!res) return i.reply(err('Ups, **nie mogę** nadać Ci roli 😬 Rola bota musi być __wyżej__ – daj znać administracji.', 'Weryfikacja'));
      return i.reply(ok(`**Witamy na pokładzie!** 🎉 Cały serwer stoi przed Tobą __otworem__!${dalej}`, 'Weryfikacja'));
    },
  },
};
