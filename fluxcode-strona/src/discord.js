// Powiadomienie o nowym zamówieniu na Discordzie (webhook). Najpierw panel Components V2,
// a jak Discord go nie przyjmie – zwykły embed, żeby zamówienie nigdy nie przepadło bez pinga.
import { config } from './config.js';

// tekst od klienta nie może psuć formatowania ani pingować
const czysc = (t, max = 300) =>
  String(t ?? '')
    .replace(/[`]/g, 'ˋ')
    .replace(/([*_~|>#[\]()\\])/g, '\\$1')
    .replace(/@/g, '@\u200b')
    .slice(0, max);
const pig = (t, max) => `\`${String(t ?? '').replace(/`/g, 'ˋ').replace(/\s+/g, ' ').slice(0, max ?? 120) || '—'}\``;
const zl = (n) => `${Number(n || 0).toFixed(2)} zł`;

function tresc(z) {
  const c = z.ceny;
  const cena = c.doUstalenia ? `Do ustalenia${c.suma ? ` + ${zl(c.suma)}` : ''}` : zl(c.doZaplaty);
  const wiersze = [
    `> **Kod**︲${pig(z.kod)}`,
    `> **Pakiet**︲${pig(`${z.kategoriaNazwa} · ${z.pakietNazwa}`)}`,
    `> **Dodatki**︲${pig(z.dodatki.length ? z.dodatki.map((d) => d.nazwa).join(', ') : 'Brak', 200)}`,
    `> **Do zapłaty**︲${pig(cena)}${c.rabat ? ` (rabat ${pig(`-${zl(c.rabat)}`)} z kodu ${pig(z.kodRabatowy)})` : ''}`,
    c.miesiecznie ? `> **Miesięcznie**︲${pig(zl(c.miesiecznie))}` : '',
    `> **Płatność**︲${pig(z.platnosc)}`,
  ].filter(Boolean);
  if (z.kreator) {
    const k = z.kreator;
    wiersze.push(`> **Kreator**︲${pig(`${k.nazwa} · ${k.moduly.length} modułów · ${k.emotki.length} emotek`)}`, `> **Moduły**︲${pig(k.moduly.join(', '), 300)}`);
  }
  const klient = [`> **Discord**︲${pig(z.kontakt.discord, 40)}`, z.kontakt.email ? `> **E-mail**︲${pig(z.kontakt.email, 120)}` : '', `> **Projekt**︲${pig(z.projekt.nazwa, 60)}`, z.projekt.link ? `> **Link**︲${pig(z.projekt.link, 200)}` : ''].filter(Boolean);
  const opis = czysc(z.projekt.opis, 900)
    .split('\n')
    .map((l) => `> ${l}`)
    .join('\n');
  return { cena, wiersze: wiersze.join('\n'), klient: klient.join('\n'), opis };
}

async function wyslij(cialo, v2) {
  const url = `${config.webhook}?wait=true${v2 ? '&with_components=true' : ''}`;
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cialo), signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Discord ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

export async function powiadomONowym(z) {
  if (!config.webhook) return;
  const t = tresc(z);
  const ping = config.ping ? `<@&${config.ping}> ` : '';
  const wzmianki = { parse: [], roles: config.ping ? [config.ping] : [] };
  const rok = new Date().getFullYear();
  try {
    await wyslij(
      {
        flags: 1 << 15,
        allowed_mentions: wzmianki,
        components: [
          {
            type: 17,
            accent_color: 0xffffff,
            components: [
              { type: 10, content: '# ```FLUXCODE™  ×  NOWE ZAMÓWIENIE```' },
              { type: 14 },
              { type: 10, content: `${ping}\`🧾\`︲**Wpadło nowe zamówienie** – ogarnijcie je __na spokojnie__!\n\n${t.wiersze}` },
              { type: 14 },
              { type: 10, content: `\`👤\`︲**Klient:**\n${t.klient}\n\n\`📝\`︲**Opis projektu:**\n${t.opis}` },
              { type: 14 },
              { type: 10, content: `-# FluxCode︲© ${rok} × Zamówienia` },
            ],
          },
        ],
      },
      true,
    );
  } catch (e) {
    console.warn(`⚠️  Webhook V2 nie przeszedł (${e.message}) – wysyłam zwykły embed`);
    try {
      await wyslij(
        {
          content: ping || undefined,
          allowed_mentions: wzmianki,
          embeds: [
            {
              title: `Nowe zamówienie ${z.kod}`,
              color: 0xffffff,
              description: `${t.wiersze}\n\n**Klient:**\n${t.klient}\n\n**Opis projektu:**\n${t.opis}`.slice(0, 4000),
              footer: { text: `FluxCode © ${rok} × Zamówienia` },
              timestamp: new Date().toISOString(),
            },
          ],
        },
        false,
      );
    } catch (e2) {
      console.error(`❌ Webhook Discorda nie działa: ${e2.message}`);
    }
  }
}
