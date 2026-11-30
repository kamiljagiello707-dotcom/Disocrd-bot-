// 👋 POWITANIE + ✅ WERYFIKACJA (jedno kliknięcie, blokada świeżych kont) + 📜 REGULAMIN
const config = require('../core/config');
const { panel, btn, ok, err, info, L, D, k, SEP } = require('../ui/panel');
const { nazwa } = require('../ui/stylize');
const m = require('../core/miejsca');

const kan = (key) => (m.kanalId(key) ? `<#${m.kanalId(key)}>` : null);

function panelWeryfikacji() {
  return panel()
    .banner('verify')
    .header('Weryfikacja')
    .sep()
    .q(L('shield', 'Kliknij przycisk **poniżej**, żeby odblokować serwer.'), L('rules', `Klikając akceptujesz **regulamin**${kan('regulamin') ? ` ${kan('regulamin')}` : ''}.`))
    .sep()
    .row(btn('wf:ok', 'Zweryfikuj się', 'check', 'Success'))
    .foot('Weryfikacja');
}

function panelRegulaminu() {
  return panel()
    .banner('rules')
    .header('Regulamin')
    .sep()
    .q((config.rules || []).map((r, n) => `**${n + 1}. ${r.title}**${SEP}${r.text}`))
    .q(L('arrow', kan('weryfikacja') ? `Wszystko jasne? Wbijaj na ${kan('weryfikacja')}.` : 'Wszystko jasne? **Lecimy** z zakupami!'))
    .foot('Regulamin');
}

function powitanie(member) {
  const dalej = [kan('weryfikacja'), kan('katalog')].filter(Boolean);
  return panel()
    .banner('welcome')
    .allow({ users: [member.id] })
    .header('Witamy')
    .sep()
    .section(
      [L('wave', `Siema <@${member.id}>, witaj na **${nazwa()}™**!`), D('Jesteś', `${k(`${member.guild.memberCount}.`)} osobą na serwerze`), dalej.length ? D('Zacznij tu', dalej.join(' → ')) : null],
      member.user.displayAvatarURL({ size: 256, extension: 'png' }),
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
      const dalej = kan('katalog') ? `\n${L('basket', `Zajrzyj do ${kan('katalog')}`)}` : '';
      if (!role) return i.reply(ok(`**Gotowe!** Witamy na pokładzie.${dalej}`, 'Weryfikacja'));
      if (i.member.roles.cache.has(role)) return i.reply(info(`Spokojnie, już jesteś **zweryfikowany**.${dalej}`, 'Weryfikacja'));
      const dni = (Date.now() - i.user.createdTimestamp) / 86400000;
      const min = config.verification?.minAccountDays || 0;
      if (dni < min) return i.reply(err(`Twoje konto jest **za świeże**. Minimum to ${k(`${min} dni`)} – napisz do administracji.`, 'Weryfikacja'));
      const res = await i.member.roles.add(role).catch(() => null);
      if (!res) return i.reply(err('**Nie mogę** nadać Ci roli. Rola bota musi być wyżej – daj znać administracji.', 'Weryfikacja'));
      return i.reply(ok(`**Witamy na pokładzie!** Serwer odblokowany.${dalej}`, 'Weryfikacja'));
    },
  },
};
