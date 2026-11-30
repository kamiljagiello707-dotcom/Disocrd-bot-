// ✅ LEGIT CHECK – kanał na „+rep …”: zły wzór → kasujemy + podpowiedź, dobry → ✅ (bez spamu),
// licznik „legit-check→N”, panel ze wzorem zawsze na dole, auto-zamknięcie zrealizowanego ticketu
const config = require('../core/config');
const { store } = require('../core/db');
const { panel, L, k } = require('../ui/panel');
const m = require('../core/miejsca');
const { naDole, licznik } = require('../core/nadole');

const db = store('legit', { count: 0 });
const LG = config.legit || {};

function panelLegit() {
  return panel()
    .banner('vouch')
    .header('Legit check')
    .sep()
    .q(L('pencil', '**Wzór:**'), k(LG.template))
    .q(L('info', '**Przykład:**'), k(LG.example))
    .q(L('arrow', '**Odebrałeś** paczkę? **Wystaw** legit checka __według wzoru__ – to buduje **zaufanie** do sklepu 💙'))
    .foot('Legit Check');
}

// „+rep @osoba … 249.99 PLN …” (wzmianka albo @nick)
const dobryWzor = (s) => /^\s*\+\s*rep\b/i.test(s) && /(<@!?\d{17,20}>|@\S{2,})/.test(s) && /\d+([.,]\d{1,2})?\s*(pln|zł|zl)/i.test(s);

async function wiadomosc(msg) {
  if (msg.author.bot || msg.channelId !== m.kanalId('legit')) return;
  if (m.isStaff(msg.member) && !/^\s*\+\s*rep/i.test(msg.content || '')) return; // zespół pisze normalnie
  // bez Message Content Intent treść jest pusta – wtedy przyjmujemy każdą wiadomość
  if (msg.content && !dobryWzor(msg.content)) {
    msg.delete().catch(() => {});
    const hint = await msg.channel
      .send(
        panel()
          .allow({ users: [msg.author.id] })
          .q(L('cross', `<@${msg.author.id}> Coś się **nie zgadza** we wzorze 🤔 Zerknij na __przykład__ i spróbuj jeszcze raz!`), k(LG.example))
          .msg(),
      )
      .catch(() => null);
    if (hint) setTimeout(() => hint.delete().catch(() => {}), 12000);
    return;
  }
  msg.react('✅').catch(() => {});
  db.data.count += 1;
  db.save();
  licznik(msg.channel, db.data.count);
  naDole(msg.channel, () => panelLegit().msg(), 'LEGIT CHECK', 2500);
  require('./tickety')
    .poLegicie(msg)
    .catch((e) => console.error('Auto-zamknięcie:', e.message));
}

module.exports = { id: 'lg', db, panelLegit, wiadomosc, dobryWzor };
