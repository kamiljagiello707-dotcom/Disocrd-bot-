// 📜 REGULAMIN + WERYFIKACJA (akceptacja = rola) i 👋 POWITANIA
const config = require('../../config');
const { panel, btn, ok, err, info, C } = require('../core/ui');
const m = require('../core/miejsca');

function panelRegulaminu() {
  const P = panel(C.main).banner('regulamin').title('📜', 'Regulamin', `${config.shopName} • przeczytaj – to zajmie minutę`).sep();
  P.text(config.rules.map((r, n) => `**${n + 1}. ${r.emoji} ${r.title}**\n> ${r.text}`).join('\n\n'));
  return P.sep()
    .text('✅ Klikając poniżej **akceptujesz regulamin** i odblokowujesz cały serwer.')
    .row(btn('rg:ok', 'Akceptuję regulamin', '✅', 'Success'))
    .foot('regulamin może się zmieniać – zaglądaj tu czasem');
}

function powitanie(member) {
  const k = (key) => (m.kanalId(key) ? `<#${m.kanalId(key)}>` : null);
  return panel(C.main)
    .banner('witamy')
    .allow({ users: [member.id] })
    .section(
      [`## 👋 Hej, ${member.displayName || member.user.username}!`, `<@${member.id}> właśnie wpadł(a) na **${config.shopName}** – jesteś **${member.guild.memberCount}.** osobą na serwerze 🎉`],
      member.user.displayAvatarURL({ size: 256, extension: 'png' }),
    )
    .sep()
    .text(
      k('regulamin') && `📜 Zacznij od ${k('regulamin')} i kliknij **Akceptuję**`,
      k('katalog') && `🛍️ Potem zajrzyj do ${k('katalog')} – co chwilę coś nowego`,
      k('tickety') && `🎫 Masz pytanie? ${k('tickety')}`,
    )
    .foot('miłych zakupów!');
}

module.exports = {
  id: 'rg',
  panelRegulaminu,
  powitanie,
  buttons: {
    ok: async (i) => {
      const role = m.rolaId('zweryfikowany');
      const linki = ['katalog', 'tickety'].map((x) => m.kanalId(x)).filter(Boolean);
      const dalej = linki.length ? `\nZajrzyj teraz do ${linki.map((x) => `<#${x}>`).join(' i ')} 🛍️` : '';
      if (!role) return i.reply(ok(`Dzięki za akceptację regulaminu!${dalej}`));
      if (i.member.roles.cache.has(role)) return i.reply(info(`Masz już dostęp do serwera 😉${dalej}`));
      const res = await i.member.roles.add(role).catch(() => null);
      if (!res) return i.reply(err('Nie mogę nadać Ci roli – daj znać administracji (rola bota musi być wyżej).'));
      return i.reply(ok(`Witamy na pokładzie! Cały serwer stoi przed Tobą otworem 🎉${dalej}`, 'Regulamin zaakceptowany'));
    },
  },
};
