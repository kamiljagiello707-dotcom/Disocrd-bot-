// 🔮 Aurabot︲nazwy kanałów, kategorii i ról oraz ozdobne literki. Każdy serwer ma swój styl nazw (6 do wyboru).
const LITERY = { a: 'ɑ', e: 'ε', i: 'ι' };
const ozdob = (s) => String(s ?? '').replace(/[aei]/g, (c) => LITERY[c]);
const zwykle = (s) => String(s ?? '').replace(/ɑ/g, 'a').replace(/[εɛ]/g, 'e').replace(/[ιɩı]/g, 'i');

// {e} = emotka, {n} = nazwa; lacznik stoi zamiast spacji w kanałach tekstowych
const STYLE_NAZW = {
  kreska: { nazwa: 'Kreska', kanal: '{e}︲{n}', lacznik: '-', kategoria: '{e}︲{n}', rola: '{e}︲{n}' },
  japonski: { nazwa: 'Japoński', kanal: '{e}ヽ{n}', lacznik: '·', kategoria: '«· {e}ヽ{n} ·»', rola: '{e}ヽ{n}' },
  ramka: { nazwa: 'Ramka', kanal: '「{e}」{n}', lacznik: '-', kategoria: '╭── {e} {n} ──╮', rola: '「{e}」{n}' },
  kropka: { nazwa: 'Kropka', kanal: '{e}・{n}', lacznik: '・', kategoria: '・{e} {n} ・', rola: '{e}・{n}' },
  linia: { nazwa: 'Linia', kanal: '{e}┃{n}', lacznik: '-', kategoria: '┏━━ {e} {n} ━━┓', rola: '{e}┃{n}' },
  czysty: { nazwa: 'Czysty', kanal: '{n}', lacznik: '-', kategoria: '{n}', rola: '{n}' },
};
const EMOTKA = /(?:[0-9#*]\uFE0F?\u20E3|[\u{1F1E6}-\u{1F1FF}]{2}|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F?)(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}]|\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F?))*)/u;
// pierwsza emotka z tekstu (AI czasem dopisze do niej słowo)
const jednaEmotka = (s, zapas = '✨') => EMOTKA.exec(String(s ?? ''))?.[0] || zapas;

const wstaw = (wzor, e, n) => wzor.replace('{e}', () => e).replace('{n}', () => n).slice(0, 100);
function nazwy(marka = {}) {
  const st = STYLE_NAZW[marka.styl] || STYLE_NAZW.kreska;
  const lit = marka.litery === false ? String : ozdob;
  const slowa = (n) => lit(String(n ?? '').toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().split(/[\s_-]+/).filter(Boolean).join(st.lacznik)) || 'kanał';
  return {
    st,
    kanal: (e, n) => wstaw(st.kanal, e, slowa(n)),
    glos: (e, n) => wstaw(st.kanal, e, lit(String(n ?? '').trim())),
    kategoria: (e, n) => wstaw(st.kategoria, e, lit(String(n ?? '').trim())),
    rola: (e, n) => wstaw(st.rola, e, String(n ?? '').trim()),
    lit,
  };
}
// „🎫ヽstwórz·tιckεtɑ➔12” → „stwórz ticketa”: po tym poznajemy ten sam kanał w innym stylu
const rdzen = (nazwa) => zwykle(nazwa).toLowerCase().replace(/➔\d+$/, '').replace(/ヽ/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const bezOgonkow = (s) => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L');
const czystyNick = (nick) => bezOgonkow(nick).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) || 'osoba';

module.exports = { ozdob, zwykle, STYLE_NAZW, EMOTKA, jednaEmotka, nazwy, rdzen, bezOgonkow, czystyNick };
