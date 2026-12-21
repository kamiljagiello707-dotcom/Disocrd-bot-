// Ping na Discordzie o nowej wiadomości z formularza (webhook). Najpierw panel Components V2,
// a jak Discord go nie przyjmie – zwykły embed, żeby wiadomość nigdy nie przeszła bez echa.
import { config } from './config.js';

// tekst od klienta nie może psuć formatowania ani nikogo pingować
const czysc = (t, max = 300) =>
  String(t ?? '')
    .replace(/`/g, 'ˋ')
    .replace(/([*_~|>#[\]()\\])/g, '\\$1')
    .replace(/@/g, '@\u200b')
    .slice(0, max);
const pig = (t, max = 120) => `\`${String(t ?? '').replace(/`/g, 'ˋ').replace(/\s+/g, ' ').slice(0, max) || '—'}\``;

async function wyslij(cialo, v2) {
  const url = `${config.webhook}?wait=true${v2 ? '&with_components=true' : ''}`;
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cialo), signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Discord ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

export async function powiadomOWiadomosci(w, adresPanelu) {
  if (!config.webhook) return;
  const rok = new Date().getFullYear();
  const ping = config.ping ? `<@&${config.ping}> ` : '';
  const wzmianki = { parse: [], roles: config.ping ? [config.ping] : [] };
  const wiersze = [
    `> **Od**︲${pig(w.imie, 60)}`,
    w.email ? `> **E-mail**︲${pig(w.email)}` : '',
    w.discord ? `> **Discord**︲${pig(w.discord, 40)}` : '',
    `> **Usługa**︲${pig(w.usluga, 60)}`,
    `> **Budżet**︲${pig(w.budzet, 40)}`,
    `> **Termin**︲${pig(w.termin, 40)}`,
  ]
    .filter(Boolean)
    .join('\n');
  const tresc = czysc(w.tresc, 1500)
    .split('\n')
    .map((l) => `> ${l}`)
    .join('\n');
  try {
    await wyslij(
      {
        flags: 1 << 15,
        allowed_mentions: wzmianki,
        components: [
          {
            type: 17,
            accent_color: 0x7b61ff,
            components: [
              { type: 10, content: '# ```KXNTO™  ×  NOWA WIADOMOŚĆ```' },
              { type: 14 },
              { type: 10, content: `${ping}\`📩\`︲**Ktoś napisał** przez formularz na stronie!\n\n${wiersze}` },
              { type: 14 },
              { type: 10, content: `\`📝\`︲**Wiadomość:**\n${tresc}` },
              ...(adresPanelu ? [{ type: 14 }, { type: 10, content: `-# Odpisz z panelu: ${adresPanelu}` }] : []),
              { type: 14 },
              { type: 10, content: `-# kxnto™︲© ${rok} × Formularz kontaktowy` },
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
          embeds: [{ title: 'Nowa wiadomość z formularza', color: 0x7b61ff, description: `${wiersze}\n\n**Wiadomość:**\n${tresc}`.slice(0, 4000), footer: { text: `kxnto™ © ${rok} × Formularz` }, timestamp: new Date().toISOString() }],
        },
        false,
      );
    } catch (e2) {
      console.error(`❌ Webhook Discorda nie działa: ${e2.message}`);
    }
  }
}
