// 🔮 Aurabot︲rozmowa z AI (Claude): jedno pytanie → jeden JSON zgodny ze schematem. Klucz siedzi tylko w .env.
const Anthropic = require('@anthropic-ai/sdk');
const { ai } = require('../config.js');

const wlaczone = () => Boolean(ai.klucz);
let klient = null;
const daj = () => (klient ||= new Anthropic({ apiKey: ai.klucz, maxRetries: 2, timeout: 180_000 }));

// max `naRaz` zapytań jednocześnie, reszta czeka w kolejce
let leci = 0;
const kolejka = [];
const wejdz = () => (leci < ai.naRaz ? ((leci += 1), Promise.resolve()) : new Promise((r) => kolejka.push(r)));
const wyjdz = () => { const n = kolejka.shift(); n ? n() : (leci -= 1); };

// Opus i Sonnet: gdy zabezpieczenia modelu omyłkowo zatrzymają zapytanie, odpowiada model zapasowy (Haiku tego nie obsługuje)
const zZapasem = /claude-(opus|sonnet)-5-[56]/.test(ai.model);

async function wyslij({ system, pytanie, schemat, effort, max }) {
  const dane = {
    model: ai.model,
    max_tokens: max,
    system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: pytanie }],
    output_config: { effort, ...(schemat && { format: { type: 'json_schema', schema: schemat } }) },
  };
  const s = zZapasem ? daj().beta.messages.stream({ ...dane, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }) : daj().messages.stream(dane);
  return s.finalMessage();
}

// → { ok:true, dane } albo { ok:false, powod: 'klucz'|'tlok'|'odmowa'|'dlugie'|'siec'|'blad' }
async function zapytaj({ system, pytanie, schemat, effort = 'low', max = 16000 }) {
  if (!wlaczone()) return { ok: false, powod: 'klucz' };
  await wejdz();
  try {
    for (let proba = 0; proba < 2; proba += 1) {
      const r = await wyslij({ system, pytanie, schemat, effort, max });
      if (r.stop_reason === 'refusal') return { ok: false, powod: 'odmowa' };
      if (r.stop_reason === 'max_tokens') return { ok: false, powod: 'dlugie' };
      if (r.stop_reason !== 'end_turn') continue; // m.in. „schema_enforcement_failed” – ta odpowiedź się nie nadaje, pytamy jeszcze raz
      const tekst = r.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
      if (!schemat) return { ok: true, dane: tekst.trim() };
      try {
        return { ok: true, dane: JSON.parse(tekst) };
      } catch { /* zły JSON – druga próba */ }
    }
    return { ok: false, powod: 'blad' };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      console.error('⚠️ AI: zły albo nieaktywny ANTHROPIC_API_KEY w .env.');
      return { ok: false, powod: 'klucz' };
    }
    if (err instanceof Anthropic.RateLimitError) return { ok: false, powod: 'tlok' };
    if (err instanceof Anthropic.APIConnectionError) return { ok: false, powod: 'siec' };
    console.error('⚠️ AI:', err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err.message);
    return { ok: false, powod: err.status === 529 ? 'tlok' : 'blad' };
  } finally {
    wyjdz();
  }
}
module.exports = { zapytaj, wlaczone };
