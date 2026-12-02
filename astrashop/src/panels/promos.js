// 🍃 AstraShop ˈ PROMOCJE i KODY RABATOWE – promocje na produkty (z końcem), kody do ticketu, ogłoszenia i panel
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.promos;
const dane = () => db.load('promos');
const zapisz = () => db.save('promos');

// ───────────── produkty z cennika ─────────────
const produkty = () => config.pricing.categories.flatMap((k) => k.items.map((p) => ({ ...p, cat: k })));
const produkt = (id) => produkty().find((p) => p.id === id);
// zakres promocji/kodu: ['all'] • ['kat:nitro'] • ['nitro-boost-1m', …]
const obejmuje = (zakres, productId) => {
  if (!zakres?.length || zakres.includes('all')) return true;
  if (!productId) return false;
  const p = produkt(productId);
  return zakres.includes(productId) || (p && zakres.includes(`kat:${p.cat.id}`));
};
function opisZakresu(zakres) {
  if (!zakres?.length || zakres.includes('all')) return 'Cały sklep';
  return zakres
    .map((z) => (z.startsWith('kat:') ? config.pricing.categories.find((k) => k.id === z.slice(4))?.label : produkt(z)?.name) || z)
    .join(', ');
}
// „nitro, nitro-boost-1m, all” → poprawne pozycje (albo błąd)
function parseZakres(tekst) {
  const lista = String(tekst || 'all')
    .split(/[,;\s]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (!lista.length || lista.some((s) => ['all', 'wszystko', 'caly', 'cały'].includes(s))) return { ok: true, zakres: ['all'] };
  const zakres = [];
  for (const s of lista) {
    if (config.pricing.categories.some((k) => k.id === s)) zakres.push(`kat:${s}`);
    else if (s.startsWith('kat:') && config.pricing.categories.some((k) => k.id === s.slice(4))) zakres.push(s);
    else if (produkt(s)) zakres.push(s);
    else return { ok: false, blad: s };
  }
  return { ok: true, zakres };
}

// „3d”, „12h”, „2d12h”, „30m” albo data „24.12” / „24.12.2026 23:59” → unix końca
function parseCzas(tekst) {
  const s = String(tekst || '').trim().toLowerCase();
  const m = s.match(/^(?:(\d+)\s*d)?\s*(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?$/);
  if (m && (m[1] || m[2] || m[3])) return ui.now() + (Number(m[1] || 0) * 86400 + Number(m[2] || 0) * 3600 + Number(m[3] || 0) * 60);
  const d = s.match(/^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?(?:\s+(\d{1,2}):(\d{2}))?$/);
  if (d) {
    const rokTeraz = new Date().getFullYear();
    const data = new Date(Number(d[3] || rokTeraz), Number(d[2]) - 1, Number(d[1]), d[4] ? Number(d[4]) : 23, d[5] ? Number(d[5]) : 59);
    if (!d[3] && data.getTime() < Date.now()) data.setFullYear(rokTeraz + 1);
    return Math.floor(data.getTime() / 1000);
  }
  return null;
}

// ───────────── liczenie cen ─────────────
const aktywne = () => dane().promos.filter((p) => p.active && p.end > ui.now());
function promoFor(productId) {
  let najlepsza = null;
  for (const p of aktywne()) if (obejmuje(p.products, productId) && (!najlepsza || p.percent > najlepsza.percent)) najlepsza = p;
  return najlepsza;
}
function checkCode(kod, productId) {
  const k = dane().codes.find((c) => c.code.toLowerCase() === String(kod || '').trim().toLowerCase());
  if (!k) return { ok: false, powod: 'nie ma takiego kodu' };
  if (k.expires && k.expires < ui.now()) return { ok: false, powod: 'kod wygasł' };
  if (k.limit && k.used >= k.limit) return { ok: false, powod: 'kod się wyczerpał' };
  if (productId && !obejmuje(k.products, productId)) return { ok: false, powod: 'kod nie działa na ten produkt' };
  return { ok: true, code: k.code, percent: k.percent };
}
function useCode(kod) {
  const k = dane().codes.find((c) => c.code.toLowerCase() === String(kod || '').toLowerCase());
  if (!k) return;
  k.used += 1;
  zapisz();
}
// cena produktu z promocją i kodem: { base, final, percent, zrodlo }
function priceOf(productId, kodProcent = 0, ilosc = 1) {
  const p = produkt(productId);
  if (!p) return null;
  const promo = promoFor(productId);
  const promoProcent = promo?.percent || 0;
  let final = p.price;
  let percent = 0;
  if (config.promos.stack) {
    final = p.price * (1 - promoProcent / 100) * (1 - kodProcent / 100);
    percent = Math.round((1 - final / p.price) * 100);
  } else {
    percent = Math.max(promoProcent, kodProcent);
    final = p.price * (1 - percent / 100);
  }
  const zrodlo = percent ? (kodProcent >= promoProcent && !config.promos.stack ? 'kod' : 'promocja') : null;
  return { base: p.price * ilosc, final: Math.round(final * ilosc * 100) / 100, percent, promo, zrodlo };
}

// ───────────── panel na kanale promocji ─────────────
function liniePromocji() {
  return aktywne().map((p) => ui.quote(ui.e('fire'), `**−${p.percent}% • ${p.title}** — ${ui.code(opisZakresu(p.products))} do ${ui.ts(p.end, 'R')}`));
}
function liniePublicznychKodow() {
  return dane()
    .codes.filter((c) => c.public && (!c.expires || c.expires > ui.now()) && (!c.limit || c.used < c.limit))
    .map((c) => ui.quote(ui.e('tag'), `**Kod:** ${ui.code(c.code)} — ${ui.code(`−${c.percent}%`)}${c.expires ? ` • do ${ui.ts(c.expires, 'R')}` : ''}`));
}
function buildPromosPanel() {
  const promo = liniePromocji();
  const kody = liniePublicznychKodow();
  return ui.panel({
    title: T().title,
    blocks: [
      ui.quote(ui.e('fire'), T().p1),
      promo.length || kody.length ? [...promo, ...kody].join('\n') : ui.quote(ui.e('bell'), T().none),
      ui.cta(ui.fill(T().cta, { cennik: ids.channelMention('pricing') })),
    ],
    rows: [
      ui.select('pm:menu', T().placeholder, [
        { label: 'Aktywne promocje', value: 'lista', emoji: ui.e('fire'), description: 'Wszystkie promocje z cenami po rabacie.' },
        { label: 'Sprawdź kod', value: 'kod', emoji: ui.e('tag'), description: 'Wpisz kod i zobacz, ile zyskasz.' },
        { label: 'Ping o promocjach', value: 'ping', emoji: ui.e('bell'), description: 'Włącz albo wyłącz powiadomienia o promkach.' },
      ]),
    ],
    banner: 'promocje',
    footer: T().footer,
  });
}
registry.register('promos', () => buildPromosPanel());

// szczegóły: każda promocja z cenami produktów
function buildLista() {
  const lista = aktywne();
  const bloki = lista.length
    ? lista.map((p) => {
        const ceny = produkty()
          .filter((x) => obejmuje(p.products, x.id))
          .slice(0, 8)
          .map((x) => ui.quote(ui.e('gift'), `**${x.name}** — ~~${x.price.toFixed(2)}~~ ${ui.code(ui.kwota(x.price * (1 - p.percent / 100)))}`));
        return [ui.quote(ui.e('fire'), `**${p.title}** — ${ui.code(`−${p.percent}%`)} do ${ui.ts(p.end, 'f')}`), p.desc ? ui.quote(ui.e('info'), p.desc) : null, ...ceny].filter(Boolean).join('\n');
      })
    : [ui.quote(ui.e('bell'), T().none)];
  return ui.panel({ title: 'Aktywne Promocje', blocks: [...bloki, ui.cta(ui.fill(T().cta, { cennik: ids.channelMention('pricing') }))], footer: T().footer, ephemeral: true });
}

// ogłoszenie nowej promocji
function buildOgloszenie(p, zakonczona = false) {
  const rola = ids.roleId('promoPing');
  return ui.panel({
    title: zakonczona ? 'Promocja Zakończona' : 'Nowa Promocja',
    blocks: [
      ui.quote(ui.e('fire'), zakonczona ? `**${p.title}** — ${T().ended}` : ui.fill(T().newAnnounce, { tytul: p.title, rabat: `−${p.percent}%`, koniec: ui.ts(p.end, 'R') })),
      [
        ui.row(ui.e('tag'), 'Rabat', ui.code(`−${p.percent}%`)),
        ui.row(ui.e('box'), 'Produkty', ui.code(opisZakresu(p.products))),
        ui.row(ui.e('time'), zakonczona ? 'Zakończona' : 'Koniec', ui.ts(p.end, 'f')),
        p.desc ? ui.row(ui.e('info'), 'Szczegóły', p.desc) : null,
      ]
        .filter(Boolean)
        .join('\n'),
      zakonczona ? null : ui.cta(ui.fill(T().cta, { cennik: ids.channelMention('pricing') })) + (config.promos.pingRole && rola ? `\n-# ${ui.e('bell')} ${ui.sep()} <@&${rola}>` : ''),
    ],
    banner: zakonczona ? null : 'promocje',
    footer: T().footer,
    mentions: { roles: !zakonczona && config.promos.pingRole && rola ? [rola] : [] },
  });
}

// ───────────── tworzenie / koniec ─────────────
async function utworzPromocje(guild, { title, desc, percent, products, end, by }) {
  const d = dane();
  d.counter += 1;
  const p = { id: d.counter, title, desc, percent, products, start: ui.now(), end, active: true, createdBy: by };
  d.promos.push(p);
  zapisz();
  const ch = ids.channelId('promos') && (await guild.channels.fetch(ids.channelId('promos')).catch(() => null));
  if (ch) {
    const msg = await ch.send(buildOgloszenie(p)).catch(() => null);
    if (msg) Object.assign(p, { channelId: ch.id, messageId: msg.id });
    zapisz();
  }
  await odswiezPanele(guild.client);
  await log(guild, 'Nowa Promocja', [ui.row(ui.e('fire'), 'Promocja', `**${p.title}** ${ui.code(`−${p.percent}%`)}`), ui.row(ui.e('box'), 'Produkty', ui.code(opisZakresu(p.products))), ui.row(ui.e('time'), 'Koniec', ui.ts(p.end, 'f')), ui.row(ui.e('user'), 'Dodał', `<@${by}>`)]);
  return p;
}
async function zakonczPromocje(client, p, powod = 'czas minął') {
  p.active = false;
  p.endedAt = ui.now();
  if (p.end > ui.now()) p.end = ui.now();
  zapisz();
  if (p.channelId && p.messageId) {
    const ch = await client.channels.fetch(p.channelId).catch(() => null);
    const msg = ch && (await ch.messages.fetch(p.messageId).catch(() => null));
    if (msg) await msg.edit(ui.forEdit(buildOgloszenie(p, true))).catch(() => {});
  }
  await odswiezPanele(client);
  const guild = client.guilds.cache.get(config.guildId) || client.guilds.cache.first();
  await log(guild, 'Koniec Promocji', [ui.row(ui.e('fire'), 'Promocja', `**${p.title}** ${ui.code(`−${p.percent}%`)}`), ui.row(ui.e('info'), 'Powód', ui.code(powod))]);
}
async function odswiezPanele(client) {
  await registry.refresh(client, 'promos');
  await registry.refresh(client, 'pricing');
}
// co minutę: promocje, którym minął czas
async function sprawdzKoniec(client) {
  for (const p of dane().promos.filter((x) => x.active && x.end <= ui.now())) await zakonczPromocje(client, p);
}

// ───────────── interakcje panelu ─────────────
function modalKodu() {
  return new ModalBuilder()
    .setCustomId('pm:kodm')
    .setTitle('Sprawdź kod rabatowy')
    .addLabelComponents(new LabelBuilder().setLabel('Kod rabatowy').setTextInputComponent(new TextInputBuilder().setCustomId('kod').setStyle(TextInputStyle.Short).setPlaceholder('np. SWIETA20').setMaxLength(32)));
}
async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja === 'menu') {
    const v = interaction.values[0];
    if (v === 'kod') {
      await interaction.showModal(modalKodu());
      return registry.reset(interaction, 'promos');
    }
    if (v === 'ping') {
      const rola = ids.roleId('promoPing');
      if (!rola) return interaction.reply(ui.notice(config.texts.errors.noSetup, 'err'));
      const ma = interaction.member.roles.cache.has(rola);
      await (ma ? interaction.member.roles.remove(rola) : interaction.member.roles.add(rola)).catch(() => {});
      await interaction.reply(ui.notice(ma ? '**Wyłączone** – nie będziemy Cię __pingować__ o promkach.' : '**Gotowe!** Dostaniesz __ping__ przy każdej nowej promocji 🔔', 'ok'));
      return registry.reset(interaction, 'promos');
    }
    await interaction.reply(buildLista());
    return registry.reset(interaction, 'promos');
  }
  if (akcja === 'kodm') {
    const wynik = checkCode(interaction.fields.getTextInputValue('kod'));
    if (!wynik.ok) return interaction.reply(ui.notice(`Ups, ten kod **nie działa** 😅 – ${wynik.powod}.`, 'err'));
    const k = dane().codes.find((c) => c.code === wynik.code);
    return interaction.reply(
      ui.notice(`Kod ${ui.code(k.code)} działa! **−${k.percent}%** na ${ui.code(opisZakresu(k.products))}${k.expires ? ` do ${ui.ts(k.expires, 'R')}` : ''}. Wpisz go w __tickecie__ przy zakupie 🔥`, 'ok'),
    );
  }
  return null;
}

module.exports = {
  produkty, produkt, obejmuje, opisZakresu, parseZakres, parseCzas, aktywne, promoFor, checkCode, useCode, priceOf,
  buildPromosPanel, buildLista, buildOgloszenie, utworzPromocje, zakonczPromocje, odswiezPanele, sprawdzKoniec, handle,
};
