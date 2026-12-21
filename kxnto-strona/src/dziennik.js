// Dziennik akcji w panelu (kto, co, kiedy) – owner widzi wszystko, wpisy znikają same po 180 dniach
import { Dziennik } from './db.js';

export function wpisz(k, akcja, cel = '') {
  Dziennik.create({ kto: k?.login || 'system', akcja, cel: String(cel).slice(0, 200) }).catch((e) => console.warn(`⚠️  Dziennik: ${e.message}`));
}
