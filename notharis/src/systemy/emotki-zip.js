// 🌙 Notharis Studio ︲ /emotki wgraj – wgrywanie emotek z ZIP-a
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ╭──────────────────────────────────────────────╮
// │        WGRYWANIE EMOTEK Z FOLDERU (ZIP)       │
// ╰──────────────────────────────────────────────╯
// prosty czytnik ZIP (bez dodatkowych paczek) – zwraca [{ name, data }]
function readZip(buf) {
  const zlib = require('zlib');
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('To nie jest poprawny plik ZIP');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = [];
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nameLen).toString('utf8');
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/') || name.includes('__MACOSX')) continue;
    const lNameLen = buf.readUInt16LE(local + 26);
    const lExtraLen = buf.readUInt16LE(local + 28);
    const start = local + 30 + lNameLen + lExtraLen;
    const raw = buf.slice(start, start + size);
    if (method === 0) out.push({ name, data: raw });
    else if (method === 8) out.push({ name, data: zlib.inflateRawSync(raw) });
  }
  return out;
}

const EMOJI_EXT = /\.(png|gif|jpe?g|webp)$/i;
// „Strzałka Prawo.png” → „strzalka_prawo”
const emojiName = (file) => {
  const base = file.split('/').pop().replace(EMOJI_EXT, '');
  const pl = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };
  const n = base.toLowerCase().replace(/[ąćęłńóśźż]/g, (c) => pl[c]).replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32);
  return n.length >= 2 ? n : `emoji_${n || 'x'}`;
};
const isGif = (data) => data.slice(0, 3).toString('ascii') === 'GIF';

async function uploadEmojis(interaction) {
  const att = interaction.options.getAttachment('plik');
  const target = interaction.options.getString('gdzie') || 'serwer';
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const res = await fetch(att.url).catch(() => null);
  if (!res?.ok) return interaction.editReply(notice('Nie udało się pobrać pliku.'));
  const buf = Buffer.from(await res.arrayBuffer());
  let files;
  try {
    files = /\.zip$/i.test(att.name || '') || buf.readUInt32LE(0) === 0x04034b50 ? readZip(buf) : [{ name: att.name || 'emoji.png', data: buf }];
  } catch (e) {
    return interaction.editReply(notice(`Nie udało się otworzyć pliku: ${e.message}`));
  }
  files = files.filter((f) => EMOJI_EXT.test(f.name));
  if (!files.length) return interaction.editReply(notice('Nie znalazłem żadnych obrazków (png, gif, jpg, webp).'));

  const guild = interaction.guild;
  const existing = target === 'bot' ? await client.application.emojis.fetch() : await guild.emojis.fetch();
  const names = new Set(existing.map((e) => e.name));
  const max = [50, 100, 150, 250][guild.premiumTier] || 50;
  let freeStatic = target === 'bot' ? 2000 - existing.size : max - existing.filter((e) => !e.animated).size;
  let freeAnim = target === 'bot' ? 2000 - existing.size : max - existing.filter((e) => e.animated).size;
  const added = [];
  const skipped = { istnieje: [], zaDuze: [], brakMiejsca: [], blad: [] };
  const progress = async (force = false) => {
    if (!force && (added.length + Object.values(skipped).flat().length) % 5) return;
    await interaction
      .editReply(notice(`Wgrywam emotki ${target === 'bot' ? 'do bota' : 'na serwer'}… ${added.length + Object.values(skipped).flat().length}/${files.length}`, true))
      .catch(() => {});
  };
  for (const f of files) {
    const name = emojiName(f.name);
    const anim = isGif(f.data);
    if (names.has(name)) skipped.istnieje.push(name);
    else if (f.data.length > 256 * 1024) skipped.zaDuze.push(name);
    else if ((anim ? freeAnim : freeStatic) <= 0) skipped.brakMiejsca.push(name);
    else {
      try {
        const e = target === 'bot' ? await client.application.emojis.create({ attachment: f.data, name }) : await guild.emojis.create({ attachment: f.data, name });
        added.push(`<${e.animated ? 'a' : ''}:${e.name}:${e.id}>`);
        names.add(name);
        if (anim) freeAnim -= 1;
        else freeStatic -= 1;
      } catch (e) {
        skipped.blad.push(name);
        console.error(`Emotka ${name}:`, e.message);
      }
    }
    await progress();
  }
  const lines = [
    `### ${OE.check}${S}Wgrano ${added.length}/${files.length} emotek ${target === 'bot' ? 'do bota' : 'na serwer'}`,
    added.length ? added.slice(0, 40).join(' ') + (added.length > 40 ? ` …i ${added.length - 40} więcej` : '') : '',
    skipped.istnieje.length ? `> ${OE.arrow}${S}**Już były:** ${skipped.istnieje.length}` : '',
    skipped.brakMiejsca.length ? `> ${OE.x}${S}**Brak miejsca na serwerze:** ${skipped.brakMiejsca.length} – ${target === 'serwer' ? 'wgraj resztę do bota (`gdzie: Do bota`) albo zboostuj serwer' : ''}` : '',
    skipped.zaDuze.length ? `> ${OE.x}${S}**Za duże (>256 KB):** ${skipped.zaDuze.slice(0, 10).join(', ')}` : '',
    skipped.blad.length ? `> ${OE.x}${S}**Błąd przy:** ${skipped.blad.slice(0, 10).join(', ')}` : '',
  ].filter(Boolean);
  console.log(`😀 Emotki: wgrano ${added.length}/${files.length} (${target})`);
  return interaction.editReply({ ...msPanel(`${LOGO}${S}${SHOP}™ × Emotki`, [lines.join('\n')], 'Emotki'), flags: EPH });
}

Object.assign(global, { readZip, EMOJI_EXT, emojiName, isGif, uploadEmojis });
