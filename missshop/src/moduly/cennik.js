// 🛒 CENNIK – kategorie z config.json, ceny, stany z magazynu, „Kup teraz” → ticket z tą kategorią
// + 💳 METODY PŁATNOŚCI
const config = require('../core/config');
const { panel, btn, link, select, err, L, k, ph, SEP } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');

const kategoria = (id) => (config.products || []).find((c) => c.id === id);
const stan = (id) => require('./magazyn').stan(id);

const linijka = (it, cat) =>
  `• ${cat.emoji} ${SEP} ${it.name} — ${k(u.money(it.price))}${it.stock ? (stan(it.id) ? ` • 📦 ${k(`${stan(it.id)} szt.`)}` : ` • ❌ ${k('brak')}`) : ''}`;

function panelCennika() {
  return panel()
    .banner('products')
    .header('Nasze produkty')
    .sep()
    .q(L('basket', '**Masz ochotę** na film? Może wolisz __pograć w gry__? **A może szukasz** __v-bucksów__? U nas **__znajdziesz wszystko, czego potrzebujesz__**!'))
    .q((config.products || []).map((c) => `• ${c.emoji} ${SEP} **${c.name}** – ${c.desc}`))
    .q(L('arrow', '**Wybierz** kategorię produktu, który Cię **interesuje**!'))
    .sep()
    .row(
      select(
        'cn:cat',
        ph('Wybierz interesującą Cię kategorię cennika...', 'search'),
        (config.products || []).map((c) => ({ label: c.name, value: c.id, description: c.desc, emoji: c.emoji })),
      ),
    )
    .row(btn('cn:all', 'Wszystkie kategorie', 'basket'))
    .foot('Cennik');
}

function widokKategorii(c) {
  return panel()
    .banner('products')
    .header(c.name, c.emoji)
    .sep()
    .q(L('info', `**${c.desc}** – zerknij, co mamy __na stanie__!`))
    .q(c.items.map((it) => linijka(it, c)))
    .q(L('arrow', '**Kliknij** __poniżej__, żeby **kupić** – otworzy się ticket i **lecimy**!'))
    .sep()
    .row(btn(`cn:buy:${c.id}`, 'Kup teraz', 'cart'))
    .foot(c.name);
}

function widokWszystkich() {
  const P = panel().header('Cennik').sep();
  for (const c of config.products || []) P.q(`${c.emoji} ${SEP} **${c.name}**`, c.items.map((it) => linijka(it, c)));
  return P.q(L('arrow', '**Wybrałeś?** Kliknij __poniżej__ i **lecimy** z zamówieniem!'))
    .sep()
    .row(btn('cn:buy:0', 'Kup teraz', 'cart'))
    .foot('Cennik');
}

function panelPlatnosci() {
  const tk = m.kanalId('tickety');
  const guildId = m.setup.data.guildId;
  return panel()
    .banner('payments')
    .header('Metody płatności')
    .sep()
    .q(L('card', '**Płać tak, jak Ci wygodnie** 💳 Obowiązują u nas **następujące prowizje:**'))
    .q(config.payments.map((p) => `• ${p.emoji} ${SEP} **${p.name}** — ${k(p.fee)}`))
    .q(L('arrow', '**Wybrałeś** metodę? **Otwórz** ticket i __lecimy__ z zamówieniem!'))
    .sep()
    .row(tk && guildId ? link(`https://discord.com/channels/${guildId}/${tk}`, 'Otwórz ticket', 'ticket') : null)
    .foot('Płatności');
}

async function odswiez() {
  await m.refreshPanel('cennik', panelCennika().edit());
}

module.exports = {
  id: 'cn',
  panelCennika,
  panelPlatnosci,
  odswiez,
  selects: {
    cat: (i) => {
      i.message?.edit(panelCennika().edit()).catch(() => {});
      const c = kategoria(i.values[0]);
      return c ? i.reply(widokKategorii(c).eph()) : i.reply(err('Ojj, **tej kategorii** już nie ma 😕'));
    },
  },
  buttons: {
    all: (i) => i.reply(widokWszystkich().eph()),
    buy: (i, catId) => require('./tickety').otworzFormularz(i, 'zakup', catId && catId !== '0' ? catId : null),
  },
};
